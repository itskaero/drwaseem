// Pure render helpers for the static build. No dependencies.
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, ROOT), 'utf8');

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Urdu + English pair; CSS shows one depending on html.en */
export function bi(B, tag = 'span') {
  if (!B) return '';
  return `<${tag} class="u" lang="ur">${esc(B.ur)}</${tag}><${tag} class="e" lang="en">${esc(B.en)}</${tag}>`;
}

/** Urdu story split into sentences so each can light up on its own as it scrolls past. */
export function storyHtml(B) {
  const parts = String(B.ur ?? '').trim().split(/(?<=[۔.!?؟])\s+/).filter(Boolean);
  return `<span class="u" lang="ur">${parts.map((p) => `<span class="s">${esc(p)}</span>`).join(' ')}</span><span class="e" lang="en">${esc(B.en)}</span>`;
}

const get = (data, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data);

/** {{a.b}} → escaped value, {{{a.b}}} → raw HTML. Missing paths render as ''. */
export function fill(template, data) {
  return template
    .replace(/\{\{\{\s*([\w.-]+)\s*\}\}\}/g, (_, p) => String(get(data, p) ?? ''))
    .replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, p) => esc(get(data, p)));
}

/** <!--#include name--> → contents of <dir>/name.html, resolved recursively. */
export function includes(template, dir) {
  let out = template;
  for (let depth = 0; depth < 5 && out.includes('<!--#include'); depth++)
    out = out.replace(/<!--#include ([\w-]+)-->/g, (_, n) => readFileSync(new URL(`${n}.html`, dir), 'utf8').trim());
  return out;
}

const a11y = (svg, cls) => svg.trim().replace(/^<svg /, `<svg class="${cls}" aria-hidden="true" focusable="false" `);
export const inlineArt = (name) => a11y(read(`assets/art/${name}.svg`), 'drawing');
export const inlineIcon = (name) => a11y(read(`assets/art/icons/${name}.svg`), 'ic');

/** Thin orbit rings + crosshair drawn behind every drawing (same viewBox, so they line up). */
export const ORBIT = '<svg class="orbit" aria-hidden="true" focusable="false" viewBox="0 0 320 240" fill="none" stroke="#dffffa">'
  + '<g stroke-opacity=".16"><circle cx="160" cy="120" r="62"/><circle cx="160" cy="120" r="92"/><circle class="spin" cx="160" cy="120" r="118" stroke-dasharray="2 7"/>'
  + '<path d="M18 120h284M160 0v240"/><rect x="62" y="22" width="196" height="196" rx="2" stroke-opacity=".5"/></g>'
  + '<g fill="#dffffa" stroke="none" opacity=".8"><circle cx="68" cy="120" r="2.4"/><circle cx="252" cy="120" r="2.4"/><circle cx="160" cy="28" r="2.4"/><circle cx="160" cy="212" r="2.4"/></g></svg>';

const list = (items, cls = '') => `<ul${cls ? ` class="${cls}"` : ''}>${items.map((x) => `<li>${x.icon ? inlineIcon(x.icon) : ''}<span>${bi(x)}</span></li>`).join('')}</ul>`;

export function renderEmergencySheet(em) {
  return `<dialog id="emergency" class="sheet" aria-labelledby="emergency-title">
<div class="sheet-head"><h2 id="emergency-title">${bi(em.title)}</h2><button type="button" class="close" data-close aria-label="Close / بند کریں">×</button></div>
<p class="sheet-lead">${bi(em.lead)}</p>
<section class="sheet-block"><h3>${bi(em.stroke.title)}</h3><p>${bi(em.stroke.intro)}</p>${list(em.stroke.items, 'fast')}</section>
<section class="sheet-block"><h3>${bi(em.seizure.title)}</h3><p>${bi(em.seizure.intro)}</p>
<div class="do-dont"><div class="do"><h4>${bi({ ur: 'یہ کریں', en: 'Do' })}</h4>${list(em.seizure.items)}</div><div class="dont"><h4>${bi({ ur: 'یہ نہ کریں', en: 'Don’t' })}</h4>${list(em.seizure.dont)}</div></div>
<p class="go">${bi(em.seizure.go)}</p></section>
<section class="sheet-block"><h3>${bi(em.breathing.title)}</h3><p>${bi(em.breathing.intro)}</p>${list(em.breathing.items)}</section>
</dialog>`;
}

const SIGNS_TITLE = { ur: 'علامات پہچانیں', en: 'Know the signs' };

export function renderChapterBody(c, { prev, next, clinic, index = 1, total = 1 }) {
  const myth = c.myth
    ? `<section id="myth" class="scene myth rv"><div class="card myth-card"><p class="tag">${bi({ ur: 'غلط فہمی', en: 'Myth' })}</p><p class="big">${bi(c.myth.myth)}</p></div><div class="card fact-card"><p class="tag">${bi({ ur: 'حقیقت', en: 'Fact' })}</p><p class="big">${bi(c.myth.fact)}</p></div></section>`
    : '';
  const link = (ch, rel, label) =>
    ch ? `<a href="/amraz/${ch.slug}.html" rel="${rel}" class="pager-${rel}"><small>${bi(label)}</small><b>${bi(ch.title)}</b></a>` : '<span></span>';
  const nextCard = next
    ? `<a class="next-story" href="/amraz/${next.slug}.html" rel="next"><img src="/assets/art/${next.art}.svg" alt="" width="320" height="240" loading="lazy" decoding="async" style="view-transition-name: art-${esc(next.slug)}"><span class="next-text"><small>${bi({ ur: 'اگلی کہانی', en: 'Next story' })}</small><b>${bi(next.title)}</b><span class="next-tag">${bi(next.tagline)}</span></span><span class="next-go" aria-hidden="true">←</span></a>`
    : '';
  const pager = `<nav class="pager" aria-label="Chapters">${nextCard}<div class="pager-row">${link(prev, 'prev', { ur: 'پچھلی کہانی', en: 'Previous story' })}<a href="/#amraz" class="pager-all">${bi({ ur: 'تمام بیماریاں', en: 'All conditions' })}</a></div></nav>`;
  const [s1, s2] = c.signs;
  return `<section id="notice" class="notice">
<div class="stage">
<div class="stage-top"><span>${bi({ ur: 'کہانی', en: 'Story' })}</span><span class="n">[ ${index} / ${total} ]</span></div>
<div class="stage-in">
<div class="art-frame" style="view-transition-name: art-${esc(c.slug)}">${ORBIT}${inlineArt(c.art)}
<p class="callout c1" aria-hidden="true"><i></i>${bi(s1)}</p>
<p class="callout c2" aria-hidden="true"><i></i>${bi(s2)}</p></div>
<div class="stage-title"><p class="kicker">${bi(c.notice.character)}</p><h1>${bi(c.title)}</h1><p class="tagline">${bi(c.tagline)}</p></div>
</div>
</div>
<p class="story">${storyHtml(c.notice.text)}</p>
</section>
<section id="signs" class="scene rv"><h2>${bi(c.signsTitle ?? SIGNS_TITLE)}</h2>${list(c.signs, 'signs')}${c.signsNote ? `<p class="note">${bi(c.signsNote)}</p>` : ''}</section>
${myth}
<section class="scene danger" data-emergency="${esc(c.slug)}" data-source="${esc(c.emergency.source)}"${c.emergency.source === 'post' ? '' : ' hidden'}>
<h2>${bi({ ur: 'فوراً ہسپتال کب جائیں', en: 'When to go to hospital now' })}</h2><p>${bi(c.emergency.intro)}</p>${list(c.emergency.items, 'danger-list')}
<button type="button" class="btn btn-red" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do in an emergency' })}</button>
</section>
<section id="clinic-cta" class="scene cta rv"><div class="cta-art">${inlineArt('clinic')}</div><div class="cta-text"><h2>${bi({ ur: 'کلینک کب آئیں', en: 'When to come to the clinic' })}</h2><p>${bi(c.clinic)}</p>
<div class="actions"><a class="btn btn-primary" href="/#book?problem=${esc(c.slug)}">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}</a><a class="btn btn-ghost" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div></div>
</section>
${pager}`;
}

export function renderPage(templateName, data) {
  const dir = new URL('src/partials/', ROOT);
  return fill(includes(read(`src/${templateName}.html`), dir), data);
}

export function renderChapter(chapter, ctx) {
  return renderPage('chapter', {
    ...ctx.common,
    title: `${chapter.title.ur} · ${chapter.title.en} | ${ctx.common.clinic.name.en}`,
    description: `${chapter.tagline.en}. ${ctx.common.clinic.name.en}.`,
    path: `/amraz/${chapter.slug}.html`,
    body: renderChapterBody(chapter, { prev: ctx.prev, next: ctx.next, clinic: ctx.common.clinic, index: ctx.index, total: ctx.total }),
  });
}

const GENERAL = { slug: 'general', icon: 'stethoscope', title: { ur: 'عام معائنہ / کچھ اور', en: 'General check-up / something else' } };

export function problemList(chapters) {
  return [...chapters.map((c) => ({ slug: c.slug, icon: c.icon, title: c.title })), GENERAL];
}

const lane = (cls, title, items, action) =>
  `<div class="lane ${cls}"><h3>${bi(title)}</h3><ul>${items.map((x) => `<li>${bi(x)}</li>`).join('')}</ul>${action}</div>`;

export function renderHomeBody({ chapters, clinic, emergency, homeCare }) {
  const problems = problemList(chapters);
  const [waseem, fatima] = clinic.doctors;
  const credLine = waseem.credentials.slice(0, 2);
  const icons = [...new Set(problems.map((p) => p.icon))]
    .map((n) => inlineIcon(n).replace('<svg ', `<svg data-icon="${n}" `))
    .join('');
  const doctorCard = (d, photo) => `<article class="card doctor">${photo
    ? `<img src="/${photo}" alt="${esc(d.name.en)}" width="768" height="838" loading="lazy" decoding="async">`
    : `<div class="avatar" aria-hidden="true">${inlineIcon('stethoscope')}</div>`}
<div><h3>${bi(d.name)}</h3><p class="kicker">${bi(d.role)}</p><ul class="creds">${d.credentials.map((c) => `<li>${bi(c)}</li>`).join('')}</ul></div></article>`;

  const railLink = (c, i) => `<li style="--i:${i}"><a href="/amraz/${c.slug}.html">${inlineIcon(c.icon)}<span class="sr">${bi(c.title)}</span></a></li>`;
  return `<section id="top" class="hero wrap">
<div class="hero-card">
<div class="hero-bg" aria-hidden="true"><i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i></div>
<img class="hero-photo" src="/assets/img/dr-waseem.webp" alt="${esc(waseem.name.en)}" width="600" height="1062" fetchpriority="high" decoding="async">
<div class="glass hero-visit">
<p class="glass-k"><span>${bi({ ur: 'کلینک کے دن', en: 'Visiting days' })}</span><span class="live">${bi({ ur: 'ہفتہ اور اتوار', en: 'Sat & Sun' })}</span></p>
<p id="next-clinic" class="next-clinic" aria-live="polite"></p>
<a class="pill" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}<i aria-hidden="true">←</i></a>
</div>
<p class="glass hero-name"><b>${bi(waseem.name)}</b>${credLine.map((c) => `<small>${bi(c)}</small>`).join('')}</p>
<div class="hero-text">
<p class="kicker">${bi(clinic.taglines[0])}</p>
<h1>${bi({ ur: 'شوگر، دماغ اور اعصاب کا علاج، اب جام پور میں', en: 'Diabetes, brain and nerve care, now in Jampur' })}</h1>
<p class="lead">${bi(clinic.about)}</p>
<div class="actions"><a class="btn btn-primary" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}</a><a class="btn btn-ghost" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div>
</div>
<div class="hero-rail">
<p class="bubble">${bi({ ur: 'آپ کو کیا تکلیف ہے؟ تصویر پر ٹچ کریں', en: 'What is troubling you? Tap a picture' })}</p>
<ul class="rail">${chapters.map(railLink).join('')}</ul>
</div>
</div>
</section>

<section id="emergency-strip" class="strip">
<div class="wrap">
<h2>${bi({ ur: 'فالج میں کلینک کا انتظار نہ کریں', en: 'Stroke can’t wait for the clinic' })}</h2>
<p>${bi({ ur: 'فوراً ہسپتال جائیں، وقت نوٹ کریں۔', en: 'Go to hospital at once, and note the time.' })}</p>
<ul class="fast">${emergency.stroke.items.map((x) => `<li>${inlineIcon(x.icon)}<span>${bi(x)}</span></li>`).join('')}</ul>
<button type="button" class="btn btn-light" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do in an emergency' })}</button>
</div>
</section>

<section id="when" class="wrap scene-wide rv">
<h2>${bi({ ur: 'کب کہاں جائیں؟', en: 'Where should you go?' })}</h2>
<div class="lanes">
${lane('lane-red', { ur: 'ابھی ہسپتال جائیں', en: 'Go to hospital now' }, [
    { ur: 'فالج کی کوئی بھی اچانک علامت', en: 'Any sudden sign of stroke' },
    { ur: '5 منٹ سے لمبا دورہ', en: 'A seizure longer than 5 minutes' },
    { ur: 'بے ہوشی', en: 'Unconsciousness' },
    { ur: 'سینے میں شدید درد یا سانس کی شدید دشواری', en: 'Severe chest pain or severe breathlessness' },
  ], `<button type="button" class="btn btn-red" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do' })}</button>`)}
${lane('lane-teal', { ur: 'ہفتہ یا اتوار کلینک آئیں', en: 'Come to the clinic on Saturday or Sunday' }, [
    { ur: 'شوگر، بلڈ پریشر اور وزن کی جانچ', en: 'Sugar, blood pressure and weight checks' },
    { ur: 'بار بار سر درد یا دورے', en: 'Repeated headaches or seizures' },
    { ur: 'کانپنا، یادداشت کی کمزوری', en: 'Trembling or memory problems' },
    { ur: 'کمر، ٹانگ یا پٹھوں کا پرانا درد', en: 'Long-standing back, leg or muscle pain' },
    { ur: 'پرانی کھانسی یا بخار جو نہ اترے', en: 'A cough or fever that won’t go away' },
  ], `<a class="btn btn-teal" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}</a>`)}
<div data-homecare hidden>${lane('lane-green', homeCare.title, homeCare.items, '')}</div>
</div>
</section>

<section id="amraz" class="wrap scene-wide rv">
<h2>${bi({ ur: 'آپ کو کیا تکلیف ہے؟', en: 'What’s troubling you?' })}</h2>
<p class="lead">${bi({ ur: 'تصویر پر ٹچ کریں اور اس بیماری کی کہانی پڑھیں۔', en: 'Tap a picture to read the story of that condition.' })}</p>
<ul class="tiles">${chapters.map((c, i) => `<li style="--i:${i % 4}"><a href="/amraz/${c.slug}.html"><span class="tile-n n">${String(i + 1).padStart(2, '0')}</span><img class="drawing" src="/assets/art/${c.art}.svg" alt="" width="320" height="240" loading="lazy" decoding="async" style="view-transition-name: art-${esc(c.slug)}"><span class="tile-t">${bi(c.title)}</span><span class="tile-s">${bi(c.tagline)}</span></a></li>`).join('')}</ul>
</section>

<section id="clinic" class="wrap scene-wide rv">
<h2>${bi({ ur: 'کلینک میں کیا ہوتا ہے', en: 'What the clinic does' })}</h2>
<p class="lead">${bi({ ur: 'معائنے کے ساتھ کلینک پر یہ سہولیات بھی موجود ہیں۔', en: 'Along with the consultation, the clinic offers:' })}</p>
<ul class="services">${clinic.services.map((s) => `<li class="card">${inlineIcon(s.icon)}<h3>${bi(s.title)}</h3><p>${bi(s.text)}</p></li>`).join('')}</ul>
<div class="doctors">${doctorCard(waseem, 'assets/img/dr-waseem-suit.webp')}${doctorCard(fatima, null)}</div>
</section>

<section id="book" class="wrap scene-wide">
<h2>${bi({ ur: 'وقت لیں', en: 'Book a visit' })}</h2>
<p class="lead">${bi({ ur: 'دن، تکلیف اور نام چنیں۔ بس تین قدم۔', en: 'Pick a day, the problem and your name. Just three steps.' })}</p>
<div id="booking-app" class="card booking" aria-live="polite" data-clinic="${esc(JSON.stringify({ address: clinic.address, phone: clinic.phone, phoneDisplay: clinic.phoneDisplay }))}"></div>
<script type="module" src="/assets/js/booking.js"></script>
<noscript><p class="card">${bi({ ur: 'وقت لینے کے لیے واٹس ایپ کریں یا فون کریں:', en: 'To book, WhatsApp or call:' })} <a href="https://wa.me/${esc(clinic.wa)}">WhatsApp</a> · <a href="tel:${esc(clinic.phone)}" class="n">${esc(clinic.phoneDisplay)}</a></p></noscript>
<script type="application/json" id="problems">${JSON.stringify(problems).replace(/</g, '\\u003c')}</script>
<template id="problem-icons">${icons}</template>
</section>

<section id="visit" class="wrap scene-wide rv">
<h2>${bi({ ur: 'پتہ اور اوقات', en: 'Address and timings' })}</h2>
<div class="visit">
<div class="card"><h3>${bi({ ur: 'پتہ', en: 'Address' })}</h3><p>${bi(clinic.address)}</p>
<div class="actions"><a class="btn btn-ghost" href="${esc(clinic.mapUrl)}" target="_blank" rel="noopener">${bi({ ur: 'نقشہ کھولیں', en: 'Open map' })}</a></div></div>
<div class="card"><h3>${bi({ ur: 'اوقات', en: 'Timings' })}</h3><ul class="hours">${clinic.hours.map((h) => `<li data-weekday="${h.weekday}"><b>${bi(h.day)}</b><span>${bi(h.time)}</span></li>`).join('')}</ul></div>
<div class="card"><h3>${bi({ ur: 'فون اور واٹس ایپ', en: 'Phone and WhatsApp' })}</h3><p class="n big-num">${esc(clinic.phoneDisplay)}</p>
<div class="actions"><a class="btn btn-primary" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })}</a><a class="btn btn-teal" href="https://wa.me/${esc(clinic.wa)}">WhatsApp</a><button type="button" class="btn btn-ghost" data-copy="${esc(clinic.phoneDisplay)}">${bi({ ur: 'نمبر کاپی کریں', en: 'Copy number' })}</button></div></div>
</div>
</section>

<section id="faq" class="wrap scene-wide rv">
<h2>${bi({ ur: 'عام سوالات', en: 'Common questions' })}</h2>
<div class="faq">${clinic.faq.map((q, i) => `<details${i ? '' : ' open'}><summary>${bi(q.q)}</summary><p>${bi(q.a)}</p></details>`).join('')}</div>
</section>`;
}
