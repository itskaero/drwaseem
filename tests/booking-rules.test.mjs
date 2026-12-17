import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEM_SLUGS } from '../assets/js/problems.js';
import { normalizePhone, validateBooking, whatsappText, CLINIC_WA } from '../assets/js/booking-rules.js';

test('problem slugs are the 11 chapters plus general', () => {
  assert.deepEqual(PROBLEM_SLUGS, ['stroke', 'epilepsy', 'diabetes', 'migraine', 'dementia', 'parkinsons', 'sciatica', 'restless-legs', 'muscle-pain', 'fever', 'cough', 'general']);
  assert.equal(CLINIC_WA, '923163368734');
});

test('normalizePhone accepts common forms', () => {
  for (const s of ['03163368734', '0316 3368734', '0316-3368734', '+92 316 3368734', '00923163368734', '923163368734', '۰۳۱۶۳۳۶۸۷۳۴', '٠٣١٦٣٣٦٨٧٣٤', '۰۳۱۶ ۳۳۶۸۷۳۴'])
    assert.equal(normalizePhone(s), '03163368734', s);
});

test('normalizePhone rejects non-mobile', () => {
  for (const s of ['0423456789', '0316336873', 'abc', '', undefined]) assert.equal(normalizePhone(s), null, String(s));
});

const D = ['2026-12-19'];
const ok = { date: '2026-12-19', name: ' علی ', phone: '0316 3368734', problem: 'stroke' };

test('valid booking is normalised', () => {
  assert.deepEqual(validateBooking(ok, D), { ok: true, value: { date: '2026-12-19', name: 'علی', phone: '03163368734', forWhom: '', problem: 'stroke', lang: 'ur' } });
});

test('forWhom is trimmed and capped, lang en kept', () => {
  const r = validateBooking({ ...ok, forWhom: '  ابو  ', lang: 'en' }, D);
  assert.equal(r.value.forWhom, 'ابو');
  assert.equal(r.value.lang, 'en');
  assert.equal(validateBooking({ ...ok, forWhom: 'x'.repeat(80) }, D).value.forWhom.length, 60);
  assert.equal(validateBooking({ ...ok, lang: 'fr' }, D).value.lang, 'ur');
});

test('errors in order', () => {
  assert.equal(validateBooking({ ...ok, website: 'x' }, D).error, 'spam');
  assert.equal(validateBooking({ ...ok, date: '2026-12-20' }, D).error, 'date');
  assert.equal(validateBooking({ ...ok, name: 'a' }, D).error, 'name');
  assert.equal(validateBooking({ ...ok, name: 'x'.repeat(61) }, D).error, 'name');
  assert.equal(validateBooking({ ...ok, phone: '123' }, D).error, 'phone');
  assert.equal(validateBooking({ ...ok, problem: 'cancer' }, D).error, 'problem');
  assert.equal(validateBooking(null, D).error, 'spam');
});

test('whatsappText contains name, date and phone', () => {
  const t = whatsappText(validateBooking(ok, D).value, 'en');
  assert.match(t, /علی/);
  assert.match(t, /19/);
  assert.match(t, /03163368734/);
  assert.match(whatsappText(validateBooking(ok, D).value, 'ur'), /ہفتہ/);
});
