import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../../worker/src/index.js';
import { fakeGitHub } from './fake-github.mjs';

const SETTINGS_URL = 'https://drwaseem.online/data/settings.json';
const ORIGIN = 'https://drwaseem.online';
const NOW = new Date('2026-12-19T07:00:00Z'); // Saturday 12:00 PKT

function setup({ settings = { bookingDaysAhead: 4, maxBookingsPerDay: 100, closed: [] }, limitOk = true } = {}) {
  const gh = fakeGitHub();
  const env = {
    BOOKINGS_REPO: 'o/r', GITHUB_TOKEN: 't', DOCTOR_PASSWORD: 'secret-pw', SETTINGS_URL,
    ALLOWED_ORIGINS: 'https://drwaseem.online,http://localhost:8080',
    BOOK_LIMITER: { limit: async () => ({ success: limitOk }) },
  };
  const fetchFn = async (url, init) => (String(url) === SETTINGS_URL ? new Response(JSON.stringify(settings)) : gh.fetchFn(url, init));
  return { gh, env, deps: { fetchFn, now: () => NOW } };
}

const book = (body, origin = ORIGIN) => new Request('https://api.drwaseem.online/book', {
  method: 'POST', headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': '1.2.3.4' }, body: JSON.stringify(body),
});
const valid = { date: '2026-12-19', name: 'علی', phone: '0316 3368734', problem: 'stroke' };

test('GET /health', async () => {
  const { env, deps } = setup();
  const r = await handle(new Request('https://api.drwaseem.online/health'), env, deps);
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'ok');
});

test('OPTIONS preflight from allowed origin', async () => {
  const { env, deps } = setup();
  const r = await handle(new Request('https://api.drwaseem.online/book', { method: 'OPTIONS', headers: { origin: ORIGIN } }), env, deps);
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.match(r.headers.get('access-control-allow-headers'), /authorization/i);
});

test('POST /book happy path with CORS', async () => {
  const { env, deps } = setup();
  const r = await handle(book(valid), env, deps);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, n: 1, date: '2026-12-19', existing: false });
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
});

test('POST /book rejects past and closed dates', async () => {
  const { env, deps } = setup({ settings: { bookingDaysAhead: 4, closed: [{ date: '2026-12-20', ur: 'عید', en: 'Eid' }] } });
  for (const date of ['2026-12-13', '2026-12-20', '2026-12-21']) {
    const r = await handle(book({ ...valid, date }), env, deps);
    assert.equal(r.status, 400, date);
    assert.deepEqual(await r.json(), { ok: false, error: 'date' });
  }
});

test('POST /book bad origin is 403', async () => {
  const { env, deps } = setup();
  assert.equal((await handle(book(valid, 'https://evil.example'), env, deps)).status, 403);
});

test('POST /book rate limited is 429', async () => {
  const { env, deps } = setup({ limitOk: false });
  const r = await handle(book(valid), env, deps);
  assert.equal(r.status, 429);
  assert.deepEqual(await r.json(), { ok: false, error: 'rate' });
});

test('POST /book full day is 409', async () => {
  const { env, deps } = setup({ settings: { bookingDaysAhead: 4, maxBookingsPerDay: 1, closed: [] } });
  await handle(book(valid), env, deps);
  const r = await handle(book({ ...valid, phone: '03000000009' }), env, deps);
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { ok: false, error: 'full' });
});

test('POST /book malformed JSON is 400', async () => {
  const { env, deps } = setup();
  const req = new Request('https://api.drwaseem.online/book', { method: 'POST', headers: { origin: ORIGIN }, body: '{nope' });
  assert.equal((await handle(req, env, deps)).status, 400);
});

test('storage failure is 502', async () => {
  const { gh, env, deps } = setup();
  gh.failEverything();
  const r = await handle(book(valid), env, deps);
  assert.equal(r.status, 502);
  assert.deepEqual(await r.json(), { ok: false, error: 'storage' });
});

test('settings fetch failure falls back to defaults', async () => {
  const { env, deps } = setup();
  const fetchFn = deps.fetchFn;
  deps.fetchFn = async (url, init) => (String(url) === SETTINGS_URL ? new Response('', { status: 500 }) : fetchFn(url, init));
  assert.equal((await handle(book(valid), env, deps)).status, 200);
});

test('GET /list needs the password', async () => {
  const { env, deps } = setup();
  const list = (auth) => new Request('https://api.drwaseem.online/list', { headers: { origin: ORIGIN, ...(auth ? { authorization: auth } : {}) } });
  assert.equal((await handle(list(), env, deps)).status, 401);
  assert.equal((await handle(list('Bearer wrong'), env, deps)).status, 401);
  await handle(book({ ...valid, phone: '03000000002' }), env, deps);
  await handle(book({ ...valid, phone: '03000000001', name: 'دوسرا' }), env, deps);
  const r = await handle(list('Bearer secret-pw'), env, deps);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.deepEqual(body.days.map((d) => d.date), ['2026-12-19', '2026-12-20', '2026-12-26', '2026-12-27']);
  assert.deepEqual(body.days[0].entries.map((e) => e.n), [1, 2]);
  assert.equal(body.days[0].entries[1].name, 'دوسرا');
  assert.deepEqual(body.days[1].entries, []);
});

test('GET /list is rate limited before the password check', async () => {
  const { env, deps } = setup({ limitOk: false });
  const keys = [];
  env.BOOK_LIMITER = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
  const req = new Request('https://api.drwaseem.online/list', { headers: { origin: ORIGIN, authorization: 'Bearer secret-pw', 'cf-connecting-ip': '1.2.3.4' } });
  const r = await handle(req, env, deps);
  assert.equal(r.status, 429);
  assert.deepEqual(keys, ['list:1.2.3.4']);
});
