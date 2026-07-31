// ALLOY: exact opt-in artifact branding without mutating upstream source assets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  brandManifest,
  brandStaticHtml,
  isAlloyBrandingEnabled,
  productName,
} from './branding.mjs';

const manifest = JSON.parse(
  readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'),
);

test('only trimmed exact one enables Alloy.Meeting', () => {
  for (const raw of [undefined, null, '', '0', 'true', 'yes', '2']) {
    assert.equal(isAlloyBrandingEnabled(raw), false, String(raw));
    assert.equal(productName(raw), 'Vexa', String(raw));
  }
  assert.equal(isAlloyBrandingEnabled(' 1 '), true);
  assert.equal(productName(' 1 '), 'Alloy.Meeting');
});

test('default and invalid manifest builds preserve upstream content in a clone', () => {
  for (const raw of [undefined, '', '0', 'true', '2']) {
    const actual = brandManifest(manifest, raw);
    assert.deepEqual(actual, manifest, String(raw));
    assert.notStrictEqual(actual, manifest);
  }
});

test('opted-in manifest changes visible identity but keeps technical filenames', () => {
  const actual = brandManifest(manifest, '1');
  assert.equal(actual.name, 'Alloy.Meeting — in-tab transcription');
  assert.match(actual.description, /Alloy\.Meeting pipeline/);
  assert.equal(actual.action.default_title, 'Alloy.Meeting in-tab transcription');
  assert.ok(
    actual.web_accessible_resources[0].resources.includes('vexa-pcm-worklet.js'),
  );
  assert.equal(manifest.name, 'Vexa — in-tab transcription');
});

test('static HTML branding preserves upstream output unless explicitly enabled', () => {
  const html = [
    '<img src="assets/vexadark.svg" alt="Vexa">',
    '<span>Vexa</span>',
    '<script src="vexa-pcm-worklet.js"></script>',
  ].join('');

  assert.equal(brandStaticHtml(html), html);
  assert.equal(brandStaticHtml(html, 'true'), html);
  const branded = brandStaticHtml(html, '1');
  assert.match(branded, /alt="Alloy\.Meeting"/);
  assert.match(branded, /<span>Alloy\.Meeting<\/span>/);
  assert.match(branded, /assets\/vexadark\.svg/);
  assert.match(branded, /vexa-pcm-worklet\.js/);
});
