import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, formatDay, nextClinicText } from '../assets/js/format.js';

const NB = '\u00A0'; // time phrases never break across lines ("سہ پہر" / "10 بجے" stay together)
test('formatTime in Urdu and English', () => {
  assert.equal(formatTime('15:00', 'ur'), 'سہ' + NB + 'پہر' + NB + '3' + NB + 'بجے');
  assert.equal(formatTime('22:00', 'ur'), 'رات' + NB + '10' + NB + 'بجے');
  assert.equal(formatTime('09:00', 'ur'), 'صبح' + NB + '9' + NB + 'بجے');
  assert.equal(formatTime('17:00', 'ur'), 'شام' + NB + '5' + NB + 'بجے');
  assert.equal(formatTime('15:00', 'en'), `3${NB}PM`);
  assert.equal(formatTime('09:00', 'en'), `9${NB}AM`);
});

test('formatDay in Urdu and English', () => {
  assert.equal(formatDay('2026-12-19', 'ur'), `ہفتہ${NB}19${NB}دسمبر`);
  assert.equal(formatDay('2026-12-20', 'en'), `Sunday${NB}20${NB}Dec`);
});

test('nextClinicText covers open now, later today and another day', () => {
  assert.deepEqual(nextClinicText({ date: '2026-12-19', open: '15:00', close: '22:00', isToday: true, isOpenNow: true }), {
    ur: `آج کلینک کھلا ہے، رات${NB}10${NB}بجے تک`, en: `Open now, until 10${NB}PM`, open: true,
  });
  assert.deepEqual(nextClinicText({ date: '2026-12-19', open: '15:00', close: '22:00', isToday: true, isOpenNow: false }), {
    ur: `آج کلینک سہ${NB}پہر${NB}3${NB}بجے کھلے گا`, en: `Open today from 3${NB}PM`, open: false,
  });
  assert.deepEqual(nextClinicText({ date: '2026-12-26', open: '15:00', close: '22:00', isToday: false, isOpenNow: false }), {
    ur: `اگلا کلینک: ہفتہ${NB}26${NB}دسمبر، سہ${NB}پہر${NB}3${NB}بجے`, en: `Next clinic: Saturday${NB}26${NB}Dec, 3${NB}PM`, open: false,
  });
  assert.equal(nextClinicText(null), null);
});
