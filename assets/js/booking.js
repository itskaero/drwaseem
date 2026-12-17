// Booking form inside #booking-app: day → problem → name and phone. Three steps, one thumb.
// Pure helpers (submitBooking, waLink) are exported for unit tests; the UI starts only in a browser.
import { API_BASE } from './config.js';
import { upcomingClinicDays, bookableDates } from './schedule.js';
import { validateBooking, whatsappText, CLINIC_WA } from './booking-rules.js';
import { loadSettings, applySettings } from './settings.js';
import { formatDay, formatTime } from './format.js';

export const EMERGENCY_PROBLEMS = ['stroke', 'epilepsy'];

/** POST the validated booking. Network trouble and 5xx mean "offer WhatsApp and call instead". */
export async function submitBooking(value, fetchFn = fetch) {
  let res;
  try {
    res = await fetchFn(`${API_BASE}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) });
  } catch {
    return { ok: false, error: 'network', fallback: true };
  }
  let body = {};
  try { body = await res.json(); } catch { /* not JSON */ }
  if (res.ok && body.ok) return { ok: true, n: body.n, date: body.date, existing: Boolean(body.existing) };
  return { ok: false, error: body.error || 'server', fallback: res.status >= 500 };
}

export const waLink = (value, lang) => `https://wa.me/${CLINIC_WA}?text=${encodeURIComponent(whatsappText(value, lang))}`;

// ---------- UI ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bi = (ur, en) => `<span class="u" lang="ur">${esc(ur)}</span><span class="e" lang="en">${esc(en)}</span>`;

const MSG = {
  name: ['نام لکھیں (کم از کم 2 حروف)', 'Please write a name (at least 2 letters)'],
  phone: ['موبائل نمبر 03 سے شروع ہو اور 11 ہندسے ہوں', 'The mobile number should start with 03 and have 11 digits'],
  date: ['دن چنیں', 'Please choose a day'],
  problem: ['تکلیف چنیں', 'Please choose the problem'],
  full: ['اس دن کی جگہ بھر گئی ہے۔ کوئی اور دن چنیں۔', 'This day is full. Please choose another day.'],
  rate: ['براہِ کرم ایک منٹ رک کر دوبارہ کوشش کریں۔', 'Please wait a minute and try again.'],
  gone: ['یہ دن اب دستیاب نہیں۔ کوئی اور دن چنیں۔', 'That day is no longer available. Please choose another.'],
  down: ['ابھی وقت درج نہیں ہو سکا۔ واٹس ایپ یا فون پر وقت لیں:', 'We could not save the booking just now. Book on WhatsApp or by phone:'],
  orAsk: ['یا واٹس ایپ یا فون پر وقت لیں:', 'Or book on WhatsApp or by phone:'],
  family: ['گھر کے کسی اور فرد کا وقت لینا ہو تو واٹس ایپ یا فون کریں:', 'To book another family member, WhatsApp or call:'],
};

const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ur');

function problemsFromPage() {
  const data = JSON.parse(document.getElementById('problems')?.textContent || '[]');
  const icons = document.getElementById('problem-icons')?.content;
  return data.map((p) => ({ ...p, svg: icons?.querySelector(`[data-icon="${p.icon}"]`)?.outerHTML ?? '' }));
}

const dayHtml = (d) => `<label class="b-day${d.closed ? ' is-closed' : ''}"><input type="radio" name="date" value="${d.date}"${d.closed ? ' disabled' : ''}>
<b>${bi(formatDay(d.date, 'ur'), formatDay(d.date, 'en'))}</b>
<small>${d.closed ? bi(d.closed.ur, d.closed.en) : bi(`${formatTime(d.open, 'ur')} سے ${formatTime(d.close, 'ur')} تک`, `${formatTime(d.open, 'en')} – ${formatTime(d.close, 'en')}`)}</small></label>`;

function formHtml(days, problems) {
  const prob = (p) => `<label class="b-prob"><input type="radio" name="problem" value="${p.slug}">${p.svg}<span>${bi(p.title.ur, p.title.en)}</span></label>`;
  return `<form class="b-form" novalidate>
<fieldset class="b-step"><legend><i class="n">1</i>${bi('کس دن آئیں گے؟', 'Which day will you come?')}</legend>
<div class="b-days">${days.map(dayHtml).join('')}</div><p class="b-err" data-err="date"></p></fieldset>
<fieldset class="b-step"><legend><i class="n">2</i>${bi('کیا تکلیف ہے؟', 'What is the problem?')}</legend>
<div class="b-probs">${problems.map(prob).join('')}</div><p class="b-err" data-err="problem"></p>
<div class="b-now" hidden><p class="b-now-q">${bi('کیا یہ ابھی ہو رہا ہے؟', 'Is this happening right now?')}</p>
<div class="actions"><button type="button" class="btn btn-red" data-now="yes">${bi('ہاں، ابھی', 'Yes, right now')}</button><button type="button" class="btn btn-ghost" data-now="no">${bi('نہیں، معائنے کے لیے', 'No, for a check-up')}</button></div>
<p class="b-now-go" hidden>${bi('فوراً ہسپتال جائیں۔ کلینک کا انتظار نہ کریں۔', 'Go to hospital now. Do not wait for the clinic.')}</p></div></fieldset>
<fieldset class="b-step b-details"><legend><i class="n">3</i>${bi('آپ کا نام اور فون', 'Your name and phone')}</legend>
<label class="b-field"><span>${bi('مریض کا نام', 'Patient’s name')}</span><input name="name" autocomplete="name" maxlength="60" required></label><p class="b-err" data-err="name"></p>
<label class="b-field"><span>${bi('موبائل نمبر', 'Mobile number')}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="03XX XXXXXXX" dir="ltr" required></label><p class="b-err" data-err="phone"></p>
<label class="b-field"><span>${bi('کس کے لیے؟ (اختیاری، جیسے: والدہ)', 'For whom? (optional, e.g. my mother)')}</span><input name="forWhom" maxlength="60"></label>
<label class="b-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
<button type="submit" class="btn btn-primary b-submit">${bi('وقت لیں', 'Book the visit')}</button>
<div class="b-msg" role="alert"></div></fieldset>
</form>`;
}

function doneHtml(r, value, day, clinic) {
  if (r.existing) return existingHtml(r, value, day, clinic);
  const when = { ur: `${formatDay(r.date, 'ur')}، ${formatTime(day.open, 'ur')} سے ${formatTime(day.close, 'ur')} تک`, en: `${formatDay(r.date, 'en')}, ${formatTime(day.open, 'en')} – ${formatTime(day.close, 'en')}` };
  const self = encodeURIComponent(lang() === 'en'
    ? `Clinic visit: ${when.en}\n${clinic.address.en}\nName: ${value.name}`
    : `کلینک: ${when.ur}\n${clinic.address.ur}\nنام: ${value.name}`);
  return `<div class="b-done">
<p class="b-tick" aria-hidden="true">✓</p>
<h3>${r.existing ? bi('آپ کا وقت پہلے سے لکھا ہوا ہے', 'You are already booked') : bi('آپ کا وقت لکھ لیا گیا', 'Your visit is booked')}</h3>
<p class="b-when">${bi(when.ur, when.en)}</p>
<p>${bi(clinic.address.ur, clinic.address.en)}</p>
<p class="b-q" data-queue="off" hidden>${bi('یہ صرف ملاقات کا وقت ہے۔ مریضوں کو آمد کی ترتیب سے دیکھا جاتا ہے۔', 'This is an appointment only; patients are seen in the order they arrive.')}</p>
<div class="b-q" data-queue="on" hidden><p class="b-n"><small>${bi('آپ کا نمبر', 'Your number')}</small><b class="n">${esc(r.n)}</b></p><p>${bi('وقت پر پہنچیں تو آپ کو اسی ترتیب سے دیکھا جائے گا۔', 'If you arrive on time, you will be seen in this order.')}</p></div>
<p class="b-shot">${bi('اس کا اسکرین شاٹ لے لیں', 'Take a screenshot of this')}</p>
<div class="actions"><a class="btn btn-teal" href="https://wa.me/?text=${self}">${bi('اپنے واٹس ایپ پر بھیجیں', 'Send to my WhatsApp')}</a>
<button type="button" class="btn btn-ghost" data-again>${bi('ایک اور وقت لیں', 'Book another visit')}</button></div>
</div>`;
}

const whenPair = (date, day) => ({ ur: `${formatDay(date, 'ur')}، ${formatTime(day.open, 'ur')} سے ${formatTime(day.close, 'ur')} تک`, en: `${formatDay(date, 'en')}, ${formatTime(day.open, 'en')} – ${formatTime(day.close, 'en')}` });

// The Worker keeps one booking per phone per day. Say so plainly, and don't echo a name that may
// belong to someone else in the family; offer WhatsApp or a call to add another person.
function existingHtml(r, value, day, clinic) {
  const when = whenPair(r.date, day);
  return `<div class="b-done">
<h3>${bi('اس فون نمبر پر اس دن کا وقت پہلے سے لکھا ہوا ہے', 'This phone number already has a booking on this day')}</h3>
<p class="b-when">${bi(when.ur, when.en)}</p>
<p>${bi(clinic.address.ur, clinic.address.en)}</p>
<div class="b-q" data-queue="on" hidden><p class="b-n"><small>${bi('اس بکنگ کا نمبر', 'Number of that booking')}</small><b class="n">${esc(r.n)}</b></p></div>
<div class="b-msg">${fallbackHtml(value, clinic, MSG.family)}</div>
</div>`;
}

function fallbackHtml(value, clinic, lead = MSG.down) {
  return `<p>${bi(...lead)}</p><div class="actions">
<a class="btn btn-teal" href="${waLink(value, lang())}">${bi('واٹس ایپ پر وقت لیں', 'Book on WhatsApp')}</a>
<a class="btn btn-primary" href="tel:${esc(clinic.phone)}">${bi('فون کریں', 'Call')} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div>`;
}

function wantedProblem() {
  const [id, query] = location.hash.slice(1).split('?');
  return id === 'book' ? new URLSearchParams(query || '').get('problem') : null;
}

async function start(app) {
  const clinic = JSON.parse(app.dataset.clinic || '{}');
  const problems = problemsFromPage();
  const settings = (await loadSettings()) ?? {};
  let days = upcomingClinicDays(new Date(), settings);
  let pending = false;

  const render = () => {
    app.innerHTML = formHtml(days, problems);
    const form = app.querySelector('form');
    const details = form.querySelector('.b-details');
    const nowBox = form.querySelector('.b-now');
    const err = (field, pair) => { const el = form.querySelector(`[data-err="${field}"]`); if (el) el.innerHTML = pair ? bi(...pair) : ''; };
    const msg = form.querySelector('.b-msg');

    const pickProblem = (slug) => {
      const urgent = EMERGENCY_PROBLEMS.includes(slug);
      nowBox.hidden = !urgent;
      form.querySelector('.b-now-go').hidden = true;
      details.hidden = urgent;
      err('problem');
    };
    form.addEventListener('change', (e) => {
      if (e.target.name === 'problem') pickProblem(e.target.value);
      if (e.target.name === 'date') err('date');
    });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-now]');
      if (!b) return;
      if (b.dataset.now === 'yes') {
        form.querySelector('.b-now-go').hidden = false;
        details.hidden = true;
        const dlg = document.getElementById('emergency');
        if (dlg && !dlg.open) dlg.showModal();
      } else {
        nowBox.hidden = true;
        details.hidden = false;
        form.querySelector('[name="name"]').focus();
      }
    });

    const want = wantedProblem();
    const preset = want && form.querySelector(`[name="problem"][value="${CSS.escape(want)}"]`);
    if (preset) { preset.checked = true; pickProblem(want); }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (pending) return;
      const fd = Object.fromEntries(new FormData(form));
      const checked = validateBooking({ ...fd, lang: lang() }, bookableDates(new Date(), settings));
      for (const f of ['date', 'problem', 'name', 'phone']) err(f);
      msg.innerHTML = '';
      if (!checked.ok) {
        if (checked.error === 'spam') { msg.innerHTML = fallbackHtml({ ...fd, lang: lang() }, clinic); return; }
        err(checked.error, MSG[checked.error]);
        form.querySelector(`[data-err="${checked.error}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      pending = true;
      const btn = form.querySelector('.b-submit');
      btn.disabled = true;
      btn.classList.add('is-busy');
      const r = await submitBooking(checked.value);
      pending = false;
      btn.disabled = false;
      btn.classList.remove('is-busy');
      if (r.ok) {
        const day = days.find((d) => d.date === r.date) ?? days[0];
        app.innerHTML = doneHtml(r, checked.value, day, clinic);
        applySettings(app, settings);
        app.querySelector('[data-again]').addEventListener('click', render);
        app.scrollIntoView({ block: 'start', behavior: 'smooth' });
        return;
      }
      if (r.error === 'full' || r.error === 'date') {
        // The day list may be stale (page left open, wrong phone clock, owner closed a day): rebuild it.
        const picked = fd.date;
        days = upcomingClinicDays(new Date(), settings);
        form.querySelector('.b-days').innerHTML = days.map(dayHtml).join('');
        const still = r.error === 'full' ? null : form.querySelector(`[name="date"][value="${CSS.escape(picked)}"]:not(:disabled)`);
        if (still) still.checked = true;
        const why = r.error === 'full' ? MSG.full : MSG.gone;
        err('date', why);
        msg.innerHTML = `<p>${bi(...why)}</p>${fallbackHtml(checked.value, clinic, MSG.orAsk)}`;
        return;
      }
      if (r.error === 'rate') { msg.innerHTML = `<p>${bi(...MSG.rate)}</p>${fallbackHtml(checked.value, clinic, MSG.orAsk)}`; return; }
      if (MSG[r.error] && !r.fallback && ['name', 'phone', 'problem'].includes(r.error)) { err(r.error, MSG[r.error]); return; }
      msg.innerHTML = fallbackHtml(checked.value, clinic);
    });
  };

  render();
  const focusBook = () => {
    if (!location.hash.startsWith('#book')) return;
    const want = wantedProblem();
    const input = want && app.querySelector(`[name="problem"][value="${CSS.escape(want)}"]`);
    if (input && !input.checked) { input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }
    document.getElementById('book')?.scrollIntoView({ block: 'start' });
  };
  window.addEventListener('hashchange', focusBook);
  focusBook();
}

if (typeof document !== 'undefined') {
  const app = document.getElementById('booking-app');
  if (app) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(app));
    else start(app);
  }
}
