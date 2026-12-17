import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { bi, fill, includes, inlineArt, inlineIcon } from '../tools/render.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const run = () => execFileSync(process.execPath, ['tools/build.mjs'], { cwd: root, stdio: 'pipe' });
const chapters = readdirSync(new URL('content/chapters/', root)).map((f) => JSON.parse(read(`content/chapters/${f}`)));

test('bi escapes and pairs', () => {
  assert.equal(bi({ ur: 'ا<', en: 'a&' }), '<span class="u" lang="ur">ا&lt;</span><span class="e" lang="en">a&amp;</span>');
});

test('fill escapes, triple-brace is raw, dotted paths resolve, missing is empty', () => {
  assert.equal(fill('{{x}}|{{{x}}}|{{a.b}}|{{nope.x}}', { x: '<b>', a: { b: 'c"d' } }), '&lt;b&gt;|<b>|c&quot;d|');
});

test('includes resolves partials recursively', () => {
  const dir = new URL('src/partials/', root);
  const out = includes('<!--#include bottom-bar-->', dir);
  assert.doesNotMatch(out, /<!--#include/);
  assert.match(out, /data-open-emergency/);
});

test('inline art and icons are hidden from screen readers', () => {
  assert.match(inlineArt('stroke'), /^<svg[^>]*aria-hidden="true"[^>]*focusable="false"/);
  assert.match(inlineIcon('speech'), /^<svg[^>]*aria-hidden="true"/);
});

test('build writes 11 chapter pages', () => {
  run();
  assert.equal(readdirSync(new URL('amraz/', root)).filter((f) => f.endsWith('.html')).length, 11);
});

test('each chapter page has ordered scenes and hidden emergency', () => {
  for (const c of chapters) {
    const h = read(`amraz/${c.slug}.html`);
    assert.match(h, new RegExp(`<section[^>]*data-emergency="${c.slug}"[^>]*data-source="${c.emergency.source}"[^>]*hidden`), c.slug);
    const [n, s, e, k] = ['id="notice"', 'id="signs"', 'data-emergency=', 'id="clinic-cta"'].map((x) => h.indexOf(x));
    assert.ok(n > 0 && n < s && s < e && e < k, `${c.slug} scene order`);
    if (c.myth) assert.ok(h.indexOf('id="myth"') > s && h.indexOf('id="myth"') < e, `${c.slug} myth position`);
    else assert.doesNotMatch(h, /id="myth"/);
    assert.match(h, /<html lang="ur" dir="rtl">/);
    assert.match(h, /<dialog id="emergency"/);
    assert.match(h, new RegExp(`href="/#book\\?problem=${c.slug}"`));
    assert.match(h, /href="tel:\+923163368734"/);
    assert.match(h, /data-open-emergency/);
    assert.doesNotMatch(h, /\{\{|<!--#include/);
    assert.ok(h.includes(c.notice.text.ur.replace(/'/g, '&#39;')), `${c.slug} story text`);
  }
});

test('prev/next links walk the chapters in order', () => {
  const sorted = [...chapters].sort((a, b) => a.order - b.order);
  const h = read(`amraz/${sorted[1].slug}.html`);
  assert.match(h, new RegExp(`href="/amraz/${sorted[0].slug}.html"[^>]*rel="prev"`));
  assert.match(h, new RegExp(`href="/amraz/${sorted[2].slug}.html"[^>]*rel="next"`));
});

test('build is deterministic', () => {
  run();
  const a = read('amraz/stroke.html');
  run();
  assert.equal(read('amraz/stroke.html'), a);
});
