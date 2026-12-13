import { test, afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetCache } from '../src/easyenergy.js';
import { normalizeConfig } from '../src/config.js';
import { fakeRows } from './helpers.js';

const config = normalizeConfig();
const realFetch = globalThis.fetch;
const widget = WIDGETS[PRICES_WIDGET];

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

const getContent = (gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the prices content is rendered exactly as sent', async () => {
  const content = await getContent(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'chart'));
});

test('the live tiles reference features the integration publishes', async () => {
  const gladys = createFakeGladys();
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys)).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the widget still renders when easyEnergy has no price yet', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => [] });
  const content = await getContent(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(!content.components.some((c) => c.type === 'chart'));
});

test('the widget is served and its refresh button works through the fake Gladys', async () => {
  const gladys = createFakeGladys();
  gladys.onWidgetGet(PRICES_WIDGET, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(PRICES_WIDGET, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
  const got = await gladys.fake.widgetGet(PRICES_WIDGET);
  assert.equal(got.success, true);
  const done = await gladys.fake.widgetAction(PRICES_WIDGET, 'refresh', {});
  assert.equal(done.success, true);
  const unknown = await gladys.fake.widgetAction(PRICES_WIDGET, 'nope', {});
  assert.equal(unknown.success, false);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.ok(gladys.fake.wsMessages.length >= 1);
});
