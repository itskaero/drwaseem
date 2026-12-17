// Private list for the doctors: password → GET /list → one tab per clinic day, rows in queue order.
// The password lives in sessionStorage only, so closing the browser forgets it.
import { API_BASE } from './config.js';
import { PROBLEM_TITLES } from './problems.js';
import { formatDay, formatTime } from './format.js';

const KEY = 'dpw';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bi = (ur, en) => `<span class="u" lang="ur">${esc(ur)}</span><span class="e" lang="en">${esc(en)}</span>`;

const store = {
  get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set: (v) => { try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } },
  clear: () => { try { sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

async function fetchList(pw) {
  const res = await fetch(`${API_BASE}/list`, { headers: { authorization: `Bearer ${pw}` }, cache: 'no-store' });
  if (res.status === 401) return { auth: false };
  if (!res.ok) throw new Error(`list ${res.status}`);
  return { auth: true, data: await res.json() };
}

function showLogin(err) {
  $('#list').hidden = true;
  $('#login').hidden = false;
  $('#login .d-err').innerHTML = err ? bi(...err) : '';
  $('#dpw').focus();
}

const intl = (phone) => `92${String(phone).replace(/^0/, '')}`;

function rowHtml(e) {
  const p = PROBLEM_TITLES[e.problem] ?? { ur: e.problem, en: e.problem };
  return `<li class="d-row card"><b class="d-n n">${esc(e.n)}</b>
<div class="d-who"><p class="d-name">${esc(e.name)}</p>${e.forWhom ? `<p class="d-for">${bi(`برائے: ${e.forWhom}`, `For: ${e.forWhom}`)}</p>` : ''}<p class="d-prob">${bi(p.ur, p.en)}</p></div>
<div class="d-acts"><a class="btn btn-primary btn-sm" href="tel:${esc(e.phone)}">${bi('فون', 'Call')}</a><a class="btn btn-teal btn-sm" href="https://wa.me/${esc(intl(e.phone))}">WhatsApp</a></div></li>`;
}

let active = 0;

function renderList(data) {
  const days = data.days ?? [];
  active = Math.min(active, Math.max(days.length - 1, 0));
  const tabs = days.map((d, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="day-${i}" aria-selected="${i === active}" class="d-tab">
<b>${bi(formatDay(d.date, 'ur'), formatDay(d.date, 'en'))}</b><small>${d.closed ? bi(d.closed.ur, d.closed.en) : bi(`${d.entries.length} مریض`, `${d.entries.length} patients`)}</small></button>`).join('');
  const panels = days.map((d, i) => `<div role="tabpanel" id="day-${i}" aria-labelledby="tab-${i}"${i === active ? '' : ' hidden'}>
<p class="d-hours">${bi(`${formatTime(d.open, 'ur')} سے ${formatTime(d.close, 'ur')} تک`, `${formatTime(d.open, 'en')} – ${formatTime(d.close, 'en')}`)}</p>
${d.entries.length ? `<ol class="d-rows">${[...d.entries].sort((a, b) => a.n - b.n).map(rowHtml).join("")}</ol>` : `<p class="d-empty card">${bi('ابھی کسی نے وقت نہیں لیا', 'No bookings yet')}</p>`}</div>`).join('');
  const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
  $('#list').innerHTML = `<div class="d-bar"><button type="button" class="btn btn-ghost btn-sm" data-refresh>${bi('تازہ کریں', 'Refresh')}</button><small>${bi(`آخری بار: ${time}`, `Updated ${time}`)}</small>
<button type="button" class="btn btn-ghost btn-sm" data-logout>${bi('باہر نکلیں', 'Log out')}</button></div>
<div role="tablist" class="d-tabs">${tabs}</div>${panels}`;
  $('#login').hidden = true;
  $('#list').hidden = false;
}

async function load(pw) {
  try {
    const r = await fetchList(pw);
    if (!r.auth) {
      store.clear();
      showLogin(['پاس ورڈ غلط ہے', 'Wrong password']);
      return;
    }
    store.set(pw);
    renderList(r.data);
  } catch {
    const err = ['فہرست نہیں مل سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔', 'Could not load the list. Check the internet and try again.'];
    if ($('#list').hidden) showLogin(err);
    else $('#list .d-bar small').innerHTML = bi(...err);
  }
}

function start() {
  $('#login').addEventListener('submit', (e) => {
    e.preventDefault();
    const pw = $('#dpw').value;
    if (pw) load(pw);
  });
  $('#list').addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) {
      active = Number(tab.id.slice(4));
      for (const t of document.querySelectorAll('#list [role="tab"]')) t.setAttribute('aria-selected', String(t === tab));
      for (const p of document.querySelectorAll('#list [role="tabpanel"]')) p.hidden = p.id !== `day-${active}`;
      return;
    }
    if (e.target.closest('[data-refresh]')) { const pw = store.get(); if (pw) load(pw); else showLogin(); }
    if (e.target.closest('[data-logout]')) { store.clear(); $('#dpw').value = ''; showLogin(); }
  });
  const pw = store.get();
  if (pw) load(pw);
  else showLogin();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
