// -----------------------------------------------------------------------------
// Manifest `actions`: buttons of the Configuration screen. The resolved message
// (multi-language object) is displayed under the button, a throw too.
// -----------------------------------------------------------------------------

import { ENERGY, getTariffs, summarize } from './easyenergy.js';

export const ACTIONS = {
  async test_connection(gladys, { config }) {
    const now = Date.now();
    const summary = summarize(
      await getTariffs(ENERGY.ELECTRICITY, config, { now, force: true }),
      now,
    );
    const price = summary.current ? `${summary.current.usage} EUR/kWh` : '-';
    return {
      en: `easyEnergy answers: ${price} right now.`,
      fr: `easyEnergy répond : ${price} actuellement.`,
      de: `easyEnergy antwortet: aktuell ${price}.`,
      es: `easyEnergy responde: ${price} ahora mismo.`,
    };
  },
};
