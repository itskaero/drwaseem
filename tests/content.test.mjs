import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PROBLEM_SLUGS } from '../assets/js/problems.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const chapters = readdirSync(new URL('../content/chapters/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => read(`content/chapters/${f}`));
const settings = read('data/settings.json');
const clinic = read('content/clinic.json');
const emergency = read('content/emergency.json');

function assertBi(x, where = '') {
  assert.ok(x && typeof x.ur === 'string' && x.ur.trim() && typeof x.en === 'string' && x.en.trim(), `bilingual text missing at ${where}`);
  assert.match(x.ur, /[\u0600-\u06FF]/, `ur is not Urdu at ${where}`);
}

test('there are chapters', () => assert.ok(chapters.length >= 6));

test('each chapter matches schema', () => {
  for (const c of chapters) {
    const at = c.slug;
    assert.ok(PROBLEM_SLUGS.includes(c.slug) && c.slug !== 'general', at);
    assert.equal(c.art, c.slug, at);
    for (const k of ['title', 'tagline', 'clinic']) assertBi(c[k], `${at}.${k}`);
    if (c.signsTitle) assertBi(c.signsTitle, `${at}.signsTitle`);
    assertBi(c.notice.character, `${at}.notice.character`);
    assertBi(c.notice.text, `${at}.notice.text`);
    assert.ok(c.signs.length >= 4 && c.signs.length <= 6, `${at} signs count`);
    c.signs.forEach((s, i) => { assertBi(s, `${at}.signs[${i}]`); assert.match(s.icon, /^[a-z0-9-]+$/, `${at}.signs[${i}].icon`); });
    assert.ok(c.myth === null || (c.myth.myth && c.myth.fact), `${at}.myth`);
    if (c.myth) { assertBi(c.myth.myth, `${at}.myth.myth`); assertBi(c.myth.fact, `${at}.myth.fact`); }
    assert.ok(['post', 'draft'].includes(c.emergency.source), `${at}.emergency.source`);
    assertBi(c.emergency.intro, `${at}.emergency.intro`);
    assert.ok(c.emergency.items.length >= 2, `${at}.emergency.items`);
    c.emergency.items.forEach((s, i) => assertBi(s, `${at}.emergency.items[${i}]`));
    assert.ok(c.post === null || /^FB_IMG_\d+\.jpg$/.test(c.post), `${at}.post`);
  }
});

test('settings flag defaults match emergency source', () => {
  for (const c of chapters) assert.equal(settings.emergency[c.slug], c.emergency.source === 'post', c.slug);
});

test('slugs and order are unique', () => {
  assert.equal(new Set(chapters.map((c) => c.slug)).size, chapters.length);
  assert.equal(new Set(chapters.map((c) => c.order)).size, chapters.length);
});

test('no English words leak into Urdu signs', () => {
  for (const c of chapters) for (const s of c.signs) assert.doesNotMatch(s.ur, /[A-Za-z]{3,}/, `${c.slug}: ${s.ur}`);
});

test('clinic facts are exact', () => {
  assert.equal(clinic.phone, '+923163368734');
  assert.equal(clinic.phoneDisplay, '0316 3368734');
  assert.equal(clinic.wa, '923163368734');
  assertBi(clinic.address, 'address');
  assert.match(clinic.address.en, /New Market, near Bhatti Chowk, Jampur/);
  assert.deepEqual(clinic.hours.map((h) => h.weekday), [6, 0]);
  assert.equal(clinic.doctors.length, 2);
  assert.match(JSON.stringify(clinic.doctors[0]), /Certified in Stroke Management/);
  assert.match(JSON.stringify(clinic.doctors[0]), /Aga Khan University/);
  assert.match(JSON.stringify(clinic.doctors[1]), /FCPS \(Community Medicine\)/);
  assert.equal(clinic.services.length, 5);
  clinic.services.forEach((s, i) => { assertBi(s.title, `services[${i}]`); assertBi(s.text, `services[${i}].text`); });
  assert.ok(clinic.faq.length >= 4);
  clinic.faq.forEach((q, i) => { assertBi(q.q, `faq[${i}].q`); assertBi(q.a, `faq[${i}].a`); });
  assert.ok(!JSON.stringify(clinic.faq).includes('تصدیق کے بعد پکا'));
  assert.ok(JSON.stringify(clinic.faq).includes('تصدیق کا انتظار ضروری نہیں'));
  assertBi(clinic.disclaimer, 'disclaimer');
});

test('emergency sheet has stroke, seizure, breathing', () => {
  for (const k of ['stroke', 'seizure', 'breathing']) {
    assertBi(emergency[k].title, `${k}.title`);
    assertBi(emergency[k].intro, `${k}.intro`);
    assert.ok(emergency[k].items.length >= 3, k);
  }
  assert.ok(emergency.seizure.dont.length >= 3);
  assert.match(JSON.stringify(emergency.seizure.dont), /چمچ/);
});

test('exactly 11 chapters in story order', () => {
  const order = ['stroke', 'epilepsy', 'diabetes', 'migraine', 'dementia', 'parkinsons', 'sciatica', 'restless-legs', 'muscle-pain', 'fever', 'cough'];
  assert.deepEqual([...chapters].sort((a, b) => a.order - b.order).map((c) => c.slug), order);
  assert.deepEqual([...chapters].map((c) => c.order).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test('home-care lane is a hidden-by-default draft', () => {
  const h = read('content/home-care.json');
  assert.equal(h.source, 'draft');
  assertBi(h.title, 'home-care.title');
  assert.ok(h.items.length >= 5 && h.items.length <= 7);
  h.items.forEach((x, i) => assertBi(x, `home-care.items[${i}]`));
  assert.equal(settings.showHomeCareLane, false);
});
