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
