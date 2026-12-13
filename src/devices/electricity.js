// -----------------------------------------------------------------------------
// Device: dynamic ELECTRICITY prices (EUR/kWh), hourly, for the Netherlands.
// Polled every minute by Gladys; the tariffs are fetched at most once per
// `refresh_interval` (see getTariffs).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { ENERGY, getTariffs, summarize } from '../easyenergy.js';

const logger = createLogger({ name: 'electricity' });

const DEVICE_TYPE = 'electricity';
// The tariff is national: the market ("nl") is the platform id of the device.
const PLATFORM_DEVICE_ID = 'nl';

export const PRICE_LEVEL_TRIGGER = 'price_level_changed';
export const TOMORROW_PRICES_TRIGGER = 'tomorrow_prices_available';

// Feature keys, kept in one place so discovery and polling always agree.
export const FEATURE = {
  CURRENT: 'usage-current',
  NEXT: 'usage-next',
  AVERAGE: 'usage-average',
  MIN: 'usage-min',
  MAX: 'usage-max',
  RETURN: 'return-current',
};

const FEATURE_NAMES = {
  [FEATURE.CURRENT]: 'Current price (EUR/kWh)',
  [FEATURE.NEXT]: 'Next hour price (EUR/kWh)',
  [FEATURE.AVERAGE]: 'Average price today (EUR/kWh)',
  [FEATURE.MIN]: 'Lowest price today (EUR/kWh)',
  [FEATURE.MAX]: 'Highest price today (EUR/kWh)',
  [FEATURE.RETURN]: 'Feed-in price (EUR/kWh)',
};

// What the poll last saw, to fire the triggers on a CHANGE only. Null until the
// first poll: a restart never fires an event for a state that did not change.
const seen = { level: null, tomorrowDate: null, polled: false };

export function resetSeen() {
  seen.level = null;
  seen.tomorrowDate = null;
  seen.polled = false;
}

/** The feature states for a summary; a missing slot means no state. */
export function statesOf(ids, usage, ret) {
  const { current, next, today } = usage;
  const entries = [
    [FEATURE.CURRENT, current?.usage],
    [FEATURE.NEXT, next?.usage],
    [FEATURE.AVERAGE, today?.average],
    [FEATURE.MIN, today?.min],
    [FEATURE.MAX, today?.max],
    [FEATURE.RETURN, ret],
  ];
  return entries
    .filter(([, state]) => typeof state === 'number')
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

export const electricity = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_LEVEL_TRIGGER, TOMORROW_PRICES_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'easyEnergy electricity',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: Object.values(FEATURE).map((key) => ({
        name: FEATURE_NAMES[key],
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.EURO,
        // Spot prices can go negative; the range only bounds the gauges.
        min: -5,
        max: 5,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  async onPoll(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const now = Date.now();
    const slots = await getTariffs(ENERGY.ELECTRICITY, config, { now });
    const summary = summarize(slots, now);
    logger.info(`Current price: ${summary.current?.usage ?? 'unknown'} EUR/kWh`);

    await gladys.publishStates(statesOf(ids, summary, summary.current?.ret));
    await fireTriggers(gladys, ids, summary);
  },
};

async function fireTriggers(gladys, ids, summary) {
  const wasPolled = seen.polled;
  seen.polled = true;

  if (summary.level && summary.level !== seen.level) {
    const previous = seen.level;
    seen.level = summary.level;
    if (previous !== null) {
      await gladys.publishSceneEvent(PRICE_LEVEL_TRIGGER, {
        level: summary.level,
        price: summary.current.usage,
        average_price: summary.today.average,
      });
    }
  }

  const tomorrow = summary.tomorrow;
  if (tomorrow && seen.tomorrowDate !== summary.tomorrowDate) {
    seen.tomorrowDate = summary.tomorrowDate;
    if (wasPolled) {
      await gladys.publishSceneEvent(TOMORROW_PRICES_TRIGGER, {
        date: summary.tomorrowDate,
        min_price: tomorrow.min,
        max_price: tomorrow.max,
        average_price: tomorrow.average,
      });
    }
  }
}
