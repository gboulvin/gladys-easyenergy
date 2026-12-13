import { HOUR_MS, dayStart } from '../src/easyenergy.js';

export const NOW = Date.parse('2026-12-13T10:30:00+01:00');

// 48 hourly rows from today 00:00 to tomorrow 23:00 (Amsterdam time).
export function fakeRows(now = NOW) {
  const start = dayStart(now);
  return Array.from({ length: 48 }, (_, i) => ({
    Timestamp: new Date(start + i * HOUR_MS).toISOString(),
    TariffUsage: 0.1 + (i % 24) * 0.01,
    TariffReturn: 0.09 + (i % 24) * 0.01,
  }));
}
