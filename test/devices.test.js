import { test, afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  electricity,
  resetSeen,
  PRICE_LEVEL_TRIGGER,
  TOMORROW_PRICES_TRIGGER,
} from '../src/devices/electricity.js';
import { gas } from '../src/devices/gas.js';
import { resetCache, HOUR_MS, dayStart } from '../src/easyenergy.js';
import { normalizeConfig } from '../src/config.js';
import { fakeRows } from './helpers.js';

const realFetch = globalThis.fetch;
const config = normalizeConfig({ include_vat: 'no' });

beforeEach(() => {
  resetCache();
  resetSeen();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const answerWith = (rows) => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => rows });
};

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the devices are polled every minute and routed by external_id', () => {
  const gladys = createFakeGladys();
  for (const bp of DEVICE_BLUEPRINTS) {
    const device = bp.buildDevice(gladys, config);
    assert.equal(device.should_poll, true);
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(findBlueprintByDevice(gladys, device), bp);
  }
});

test('the electricity poll publishes the prices of the current hour', async () => {
  const gladys = createFakeGladys();
  answerWith(fakeRows(Date.now()));
  await electricity.onPoll(gladys, config);
  const id = (key) => `${electricity.deviceExternalId(gladys)}:${key}`;
  const states = gladys.fake.states;
  assert.ok(states.length >= 5, 'current, next, average, min, max, return are published');
  assert.equal(typeof gladys.fake.lastState(id('usage-current')), 'number');
  assert.equal(gladys.fake.lastState(id('usage-min')), 0.1);
});

test('the gas poll publishes the current gas price', async () => {
  const gladys = createFakeGladys();
  answerWith(
    fakeRows(Date.now()).map(({ Timestamp, TariffUsage }) => ({ Timestamp, TariffUsage })),
  );
  await gas.onPoll(gladys, config);
  assert.equal(
    typeof gladys.fake.lastState(`${gas.deviceExternalId(gladys)}:usage-current`),
    'number',
  );
});

test('a poll with no price for the current hour publishes nothing and does not throw', async () => {
  const gladys = createFakeGladys();
  answerWith([]);
  await electricity.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('triggers fire on a change only, never on the first poll', async () => {
  const gladys = createFakeGladys();
  const now = Date.now();
  // A flat curve: every hour is "normal" whatever the time the test runs.
  const rows = fakeRows(now).map((row) => ({ ...row, TariffUsage: 0.2 }));
  // First poll: tomorrow already published, level known: nothing fires.
  answerWith(rows);
  await electricity.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);

  // Same data: still nothing.
  resetCache();
  await electricity.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);

  // The current hour becomes very expensive: the level changes.
  resetCache();
  const hourStart = Math.floor((now - dayStart(now)) / HOUR_MS);
  answerWith(rows.map((row, i) => (i === hourStart ? { ...row, TariffUsage: 5 } : row)));
  await electricity.onPoll(gladys, config);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, PRICE_LEVEL_TRIGGER);
  assert.equal(event.data.level, 'high');
  assert.equal(event.data.price, 5);
});

test('tomorrow_prices_available fires once when the prices appear', async () => {
  const gladys = createFakeGladys();
  const now = Date.now();
  const rows = fakeRows(now);
  answerWith(rows.slice(0, 24));
  await electricity.onPoll(gladys, config);
  resetCache();
  answerWith(rows);
  await electricity.onPoll(gladys, config);
  resetCache();
  await electricity.onPoll(gladys, config);
  const fired = gladys.fake.sceneEvents.filter((e) => e.key === TOMORROW_PRICES_TRIGGER);
  assert.equal(fired.length, 1);
  assert.match(fired[0].data.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(fired[0].data.min_price, 0.1);
});
