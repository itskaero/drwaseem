import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer, browser } from './helpers.mjs';

let srv, b;
before(async () => { srv = await startServer(); b = await browser(); });
after(async () => { await b?.close(); await srv?.close(); });

const LIST = {
  days: [
    { date: '2026-12-19', weekday: 6, open: '15:00', close: '22:00', closed: null, entries: [
      { n: 2, name: 'بیگم صاحبہ', phone: '03001234567', forWhom: 'والدہ', problem: 'stroke', lang: 'ur' },
      { n: 1, name: 'Ahmed Ali', phone: '03163368734', forWhom: '', problem: 'migraine', lang: 'en' },
    ] },
    { date: '2026-12-20', weekday: 0, open: '09:00', close: '17:00', closed: null, entries: [] },
  ],
};

async function open() {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const seen = [];
  await p.route('**/list', (route) => {
    const auth = route.request().headers().authorization;
    seen.push(auth);
    return auth === 'Bearer right'
      ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LIST) })
      : route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'auth' }) });
  });
  await p.goto(`${srv.base}/doctor/`);
  return { p, seen };
}

async function login(p, pw) {
  await p.fill('#dpw', pw);
  await p.click('#login [type="submit"]');
}

test('a wrong password shows an error and stores nothing', async () => {
  const { p } = await open();
  await login(p, 'wrong');
  await p.waitForSelector('#login .d-err:not(:empty)');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('dpw')), null);
  assert.equal(await p.isVisible('#login'), true);
});

test('the right password shows a tab per day with rows in queue order', async () => {
  const { p, seen } = await open();
  await login(p, 'right');
  await p.waitForSelector('#list [role="tab"]');
  assert.equal(await p.locator('#list [role="tab"]').count(), 2);
  assert.equal(seen.at(-1), 'Bearer right');
  const ns = await p.locator('#list [role="tabpanel"]:not([hidden]) .d-n').allTextContents();
  assert.deepEqual(ns.map((s) => s.trim()), ['1', '2']);
  assert.equal(await p.getAttribute('#list [role="tabpanel"]:not([hidden]) .d-row >> nth=0 >> a[href^="tel:"]', 'href'), 'tel:03163368734');
  assert.match(await p.getAttribute('#list [role="tabpanel"]:not([hidden]) .d-row >> nth=0 >> a[href*="wa.me"]', 'href'), /wa\.me\/923163368734/);
  assert.match(await p.textContent('#list [role="tab"] >> nth=0'), /2/);
});

test('reloading in the same session skips the password form', async () => {
  const { p } = await open();
  await login(p, 'right');
  await p.waitForSelector('#list [role="tab"]');
  await p.reload();
  await p.waitForSelector('#list [role="tab"]');
  assert.equal(await p.isVisible('#login'), false);
});

test('a 401 later clears the session and asks again', async () => {
  const { p } = await open();
  await p.evaluate(() => sessionStorage.setItem('dpw', 'stale'));
  await p.reload();
  await p.waitForSelector('#login .d-err:not(:empty)');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('dpw')), null);
});

test('the doctor page is not indexed and not linked from the site', () => {
  const doc = readFileSync(new URL('../../doctor/index.html', import.meta.url), 'utf8');
  assert.match(doc, /<meta name="robots" content="noindex,nofollow">/);
  const home = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /href="\/doctor/);
});
