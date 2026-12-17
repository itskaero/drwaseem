import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeJson, decodeJson, readDay, writeDay } from '../../worker/src/github.js';
import { fakeGitHub } from './fake-github.mjs';

const env = { BOOKINGS_REPO: 'o/r', GITHUB_TOKEN: 't' };

test('encode/decode round-trips Urdu', () => {
  const o = [{ name: 'محمد علی', problem: 'stroke' }];
  assert.deepEqual(decodeJson(encodeJson(o)), o);
  assert.deepEqual(decodeJson(encodeJson(o).replace(/(.{20})/g, '$1\n')), o);
});

test('readDay on a missing file is empty', async () => {
  const gh = fakeGitHub();
  assert.deepEqual(await readDay(env, '2026-12-19', gh.fetchFn), { entries: [], sha: null });
});

test('writeDay then readDay returns entries and sha; stale sha is a conflict', async () => {
  const gh = fakeGitHub();
  assert.deepEqual(await writeDay(env, '2026-12-19', [{ n: 1 }], null, gh.fetchFn), { ok: true });
  const r = await readDay(env, '2026-12-19', gh.fetchFn);
  assert.deepEqual(r.entries, [{ n: 1 }]);
  assert.ok(r.sha);
  assert.deepEqual(await writeDay(env, '2026-12-19', [{ n: 2 }], null, gh.fetchFn), { ok: false, conflict: true });
  assert.ok(gh.files.has('bookings/2026-12-19.json'));
});

test('readDay throws on server error', async () => {
  const gh = fakeGitHub();
  gh.failEverything();
  await assert.rejects(readDay(env, '2026-12-19', gh.fetchFn));
});
