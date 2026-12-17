import { test } from 'node:test';
import assert from 'node:assert/strict';
import { submitBooking, waLink, EMERGENCY_PROBLEMS } from '../assets/js/booking.js';

const value = { date: '2026-12-19', name: 'احمد علی', phone: '03163368734', forWhom: '', problem: 'migraine', lang: 'ur' };
const reply = (status, body) => async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('stroke and epilepsy interrupt the booking', () => {
  assert.deepEqual(EMERGENCY_PROBLEMS, ['stroke', 'epilepsy']);
});

test('network failure falls back to WhatsApp and call', async () => {
  const r = await submitBooking(value, async () => { throw new TypeError('offline'); });
  assert.equal(r.ok, false);
  assert.equal(r.fallback, true);
});

test('a 5xx falls back', async () => {
  const r = await submitBooking(value, reply(502, { ok: false, error: 'storage' }));
  assert.deepEqual(r, { ok: false, error: 'storage', fallback: true });
});

test('a full day is not a fallback', async () => {
  const r = await submitBooking(value, reply(409, { ok: false, error: 'full' }));
  assert.deepEqual(r, { ok: false, error: 'full', fallback: false });
});

test('success returns the queue number', async () => {
  let sent;
  const r = await submitBooking(value, async (url, init) => { sent = { url, init }; return reply(200, { ok: true, n: 7, date: '2026-12-19', existing: false })(); });
  assert.deepEqual(r, { ok: true, n: 7, date: '2026-12-19', existing: false });
  assert.match(sent.url, /\/book$/);
  assert.equal(sent.init.method, 'POST');
  assert.deepEqual(JSON.parse(sent.init.body), value);
});

test('waLink opens the clinic chat with the booking text, Urdu encoded', () => {
  const link = waLink(value, 'ur');
  assert.ok(link.startsWith('https://wa.me/923163368734?text='));
  const text = decodeURIComponent(link.split('?text=')[1]);
  assert.match(text, /احمد علی/);
  assert.match(text, /03163368734/);
  assert.doesNotMatch(link.split('?text=')[1], /[\u0600-\u06FF ]/);
});
