// Owner switches from /data/settings.json. Everything they control ships `hidden`
// in the HTML, so draft medical text never flashes before settings load.
export const SETTINGS_URL = '/data/settings.json';

export async function loadSettings(fetchFn = fetch, timeoutMs = 4000) {
  const ctrl = new AbortController();
  let timer;
  const stalled = new Promise((_, reject) => { timer = setTimeout(() => { ctrl.abort(); reject(new Error('timeout')); }, timeoutMs); });
  try {
    const res = await Promise.race([fetchFn(SETTINGS_URL, { cache: 'no-cache', signal: ctrl.signal }), stalled]);
    if (!res.ok) return null;
    return await Promise.race([res.json(), stalled]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function isEmergencyVisible(settings, slug, source) {
  const flag = settings?.emergency?.[slug];
  if (typeof flag !== 'boolean') return source === 'post';
  return flag;
}

export function applySettings(root, settings) {
  for (const el of root.querySelectorAll('[data-emergency][data-source]'))
    el.hidden = !isEmergencyVisible(settings, el.dataset.emergency, el.dataset.source);
  for (const el of root.querySelectorAll('[data-homecare]')) el.hidden = settings?.showHomeCareLane !== true;
  const queue = settings?.showQueueNumber === true;
  for (const el of root.querySelectorAll('[data-queue="on"]')) el.hidden = !queue;
  for (const el of root.querySelectorAll('[data-queue="off"]')) el.hidden = queue;
}
