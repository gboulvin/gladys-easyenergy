// -----------------------------------------------------------------------------
// Dashboard widget: current electricity and gas prices, the hourly curve of
// today and tomorrow, and the cheapest hour. Declared in the manifest
// `widgets`, registered by index.js with gladys.onWidgetGet.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { electricity, FEATURE as ELECTRICITY_FEATURE } from './devices/electricity.js';
import { gas, FEATURE as GAS_FEATURE } from './devices/gas.js';
import { ENERGY, LEVELS, clock, getTariffs, slotsOfDay, summarize } from './easyenergy.js';

const logger = createLogger({ name: 'widgets' });

export const PRICES_WIDGET = 'prices';

const LEVEL_STATUS = {
  [LEVELS.LOW]: {
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [LEVELS.NORMAL]: {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  [LEVELS.HIGH]: {
    value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
    color: WIDGET_COLORS.DANGER,
  },
};

const featureId = (gladys, blueprint, key) =>
  blueprint.buildDevice(gladys).features.find((f) => f.external_id.endsWith(`:${key}`)).external_id;

export const WIDGETS = {
  [PRICES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICES_WIDGET}`);
      const now = Date.now();
      const slots = await getTariffs(ENERGY.ELECTRICITY, config, { now });
      const summary = summarize(slots, now);
      const upcoming = [...slotsOfDay(slots, now, 0), ...slotsOfDay(slots, now, 1)];

      const items = [];
      if (summary.level) {
        items.push({
          label: {
            en: 'Price level',
            fr: 'Niveau de prix',
            de: 'Preisniveau',
            es: 'Nivel de precio',
          },
          icon: 'trending-up',
          ...LEVEL_STATUS[summary.level],
        });
      }
      if (summary.today) {
        items.push({
          label: {
            en: 'Cheapest hour today',
            fr: "Heure la moins chère aujourd'hui",
            de: 'Günstigste Stunde heute',
            es: 'Hora más barata hoy',
          },
          icon: 'clock',
          value: `${clock(summary.today.cheapest.start)} (${summary.today.min} €)`,
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      items.push({
        label: {
          en: "Tomorrow's prices",
          fr: 'Prix de demain',
          de: 'Preise für morgen',
          es: 'Precios de mañana',
        },
        icon: 'calendar',
        value: summary.tomorrow
          ? { en: 'Available', fr: 'Disponibles', de: 'Verfügbar', es: 'Disponibles' }
          : { en: 'Not yet', fr: 'Pas encore', de: 'Noch nicht', es: 'Aún no' },
        color: summary.tomorrow ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
      });

      const components = [
        {
          type: 'chart',
          title: {
            en: 'Electricity price per hour',
            fr: "Prix de l'électricité par heure",
            de: 'Strompreis pro Stunde',
            es: 'Precio de la electricidad por hora',
          },
          chart_type: 'stepline',
          unit: '€/kWh',
          now_marker: true,
          series: [
            {
              points: upcoming.map((s) => ({ t: new Date(s.start).toISOString(), v: s.usage })),
            },
          ].filter((series) => series.points.length > 0),
        },
        {
          type: 'value',
          label: { en: 'Electricity', fr: 'Électricité', de: 'Strom', es: 'Electricidad' },
          icon: 'zap',
          device_feature: featureId(gladys, electricity, ELECTRICITY_FEATURE.CURRENT),
        },
        {
          type: 'value',
          label: { en: 'Gas', fr: 'Gaz', de: 'Gas', es: 'Gas' },
          icon: 'flame',
          device_feature: featureId(gladys, gas, GAS_FEATURE.CURRENT),
        },
        { type: 'status', items },
        {
          type: 'button',
          label: {
            en: 'Refresh prices',
            fr: 'Rafraîchir les prix',
            de: 'Preise aktualisieren',
            es: 'Actualizar precios',
          },
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: 'refresh', params: {} },
        },
      ];
      if (components[0].series.length === 0) {
        components.shift();
      }
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICES_WIDGET}.${actionKey}`);
      if (actionKey !== 'refresh') {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const now = Date.now();
      const summary = summarize(
        await getTariffs(ENERGY.ELECTRICITY, config, { now, force: true }),
        now,
      );
      const price = summary.current ? `${summary.current.usage} €/kWh` : '-';
      return {
        en: `Prices refreshed: ${price}`,
        fr: `Prix rafraîchis : ${price}`,
        de: `Preise aktualisiert: ${price}`,
        es: `Precios actualizados: ${price}`,
      };
    },
  },
};

// Ask the core to re-pull the widget now (config change, reconnection).
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
