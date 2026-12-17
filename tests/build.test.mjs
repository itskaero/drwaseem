import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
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
    const tag = h.match(new RegExp(`<section[^>]*data-emergency="${c.slug}"[^>]*data-source="${c.emergency.source}"[^>]*>`))?.[0];
    assert.ok(tag, c.slug);
    // posted emergency guidance must show even if scripts fail; drafts stay hidden until the owner turns them on
    assert.equal(/\shidden/.test(tag), c.emergency.source !== 'post', `${c.slug} hidden only when draft`);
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
    const story = h.match(/<p class="story">([\s\S]*?)<\/p>/)?.[1] ?? '';
    const ur = story.match(/<span class="u" lang="ur">([\s\S]*?)<\/span><span class="e"/)?.[1] ?? '';
    assert.ok((ur.match(/<span class="s">/g) || []).length >= 2, `${c.slug} story is split into sentences`);
    const plain = ur.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    assert.equal(plain, c.notice.text.ur.replace(/\s+/g, ' ').trim(), `${c.slug} story text intact`);
  }
});

test('chapter opens on a stage with its drawing, orbit and page counter', () => {
  const sorted = [...chapters].sort((a, b) => a.order - b.order);
  sorted.forEach((c, i) => {
    const h = read(`amraz/${c.slug}.html`);
    const stage = h.slice(h.indexOf('class="stage'), h.indexOf('id="signs"'));
    assert.match(stage, /class="art-frame"/);
    assert.match(stage, /<svg class="orbit"/);
    assert.match(stage, /<svg class="drawing"/);
    assert.ok(stage.includes(`${i + 1} / ${sorted.length}`), `${c.slug} counter`);
    assert.match(stage, /<h1>/);
  });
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

import { PROBLEM_SLUGS } from '../assets/js/problems.js';

test('home page sections are in story order', () => {
  run();
  const h = read('index.html');
  const ids = ['top', 'emergency-strip', 'when', 'amraz', 'book', 'clinic', 'visit', 'faq'];
  const at = ids.map((id) => h.indexOf(`id="${id}"`));
  at.forEach((v, i) => assert.ok(v > 0, `missing #${ids[i]}`));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test('home links every chapter and hides the home-care lane', () => {
  const h = read('index.html');
  for (const c of chapters) {
    const links = h.match(new RegExp(`href="/amraz/${c.slug}\\.html"`, 'g')) || [];
    assert.equal(links.length, 1, `${c.slug}: one tile`);
  }
  const tiles = h.slice(h.indexOf('class="tiles"'), h.indexOf('id="book"'));
  const imgs = tiles.match(/<img class="drawing" src="\/assets\/art\/[a-z-]+\.svg"[^>]*loading="lazy"/g) || [];
  assert.equal(imgs.length, 11, 'each tile shows its drawing as a lazy image (keeps the home DOM small)');
  assert.match(h, /<div[^>]*data-homecare[^>]*hidden/);
  assert.match(h, /href="tel:\+923163368734"/);
  assert.match(h, /wa\.me\/923163368734/);
  assert.doesNotMatch(h, /<audio/);
  assert.match(h, /<dialog id="emergency"/);
  assert.doesNotMatch(h, /\{\{|<!--#include/);
});

test('home embeds the 12 bookable problems in order', () => {
  const h = read('index.html');
  const m = h.match(/<script type="application\/json" id="problems">([\s\S]*?)<\/script>/);
  assert.ok(m, 'problems json');
  const items = JSON.parse(m[1]);
  assert.deepEqual(items.map((x) => x.slug), PROBLEM_SLUGS);
  for (const x of items) assert.ok(x.title.ur && x.title.en && x.icon);
  assert.match(h, /<template id="problem-icons">/);
  for (const x of items) assert.ok(h.includes(`data-icon="${x.icon}"`), x.icon);
});

test('settings-controlled booking lines ship hidden', () => {
  const h = read('index.html');
  assert.match(h, /id="booking-app"/);
  assert.match(h, /<noscript>[\s\S]*wa\.me\/923163368734[\s\S]*<\/noscript>/);
});

test('a tile picture and its chapter hero share a view-transition name, so tapping morphs one into the other', () => {
  const home = read('index.html');
  for (const c of chapters) {
    const name = `art-${c.slug}`;
    assert.match(home, new RegExp(`<img class="drawing" src="/assets/art/${c.art}\\.svg"[^>]*view-transition-name: ${name}`), c.slug);
    assert.match(read(`amraz/${c.slug}.html`), new RegExp(`class="art-frame" style="view-transition-name: ${name}"`), c.slug);
  }
  assert.match(readFileSync(new URL('assets/css/site.css', root), 'utf8'), /@view-transition\s*\{\s*navigation:\s*auto/);
});

test('each chapter ends with a next-story card showing the next picture', () => {
  const sorted = [...chapters].sort((a, b) => a.order - b.order);
  sorted.slice(0, -1).forEach((c, i) => {
    const next = sorted[i + 1];
    const h = read(`amraz/${c.slug}.html`);
    assert.match(h, new RegExp(`<a class="next-story" href="/amraz/${next.slug}\\.html" rel="next">[\\s\\S]*?src="/assets/art/${next.art}\\.svg"`), c.slug);
  });
});

test('every page reads in Noto Nastaliq Urdu, the standard print style', () => {
  for (const p of ['index.html', 'amraz/stroke.html', 'doctor/index.html']) {
    const h = read(p);
    assert.match(h, /family=Noto\+Nastaliq\+Urdu/, p);
    assert.doesNotMatch(h, /Gulzar/, p);
  }
  const css = readFileSync(new URL('assets/css/site.css', root), 'utf8');
  assert.match(css, /"Noto Nastaliq Urdu"/);
  assert.doesNotMatch(css, /Gulzar/);
});

test('home hero shows the doctor cut out of his photo, with two blurred echoes', () => {
  const h = read('index.html');
  const hero = h.slice(h.indexOf('id="top"'), h.indexOf('id="emergency-strip"'));
  assert.match(hero, /<img class="hero-doc" src="\/assets\/img\/dr-waseem-cutout\.webp" alt="[^"]+"/);
  assert.equal((hero.match(/class="hero-ghost[^"]*"[^>]*alt=""/g) || []).length, 2, 'echoes are hidden from screen readers');
  assert.match(hero, /id="next-clinic"/);
  assert.ok(existsSync(new URL('assets/img/dr-waseem-cutout.webp', root)));
});

test('home has the story line between the conditions and booking', () => {
  const h = read('index.html');
  const at = h.indexOf('class="storyline');
  assert.ok(at > h.indexOf('id="amraz"') && at < h.indexOf('id="book"'));
});
