import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps the user values', () => {
  const config = normalizeConfig({ include_vat: 'no', refresh_interval: '600' });
  assert.equal(config.include_vat, 'no');
  assert.equal(config.refresh_interval, 600);
});

test('normalizeConfig enforces the 5 minutes minimum and ignores junk', () => {
  assert.equal(normalizeConfig({ refresh_interval: 10 }).refresh_interval, 300);
  assert.equal(normalizeConfig({ refresh_interval: 'abc' }).refresh_interval, 900);
  assert.equal(normalizeConfig({ include_vat: 'maybe' }).include_vat, 'yes');
});
