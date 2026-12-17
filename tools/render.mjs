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
<p class="arr">${bi(em.seizure.go)}</p></section>
<section class="sheet-block"><h3>${bi(em.breathing.title)}</h3><p>${bi(em.breathing.intro)}</p>${list(em.breathing.items)}</section>
</dialog>`;
}

const SIGNS_TITLE = { ur: 'علامات پہچانیں', en: 'Know the signs' };

const ARROW = '<i class="arr" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8H3m4-4L3 8l4 4"/></svg></i>';

export function renderChapterBody(c, { prev, next, clinic, index = 1, total = 1 }) {
  const myth = c.myth
    ? `<section id="myth" class="myth rv"><div class="myth-card"><p class="chip">${bi({ ur: 'غلط فہمی', en: 'Myth' })}</p><p class="big">${bi(c.myth.myth)}</p></div><div class="fact-card"><p class="chip">${bi({ ur: 'حقیقت', en: 'Fact' })}</p><p class="big">${bi(c.myth.fact)}</p></div></section>`
    : '';
  const link = (ch, rel, label) =>
    ch ? `<a href="/amraz/${ch.slug}.html" rel="${rel}" class="pager-${rel}"><small>${bi(label)}</small><b>${bi(ch.title)}</b></a>` : '<span></span>';
  const nextCard = next
    ? `<a class="next-story" href="/amraz/${next.slug}.html" rel="next"><span class="next-text"><small>${bi({ ur: 'اگلی کہانی', en: 'Next story' })}</small><b>${bi(next.title)}</b><span class="next-tag">${bi(next.tagline)}</span>${ARROW}</span><img src="/assets/art/${next.art}.svg" alt="" width="320" height="240" loading="lazy" decoding="async" style="view-transition-name: art-${esc(next.slug)}"></a>`
    : '';
  const pager = `<nav class="pager wrap" aria-label="Chapters">${nextCard}<div class="pager-row">${link(prev, 'prev', { ur: 'پچھلی کہانی', en: 'Previous story' })}<a href="/#amraz" class="pager-all">${bi({ ur: 'تمام بیماریاں', en: 'All conditions' })}</a></div></nav>`;
  const [s1, s2] = c.signs;
  const nn = (n) => String(n).padStart(2, '0');
  return `<section id="notice" class="notice">
<div class="stage wrap">
<div class="stage-in">
<div class="stage-title">
<p class="chip">${bi({ ur: 'کہانی', en: 'Story' })} <span class="n">${nn(index)} / ${total}</span></p>
<p class="kicker">${bi(c.notice.character)}</p><h1>${bi(c.title)}</h1><p class="tagline">${bi(c.tagline)}</p>
<p class="hint" aria-hidden="true"><i></i>${bi({ ur: 'نیچے کہانی پڑھیں', en: 'Read the story below' })}</p>
</div>
<div class="art-frame" style="view-transition-name: art-${esc(c.slug)}">${ORBIT}<img class="art-ghost" src="/assets/art/${c.art}.svg" alt="" width="320" height="240" decoding="async">${inlineArt(c.art)}
<p class="callout c1" aria-hidden="true"><i></i>${bi(s1)}</p>
<p class="callout c2" aria-hidden="true"><i></i>${bi(s2)}</p></div>
</div>
</div>
<div class="story-wrap wrap"><p class="chip">${bi({ ur: 'کہانی', en: 'The story' })}</p><p class="story">${storyHtml(c.notice.text)}</p></div>
</section>
<section id="signs" class="mist rv"><div class="wrap"><h2>${bi(c.signsTitle ?? SIGNS_TITLE)}</h2>${list(c.signs, 'signs')}${c.signsNote ? `<p class="note">${bi(c.signsNote)}</p>` : ''}</div></section>
${myth}
<section class="danger" data-emergency="${esc(c.slug)}" data-source="${esc(c.emergency.source)}"${c.emergency.source === 'post' ? '' : ' hidden'}>
<div class="danger-text"><h2>${bi({ ur: 'فوراً ہسپتال کب جائیں', en: 'When to go to hospital now' })}</h2><p>${bi(c.emergency.intro)}</p>
<button type="button" class="btn btn-light" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do in an emergency' })}</button></div>
${list(c.emergency.items, 'danger-list')}
</section>
<section id="clinic-cta" class="cta wrap rv"><h2>${bi({ ur: 'کلینک کب آئیں', en: 'When to come to the clinic' })}</h2><p>${bi(c.clinic)}</p>
<div class="actions"><a class="btn btn-white" href="/#book?problem=${esc(c.slug)}">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}${ARROW}</a><a class="btn btn-line" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div>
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

/** Urdu + English pair that may carry a little trusted markup (an accent word). Only for fixed copy written here. */
const biRaw = (ur, en) => `<span class="u" lang="ur">${ur}</span><span class="e" lang="en">${en}</span>`;
const CHECK = '<i class="tick" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m2 6 3 3 5-6"/></svg></i>';

export function renderHomeBody({ chapters, clinic, emergency, homeCare }) {
  const problems = problemList(chapters);
  const [waseem, fatima] = clinic.doctors;
  const icons = [...new Set(problems.map((p) => p.icon))]
    .map((n) => inlineIcon(n).replace('<svg ', `<svg data-icon="${n}" `))
    .join('');
  const cutout = '/assets/img/dr-waseem-cutout.webp';
  const tags = [{ ur: 'فالج', en: 'Stroke' }, { ur: 'مرگی', en: 'Epilepsy' }, { ur: 'شوگر', en: 'Diabetes' }, { ur: 'آدھے سر کا درد', en: 'Migraine' }];
  const initial = (d) => ({ ur: d.name.ur.split(' ')[1]?.[0] ?? '', en: d.name.en.split(' ')[1]?.[0] ?? '' });
  const [sat, sun] = clinic.hours;

  return `<section id="top" class="hero wrap">
<div class="hero-card">
<p class="hero-mark" aria-hidden="true" data-decor>${bi({ ur: 'ڈاکٹر وسیم', en: 'Dr. Waseem' })}</p>
<div class="hero-figure">
<img class="hero-ghost g2" src="${cutout}" alt="" width="768" height="838" decoding="async">
<img class="hero-ghost g1" src="${cutout}" alt="" width="768" height="838" decoding="async">
<img class="hero-doc" src="${cutout}" alt="${esc(waseem.name.en)}" width="768" height="838" fetchpriority="high" decoding="async">
</div>
<ul class="hero-tags" aria-hidden="true">${tags.map((t, i) => `<li class="t${i + 1}">${bi(t)}</li>`).join('')}</ul>
<div class="hero-text">
<p class="chip">${bi(clinic.taglines[0])}</p>
<h1>${biRaw('شوگر، دماغ اور اعصاب کا علاج — اب <em>جام پور</em> میں', 'Diabetes, brain and nerve care — now in <em>Jampur</em>')}</h1>
<p class="lead">${bi(clinic.about)}</p>
<div class="actions"><a class="btn btn-white" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}${ARROW}</a><a class="btn btn-line" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div>
</div>
<div class="glass hero-visit">
<p class="glass-k"><span>${bi({ ur: 'کلینک کے دن', en: 'Visiting days' })}</span><span class="live">${bi({ ur: 'ہفتہ اور اتوار', en: 'Sat & Sun' })}</span></p>
<p id="next-clinic" class="next-clinic" aria-live="polite"></p>
<a class="pill" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}${ARROW}</a>
</div>
</div>
</section>

<section id="emergency-strip" class="wrap">
<div class="strip">
<svg class="strip-ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4m0 3v.01"/></svg>
<h2>${biRaw('فالج کی علامت دیکھیں؟ وقت ضائع نہ کریں — <b>فوراً ہسپتال جائیں</b>', 'Signs of a stroke? Don’t lose time — <b>go to hospital now</b>')}</h2>
<ul class="chips">${emergency.stroke.items.slice(0, 3).map((x) => `<li>${bi(x)}</li>`).join('')}</ul>
<button type="button" class="btn btn-light" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do in an emergency' })}</button>
</div>
</section>

<section id="when" class="wrap sec rv">
<div class="sec-head"><div><p class="chip">${bi({ ur: 'رہنمائی', en: 'Guide' })}</p><h2>${biRaw('کب <em>کہاں</em> جائیں؟', 'Where should you <em>go</em>?')}</h2></div></div>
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
  ], `<a class="btn btn-white" href="#book">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}${ARROW}</a>`)}
<div data-homecare hidden>${lane('lane-green', homeCare.title, homeCare.items, '')}</div>
</div>
</section>

<section id="amraz" class="band rv">
<div class="wrap">
<div class="sec-head"><div><p class="chip">${bi({ ur: 'بیماریاں', en: 'Conditions' })}</p><h2>${biRaw('ہر بیماری کی ایک <em>کہانی</em> ہے۔', 'Every illness has a <em>story</em>.')}</h2></div>
<p class="lead">${bi({ ur: 'تصویر پر ٹچ کریں اور کہانی پڑھیں: علامات کیا ہیں، کون سی بات غلط فہمی ہے، اور کب فوراً ہسپتال جانا ہے۔', en: 'Tap a picture to read its story: the signs, the common myths, and when to go to hospital at once.' })}</p></div>
<ul class="tiles">${chapters.map((c, i) => `<li style="--i:${i % 4}"><a href="/amraz/${c.slug}.html"><span class="tile-n n">${String(i + 1).padStart(2, '0')}</span><span class="tile-t">${bi(c.title)}</span><img class="drawing" src="/assets/art/${c.art}.svg" alt="" width="320" height="240" loading="lazy" decoding="async" style="view-transition-name: art-${esc(c.slug)}"><span class="tile-s">${bi(c.tagline)}</span></a></li>`).join('')}</ul>
</div>
</section>

<section class="storyline" aria-label="${esc('Remember')}">
<p class="chip">${bi({ ur: 'یاد رکھیں', en: 'Remember' })}</p>
<p class="statement">${biRaw('بیماری جلد پہچان لی جائے تو علاج آسان ہو جاتا ہے۔ <span class="dim">ہر ہفتے اور اتوار، بہاولپور کے ماہر ڈاکٹر جام پور میں خود معائنہ کرتے ہیں۔</span>', 'Caught early, illness is easier to treat. <span class="dim">Every Saturday and Sunday, a consultant from Bahawalpur sees patients in Jampur.</span>')}</p>
</section>

<section id="book" class="mist">
<div class="wrap">
<div class="sec-head"><h2>${biRaw('وقت لینا <em>آسان</em> ہے', 'Booking is <em>easy</em>')}</h2><p class="lead">${bi({ ur: 'دن، تکلیف اور نام چنیں۔ بس تین قدم۔', en: 'Pick a day, the problem and your name. Just three steps.' })}</p></div>
<ol class="steps">
<li><span class="num n">01</span><h3>${bi({ ur: 'وقت لیں', en: 'Book' })}</h3><p>${biRaw(`نیچے فارم بھریں یا <span class="n">${esc(clinic.phoneDisplay)}</span> پر کال کریں۔ تصدیق کا انتظار ضروری نہیں۔`, `Fill in the form below or call <span class="n">${esc(clinic.phoneDisplay)}</span>. No need to wait for a confirmation.`)}</p></li>
<li><span class="num n">02</span><h3>${bi({ ur: 'مقررہ دن آئیں', en: 'Come on your day' })}</h3><p>${bi({ ur: `${sat.day.ur}: ${sat.time.ur}۔ ${sun.day.ur}: ${sun.time.ur}۔`, en: `${sat.day.en} ${sat.time.en}. ${sun.day.en} ${sun.time.en}.` })}</p></li>
<li><span class="num n">03</span><h3>${bi({ ur: 'پرانی رپورٹس ساتھ لائیں', en: 'Bring old reports' })}</h3><p>${bi({ ur: 'نسخے، دواؤں کے پیکٹ، اور گھر پر چیک کی ہوئی شوگر یا بلڈ پریشر کی ریڈنگز۔', en: 'Prescriptions, medicine packets, and sugar or blood pressure readings from home.' })}</p></li>
</ol>
<div id="booking-app" class="card booking" aria-live="polite" data-clinic="${esc(JSON.stringify({ address: clinic.address, phone: clinic.phone, phoneDisplay: clinic.phoneDisplay }))}"></div>
<script type="module" src="/assets/js/booking.js"></script>
<noscript><p class="card">${bi({ ur: 'وقت لینے کے لیے واٹس ایپ کریں یا فون کریں:', en: 'To book, WhatsApp or call:' })} <a href="https://wa.me/${esc(clinic.wa)}">WhatsApp</a> · <a href="tel:${esc(clinic.phone)}" class="n">${esc(clinic.phoneDisplay)}</a></p></noscript>
<script type="application/json" id="problems">${JSON.stringify(problems).replace(/</g, '\\u003c')}</script>
<template id="problem-icons">${icons}</template>
</div>
</section>

<section id="clinic" class="rv">
<div class="split">
<div class="split-text">
<p class="chip">${bi({ ur: 'آپ کے ڈاکٹر', en: 'Your doctors' })}</p>
<h2>${bi(waseem.name)}</h2>
<p class="role">${bi(waseem.role)}</p>
<ul class="creds">${waseem.credentials.map((c) => `<li>${CHECK}<span>${bi(c)}</span></li>`).join('')}</ul>
<div class="doc2"><span class="avatar" aria-hidden="true">${bi(initial(fatima))}</span><p><b>${bi(fatima.name)}</b><small>${bi(fatima.role)} · ${fatima.credentials.map((c) => bi(c)).join(' · ')}</small></p></div>
</div>
<div class="split-photo"><img src="/assets/img/dr-waseem.webp" alt="${esc(waseem.name.en)}" width="600" height="1062" loading="lazy" decoding="async"><p class="mark n" aria-hidden="true">Dr. Waseem</p></div>
</div>
<div class="wrap sec">
<div class="sec-head"><div><p class="chip">${bi({ ur: 'سہولیات', en: 'Services' })}</p><h2>${bi({ ur: 'کلینک میں کیا ہوتا ہے', en: 'What the clinic does' })}</h2></div><p class="lead">${bi({ ur: 'معائنے کے ساتھ کلینک پر یہ سہولیات بھی موجود ہیں۔', en: 'Along with the consultation, the clinic offers:' })}</p></div>
<ul class="services">${clinic.services.map((s) => `<li>${inlineIcon(s.icon)}<h3>${bi(s.title)}</h3><p>${bi(s.text)}</p></li>`).join('')}</ul>
</div>
</section>

<section id="visit" class="wrap sec rv">
<div class="sec-head"><div><p class="chip">${bi({ ur: 'ملاقات', en: 'Visit' })}</p><h2>${bi({ ur: 'پتہ اور اوقات', en: 'Address and timings' })}</h2></div></div>
<div class="visit">
<div class="card"><h3>${bi({ ur: 'اوقات', en: 'Timings' })}</h3><ul class="hours">${clinic.hours.map((h) => `<li data-weekday="${h.weekday}"><b>${bi(h.day)}</b><span>${bi(h.time)}</span></li>`).join('')}</ul></div>
<div class="card"><h3>${bi({ ur: 'پتہ', en: 'Address' })}</h3><p>${bi(clinic.address)}</p>
<div class="actions"><a class="btn btn-line" href="${esc(clinic.mapUrl)}" target="_blank" rel="noopener">${bi({ ur: 'نقشہ کھولیں', en: 'Open map' })}</a></div></div>
<div class="card"><h3>${bi({ ur: 'فون اور واٹس ایپ', en: 'Phone and WhatsApp' })}</h3><p class="n big-num">${esc(clinic.phoneDisplay)}</p>
<div class="actions"><a class="btn btn-white" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })}</a><a class="btn btn-teal" href="https://wa.me/${esc(clinic.wa)}">WhatsApp</a><button type="button" class="btn btn-line" data-copy="${esc(clinic.phoneDisplay)}">${bi({ ur: 'نمبر کاپی کریں', en: 'Copy number' })}</button></div></div>
</div>
</section>

<section id="faq" class="wrap sec rv">
<div class="sec-head"><div><p class="chip">${bi({ ur: 'سوالات', en: 'Questions' })}</p><h2>${bi({ ur: 'عام سوالات', en: 'Common questions' })}</h2></div></div>
<div class="faq">${clinic.faq.map((q, i) => `<details${i ? '' : ' open'}><summary>${bi(q.q)}</summary><p>${bi(q.a)}</p></details>`).join('')}</div>
</section>`;
}
