// Owner switches from /data/settings.json. Everything they control ships `hidden`
// in the HTML, so draft medical text never flashes before settings load.
export const SETTINGS_URL = '/data/settings.json';

export async function loadSettings(fetchFn = fetch) {
  try {
    const res = await fetchFn(SETTINGS_URL, { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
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
