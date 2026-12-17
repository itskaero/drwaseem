import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBooking, FullError } from '../../worker/src/book.js';
import { fakeGitHub } from './fake-github.mjs';

const env = { BOOKINGS_REPO: 'o/r', GITHUB_TOKEN: 't' };
const v = (phone) => ({ date: '2026-12-19', name: 'علی', phone, forWhom: '', problem: 'stroke', lang: 'ur' });
const opts = (gh, maxPerDay = 100) => ({ fetchFn: gh.fetchFn, now: new Date('2026-12-18T10:00:00Z'), maxPerDay });

test('numbers increase per day and entries are stored', async () => {
  const gh = fakeGitHub();
  assert.equal((await addBooking(env, v('03000000001'), opts(gh))).n, 1);
  assert.equal((await addBooking(env, v('03000000002'), opts(gh))).n, 2);
  const stored = JSON.parse(gh.files.get('bookings/2026-12-19.json'));
  assert.deepEqual(stored[0], { n: 1, name: 'علی', phone: '03000000001', forWhom: '', problem: 'stroke', lang: 'ur', createdAt: '2026-12-18T10:00:00.000Z' });
});

test('same phone same day returns same number', async () => {
  const gh = fakeGitHub();
  await addBooking(env, v('03000000001'), opts(gh));
  assert.deepEqual(await addBooking(env, v('03000000001'), opts(gh)), { n: 1, date: '2026-12-19', existing: true });
  assert.equal(JSON.parse(gh.files.get('bookings/2026-12-19.json')).length, 1);
});

test('conflict is retried and numbers stay distinct', async () => {
  const gh = fakeGitHub();
  gh.failNextPutWithConflict();
  const [a, b] = await Promise.all([addBooking(env, v('03000000001'), opts(gh)), addBooking(env, v('03000000002'), opts(gh))]);
  assert.deepEqual([a.n, b.n].sort(), [1, 2]);
  assert.equal(JSON.parse(gh.files.get('bookings/2026-12-19.json')).length, 2);
});

test('full day throws FullError', async () => {
  const gh = fakeGitHub();
  await addBooking(env, v('03000000001'), opts(gh, 1));
  await assert.rejects(addBooking(env, v('03000000002'), opts(gh, 1)), FullError);
});
