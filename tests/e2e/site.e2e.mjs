import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, browser, routeSettings } from './helpers.mjs';

let srv, b;
before(async () => { srv = await startServer(); b = await browser(); });
after(async () => { await b?.close(); await srv?.close(); });

const page = async (opts = {}) => (await b.newContext({ viewport: { width: 390, height: 844 }, ...opts })).newPage();
const visible = (p, sel) => p.locator(sel).isVisible();

test('default settings: posted emergency shows, draft stays hidden', async () => {
  const p = await page();
  await p.goto(`${srv.base}/amraz/stroke.html`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-emergency="stroke"]'), true);
  await p.goto(`${srv.base}/amraz/restless-legs.html`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-emergency="restless-legs"]'), false);
});

test('settings unavailable: same safe defaults', async () => {
  const p = await page();
  await routeSettings(p, null);
  await p.goto(`${srv.base}/amraz/stroke.html`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-emergency="stroke"]'), true);
  await p.goto(`${srv.base}/amraz/restless-legs.html`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-emergency="restless-legs"]'), false);
});

test('a confirmed draft can be switched on', async () => {
  const p = await page();
  await routeSettings(p, { emergency: { 'restless-legs': true } });
  await p.goto(`${srv.base}/amraz/restless-legs.html`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-emergency="restless-legs"]'), true);
});

test('home-care lane follows its switch', async () => {
  const p = await page();
  await routeSettings(p, { showHomeCareLane: true });
  await p.goto(`${srv.base}/`);
  await p.waitForFunction(() => document.documentElement.dataset.settings);
  assert.equal(await visible(p, '[data-homecare]'), true);
});

test('?lang=en switches to English and is remembered', async () => {
  const p = await page();
  await p.goto(`${srv.base}/?lang=en`);
  assert.equal(await p.evaluate(() => document.documentElement.className.includes('en')), true);
  assert.equal(await p.getAttribute('html', 'dir'), 'ltr');
  await p.goto(`${srv.base}/amraz/stroke.html`);
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.click('[data-lang-toggle]');
  assert.equal(await p.getAttribute('html', 'dir'), 'rtl');
  await p.reload();
  assert.equal(await p.getAttribute('html', 'lang'), 'ur');
});

test('next clinic line on a Saturday afternoon says open until 10', async () => {
  const p = await page();
  await p.clock.setFixedTime(new Date('2026-12-19T12:00:00Z'));
  await p.goto(`${srv.base}/`);
  await p.waitForFunction(() => document.getElementById('next-clinic').textContent.trim().length > 0);
  assert.match(await p.textContent('#next-clinic'), /10/);
  assert.equal(await p.evaluate(() => document.getElementById('next-clinic').classList.contains('open')), true);
});

test('emergency sheet opens from the bottom bar and closes with Esc', async () => {
  const p = await page();
  await p.goto(`${srv.base}/amraz/migraine.html`);
  await p.click('.bottombar [data-open-emergency]');
  assert.equal(await p.evaluate(() => document.getElementById('emergency').open), true);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.getElementById('emergency').open), false);
  await p.click('.bottombar [data-open-emergency]');
  await p.click('#emergency [data-close]');
  assert.equal(await p.evaluate(() => document.getElementById('emergency').open), false);
});

test('reduced motion: no animations run and content is visible', async () => {
  const p = await page({ reducedMotion: 'reduce' });
  await p.goto(`${srv.base}/amraz/stroke.html`);
  await p.mouse.wheel(0, 2000);
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  assert.equal(await visible(p, '#signs'), true);
});

test('drawings animate when motion is allowed', async () => {
  const p = await page();
  await p.goto(`${srv.base}/amraz/stroke.html`);
  await p.waitForFunction(() => document.querySelector('.art-frame.play'));
  assert.ok(await p.evaluate(() => document.getAnimations().length) > 0);
});

test('if main.js never loads, story content and posted emergencies still appear', async () => {
  const p = await page();
  await p.route('**/assets/js/main.js', (r) => r.abort());
  await p.goto(`${srv.base}/amraz/stroke.html`);
  await p.waitForTimeout(4600);
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('signs')).opacity), '1');
  assert.equal(await visible(p, '[data-emergency="stroke"]'), true);
});

test('without JavaScript a posted emergency is shown and a draft is not', async () => {
  const p = await page({ javaScriptEnabled: false });
  await p.goto(`${srv.base}/amraz/stroke.html`);
  assert.equal(await visible(p, '[data-emergency="stroke"]'), true);
  await p.goto(`${srv.base}/amraz/restless-legs.html`);
  assert.equal(await visible(p, '[data-emergency="restless-legs"]'), false);
});

test('every visible button is at least 56px tall (elderly thumbs)', async () => {
  const p = await page();
  for (const path of ['/', '/amraz/stroke.html']) {
    await p.goto(`${srv.base}${path}`);
    await p.waitForFunction(() => document.documentElement.dataset.settings);
    const small = await p.evaluate(() => [...document.querySelectorAll('.btn, .close, .bb')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => [el.className, Math.round(el.getBoundingClientRect().height)])
      .filter(([, h]) => h < 56));
    assert.deepEqual(small, [], path);
  }
});

// Nastaliq letters rise and fall well outside their line box. Any box that clips (overflow or
// line-clamp) must leave room around Urdu text, or words lose their tops, tails or whole letters.
test('no Urdu text sits against a clipping edge', async () => {
  for (const width of [360, 1280]) {
    const p = await page({ viewport: { width, height: 800 } });
    for (const path of ['/', '/amraz/stroke.html', '/amraz/diabetes.html', '/#book?problem=migraine']) {
      await p.goto(`${srv.base}${path}`);
      await p.waitForFunction(() => document.documentElement.dataset.settings);
      await p.evaluate(() => document.querySelectorAll('.rv').forEach((e) => e.classList.add('in')));
      const hits = await p.evaluate(() => {
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const t = walker.currentNode;
          const el = t.parentElement;
          if (!/[\u0600-\u06FF]/.test(t.textContent) || el.closest('.sr, [hidden], template, script, [data-decor]')) continue;
          if (!el.getClientRects().length) continue;
          const r = document.createRange();
          r.selectNodeContents(t);
          const rects = [...r.getClientRects()].filter((x) => x.width && x.height);
          if (!rects.length) continue;
          const top = Math.min(...rects.map((x) => x.top)), bottom = Math.max(...rects.map((x) => x.bottom));
          const left = Math.min(...rects.map((x) => x.left)), right = Math.max(...rects.map((x) => x.right));
          for (let a = el; a && a !== document.body; a = a.parentElement) {
            const cs = getComputedStyle(a);
            if (!/hidden|clip|auto|scroll/.test(cs.overflowX + cs.overflowY) && cs.webkitLineClamp === 'none') continue;
            const box = a.getBoundingClientRect();
            if (top - box.top < 6 || box.bottom - bottom < 8 || left < box.left - 1 || right > box.right + 1)
              out.push(`${a.className} ⊃ "${t.textContent.trim().slice(0, 24)}"`);
            break;
          }
        }
        return [...new Set(out)];
      });
      assert.deepEqual(hits, [], `${width}px ${path}`);
    }
    await p.close();
  }
});

test('hero labels and the visit card never cover the headline, text or buttons', async () => {
  for (const [lang, width] of [['ur', 1280], ['en', 1280], ['ur', 960], ['en', 960]]) {
    const p = await page({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    await p.goto(`${srv.base}/?lang=${lang}`);
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    const hits = await p.evaluate(() => {
      const r = (el) => el.getBoundingClientRect();
      const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const cards = [...document.querySelectorAll('.hero-visit, .hero-tags li')];
      const others = [...document.querySelectorAll('.hero-text > *')];
      return cards.flatMap((c) => others.filter((o) => meet(r(c), r(o))).map((o) => `${c.className} × ${o.className || o.tagName}`));
    });
    assert.deepEqual(hits, [], `${lang} ${width}px: overlapping hero pieces`);
    await p.context().close();
  }
});
