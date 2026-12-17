// Clinic-day maths, shared by the browser and the booking Worker.
// All dates follow Asia/Karachi (UTC+5, no daylight saving), never the device clock's zone.

export const CLINIC_HOURS = {
  6: { open: '15:00', close: '22:00' }, // Saturday
  0: { open: '09:00', close: '17:00' }, // Sunday
};

const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function karachiParts(now) {
  const d = new Date(now.getTime() + PKT_OFFSET_MS);
  return {
    date: d.toISOString().slice(0, 10),
    weekday: d.getUTCDay(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

export function upcomingClinicDays(now, settings) {
  const count = settings?.bookingDaysAhead ?? 4;
  const closed = settings?.closed ?? [];
  const today = karachiParts(now);
  const days = [];
  let cursor = new Date(`${today.date}T00:00:00Z`);
  while (days.length < count) {
    const date = cursor.toISOString().slice(0, 10);
    const weekday = cursor.getUTCDay();
    const hours = CLINIC_HOURS[weekday];
    const isPastToday = date === today.date && hours && today.minutes >= toMinutes(hours.close);
    if (hours && !isPastToday) {
      const c = closed.find((x) => x.date === date);
      days.push({ date, weekday, open: hours.open, close: hours.close, closed: c ? { ur: c.ur, en: c.en } : null });
    }
    cursor = new Date(cursor.getTime() + DAY_MS);
  }
  return days;
}

export function bookableDates(now, settings) {
  return upcomingClinicDays(now, settings).filter((d) => !d.closed).map((d) => d.date);
}

export function nextClinic(now, settings) {
  // Look a little further than the booking window so a run of closed days still finds the next open one.
  const look = { ...settings, bookingDaysAhead: Math.max(settings?.bookingDaysAhead ?? 4, 12) };
  const day = upcomingClinicDays(now, look).find((d) => !d.closed);
  if (!day) return null;
  const t = karachiParts(now);
  const isToday = day.date === t.date;
  const isOpenNow = isToday && t.minutes >= toMinutes(day.open) && t.minutes < toMinutes(day.close);
  return { date: day.date, weekday: day.weekday, open: day.open, close: day.close, isToday, isOpenNow };
}
