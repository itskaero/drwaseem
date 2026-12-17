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

export function renderChapterBody(c, { prev, next, clinic }) {
  const myth = c.myth
    ? `<section id="myth" class="scene myth rv"><div class="card myth-card"><p class="tag">${bi({ ur: 'غلط فہمی', en: 'Myth' })}</p><p class="big">${bi(c.myth.myth)}</p></div><div class="card fact-card"><p class="tag">${bi({ ur: 'حقیقت', en: 'Fact' })}</p><p class="big">${bi(c.myth.fact)}</p></div></section>`
    : '';
  const link = (ch, rel, label) =>
    ch ? `<a href="/amraz/${ch.slug}.html" rel="${rel}" class="pager-${rel}"><small>${bi(label)}</small><b>${bi(ch.title)}</b></a>` : '<span></span>';
  const pager = `<nav class="pager" aria-label="Chapters">${link(prev, 'prev', { ur: 'پچھلی کہانی', en: 'Previous story' })}<a href="/#amraz" class="pager-all">${bi({ ur: 'تمام بیماریاں', en: 'All conditions' })}</a>${link(next, 'next', { ur: 'اگلی کہانی', en: 'Next story' })}</nav>`;
  return `<section id="notice" class="scene notice">
<div class="art-frame">${inlineArt(c.art)}</div>
<div class="notice-text"><p class="kicker">${bi(c.notice.character)}</p><h1>${bi(c.title)}</h1><p class="tagline">${bi(c.tagline)}</p><p class="story">${bi(c.notice.text)}</p></div>
</section>
<section id="signs" class="scene rv"><h2>${bi(c.signsTitle ?? SIGNS_TITLE)}</h2>${list(c.signs, 'signs')}${c.signsNote ? `<p class="note">${bi(c.signsNote)}</p>` : ''}</section>
${myth}
<section class="scene danger" data-emergency="${esc(c.slug)}" data-source="${esc(c.emergency.source)}" hidden>
<h2>${bi({ ur: 'فوراً ہسپتال کب جائیں', en: 'When to go to hospital now' })}</h2><p>${bi(c.emergency.intro)}</p>${list(c.emergency.items, 'danger-list')}
<button type="button" class="btn btn-red" data-open-emergency>${bi({ ur: 'ایمرجنسی میں کیا کریں', en: 'What to do in an emergency' })}</button>
</section>
<section id="clinic-cta" class="scene cta rv"><h2>${bi({ ur: 'کلینک کب آئیں', en: 'When to come to the clinic' })}</h2><p>${bi(c.clinic)}</p>
<div class="actions"><a class="btn btn-primary" href="/#book?problem=${esc(c.slug)}">${bi({ ur: 'وقت لیں', en: 'Book a visit' })}</a><a class="btn btn-ghost" href="tel:${esc(clinic.phone)}">${bi({ ur: 'فون کریں', en: 'Call' })} <span class="n">${esc(clinic.phoneDisplay)}</span></a></div>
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
    body: renderChapterBody(chapter, { prev: ctx.prev, next: ctx.next, clinic: ctx.common.clinic }),
  });
}
