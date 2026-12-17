import { test } from 'node:test';
import assert from 'node:assert/strict';
import { karachiParts, upcomingClinicDays, bookableDates, nextClinic, CLINIC_HOURS } from '../assets/js/schedule.js';

const S = { bookingDaysAhead: 4, closed: [] };

test('clinic hours are Saturday 15-22 and Sunday 09-17', () => {
  assert.deepEqual(CLINIC_HOURS, { 6: { open: '15:00', close: '22:00' }, 0: { open: '09:00', close: '17:00' } });
});

test('karachiParts converts UTC to PKT', () => {
  assert.deepEqual(karachiParts(new Date('2026-12-19T19:30:00Z')), { date: '2026-12-20', weekday: 0, minutes: 30 });
});

test('Saturday afternoon includes today', () => {
  assert.deepEqual(bookableDates(new Date('2026-12-19T10:00:00Z'), S), ['2026-12-19', '2026-12-20', '2026-12-26', '2026-12-27']);
});

test('Saturday after 22:00 PKT drops today', () => {
  assert.equal(bookableDates(new Date('2026-12-19T17:00:00Z'), S)[0], '2026-12-20');
});

test('Sunday 17:00 PKT exactly drops Sunday', () => {
  assert.equal(bookableDates(new Date('2026-12-20T12:00:00Z'), S)[0], '2026-12-26');
});

test('closed day is listed but not bookable, still counted', () => {
  const s = { bookingDaysAhead: 4, closed: [{ date: '2026-12-20', ur: 'چھٹی', en: 'Holiday' }] };
  const days = upcomingClinicDays(new Date('2026-12-16T05:00:00Z'), s);
  assert.equal(days.length, 4);
  assert.deepEqual(days[1].closed, { ur: 'چھٹی', en: 'Holiday' });
  assert.deepEqual(days[0], { date: '2026-12-19', weekday: 6, open: '15:00', close: '22:00', closed: null });
  assert.deepEqual(bookableDates(new Date('2026-12-16T05:00:00Z'), s), ['2026-12-19', '2026-12-26', '2026-12-27']);
});

test('nextClinic during Saturday hours is open now', () => {
  const n = nextClinic(new Date('2026-12-19T12:00:00Z'), S);
  assert.equal(n.isToday, true);
  assert.equal(n.isOpenNow, true);
});

test('nextClinic before opening is today but not open', () => {
  const n = nextClinic(new Date('2026-12-19T05:00:00Z'), S);
  assert.equal(n.date, '2026-12-19');
  assert.equal(n.isOpenNow, false);
});

test('nextClinic skips a closed day', () => {
  const s = { bookingDaysAhead: 4, closed: [{ date: '2026-12-19', ur: 'عید', en: 'Eid' }] };
  assert.equal(nextClinic(new Date('2026-12-16T05:00:00Z'), s).date, '2026-12-20');
});
