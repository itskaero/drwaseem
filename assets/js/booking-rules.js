// Booking validation shared by the booking form and the Worker.
import { PROBLEM_SLUGS, PROBLEM_TITLES } from './problems.js';

export const CLINIC_WA = '923163368734';

const DIGITS = /[\u06F0-\u06F9\u0660-\u0669]/g;
const foldDigits = (s) => s.replace(DIGITS, (c) => String((c.charCodeAt(0) & 0xf)));

export function normalizePhone(input) {
  if (typeof input !== 'string') return null;
  let s = foldDigits(input).replace(/[\s\-().]/g, '');
  if (s.startsWith('+92')) s = '0' + s.slice(3);
  else if (s.startsWith('0092')) s = '0' + s.slice(4);
  else if (s.startsWith('92')) s = '0' + s.slice(2);
  return /^03\d{9}$/.test(s) ? s : null;
}

const clean = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

export function validateBooking(input, allowedDates) {
  if (!input || typeof input !== 'object' || clean(input.website)) return { ok: false, error: 'spam' };
  if (!allowedDates.includes(input.date)) return { ok: false, error: 'date' };
  const name = clean(input.name);
  if (name.length < 2 || name.length > 60) return { ok: false, error: 'name' };
  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false, error: 'phone' };
  if (!PROBLEM_SLUGS.includes(input.problem)) return { ok: false, error: 'problem' };
  return {
    ok: true,
    value: {
      date: input.date,
      name,
      phone,
      forWhom: clean(input.forWhom).slice(0, 60),
      problem: input.problem,
      lang: input.lang === 'en' ? 'en' : 'ur',
    },
  };
}

const WEEKDAY = { 6: { ur: 'ہفتہ', en: 'Saturday' }, 0: { ur: 'اتوار', en: 'Sunday' } };

export function dayLabel(date, lang) {
  const d = new Date(`${date}T00:00:00Z`);
  const w = WEEKDAY[d.getUTCDay()]?.[lang] ?? '';
  const [y, m, day] = date.split('-');
  return `${w} ${Number(day)}/${Number(m)}/${y}`.trim();
}

export function whatsappText(value, lang) {
  const p = PROBLEM_TITLES[value.problem]?.[lang] ?? value.problem;
  const who = value.forWhom ? (lang === 'en' ? `\nFor: ${value.forWhom}` : `\nکس کے لیے: ${value.forWhom}`) : '';
  return lang === 'en'
    ? `Assalam o Alaikum, I would like an appointment.\nName: ${value.name}${who}\nDay: ${dayLabel(value.date, 'en')}\nProblem: ${p}\nPhone: ${value.phone}`
    : `السلام علیکم، ڈاکٹر صاحب سے وقت چاہیے۔\nنام: ${value.name}${who}\nدن: ${dayLabel(value.date, 'ur')}\nمسئلہ: ${p}\nفون: ${value.phone}`;
}
