import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEmergencyVisible, loadSettings, applySettings, SETTINGS_URL } from '../assets/js/settings.js';

test('settings url', () => assert.equal(SETTINGS_URL, '/data/settings.json'));

test('null settings: post shows, draft hides', () => {
  assert.equal(isEmergencyVisible(null, 'stroke', 'post'), true);
  assert.equal(isEmergencyVisible(null, 'fever', 'draft'), false);
});

test('missing flag falls back to source', () => {
  const s = { emergency: {} };
  assert.equal(isEmergencyVisible(s, 'cough', 'post'), true);
  assert.equal(isEmergencyVisible(s, 'fever', 'draft'), false);
  assert.equal(isEmergencyVisible({}, 'cough', 'post'), true);
});

test('explicit flags win', () => {
  const s = { emergency: { stroke: false, fever: true } };
  assert.equal(isEmergencyVisible(s, 'stroke', 'post'), false);
  assert.equal(isEmergencyVisible(s, 'fever', 'draft'), true);
});

test('loadSettings returns null on network error, 404 and bad JSON', async () => {
  assert.equal(await loadSettings(async () => { throw new Error('x'); }), null);
  assert.equal(await loadSettings(async () => new Response('', { status: 404 })), null);
  assert.equal(await loadSettings(async () => new Response('{nope', { status: 200 })), null);
});

test('loadSettings returns parsed JSON and asks for no-cache', async () => {
  let seen;
  const s = await loadSettings(async (url, init) => { seen = [url, init]; return new Response('{"showQueueNumber":true}'); });
  assert.deepEqual(s, { showQueueNumber: true });
  assert.equal(seen[0], '/data/settings.json');
  assert.equal(seen[1].cache, 'no-cache');
});

const fakeRoot = (els) => ({
  querySelectorAll: (sel) => ({
    '[data-emergency][data-source]': els.e,
    '[data-homecare]': els.h,
    '[data-queue="on"]': els.on,
    '[data-queue="off"]': els.off,
  })[sel] ?? [],
});

test('applySettings toggles hidden', () => {
  const els = {
    e: [{ dataset: { emergency: 'fever', source: 'draft' }, hidden: true }, { dataset: { emergency: 'stroke', source: 'post' }, hidden: true }],
    h: [{ dataset: { homecare: '' }, hidden: true }],
    on: [{ dataset: { queue: 'on' }, hidden: true }],
    off: [{ dataset: { queue: 'off' }, hidden: true }],
  };
  applySettings(fakeRoot(els), { emergency: { fever: true }, showQueueNumber: false });
  assert.equal(els.e[0].hidden, false);
  assert.equal(els.e[1].hidden, false);
  assert.equal(els.h[0].hidden, true);
  assert.equal(els.on[0].hidden, true);
  assert.equal(els.off[0].hidden, false);
  applySettings(fakeRoot(els), { showQueueNumber: true, showHomeCareLane: true });
  assert.equal(els.on[0].hidden, false);
  assert.equal(els.off[0].hidden, true);
  assert.equal(els.h[0].hidden, false);
  assert.equal(els.e[0].hidden, true);
});

test('loadSettings gives up on a stalled connection', { timeout: 2000 }, async () => {
  const hang = (url, init) => new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
  const t = Date.now();
  assert.equal(await loadSettings(hang, 50), null);
  assert.ok(Date.now() - t < 1000);
});
