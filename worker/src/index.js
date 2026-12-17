import { upcomingClinicDays, bookableDates } from '../../assets/js/schedule.js';
import { validateBooking } from '../../assets/js/booking-rules.js';
import { addBooking, FullError } from './book.js';
import { readDay } from './github.js';

const DEFAULTS = { bookingDaysAhead: 4, maxBookingsPerDay: 100, closed: [] };

async function loadSettings(env, fetchFn) {
  try {
    const res = await fetchFn(env.SETTINGS_URL, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!res.ok) return DEFAULTS;
    return { ...DEFAULTS, ...(await res.json()) };
  } catch {
    return DEFAULTS;
  }
}

function cors(env, origin) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

export async function handle(request, env, deps = { fetchFn: fetch, now: () => new Date() }) {
  const { fetchFn, now } = deps;
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const c = cors(env, origin);

  if (request.method === 'OPTIONS') return c ? new Response(null, { status: 204, headers: c }) : new Response(null, { status: 403 });
  if (url.pathname === '/health') return new Response('ok', { headers: c ?? {} });

  if (url.pathname === '/book' && request.method === 'POST') {
    if (!c) return json(403, { ok: false, error: 'origin' });
    if (env.BOOK_LIMITER) {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const { success } = await env.BOOK_LIMITER.limit({ key: ip });
      if (!success) return json(429, { ok: false, error: 'rate' }, c);
    }
    let input;
    try { input = await request.json(); } catch { return json(400, { ok: false, error: 'spam' }, c); }
    const at = now();
    const settings = await loadSettings(env, fetchFn);
    const checked = validateBooking(input, bookableDates(at, settings));
    if (!checked.ok) return json(400, checked, c);
    try {
      const r = await addBooking(env, checked.value, { fetchFn, now: at, maxPerDay: settings.maxBookingsPerDay });
      return json(200, { ok: true, ...r }, c);
    } catch (e) {
      if (e instanceof FullError) return json(409, { ok: false, error: 'full' }, c);
      return json(502, { ok: false, error: 'storage' }, c);
    }
  }

  if (url.pathname === '/list' && request.method === 'GET') {
    // Limit before the password check, so the password can't be guessed by brute force.
    if (env.BOOK_LIMITER) {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const { success } = await env.BOOK_LIMITER.limit({ key: `list:${ip}` });
      if (!success) return json(429, { ok: false, error: 'rate' }, c ?? {});
    }
    const auth = request.headers.get('authorization') || '';
    const pw = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!pw || !env.DOCTOR_PASSWORD || !(await sameSecret(pw, env.DOCTOR_PASSWORD))) return json(401, { ok: false, error: 'auth' }, c ?? {});
    const settings = await loadSettings(env, fetchFn);
    try {
      const days = await Promise.all(upcomingClinicDays(now(), settings).map(async (d) => {
        const { entries } = await readDay(env, d.date, fetchFn);
        return { ...d, entries: [...entries].sort((a, b) => a.n - b.n) };
      }));
      return json(200, { days }, c ?? {});
    } catch {
      return json(502, { ok: false, error: 'storage' }, c ?? {});
    }
  }

  return json(404, { ok: false, error: 'not-found' }, c ?? {});
}

export default { fetch: (request, env) => handle(request, env) };
