// Human wording for clinic times and days, in Urdu and English.
const NB = '\u00A0'; // keeps "سہ پہر 3 بجے" and "19 دسمبر" on one line
const UR_DAYS = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const UR_MONTHS = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function urPeriod(h) {
  if (h >= 5 && h < 12) return 'صبح';
  if (h >= 12 && h < 15) return 'دوپہر';
  if (h >= 15 && h < 17) return `سہ${NB}پہر`;
  if (h >= 17 && h < 19) return 'شام';
  return 'رات';
}

/** '15:00' → 'سہ پہر 3 بجے' / '3 PM' */
export function formatTime(hhmm, lang) {
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 || 12;
  const clock = m ? `${h12}:${String(m).padStart(2, '0')}` : `${h12}`;
  return lang === 'en' ? `${clock}${NB}${h < 12 ? 'AM' : 'PM'}` : `${urPeriod(h)}${NB}${clock}${NB}بجے`;
}

/** '2026-12-19' → 'ہفتہ 19 دسمبر' / 'Saturday 19 Dec' */
export function formatDay(date, lang) {
  const d = new Date(`${date}T00:00:00Z`);
  const [days, months] = lang === 'en' ? [EN_DAYS, EN_MONTHS] : [UR_DAYS, UR_MONTHS];
  return `${days[d.getUTCDay()]}${NB}${d.getUTCDate()}${NB}${months[d.getUTCMonth()]}`;
}

/** Text for the "next clinic" line from schedule.nextClinic(); null stays null. */
export function nextClinicText(n) {
  if (!n) return null;
  if (n.isOpenNow) return { ur: `آج کلینک کھلا ہے، ${formatTime(n.close, 'ur')} تک`, en: `Open now, until ${formatTime(n.close, 'en')}`, open: true };
  if (n.isToday) return { ur: `آج کلینک ${formatTime(n.open, 'ur')} کھلے گا`, en: `Open today from ${formatTime(n.open, 'en')}`, open: false };
  return {
    ur: `اگلا کلینک: ${formatDay(n.date, 'ur')}، ${formatTime(n.open, 'ur')}`,
    en: `Next clinic: ${formatDay(n.date, 'en')}, ${formatTime(n.open, 'en')}`,
    open: false,
  };
}
