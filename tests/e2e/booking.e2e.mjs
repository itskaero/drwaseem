import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, browser, routeSettings } from './helpers.mjs';

let srv, b;
before(async () => { srv = await startServer(); b = await browser(); });
after(async () => { await b?.close(); await srv?.close(); });

// Thursday 17 Dec 2026, 10:00 in Jampur: the next clinic days are Sat 19 and Sun 20.
const NOW = new Date('2026-12-17T05:00:00Z');

async function open(settings, { hash = '#book', book } = {}) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.clock.setFixedTime(NOW);
  if (settings !== undefined) await routeSettings(p, settings);
  const requests = [];
  await p.route('**/book', async (route) => {
    requests.push(route.request().postDataJSON());
    if (book === 'abort') return route.abort();
    await new Promise((r) => setTimeout(r, 150));
    if (book && typeof book === 'object') return route.fulfill({ status: book.status, contentType: 'application/json', body: JSON.stringify(book.body) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, n: 7, date: requests.at(-1).date, existing: false }) });
  });
  await p.goto(`${srv.base}/${hash}`);
  await p.waitForSelector('#booking-app [name="date"]', { state: 'attached' });
  return { p, requests };
}

async function fill(p, { problem = 'migraine', phone = '0316 3368734' } = {}) {
  await p.check('#booking-app [name="date"][value="2026-12-19"]');
  await p.check(`#booking-app [name="problem"][value="${problem}"]`);
  await p.fill('#booking-app [name="name"]', 'احمد علی');
  await p.fill('#booking-app [name="phone"]', phone);
}

const shown = (p, sel) => p.locator(sel).isVisible();

test('happy path with the number hidden shows the arrival-order line', async () => {
  const { p, requests } = await open(undefined);
  await fill(p);
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-done');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].phone, '03163368734');
  assert.equal(await shown(p, '#booking-app [data-queue="off"]'), true);
  assert.equal(await shown(p, '#booking-app [data-queue="on"]'), false);
  assert.match(await p.textContent('#booking-app [data-queue="off"]'), /آمد کی ترتیب سے/);
});

test('queue number shows when switched on', async () => {
  const { p } = await open({ showQueueNumber: true });
  await fill(p);
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-done');
  assert.equal(await shown(p, '#booking-app [data-queue="on"]'), true);
  assert.match(await p.textContent('#booking-app [data-queue="on"]'), /7/);
  assert.equal(await shown(p, '#booking-app [data-queue="off"]'), false);
});

test('stroke → yes opens the emergency steps and books nothing', async () => {
  const { p, requests } = await open(undefined);
  await p.check('#booking-app [name="problem"][value="stroke"]');
  await p.click('#booking-app [data-now="yes"]');
  assert.equal(await p.evaluate(() => document.getElementById('emergency').open), true);
  assert.equal(await shown(p, '#booking-app [name="name"]'), false);
  assert.equal(requests.length, 0);
});

test('stroke → no carries on to the details', async () => {
  const { p } = await open(undefined);
  await p.check('#booking-app [name="problem"][value="stroke"]');
  await p.click('#booking-app [data-now="no"]');
  assert.equal(await shown(p, '#booking-app [name="name"]'), true);
});

test('double-clicking submit sends one request', async () => {
  const { p, requests } = await open(undefined);
  await fill(p);
  await p.dblclick('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-done');
  assert.equal(requests.length, 1);
});

test('when the server cannot be reached, WhatsApp and call are offered', async () => {
  const { p } = await open(undefined, { book: 'abort' });
  await fill(p);
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app a[href^="https://wa.me/923163368734?text="]');
  assert.equal(await shown(p, '#booking-app a[href^="tel:"]'), true);
});

test('#book?problem=migraine pre-selects migraine', async () => {
  const { p } = await open(undefined, { hash: '#book?problem=migraine' });
  assert.equal(await p.isChecked('#booking-app [name="problem"][value="migraine"]'), true);
});

test('a phone typed in Urdu digits is accepted', async () => {
  const { p, requests } = await open(undefined);
  await fill(p, { phone: '۰۳۱۶ ۳۳۶۸۷۳۴' });
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-done');
  assert.equal(requests.length, 1);
});

test('a bad phone shows an inline error and sends nothing', async () => {
  const { p, requests } = await open(undefined);
  await fill(p, { phone: '12345' });
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-err:not(:empty)');
  assert.equal(requests.length, 0);
});

test('closed days are disabled and show the reason', async () => {
  const { p } = await open({ closed: [{ date: '2026-12-19', ur: 'چھٹی', en: 'Holiday' }] });
  assert.equal(await p.isDisabled('#booking-app [name="date"][value="2026-12-19"]'), true);
  assert.match(await p.textContent('#booking-app'), /چھٹی/);
});

test('the booking form does not stretch the page sideways (RTL)', async () => {
  const { p } = await open(undefined);
  const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, x: scrollX }));
  assert.ok(m.sw <= m.cw, `scrollWidth ${m.sw} > clientWidth ${m.cw}`);
  assert.equal(m.x, 0);
});

for (const [label, status, body] of [['a full day', 409, { ok: false, error: 'full' }], ['a rate limit', 429, { ok: false, error: 'rate' }], ['a stale day', 400, { ok: false, error: 'date' }]]) {
  test(`${label} still offers WhatsApp and call (never a dead end)`, async () => {
    const { p } = await open(undefined, { book: { status, body } });
    await fill(p);
    await p.click('#booking-app [type="submit"]');
    await p.waitForSelector('#booking-app .b-msg a[href^="https://wa.me/923163368734?text="]');
    assert.equal(await shown(p, '#booking-app .b-msg a[href^="tel:"]'), true);
  });
}

test('an autofilled honeypot does not silently do nothing', async () => {
  const { p, requests } = await open(undefined);
  await fill(p);
  await p.evaluate(() => { document.querySelector('#booking-app [name="website"]').value = 'x'; });
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-msg a[href^="https://wa.me/923163368734?text="]');
  assert.equal(requests.length, 0);
});

test('a phone already booked that day says so and offers WhatsApp for another family member', async () => {
  const { p } = await open(undefined, { book: { status: 200, body: { ok: true, n: 3, date: '2026-12-19', existing: true } } });
  await fill(p);
  await p.click('#booking-app [type="submit"]');
  await p.waitForSelector('#booking-app .b-done');
  assert.match(await p.textContent('#booking-app .b-done'), /پہلے سے/);
  assert.equal(await shown(p, '#booking-app .b-done a[href^="https://wa.me/923163368734?text="]'), true);
  assert.equal(await p.locator('#booking-app a[href^="https://wa.me/?text="]').count(), 0, 'no self-share of a name that may not match the stored booking');
});
