// Bookings live in a private GitHub repo, one JSON file per clinic day: bookings/YYYY-MM-DD.json
export function encodeJson(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj, null, 1));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function decodeJson(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

const url = (env, date) => `https://api.github.com/repos/${env.BOOKINGS_REPO}/contents/bookings/${date}.json`;
const headers = (env) => ({
  authorization: `Bearer ${env.GITHUB_TOKEN}`,
  'user-agent': 'drwaseem-booking',
  accept: 'application/vnd.github+json',
  'x-github-api-version': '2022-11-28',
});

export async function readDay(env, date, fetchFn) {
  const res = await fetchFn(url(env, date), { headers: headers(env) });
  if (res.status === 404) return { entries: [], sha: null };
  if (!res.ok) throw new Error(`github read ${res.status}`);
  const body = await res.json();
  return { entries: decodeJson(body.content), sha: body.sha };
}

export async function writeDay(env, date, entries, sha, fetchFn) {
  const body = { message: `booking ${date}`, content: encodeJson(entries) };
  if (sha) body.sha = sha;
  const res = await fetchFn(url(env, date), {
    method: 'PUT',
    headers: { ...headers(env), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.ok) return { ok: true };
  if (res.status === 409 || res.status === 422) return { ok: false, conflict: true };
  throw new Error(`github write ${res.status}`);
}
