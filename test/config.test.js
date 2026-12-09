import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces strings and enforces the minimum interval', () => {
  assert.equal(normalizeConfig({ sync_interval: '600' }).sync_interval, 600);
  assert.equal(normalizeConfig({ sync_interval: 10 }).sync_interval, 300);
  assert.equal(
    normalizeConfig({ sync_interval: 'abc' }).sync_interval,
    DEFAULT_CONFIG.sync_interval,
  );
});
