// Runs on every page: language, owner settings, next clinic, motion, emergency sheet, copy number.
import { loadSettings, applySettings } from './settings.js';
import { nextClinic, upcomingClinicDays } from './schedule.js';
import { nextClinicText } from './format.js';

const html = document.documentElement;
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const currentLang = () => (html.lang === 'en' ? 'en' : 'ur');

/** Builds the bilingual pair the CSS switches on, from plain strings. */
export function biNodes(pair) {
  return ['ur', 'en'].map((l) => {
    const s = document.createElement('span');
    s.className = l === 'ur' ? 'u' : 'e';
    s.lang = l;
    s.textContent = pair[l];
    return s;
  });
}

function setLang(lang, save) {
  const en = lang === 'en';
  html.classList.toggle('en', en);
  html.lang = en ? 'en' : 'ur';
  html.dir = en ? 'ltr' : 'rtl';
  if (save) {
    try { localStorage.setItem('lang', html.lang); } catch { /* private mode */ }
  }
  document.dispatchEvent(new CustomEvent('langchange', { detail: html.lang }));
}

function initLang() {
  const q = new URLSearchParams(location.search).get('lang');
  let stored = null;
  try { stored = localStorage.getItem('lang'); } catch { /* private mode */ }
  const fromUrl = q === 'en' || q === 'ur';
  setLang(fromUrl ? q : stored === 'en' ? 'en' : 'ur', fromUrl);
  for (const b of $$('[data-lang-toggle]')) b.addEventListener('click', () => setLang(currentLang() === 'en' ? 'ur' : 'en', true));
}

function showNextClinic(settings, now = new Date()) {
  const el = document.getElementById('next-clinic');
  const n = nextClinic(now, settings);
  const text = nextClinicText(n);
  if (el && text) {
    const first = upcomingClinicDays(now, settings)[0];
    const pair = first?.closed ? { ur: `${first.closed.ur}۔ ${text.ur}`, en: `${first.closed.en}. ${text.en}` } : text;
    el.replaceChildren(...biNodes(pair));
    el.classList.toggle('open', text.open);
  }
  if (n) for (const li of $$('.hours li[data-weekday]')) li.classList.toggle('today', Number(li.dataset.weekday) === n.weekday);
}

function initMotion() {
  const reveal = $$('.rv');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    reveal.forEach((el) => el.classList.add('in'));
    return;
  }
  const once = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      once.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  reveal.forEach((el) => once.observe(el));
  // Loops run only while their drawing is on screen.
  const play = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('play', e.isIntersecting);
  });
  $$('.art-frame, .foot-art, .hero-card, .tiles a, .cta-art').forEach((el) => play.observe(el));
}

function initEmergency() {
  const dlg = document.getElementById('emergency');
  if (!dlg) return;
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-emergency]')) {
      if (!dlg.open) dlg.showModal();
      return;
    }
    if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
  });
}

function initCopy() {
  for (const b of $$('[data-copy]')) {
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
      const old = [...b.childNodes];
      b.replaceChildren(...biNodes({ ur: 'نمبر کاپی ہو گیا', en: 'Number copied' }));
      setTimeout(() => b.replaceChildren(...old), 2000);
    });
  }
}

async function start() {
  html.dataset.ready = '1'; // tells the head failsafe that scripts run, so reveal-on-scroll may hide content
  initLang();
  initMotion();
  initEmergency();
  initCopy();
  const settings = await loadSettings();
  applySettings(document, settings);
  showNextClinic(settings ?? { bookingDaysAhead: 4, closed: [] });
  html.dataset.settings = settings ? 'loaded' : 'default';
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
