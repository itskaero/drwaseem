import { readDay, writeDay } from './github.js';

export class FullError extends Error {}

const ATTEMPTS = 4; // first try + 3 retries on a sha conflict

export async function addBooking(env, value, { fetchFn, now, maxPerDay }) {
  for (let i = 0; i < ATTEMPTS; i++) {
    const { entries, sha } = await readDay(env, value.date, fetchFn);
    const mine = entries.find((e) => e.phone === value.phone);
    if (mine) return { n: mine.n, date: value.date, existing: true };
    if (entries.length >= maxPerDay) throw new FullError('day full');
    const n = entries.reduce((m, e) => Math.max(m, e.n), 0) + 1;
    const entry = { n, name: value.name, phone: value.phone, forWhom: value.forWhom, problem: value.problem, lang: value.lang, createdAt: now.toISOString() };
    const res = await writeDay(env, value.date, [...entries, entry], sha, fetchFn);
    if (res.ok) return { n, date: value.date, existing: false };
  }
  throw new Error('too many conflicts');
}
