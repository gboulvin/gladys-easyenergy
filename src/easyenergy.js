// -----------------------------------------------------------------------------
// easyEnergy client and price maths.
//
// The public tariff API (no account, no key) answers one entry per hour:
//   electricity: [{ Timestamp, TariffUsage, TariffReturn }]  (EUR/kWh, excl. VAT)
//   gas:         [{ Timestamp, TariffUsage }]                (EUR/m3, excl. VAT)
// VAT is applied here, the way the Home Assistant integration does.
// -----------------------------------------------------------------------------

export const API_BASE = 'https://mijn.easyenergy.com/nl/api/tariff';
export const VAT_RATE = 0.21;
export const HOUR_MS = 3_600_000;
const TIME_ZONE = 'Europe/Amsterdam';
const FETCH_TIMEOUT_MS = 10_000;

export const ENERGY = { ELECTRICITY: 'electricity', GAS: 'gas' };
const ENDPOINTS = { electricity: 'getapxtariffs', gas: 'getlebatariffs' };

// Date formatters hold native memory the GC does not see: build them once
// and reuse them, instead of at every call.
const ZONE_PARTS_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});
const CLOCK_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Offset (ms) of the Amsterdam clock from UTC at a given instant.
function zoneOffsetMs(instant) {
  const parts = Object.fromEntries(
    ZONE_PARTS_FORMAT.formatToParts(new Date(instant)).map((p) => [p.type, Number(p.value)]),
  );
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Midnight (Amsterdam) of the day holding `instant`, plus `days`, as epoch ms. */
export function dayStart(instant, days = 0) {
  const offset = zoneOffsetMs(instant);
  const local = new Date(instant + offset);
  const guess = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days);
  // Re-read the offset at the guess: a DST change may fall between the two.
  return guess - zoneOffsetMs(guess - offset);
}

/** `YYYY-MM-DD` of the Amsterdam day holding `instant`. */
export function dayLabel(instant) {
  return new Date(instant + zoneOffsetMs(instant)).toISOString().slice(0, 10);
}

/**
 * Fetch the hourly tariffs from `from` to `to` (epoch ms).
 * Resolves `[{ start, usage, ret }]` sorted by start, prices incl. VAT when asked.
 */
export async function fetchTariffs(energy, { from, to, includeVat }) {
  const url = new URL(`${API_BASE}/${ENDPOINTS[energy]}`);
  url.searchParams.set('startTimestamp', new Date(from).toISOString());
  url.searchParams.set('endTimestamp', new Date(to).toISOString());
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`easyEnergy answered HTTP ${response.status}`);
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error('easyEnergy answered an unexpected payload');
  }
  const factor = includeVat ? 1 + VAT_RATE : 1;
  const round = (value) => (Number.isFinite(value) ? Math.round(value * factor * 1e5) / 1e5 : null);
  return rows
    .map((row) => ({
      start: Date.parse(row.Timestamp),
      usage: round(row.TariffUsage),
      ret: round(row.TariffReturn),
    }))
    .filter((slot) => Number.isFinite(slot.start) && slot.usage !== null)
    .sort((a, b) => a.start - b.start);
}

// One cache per energy: { key, fetchedAt, slots }. Both devices, the widget and
// the scene action read it, so one refresh interval means one request.
const cache = new Map();

export function resetCache() {
  cache.clear();
}

/**
 * Tariffs of yesterday evening to the end of tomorrow, cached for
 * `config.refresh_interval` seconds (refetched early when the cache does not
 * cover the current hour). `force` skips the cache.
 */
export async function getTariffs(energy, config, { now = Date.now(), force = false } = {}) {
  const includeVat = config.include_vat === 'yes';
  const key = `${includeVat}`;
  const cached = cache.get(energy);
  const covers = cached?.slots.some((s) => s.start <= now && now < s.start + HOUR_MS);
  const fresh = cached && now - cached.fetchedAt < config.refresh_interval * 1000;
  if (!force && cached?.key === key && covers && fresh) {
    return cached.slots;
  }
  const slots = await fetchTariffs(energy, {
    from: dayStart(now),
    to: dayStart(now, 2) - 1000,
    includeVat,
  });
  cache.set(energy, { key, fetchedAt: now, slots });
  return slots;
}

/** The slot holding `instant`, or undefined. */
export function slotAt(slots, instant) {
  return slots.find((s) => s.start <= instant && instant < s.start + HOUR_MS);
}

/** Slots of the Amsterdam day `days` away from the one holding `now`. */
export function slotsOfDay(slots, now, days = 0) {
  const from = dayStart(now, days);
  const to = dayStart(now, days + 1);
  return slots.filter((s) => s.start >= from && s.start < to);
}

/** min / max / average of `field` over the slots, null when there are none. */
export function stats(slots, field = 'usage') {
  const values = slots.map((s) => s[field]).filter((v) => v !== null);
  if (values.length === 0) {
    return null;
  }
  const sum = values.reduce((a, b) => a + b, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    min,
    max,
    average: Math.round((sum / values.length) * 1e5) / 1e5,
    cheapest: slots.find((s) => s[field] === min),
    priciest: slots.find((s) => s[field] === max),
  };
}

export const LEVELS = { LOW: 'low', NORMAL: 'normal', HIGH: 'high' };
const LEVEL_MARGIN = 0.1;

/** Compare a price to the day average: low below -10 %, high above +10 %. */
export function levelOf(price, average) {
  const gap = Math.abs(average) * LEVEL_MARGIN;
  if (price < average - gap) return LEVELS.LOW;
  if (price > average + gap) return LEVELS.HIGH;
  return LEVELS.NORMAL;
}

/** Everything the devices, the widget and the actions need, from the slots. */
export function summarize(slots, now = Date.now()) {
  const current = slotAt(slots, now);
  const next = slotAt(slots, now + HOUR_MS);
  const today = stats(slotsOfDay(slots, now, 0));
  const tomorrowSlots = slotsOfDay(slots, now, 1);
  return {
    current,
    next,
    today,
    tomorrow: tomorrowSlots.length > 0 ? stats(tomorrowSlots) : null,
    tomorrowDate: dayLabel(now + 24 * HOUR_MS),
    level: current && today ? levelOf(current.usage, today.average) : null,
  };
}

/** Local `HH:MM` (Amsterdam) of an instant. */
export function clock(instant) {
  return CLOCK_FORMAT.format(new Date(instant));
}
