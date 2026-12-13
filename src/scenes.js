// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key (registered by index.js with gladys.onSceneAction). The scene triggers
// are fired by the electricity device (src/devices/electricity.js).
//
// Rules: `fields` arrive resolved; resolve an object of the declared scalar
// `outputs`; a throw fails this action only; never fire a scene event as a
// consequence of an action (a bound scene would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ENERGY, getTariffs, slotsOfDay, stats, summarize, clock } from './easyenergy.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Force a request to easyEnergy now and return the current price.
  async refresh_prices(gladys, { fields, config }) {
    const energy = fields.energy === ENERGY.GAS ? ENERGY.GAS : ENERGY.ELECTRICITY;
    logger.info(`Scene action refresh_prices <- ${energy}`);
    const now = Date.now();
    const summary = summarize(await getTariffs(energy, config, { now, force: true }), now);
    if (!summary.current) {
      throw new Error('No price published for the current hour');
    }
    return {
      price: summary.current.usage,
      average_price: summary.today?.average ?? null,
      level: summary.level,
    };
  },

  // The cheapest hour of today or tomorrow (electricity), for a scene that
  // starts a heavy appliance at the best time.
  async cheapest_hour(gladys, { fields, config }) {
    const days = fields.day === 'tomorrow' ? 1 : 0;
    logger.info(`Scene action cheapest_hour <- day +${days}`);
    const now = Date.now();
    const slots = await getTariffs(ENERGY.ELECTRICITY, config, { now });
    const day = stats(slotsOfDay(slots, now, days));
    if (!day) {
      throw new Error('The prices of this day are not published yet');
    }
    return {
      hour: clock(day.cheapest.start),
      price: day.min,
      average_price: day.average,
    };
  },
};
