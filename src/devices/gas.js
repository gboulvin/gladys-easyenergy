// -----------------------------------------------------------------------------
// Device: dynamic GAS prices (EUR/m3), hourly, for the Netherlands.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { ENERGY, getTariffs, summarize } from '../easyenergy.js';

const logger = createLogger({ name: 'gas' });

const DEVICE_TYPE = 'gas';
const PLATFORM_DEVICE_ID = 'nl';

export const FEATURE = { CURRENT: 'usage-current', NEXT: 'usage-next', AVERAGE: 'usage-average' };

const FEATURE_NAMES = {
  [FEATURE.CURRENT]: 'Current gas price (EUR/m3)',
  [FEATURE.NEXT]: 'Next hour gas price (EUR/m3)',
  [FEATURE.AVERAGE]: 'Average gas price today (EUR/m3)',
};

export const gas = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'easyEnergy gas',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: Object.values(FEATURE).map((key) => ({
        name: FEATURE_NAMES[key],
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.EURO,
        min: -5,
        max: 10,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  async onPoll(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const now = Date.now();
    const summary = summarize(await getTariffs(ENERGY.GAS, config, { now }), now);
    logger.info(`Current gas price: ${summary.current?.usage ?? 'unknown'} EUR/m3`);
    const entries = [
      [FEATURE.CURRENT, summary.current?.usage],
      [FEATURE.NEXT, summary.next?.usage],
      [FEATURE.AVERAGE, summary.today?.average],
    ];
    await gladys.publishStates(
      entries
        .filter(([, state]) => typeof state === 'number')
        .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state })),
    );
  },
};
