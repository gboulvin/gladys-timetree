// -----------------------------------------------------------------------------
// Consistency checks between `gladys-assistant-integration.json` and the code.
// The manifest is validated by the store indexer, but nothing there can know
// which handlers the code actually registers — these tests keep both in sync.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_CONFIG } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

const CATEGORIES_MIN_GLADYS_VERSION = [4, 86, 0];

function minGladysVersion() {
  const match = manifest.gladys_version.match(/>=\s*(\d+)\.(\d+)\.(\d+)/);
  assert.ok(match, 'gladys_version must declare a minimum version');
  return match.slice(1).map(Number);
}

function isAtLeast(version, required) {
  for (let i = 0; i < required.length; i += 1) {
    if (version[i] !== required[i]) return version[i] > required[i];
  }
  return true;
}

test('the integration is a calendar provider with no device-only entries', () => {
  assert.equal(manifest.type, 'calendar');
  assert.deepEqual(manifest.transports, ['cloud']);
  for (const field of ['scene_triggers', 'scene_actions', 'widgets', 'actions']) {
    assert.equal(manifest[field], undefined, `${field} is not available for calendar integrations`);
  }
});

test('the account schema asks for an e-mail and a secret password', () => {
  const byKey = Object.fromEntries(manifest.account_schema.map((f) => [f.key, f]));
  assert.equal(byKey.email.type, 'string');
  assert.equal(byKey.password.type, 'secret');
});

test('declaring catalog categories requires Gladys >= 4.86.0', () => {
  assert.ok(manifest.categories.length >= 1 && manifest.categories.length <= 3);
  assert.ok(isAtLeast(minGladysVersion(), CATEGORIES_MIN_GLADYS_VERSION));
});

test('config_schema defaults stay consistent with DEFAULT_CONFIG', () => {
  for (const field of manifest.config_schema) {
    assert.equal(DEFAULT_CONFIG[field.key], field.default);
  }
});

test('every user-facing text exists in en, fr, de and es', () => {
  const fields = [...manifest.config_schema, ...manifest.account_schema];
  const texts = [
    manifest.description,
    ...fields.flatMap((f) => [f.label, f.description, f.placeholder]),
  ].filter(Boolean);
  for (const text of texts) {
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(text[lang], `missing "${lang}" in ${JSON.stringify(text)}`);
    }
  }
});

test('the manifest version is the package version, and the image is tagged with it', () => {
  assert.equal(manifest.version, pkg.version);
  assert.ok(manifest.docker_image.endsWith(`:${manifest.version}`));
});

test('the catalog description holds 10 to 100 characters per language', () => {
  for (const lang of ['en', 'fr', 'de', 'es']) {
    const text = manifest.description[lang];
    assert.ok(
      text && text.length >= 10 && text.length <= 100,
      `description.${lang}: ${text?.length}`,
    );
  }
});
