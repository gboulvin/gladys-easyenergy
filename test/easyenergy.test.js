import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  HOUR_MS,
  dayStart,
  dayLabel,
  fetchTariffs,
  getTariffs,
  levelOf,
  resetCache,
  stats,
  summarize,
} from '../src/easyenergy.js';
import { normalizeConfig } from '../src/config.js';
import { fakeRows } from './helpers.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  resetCache();
});

const NOW = Date.parse('2026-12-13T10:30:00+01:00');

function mockFetch(rows) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return { ok: true, status: 200, json: async () => rows };
  };
  return calls;
}

test('dayStart and dayLabel follow the Amsterdam clock, DST included', () => {
  assert.equal(dayStart(NOW), Date.parse('2026-12-13T00:00:00+01:00'));
  assert.equal(dayLabel(Date.parse('2026-12-13T23:30:00Z')), '2026-12-14');
  const summerNoon = Date.parse('2026-07-01T12:00:00+02:00');
  assert.equal(dayStart(summerNoon), Date.parse('2026-07-01T00:00:00+02:00'));
  // The day of the spring DST change lasts 23 hours.
  const change = Date.parse('2026-03-29T12:00:00+02:00');
  assert.equal(dayStart(change, 1) - dayStart(change), 23 * HOUR_MS);
});

test('fetchTariffs applies the VAT only when asked', async () => {
  const calls = mockFetch([
    { Timestamp: '2026-12-13T00:00:00+01:00', TariffUsage: 0.1, TariffReturn: 0.09 },
  ]);
  const [withVat] = await fetchTariffs('electricity', {
    from: NOW,
    to: NOW + HOUR_MS,
    includeVat: true,
  });
  const [noVat] = await fetchTariffs('electricity', {
    from: NOW,
    to: NOW + HOUR_MS,
    includeVat: false,
  });
  assert.equal(withVat.usage, 0.121);
  assert.equal(noVat.usage, 0.1);
  assert.match(calls[0], /getapxtariffs\?startTimestamp=/);
});

test('fetchTariffs uses the gas endpoint and rejects HTTP errors', async () => {
  const calls = mockFetch([]);
  await fetchTariffs('gas', { from: NOW, to: NOW + HOUR_MS, includeVat: false });
  assert.match(calls[0], /getlebatariffs/);
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  await assert.rejects(
    fetchTariffs('gas', { from: NOW, to: NOW + HOUR_MS, includeVat: false }),
    /HTTP 503/,
  );
});

test('getTariffs caches for the refresh interval, and force skips the cache', async () => {
  const calls = mockFetch(fakeRows());
  const config = normalizeConfig();
  await getTariffs('electricity', config, { now: NOW });
  await getTariffs('electricity', config, { now: NOW + 60_000 });
  assert.equal(calls.length, 1);
  await getTariffs('electricity', config, { now: NOW + 60_000, force: true });
  assert.equal(calls.length, 2);
  await getTariffs('electricity', config, { now: NOW + 1_000_000 });
  assert.equal(calls.length, 3);
});

test('summarize finds the current and next hour, the day stats and tomorrow', async () => {
  mockFetch(fakeRows());
  const slots = await getTariffs('electricity', normalizeConfig({ include_vat: 'no' }), {
    now: NOW,
  });
  const summary = summarize(slots, NOW);
  assert.equal(summary.current.usage, 0.2);
  assert.equal(summary.next.usage, 0.21);
  assert.equal(summary.today.min, 0.1);
  assert.equal(summary.today.max, 0.33);
  assert.equal(summary.today.cheapest.start, dayStart(NOW));
  assert.ok(summary.tomorrow, 'tomorrow is published');
  assert.equal(summary.tomorrowDate, '2026-12-14');
  assert.equal(summary.level, 'normal');
});

test('stats is null without slots and levelOf compares to the average', () => {
  assert.equal(stats([]), null);
  assert.equal(levelOf(0.05, 0.1), 'low');
  assert.equal(levelOf(0.2, 0.1), 'high');
  assert.equal(levelOf(0.1, 0.1), 'normal');
});
