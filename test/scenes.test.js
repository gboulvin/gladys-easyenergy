import { test, afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { resetCache } from '../src/easyenergy.js';
import { normalizeConfig } from '../src/config.js';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { fakeRows } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ include_vat: 'no' });
const realFetch = globalThis.fetch;

beforeEach(() => {
  resetCache();
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => fakeRows(Date.now()),
  });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('refresh_prices returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.refresh_prices(gladys, {
    fields: { energy: 'electricity' },
    config,
  });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_prices').outputs);
  assert.deepEqual(Object.keys(out).sort(), [...declared].sort());
  assert.equal(typeof out.price, 'number');
  assert.ok(['low', 'normal', 'high'].includes(out.level));
});

test('refresh_prices works for gas and always requests fresh data', async () => {
  const gladys = createFakeGladys();
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => fakeRows(Date.now()) };
  };
  await SCENE_ACTIONS.refresh_prices(gladys, { fields: { energy: 'gas' }, config });
  await SCENE_ACTIONS.refresh_prices(gladys, { fields: { energy: 'gas' }, config });
  assert.equal(calls, 2);
});

test('cheapest_hour returns the cheapest hour of today and of tomorrow', async () => {
  const gladys = createFakeGladys();
  const today = await SCENE_ACTIONS.cheapest_hour(gladys, { fields: { day: 'today' }, config });
  assert.equal(today.hour, '00:00');
  assert.equal(today.price, 0.1);
  const tomorrow = await SCENE_ACTIONS.cheapest_hour(gladys, {
    fields: { day: 'tomorrow' },
    config,
  });
  assert.equal(tomorrow.hour, '00:00');
});

test('cheapest_hour fails when the day is not published', async () => {
  const gladys = createFakeGladys();
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => fakeRows(Date.now()).slice(0, 24),
  });
  await assert.rejects(
    SCENE_ACTIONS.cheapest_hour(gladys, { fields: { day: 'tomorrow' }, config }),
    /not published/,
  );
});

test('the fake Gladys routes the scene actions and the config button', async () => {
  const gladys = createFakeGladys();
  gladys.onSceneAction('cheapest_hour', (fields) =>
    SCENE_ACTIONS.cheapest_hour(gladys, { fields, config }),
  );
  const ack = await gladys.fake.sceneAction('cheapest_hour', { day: 'today' });
  assert.equal(ack.success, true);
  assert.equal(ack.data.outputs.hour, '00:00');

  gladys.onAction('test_connection', () => ACTIONS.test_connection(gladys, { config }));
  const test = await gladys.fake.action('test_connection');
  assert.equal(test.success, true);
});

test('the triggers fire with declared keys only', () => {
  for (const key of SCENE_TRIGGER_KEYS) {
    assert.ok(manifest.scene_triggers.some((t) => t.key === key));
  }
});
