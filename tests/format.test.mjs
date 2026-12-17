import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, formatDay, nextClinicText } from '../assets/js/format.js';

test('formatTime in Urdu and English', () => {
  assert.equal(formatTime('15:00', 'ur'), 'سہ پہر 3 بجے');
  assert.equal(formatTime('22:00', 'ur'), 'رات 10 بجے');
  assert.equal(formatTime('09:00', 'ur'), 'صبح 9 بجے');
  assert.equal(formatTime('17:00', 'ur'), 'شام 5 بجے');
  assert.equal(formatTime('15:00', 'en'), '3 PM');
  assert.equal(formatTime('09:00', 'en'), '9 AM');
});

test('formatDay in Urdu and English', () => {
  assert.equal(formatDay('2026-12-19', 'ur'), 'ہفتہ 19 دسمبر');
  assert.equal(formatDay('2026-12-20', 'en'), 'Sunday 20 Dec');
});

test('nextClinicText covers open now, later today and another day', () => {
  assert.deepEqual(nextClinicText({ date: '2026-12-19', open: '15:00', close: '22:00', isToday: true, isOpenNow: true }), {
    ur: 'آج کلینک کھلا ہے، رات 10 بجے تک', en: 'Open now, until 10 PM', open: true,
  });
  assert.deepEqual(nextClinicText({ date: '2026-12-19', open: '15:00', close: '22:00', isToday: true, isOpenNow: false }), {
    ur: 'آج کلینک سہ پہر 3 بجے کھلے گا', en: 'Open today from 3 PM', open: false,
  });
  assert.deepEqual(nextClinicText({ date: '2026-12-26', open: '15:00', close: '22:00', isToday: false, isOpenNow: false }), {
    ur: 'اگلا کلینک: ہفتہ 26 دسمبر، سہ پہر 3 بجے', en: 'Next clinic: Saturday 26 Dec, 3 PM', open: false,
  });
  assert.equal(nextClinicText(null), null);
});
