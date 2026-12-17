# Clinic Story Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild drwaseem.online as an Urdu-first, story-led clinic site. It has 11 disease chapters, settings-controlled emergency sections, a booking flow backed by a Cloudflare Worker that writes to a private GitHub repo, and a password-protected doctor list.

**Architecture:**
- **Static site, no framework.** Templates in `src/` plus content JSON in `content/` are rendered by a zero-dependency Node build (`tools/build.mjs`) into committed static HTML (`index.html`, `amraz/*.html`, `doctor/index.html`) served by GitHub Pages.
- **Shared browser + Worker modules.** Small ES modules in `assets/js/` (schedule, booking rules, settings) are used by both the browser and the Worker.
- **Worker** (`worker/`) owns `POST /book` and `GET /list`. It stores one JSON file per clinic day in a private repo via the GitHub Contents API.

**Tech Stack:**
- HTML, CSS, vanilla JS (ES modules), inline SVG + CSS animation
- Node 24 `node:test`; `playwright-core` driving installed Microsoft Edge for e2e
- Cloudflare Workers + Wrangler (via `npx`); Google Fonts Gulzar

**Spec:** `docs/superpowers/specs/2026-12-17-clinic-story-site-design.md`

## Global Constraints

- **Hosting:** GitHub Pages from the public repo; keep `CNAME` (`drwaseem.online`). Add `.nojekyll`. Generated HTML is committed.
- **No runtime dependencies or frameworks.** Dev-only: `playwright-core`. The Worker uses `npx wrangler`.
- **Budget:** home page HTML+CSS+JS ≤ 120 KB gzipped, excluding fonts and images. Lighthouse mobile Performance ≥ 90, Accessibility ≥ 95.
- **Urdu sizing:** Urdu body text ≥ 18 px. Buttons ≥ 56 px tall. Contrast WCAG AA.
- **Motion:** animate only `transform`/`opacity`; pause off-screen; `prefers-reduced-motion` → no motion; no audio anywhere.
- **Privacy:** no patient data in the public repo, `localStorage`, analytics or third-party scripts. The doctor password goes in `sessionStorage` only.
- **Time zone:** Asia/Karachi (fixed UTC+5, no DST) for all date logic.
- **Clinic facts:**
  - Phone `0316 3368734`, WhatsApp `923163368734`
  - New Market, near Bhatti Chowk, Jampur
  - Saturday 3 PM – 10 PM, Sunday 9 AM – 5 PM
- **Credentials:**
  - Dr. Waseem Sajjad Pitafi: MBBS, MD (Internal Medicine); Certified in Clinical Neurology (AKU); Certified in Stroke Management; Consultant Physician, Neurology Department, Bahawal Victoria Hospital, Bahawalpur.
  - Dr. Fatima Tahir: MBBS, FCPS (Community Medicine), General Physician.
- **Done-screen copy (exact):**
  - Queue off: «یہ صرف ملاقات کا وقت ہے۔ مریضوں کو آمد کی ترتیب سے دیکھا جاتا ہے۔» / "This is an appointment only; patients are seen in the order they arrive."
  - Queue on: «وقت پر پہنچیں تو آپ کو اسی ترتیب سے دیکھا جائے گا۔» / "If you arrive on time, you'll be seen in this order."
- **Medical wording:** comes only from `source/` posts and the old `index.html`. The only exceptions are emergency sections tagged `"source":"draft"` and the home-care lane, which are hidden by default.
- **Never committed:** `templates/` and `source/` (add to `.gitignore`).
- **Always visible, regardless of settings:** the red Emergency button/sheet and the home-page stroke strip.
- **Git:** work on branch `story-site`. Commit after each task. **Do not push** until the owner says so.

## Review Focus

1. **Phone typed in Urdu/Arabic-Indic digits (`۰۳۱۶…`), with spaces or with a `+92` prefix.** It should be accepted and normalised to `03XXXXXXXXX`. → test in Task 2.
2. **Double-tap or resubmitting the same booking.** The same phone on the same day returns the same number, with no second entry. → tests in Task 4 and Task 12.
3. **Booking on a clinic day after closing time, or on a phone whose clock is set to another time zone.** Today must not be offered after it closes; dates follow Karachi time. → test in Task 1.
4. **Two people booking the same day at the same moment.** A GitHub `sha` conflict → retry → distinct numbers 1 and 2. → test in Task 4.
5. **`settings.json` fails to load, or a chapter's flag is missing.** Post-sourced emergency sections show and drafts stay hidden. → test in Task 3.

---

## File Structure

```
.gitignore  .nojekyll  package.json  CNAME (keep)
data/settings.json                 owner-edited switches (public)
content/clinic.json                clinic facts, doctors, services, FAQ, timings text
content/emergency.json             always-on emergency sheet (stroke, seizure, breathing/chest)
content/home-care.json             green "look after it at home" lane (draft)
content/chapters/<slug>.json       11 storyboards (schema in Task 5)
assets/js/schedule.js              clinic-day maths (browser + worker)
assets/js/problems.js              PROBLEM_SLUGS (browser + worker)
assets/js/booking-rules.js         normalizePhone, validateBooking, whatsappText (browser + worker)
assets/js/settings.js              loadSettings, isEmergencyVisible, applySettings
assets/js/config.js                API_BASE
assets/js/main.js                  language toggle, reveal/pause, next-clinic line, emergency sheet, copy
assets/js/booking.js               booking UI
assets/js/doctor.js                doctor page
assets/css/site.css                all site styles
assets/art/<art>.svg               chapter drawings + heart/ecg; assets/art/icons/<icon>.svg sign icons
assets/img/                        logo.webp, dr-waseem.webp, dr-waseem-suit.webp
src/home.html  src/chapter.html  src/doctor.html  src/partials/*.html   templates
tools/render.mjs                   pure render helpers (bi, fill, renderChapter, …)
tools/build.mjs                    writes index.html, amraz/*.html, doctor/index.html
tools/serve.mjs                    tiny static server for local + e2e
tools/extract-images.mjs           pulls base64 WebP out of the old index.html
tools/check-budget.mjs             gzip budget check
index.html  amraz/*.html  doctor/index.html   GENERATED, committed
worker/wrangler.toml  worker/src/{index,github,book}.js  worker/DEPLOY.md
tests/*.test.mjs  tests/worker/*.test.mjs  tests/e2e/*.e2e.mjs
```

---

### Task 1: Scaffold, settings file, clinic schedule

**Files:**
- Create: `.gitignore`, `.nojekyll`, `package.json`, `data/settings.json`, `assets/js/schedule.js`
- Test: `tests/schedule.test.mjs`

**Interfaces:**
- Produces:
  - `CLINIC_HOURS = {6:{open:'15:00',close:'22:00'}, 0:{open:'09:00',close:'17:00'}}`
  - `karachiParts(now: Date) → {date:'YYYY-MM-DD', weekday:0..6, minutes:number}`
  - `upcomingClinicDays(now: Date, settings) → Array<{date, weekday:0|6, open, close, closed: null|{ur,en}}>`: exactly `settings.bookingDaysAhead` clinic days. Today is included only while `minutes < close`. Closed days are included and counted.
  - `bookableDates(now, settings) → string[]`: the open ones.
  - `nextClinic(now, settings) → {date, weekday, open, close, isToday, isOpenNow} | null`: the first non-closed day.
- `settings` shape is fixed by `data/settings.json` below.

- [ ] **Step 1: Branch and scaffold.**
  - Run `git switch -c story-site`.
  - `.gitignore`: `node_modules/`, `templates/`, `source/`, `worker/.wrangler/`, `.dev.vars`.
  - `.nojekyll`: empty.
  - `package.json`: `"type":"module"`; scripts `"test":"node --test \"tests/**/*.test.mjs\""`, `"e2e":"node --test \"tests/e2e/*.e2e.mjs\""`, `"build":"node tools/build.mjs"`, `"serve":"node tools/serve.mjs"`, `"budget":"node tools/check-budget.mjs"`; devDependency `playwright-core`.
  - Run `npm i`.
- [ ] **Step 2: Write `data/settings.json`.**

```json
{
  "showQueueNumber": false,
  "showHomeCareLane": false,
  "bookingDaysAhead": 4,
  "maxBookingsPerDay": 100,
  "emergency": {
    "stroke": true, "epilepsy": true, "migraine": true, "sciatica": true, "dementia": true, "cough": true,
    "diabetes": false, "parkinsons": false, "restless-legs": false, "muscle-pain": false, "fever": false
  },
  "closed": []
}
```
*(Fever is `false` because its post has a "don't self-medicate" note, not an emergency box; its section is a draft. This corrects spec §5, which listed it as post-sourced.)*

- [ ] **Step 3: Write failing tests** in `tests/schedule.test.mjs`. Build dates with `new Date('2026-12-19T10:00:00Z')`; 2026-12-19 is a Saturday, and 10:00Z = 15:00 PKT.

```js
const S = { bookingDaysAhead: 4, closed: [] };
test('karachiParts converts UTC to PKT', () => {
  assert.deepEqual(karachiParts(new Date('2026-12-19T19:30:00Z')), { date: '2026-12-20', weekday: 0, minutes: 30 });
});
test('Saturday afternoon includes today', () => {
  assert.deepEqual(bookableDates(new Date('2026-12-19T10:00:00Z'), S), ['2026-12-19','2026-12-20','2026-12-26','2026-12-27']);
});
test('Saturday after 22:00 PKT drops today', () => {
  assert.equal(bookableDates(new Date('2026-12-19T17:00:00Z'), S)[0], '2026-12-20');
});
test('Sunday 17:00 PKT exactly drops Sunday', () => {
  assert.equal(bookableDates(new Date('2026-12-20T12:00:00Z'), S)[0], '2026-12-26');
});
test('closed day is listed but not bookable, still counted', () => {
  const s = { bookingDaysAhead: 4, closed: [{ date: '2026-12-20', ur: 'چھٹی', en: 'Holiday' }] };
  const days = upcomingClinicDays(new Date('2026-12-16T05:00:00Z'), s);
  assert.equal(days.length, 4);
  assert.deepEqual(days[1].closed, { ur: 'چھٹی', en: 'Holiday' });
  assert.deepEqual(bookableDates(new Date('2026-12-16T05:00:00Z'), s), ['2026-12-19','2026-12-26','2026-12-27']);
});
test('nextClinic during Saturday hours is open now', () => {
  const n = nextClinic(new Date('2026-12-19T12:00:00Z'), S);
  assert.equal(n.isToday, true); assert.equal(n.isOpenNow, true);
});
test('nextClinic skips a closed day', () => {
  const s = { bookingDaysAhead: 4, closed: [{ date: '2026-12-19', ur: 'عید', en: 'Eid' }] };
  assert.equal(nextClinic(new Date('2026-12-16T05:00:00Z'), s).date, '2026-12-20');
});
```

- [ ] **Step 4: Run and confirm they fail.** `npm test`. Expected: fails with a module-not-found error for `assets/js/schedule.js`.
- [ ] **Step 5: Implement `assets/js/schedule.js`.** Approach: shift the epoch by +5 h and read the UTC fields. Never use the device's local time.
- [ ] **Step 6: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 7: Commit.** `git add -A && git commit -m "feat: scaffold, settings file, clinic schedule"`

### Task 2: Problem list and booking rules

**Files:**
- Create: `assets/js/problems.js`, `assets/js/booking-rules.js`
- Test: `tests/booking-rules.test.mjs`

**Interfaces:**
- Produces:
  - `PROBLEM_SLUGS = ['stroke','epilepsy','diabetes','migraine','dementia','parkinsons','sciatica','restless-legs','muscle-pain','fever','cough','general']`
  - `normalizePhone(input: string) → string|null`
  - `validateBooking(input, allowedDates: string[]) → {ok:true, value:{date,name,phone,forWhom,problem,lang}} | {ok:false, error:'spam'|'date'|'name'|'phone'|'problem'}`. Checks run in that order. `website` is the honeypot. `forWhom` is optional (trim, ≤ 60 chars, default `''`). `lang` is `'ur'|'en'` (default `'ur'`). `name` is trimmed, 2–60 chars.
  - `whatsappText(value, lang) → string`
  - `CLINIC_WA = '923163368734'`

- [ ] **Step 1: Write failing tests.**

```js
test('normalizePhone accepts common forms', () => {
  for (const s of ['03163368734','0316 3368734','0316-3368734','+92 316 3368734','00923163368734','923163368734','۰۳۱۶۳۳۶۸۷۳۴','٠٣١٦٣٣٦٨٧٣٤'])
    assert.equal(normalizePhone(s), '03163368734', s);
});
test('normalizePhone rejects non-mobile', () => {
  for (const s of ['0423456789','0316336873','abc','']) assert.equal(normalizePhone(s), null, s);
});
const D = ['2026-12-19'];
const ok = { date: '2026-12-19', name: ' علی ', phone: '0316 3368734', problem: 'stroke' };
test('valid booking is normalised', () => {
  assert.deepEqual(validateBooking(ok, D), { ok: true, value: { date: '2026-12-19', name: 'علی', phone: '03163368734', forWhom: '', problem: 'stroke', lang: 'ur' } });
});
test('errors in order', () => {
  assert.equal(validateBooking({ ...ok, website: 'x' }, D).error, 'spam');
  assert.equal(validateBooking({ ...ok, date: '2026-12-20' }, D).error, 'date');
  assert.equal(validateBooking({ ...ok, name: 'a' }, D).error, 'name');
  assert.equal(validateBooking({ ...ok, phone: '123' }, D).error, 'phone');
  assert.equal(validateBooking({ ...ok, problem: 'cancer' }, D).error, 'problem');
});
test('whatsappText contains name, date and phone', () => {
  const t = whatsappText(validateBooking(ok, D).value, 'en');
  assert.match(t, /علی/); assert.match(t, /2026-12-19|19/); assert.match(t, /03163368734/);
});
```

- [ ] **Step 2: Run and confirm they fail.** `npm test`. Expected: the new file fails on import.
- [ ] **Step 3: Implement both modules.**
  - Digit folding maps U+06F0–06F9 and U+0660–0669 to 0–9, then strips `[\s\-()]`.
  - Prefixes `+92`, `0092` and `92` become `0`. The result must match `/^03\d{9}$/`.
  - `whatsappText` follows the old `index.html` message format (its `msg` function), with the weekday and date in the chosen language.
- [ ] **Step 4: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** `git add -A && git commit -m "feat: booking rules shared by site and worker"`

### Task 3: Settings visibility

**Files:**
- Create: `assets/js/settings.js`
- Test: `tests/settings.test.mjs`

**Interfaces:**
- Produces:
  - `SETTINGS_URL = '/data/settings.json'`
  - `loadSettings(fetchFn = fetch) → Promise<object|null>`: uses `cache:'no-cache'`; any error or non-200 returns `null`.
  - `isEmergencyVisible(settings|null, slug, source:'post'|'draft') → boolean`
  - `applySettings(root: Document|Element, settings|null) → void`. It sets `hidden` on:
    - `[data-emergency][data-source]`
    - `[data-homecare]` (shown only when `showHomeCareLane === true`)
    - `[data-queue="on"]` (shown only when `showQueueNumber === true`)
    - `[data-queue="off"]` (the inverse).
- Markup contract used by Tasks 9–12: `<section data-emergency="stroke" data-source="post" hidden>`. Everything settings-controlled ships with `hidden` in the HTML, so drafts never flash.

- [ ] **Step 1: Write failing tests.**

```js
test('null settings: post shows, draft hides', () => {
  assert.equal(isEmergencyVisible(null, 'stroke', 'post'), true);
  assert.equal(isEmergencyVisible(null, 'fever', 'draft'), false);
});
test('missing flag falls back to source', () => {
  const s = { emergency: {} };
  assert.equal(isEmergencyVisible(s, 'cough', 'post'), true);
  assert.equal(isEmergencyVisible(s, 'fever', 'draft'), false);
});
test('explicit flags win', () => {
  const s = { emergency: { stroke: false, fever: true } };
  assert.equal(isEmergencyVisible(s, 'stroke', 'post'), false);
  assert.equal(isEmergencyVisible(s, 'fever', 'draft'), true);
});
test('loadSettings returns null on network error and on 404', async () => {
  assert.equal(await loadSettings(async () => { throw new Error('x'); }), null);
  assert.equal(await loadSettings(async () => new Response('', { status: 404 })), null);
});
test('applySettings toggles hidden', () => {
  const els = { e: { dataset: { emergency: 'fever', source: 'draft' }, hidden: true },
                on: { dataset: { queue: 'on' }, hidden: true }, off: { dataset: { queue: 'off' }, hidden: true } };
  const root = { querySelectorAll: (sel) => sel.includes('emergency') ? [els.e] : sel.includes('"on"') ? [els.on] : sel.includes('"off"') ? [els.off] : [] };
  applySettings(root, { emergency: { fever: true }, showQueueNumber: false });
  assert.equal(els.e.hidden, false); assert.equal(els.on.hidden, true); assert.equal(els.off.hidden, false);
});
```
*(`applySettings` must query with exactly these selectors: `'[data-emergency][data-source]'`, `'[data-homecare]'`, `'[data-queue="on"]'`, `'[data-queue="off"]'`.)*

- [ ] **Step 2: Run and confirm they fail.** `npm test`. Expected: import failure.
- [ ] **Step 3: Implement `assets/js/settings.js`.**
- [ ] **Step 4: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "feat: settings-driven visibility"`

### Task 4: Booking Worker

**Files:**
- Create:
  - `worker/wrangler.toml`
  - `worker/src/github.js`, `worker/src/book.js`, `worker/src/index.js`
  - `worker/DEPLOY.md`, `worker/.dev.vars.example`
- Test: `tests/worker/github.test.mjs`, `tests/worker/book.test.mjs`, `tests/worker/index.test.mjs`, `tests/worker/fake-github.mjs` (an in-memory Contents API fake)

**Interfaces:**
- Consumes:
  - `upcomingClinicDays` and `bookableDates` (Task 1)
  - `validateBooking` (Task 2)
- Env:
  - secrets `GITHUB_TOKEN`, `DOCTOR_PASSWORD`
  - vars `BOOKINGS_REPO` (`itskaero/drwaseem-bookings`), `SETTINGS_URL` (`https://drwaseem.online/data/settings.json`), `ALLOWED_ORIGINS` (`https://drwaseem.online,http://localhost:8080`)
  - binding `BOOK_LIMITER` (Workers rate-limit binding: 5 requests / 60 s per key)
- `Entry = {n, name, phone, forWhom, problem, lang, createdAt}`
- `github.js`:
  - `encodeJson(obj) → base64 string` (UTF-8 safe)
  - `decodeJson(b64) → obj` (tolerates newlines)
  - `readDay(env, date, fetchFn) → {entries: Entry[], sha: string|null}`: a 404 gives `{entries:[], sha:null}`. Path: `bookings/<date>.json`.
  - `writeDay(env, date, entries, sha, fetchFn) → {ok:true} | {ok:false, conflict:true}`: a 409 or 422 is a conflict; any other non-2xx throws.
- `book.js`:
  - `addBooking(env, value, {fetchFn, now, maxPerDay}) → {n, date, existing:boolean}`. A phone already present that day returns its `n` with `existing:true`. When the day is full it throws `FullError`. It retries up to 3 times on conflict, re-reading each time.
  - `export class FullError extends Error {}`
- `index.js`:
  - `export async function handle(request, env, deps = {fetchFn: fetch, now: () => new Date()})`
  - `export default { fetch: (req, env) => handle(req, env) }`
- Routes:
  - `OPTIONS *` → 204 with CORS headers for allowed origins.
  - `POST /book` (JSON body):
    - 200 `{ok:true, n, date, existing}`
    - 400 `{ok:false, error}` (error from `validateBooking`)
    - 409 `{ok:false, error:'full'}`
    - 429 `{ok:false, error:'rate'}`
    - 502 `{ok:false, error:'storage'}`
    - A disallowed `Origin` gets 403.
  - `GET /list` with `Authorization: Bearer <pw>`:
    - 200 `{days:[{date, weekday, open, close, closed, entries: Entry[] sorted by n}]}` for `upcomingClinicDays(now, settings)`
    - 401 on a wrong or missing password; compare constant-time over SHA-256 digests.
  - `GET /health` → 200 `ok`.
- Settings are fetched from `SETTINGS_URL` with `cf: {cacheTtl: 300}`. On failure use the defaults `{bookingDaysAhead:4, maxBookingsPerDay:100, closed:[]}`.

- [ ] **Step 1: Write the fake.** `tests/worker/fake-github.mjs` exports `fakeGitHub()` returning `{fetchFn, files: Map, failNextPutWithConflict(): void}`. It implements `GET`/`PUT /repos/:o/:r/contents/:path` with `sha` checks: a mismatch gives 409, and a create without `sha` on an existing file gives 422.
- [ ] **Step 2: Write failing tests.**

```js
// github.test.mjs
test('encode/decode round-trips Urdu', () => {
  const o = [{ name: 'محمد علی', problem: 'stroke' }];
  assert.deepEqual(decodeJson(encodeJson(o)), o);
  assert.deepEqual(decodeJson(encodeJson(o).replace(/(.{20})/g, '$1\n')), o);
});
// book.test.mjs
const env = { BOOKINGS_REPO: 'o/r', GITHUB_TOKEN: 't' };
const v = (phone) => ({ date: '2026-12-19', name: 'علی', phone, forWhom: '', problem: 'stroke', lang: 'ur' });
test('numbers increase per day', async () => {
  const gh = fakeGitHub(); const o = { fetchFn: gh.fetchFn, now: new Date(), maxPerDay: 100 };
  assert.equal((await addBooking(env, v('03000000001'), o)).n, 1);
  assert.equal((await addBooking(env, v('03000000002'), o)).n, 2);
});
test('same phone same day returns same number', async () => {
  const gh = fakeGitHub(); const o = { fetchFn: gh.fetchFn, now: new Date(), maxPerDay: 100 };
  await addBooking(env, v('03000000001'), o);
  assert.deepEqual(await addBooking(env, v('03000000001'), o), { n: 1, date: '2026-12-19', existing: true });
  assert.equal(JSON.parse(gh.files.get('bookings/2026-12-19.json')).length, 1);
});
test('conflict is retried and numbers stay distinct', async () => {
  const gh = fakeGitHub(); const o = { fetchFn: gh.fetchFn, now: new Date(), maxPerDay: 100 };
  gh.failNextPutWithConflict();
  const [a, b] = await Promise.all([addBooking(env, v('03000000001'), o), addBooking(env, v('03000000002'), o)]);
  assert.deepEqual([a.n, b.n].sort(), [1, 2]);
});
test('full day throws FullError', async () => {
  const gh = fakeGitHub(); const o = { fetchFn: gh.fetchFn, now: new Date(), maxPerDay: 1 };
  await addBooking(env, v('03000000001'), o);
  await assert.rejects(addBooking(env, v('03000000002'), o), FullError);
});
// index.test.mjs: Saturday 2026-12-19 12:00Z; fetchFn routes settings URL → JSON, GitHub → fake
test('POST /book happy path with CORS', ...)        // 200, {ok:true,n:1}, Access-Control-Allow-Origin: https://drwaseem.online
test('POST /book rejects past/closed date', ...)     // 400 error:'date'
test('POST /book bad origin', ...)                   // 403
test('POST /book rate limited', ...)                 // BOOK_LIMITER.limit → {success:false} ⇒ 429
test('GET /list needs password', ...)                // 401 without/with wrong header; 200 with right one, entries sorted by n
test('storage failure', ...)                         // GitHub 500 ⇒ 502 error:'storage'
```

- [ ] **Step 3: Run and confirm they fail.** `npm test`. Expected: the worker tests fail on import.
- [ ] **Step 4: Implement** `worker/src/github.js`, `book.js` and `index.js`. GitHub requests send `Authorization: Bearer ${GITHUB_TOKEN}`, `User-Agent: drwaseem-booking`, and `Accept: application/vnd.github+json`. `addBooking` stamps `createdAt` as an ISO string.
- [ ] **Step 5: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 6: Write `worker/wrangler.toml`.** `main="src/index.js"`, `compatibility_date="2026-12-01"`, `[vars]` as above, `[[ratelimits]] name = "BOOK_LIMITER"`, `namespace_id = "1001"`, `simple = { limit = 5, period = 60 }` (key: `CF-Connecting-IP`), and a commented `routes = [{ pattern = "api.drwaseem.online", custom_domain = true }]`.
- [ ] **Step 7: Check it locally.** Run `cd worker && npx wrangler dev` with a `.dev.vars` file pointing `BOOKINGS_REPO` at a scratch repo or the fake. Expected: `curl localhost:8787/health` returns `ok`.
- [ ] **Step 8: Write `worker/DEPLOY.md`.** Numbered owner steps:
  1. Create the private repo `drwaseem-bookings` with an empty `bookings/.gitkeep`.
  2. Create a fine-grained PAT: that repo only, Contents read/write, 1-year expiry, with a calendar reminder to renew.
  3. Run `npx wrangler login`.
  4. Run `npx wrangler secret put GITHUB_TOKEN` and `npx wrangler secret put DOCTOR_PASSWORD`.
  5. Uncomment the route and run `npx wrangler deploy`.
  6. Check `https://api.drwaseem.online/health`.
  7. Make one test booking from the site, check it on `/doctor/`, then delete the file in the private repo.
- [ ] **Step 9: Commit.** `git add worker tests/worker && git commit -m "feat: booking worker backed by private GitHub repo"`

### Task 5: Content schema, clinic facts, emergency sheet, first six chapters

**Files:**
- Create:
  - `content/clinic.json`, `content/emergency.json`
  - `content/chapters/{stroke,epilepsy,diabetes,migraine,dementia,parkinsons}.json`
- Test: `tests/content.test.mjs`

**Interfaces:**
- Chapter schema (used by Task 9's renderer and phase-2 HyperFrames). `B` = `{ur, en}`:

```
{ "slug", "order": 1..11, "art": "<file in assets/art>", "title": B, "tagline": B,
  "post": "<source/ filename or null>",
  "notice":   { "character": B, "text": B },
  "signs":    [ { "icon": "<file in assets/art/icons>", ...B } ]   (4–6 items),
  "myth":     null | { "myth": B, "fact": B },
  "emergency":{ "source": "post"|"draft", "intro": B, "items": [B] (≥2) },
  "clinic":   B }
```

- `clinic.json` holds: `phone`, `phoneDisplay`, `wa`, `address` B, `mapUrl` (Google Maps search URL for "New Market Bhatti Chowk Jampur"), `hours` `[{weekday:6, ...}, {weekday:0, ...}]` as B strings, `doctors[]` (name B, credentials [B], photo), `services[]` (5, B + icon), `taglines[]`, and `faq[]` (from the old `index.html` `Q` array).
  - Replace the old FAQ's second answer with: «اوپر دیے گئے فارم سے وقت لیں، یا 0316 3368734 پر کال کریں۔ تصدیق کا انتظار ضروری نہیں، مقررہ دن کلینک آ جائیں۔» / "Book with the form above, or call 0316 3368734. No confirmation is needed; just come on your booked day."
- `emergency.json`: `{stroke:{title,intro,items}, seizure:{…}, breathing:{…}}`.
  - Stroke and seizure come from the old `index.html` (`FAST`, the seizure do/don't, and the "go to emergency if" text).
  - Breathing/chest comes from the cough post's red box: severe breathlessness, severe chest pain, coughing blood.

**Sources per chapter** (all in `source/`; the old `index.html` data arrays are `W`, `FAST` and the seizure lists):

| slug | posts | emergency.source |
|---|---|---|
| stroke | `FB_IMG_1797508890178`, `FB_IMG_1797508867904` (young people + risk factors), old FAST | post |
| epilepsy | `FB_IMG_1797508880380`; myth from `FB_IMG_1797009997482`; old seizure do/don't | post |
| diabetes | `FB_IMG_1797508869578` (brain/dementia risk); old sugar/BP targets with the ADA caveat | draft |
| migraine | `FB_IMG_1797508888149`; old `W` migraine emergency line | post |
| dementia | `FB_IMG_1797508873997` (its "when to see a doctor at once" box) | post |
| parkinsons | `FB_IMG_1797508879284`; old `W` | draft |

**Draft emergency items** (write natural Urdu with an English pair; these stay hidden until the doctors confirm them):
- **diabetes:**
  - confusion, fainting or a fit
  - sugar below 70 with sweating or shaking that doesn't improve 15 minutes after taking sugar
  - sugar above 300 with vomiting, heavy breathing or drowsiness
- **parkinsons:**
  - sudden marked worsening or new confusion
  - a fall with a head injury
  - choking or being unable to swallow
  - high fever with severe stiffness

- [ ] **Step 1: Write failing tests** in `tests/content.test.mjs`. They load every `content/chapters/*.json` file.

```js
test('each chapter matches schema', () => { for (const c of chapters) {
  assert.ok(PROBLEM_SLUGS.includes(c.slug));
  for (const k of ['title','tagline','clinic']) assertBi(c[k], `${c.slug}.${k}`);
  assertBi(c.notice.character); assertBi(c.notice.text);
  assert.ok(c.signs.length >= 4 && c.signs.length <= 6, c.slug);
  assert.ok(['post','draft'].includes(c.emergency.source)); assert.ok(c.emergency.items.length >= 2);
  if (c.myth) { assertBi(c.myth.myth); assertBi(c.myth.fact); }
}});
test('settings flag defaults match emergency source', () => {
  for (const c of chapters) assert.equal(settings.emergency[c.slug], c.emergency.source === 'post', c.slug);
});
test('slugs and order are unique', ...);
test('clinic facts are exact', () => {
  assert.equal(clinic.phone, '+923163368734'); assert.equal(clinic.wa, '923163368734');
  assert.equal(clinic.faq.length >= 4, true);
  assert.ok(!JSON.stringify(clinic.faq).includes('تصدیق کے بعد پکا'));
});
test('emergency sheet has stroke, seizure, breathing', ...);
```
`assertBi(x)` asserts that `x.ur` and `x.en` are non-empty strings and that `x.ur` contains Arabic-script characters (`/[\u0600-\u06FF]/`). Until Task 6 the test uses only the files present; Task 6 adds the "exactly 11 chapters" assertion.

- [ ] **Step 2: Run and confirm they fail.** `npm test`. Expected: missing files.
- [ ] **Step 3: Write the JSON files.**
  - Transcribe from the listed posts. Shorten each sign to 3–6 Urdu words. The English term goes only in the `en` field, never in `ur`.
  - Write each `notice` as a short, respectful local scene, e.g. «ابا جی کا ہاتھ کانپنے لگا…».
  - `art` and `icon` names must match files Task 7 creates; use `<slug>` for `art`.
- [ ] **Step 4: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "content: clinic facts, emergency sheet, first six chapters"`

### Task 6: Remaining five chapters and home-care lane

**Files:**
- Create:
  - `content/chapters/{sciatica,restless-legs,muscle-pain,fever,cough}.json`
  - `content/home-care.json`
- Modify: `tests/content.test.mjs` (assert exactly 11 chapters, `order` 1–11 in spec order)

| slug | posts | emergency.source |
|---|---|---|
| sciatica | `FB_IMG_1797508876533` red box; old `W` | post |
| restless-legs | `FB_IMG_1797508872244`; old `W` | draft |
| muscle-pain | `FB_IMG_1797508886539` (also its prevention list) | draft |
| fever | `FB_IMG_1797508884184` (the "no self-medication/antibiotics" note goes in `clinic`) | draft |
| cough | `FB_IMG_1797508882353` red box | post |

**Draft emergency items** (hidden until the doctors confirm them):
- **restless-legs:**
  - one leg suddenly swollen, red and painful
  - sudden weakness or numbness of one side (→ stroke signs)
- **muscle-pain:**
  - severe muscle pain with very dark, cola-coloured urine
  - weakness spreading up the legs, or difficulty breathing
  - pain with swelling after an injury
- **fever:**
  - fever with a stiff neck
  - confusion or drowsiness
  - a fit
  - a rash that doesn't fade when pressed
  - difficulty breathing
  - unable to drink or keep fluids down

`home-care.json`: `{source:"draft", items:[B]}`, 5–7 items taken from the posts' prevention lists:
- take medicines on time
- check sugar/BP at home and bring the readings
- walk daily
- balanced food and water
- enough sleep
- don't stop medicines on your own
- keep your follow-up date

- [ ] **Step 1: Add the failing assertion.** In the test, the chapter count is 11 and the orders are `[1..11]` in spec order: stroke, epilepsy, diabetes, migraine, dementia, parkinsons, sciatica, restless-legs, muscle-pain, fever, cough.
- [ ] **Step 2: Run it.** `npm test`. Expected: FAIL (6 ≠ 11).
- [ ] **Step 3: Write the five chapter files and `home-care.json`.**
- [ ] **Step 4: Run the tests.** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "content: remaining chapters and home-care lane"`

### Task 7: Drawings and sign icons

**Files:**
- Create:
  - `assets/art/{stroke,epilepsy,diabetes,migraine,dementia,parkinsons,sciatica,restless-legs,muscle-pain,fever,cough,heart-ecg,clinic}.svg`
  - `assets/art/icons/<icon>.svg`, one per distinct `icon` named in the chapters plus the 5 services
- Test: `tests/art.test.mjs`

**Rules:**
- Original flat line-art in the posts' style. Navy strokes `#14325a`, teal `#1f9aa8`, red `#d33a3a` for danger only.
- Drawings: `viewBox="0 0 320 240"`. Icons: `viewBox="0 0 76 76"` (the old FAST icon style, `stroke-width` 2.6, `currentColor`).
- Each drawing has exactly one looping motion, applied with a class (`.loop-pulse`, `.loop-travel`, `.loop-tremble`, `.loop-glow`, `.loop-drift`, `.loop-breathe`, `.loop-rise`), lasting 3–6 s. Task 9's CSS defines the keyframes. The SVGs carry classes only, with no `<style>`, `<script>` or `on*` attributes.
- Motif per file follows spec §7 (e.g. stroke = brain with a spark travelling along an artery; sciatica = a nerve glowing from the back down the leg).

- [ ] **Step 1: Write failing tests.**
  - Every `chapter.art` and `sign.icon` has a file.
  - Every SVG parses as XML, matching `/^<svg[^>]+viewBox=/`.
  - None contains `<script`, `<style` or ` on[a-z]+=`.
  - Drawings are ≤ 8 KB and icons ≤ 2 KB.
  - Every drawing contains exactly one `loop-` class.
- [ ] **Step 2: Run them.** `npm test`. Expected: FAIL.
- [ ] **Step 3: Draw the SVGs.**
- [ ] **Step 4: Run the tests.** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "art: chapter drawings and sign icons"`

### Task 8: Images out of the old page, and the font check

**Files:**
- Create:
  - `tools/extract-images.mjs`
  - `assets/img/{logo,dr-waseem,dr-waseem-suit}.webp`
  - `tools/font-compare.html`
- Modify: none (the old `index.html` is replaced in Task 10)

- [ ] **Step 1: Write `tools/extract-images.mjs`.** It reads `index.html`, finds the `<img>` tags with `data:image/webp;base64`, and writes them by alt text: the logo, "Dr. Waseem Sajjad Pitafi" → `dr-waseem.webp`, "…in a suit" → `dr-waseem-suit.webp`. Skip the 51×46 header mark if it duplicates the logo.
- [ ] **Step 2: Run it.** `node tools/extract-images.mjs && ls -la assets/img`. Expected: three `.webp` files, each > 5 KB.
- [ ] **Step 3: Compare fonts.** `tools/font-compare.html` renders the same 3 lines (a heading, an 18 px body sentence from the stroke chapter, and a button label) in Gulzar, Noto Nastaliq Urdu and Noto Naskh Arabic, at 18 px and 360 px wide. Screenshot it with:

  `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --window-size=360,1400 --screenshot="$TEMP/fonts.png" "file:///$(pwd)/tools/font-compare.html"`

  Then open the PNG.
- [ ] **Step 4: Decide.** Keep Gulzar unless it is clearly less legible. Record the choice and the line-height to use in the commit message. If Gulzar loses, use the winner everywhere Task 9 says Gulzar.
- [ ] **Step 5: Commit.** `git add tools/extract-images.mjs tools/font-compare.html assets/img && git commit -m "assets: extract doctor photos and logo; font check (<result>)"`

### Task 9: Templates, render helpers, build, chapter pages

**Files:**
- Create:
  - `tools/render.mjs`, `tools/build.mjs`, `tools/serve.mjs`
  - `src/chapter.html`
  - `src/partials/{head,header,bottom-bar,emergency-sheet,footer}.html`
  - `assets/css/site.css`
- Generated: `amraz/*.html`
- Test: `tests/build.test.mjs`

**Interfaces:**
- `render.mjs`:
  - `bi(B, tag='span') → string`: `<span class="u" lang="ur">…</span><span class="e" lang="en">…</span>`, HTML-escaped.
  - `fill(template, data) → string`: `{{a.b}}` replaced with escaped values; `{{{a.b}}}` inserts raw HTML.
  - `includes(template, dir) → string`: resolves `<!--#include name-->` from `src/partials/name.html`.
  - `inlineArt(name) → string` and `inlineIcon(name) → string`: read the SVG and add `aria-hidden="true"` and `focusable="false"`.
  - `renderChapter(chapter, ctx) → string`: the full page.
  - `renderEmergencySheet(emergency) → string`
- Chapter page structure (scene order is fixed by spec §5):
  - header (logo, clinic name, language toggle)
  - scene 1 notice + drawing
  - scene 2 sign grid
  - scene 3 myth/fact (only if `myth`)
  - scene 4 `<section data-emergency="<slug>" data-source="<source>" hidden>`, a red full-width panel
  - scene 5 the clinic panel + "Book" link to `/#book?problem=<slug>`
  - previous/next chapter links, footer with disclaimer, bottom bar (Book · Call · red Emergency)
  - the emergency sheet as `<dialog id="emergency">`
- `build.mjs` writes `amraz/<slug>.html` for all chapters (Task 10 adds home, Task 13 adds doctor). Running it twice gives identical bytes.
- `serve.mjs`: `node tools/serve.mjs [port=8080]` serves the repo root with correct MIME types for `.html .css .js .mjs .json .svg .webp`.
- `site.css`:
  - light theme with tokens `--navy:#14325a`, `--teal:#1f9aa8`, `--red:#d33a3a`, `--bg:#f3f8fa`, `--card:#ffffff`
  - Gulzar for `:lang(ur)`, `html.en` switches to a system sans (the old `.u`/`.e` + `html.en` pattern)
  - `.n` for LTR-isolated numbers
  - reveal class `.rv`/`.rv.in`
  - the `.loop-*` keyframes from Task 7 (transform/opacity only), paused unless the parent has `.play`
  - a `prefers-reduced-motion` block that disables all animation and transition
  - bottom bar fixed on screens ≤ 900 px

- [ ] **Step 1: Write failing tests.**

```js
test('bi escapes and pairs', () => assert.equal(bi({ ur: 'ا<', en: 'a&' }), '<span class="u" lang="ur">ا&lt;</span><span class="e" lang="en">a&amp;</span>'));
test('fill escapes, triple-brace is raw', () => assert.equal(fill('{{x}}|{{{x}}}', { x: '<b>' }), '&lt;b&gt;|<b>'));
test('build writes 11 chapter pages', () => { run('node tools/build.mjs'); assert.equal(readdirSync('amraz').filter(f => f.endsWith('.html')).length, 11); });
test('each chapter page has ordered scenes and hidden emergency', () => { for (const c of chapters) {
  const h = read(`amraz/${c.slug}.html`);
  assert.match(h, new RegExp(`<section[^>]*data-emergency="${c.slug}"[^>]*data-source="${c.emergency.source}"[^>]*hidden`));
  assert.ok(h.indexOf('id="notice"') < h.indexOf('id="signs"') && h.indexOf('id="signs"') < h.indexOf('data-emergency='));
  assert.match(h, /<html lang="ur" dir="rtl">/); assert.match(h, /<dialog id="emergency"/);
  assert.match(h, new RegExp(`href="/#book\\?problem=${c.slug}"`));
}});
test('build is deterministic', () => { run('node tools/build.mjs'); const a = read('amraz/stroke.html'); run('node tools/build.mjs'); assert.equal(read('amraz/stroke.html'), a); });
```

- [ ] **Step 2: Run them.** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** `render.mjs`, `build.mjs`, `serve.mjs`, the templates and `site.css`.
- [ ] **Step 4: Run the tests.** `npm test`. Expected: PASS.
- [ ] **Step 5: Check it visually.** Run `npm run serve`, then screenshot `http://localhost:8080/amraz/stroke.html` at 360×1600 with headless Edge (same command as Task 8). Check: RTL layout, legible Urdu, the emergency section absent (still hidden, since the JS comes in Task 11), and the bottom bar visible.
- [ ] **Step 6: Commit.** `git add -A && git commit -m "feat: build pipeline and chapter pages"`

### Task 10: Home page

**Files:**
- Create: `src/home.html`
- Modify: `tools/build.mjs` (also write `index.html`), `tests/build.test.mjs`
- Replaced: the root `index.html`, now generated. The old file stays in git history.

**Sections, in this order** (spec §6), each with an `id`:
1. `#top`: logo, name, tagline, `dr-waseem.webp`, one-line credentials, an empty `<p id="next-clinic">` (filled by Task 11), and buttons Book (`#book`) and Call (`tel:+923163368734`).
2. `#emergency-strip`: the FAST icons from the old site, plus «فوراً ہسپتال جائیں، وقت نوٹ کریں». Always visible.
3. `#when`, the traffic light:
   - red lane: go to hospital now, linking to `#emergency` (the dialog)
   - teal lane: come Saturday/Sunday, linking to `#book`
   - green lane: `<div data-homecare hidden>` from `home-care.json`.
4. `#amraz`: "آپ کو کیا تکلیف ہے؟", 11 tiles (icon + `title`) linking to `/amraz/<slug>.html`.
5. `#clinic`: what the clinic does, 5 services with icons, and both doctors with credentials (photos lazy-loaded).
6. `#book`: an empty `<div id="booking-app">` for Task 12, plus a `<noscript>` WhatsApp and call fallback. Embed `<script type="application/json" id="problems">` holding `[{slug,title,icon}]` for the 11 chapters plus `general` ({ur:'عام معائنہ / کچھ اور', en:'General check-up / something else'}). Embed the 12 icons as an inline SVG `<template id="problem-icons">`.
7. `#visit`: address, map link, hours, copy-number button, WhatsApp link.
8. `#faq`: `<details>` items from `clinic.faq`; then the footer with the disclaimer (from the old site).

- [ ] **Step 1: Add failing tests.**
  - `index.html` contains section ids in this exact order: `top, emergency-strip, when, amraz, clinic, book, visit, faq`.
  - There are 11 `href="/amraz/` links.
  - `data-homecare` has `hidden`.
  - `#problems` JSON parses to 12 items whose slugs equal `PROBLEM_SLUGS`.
  - `tel:+923163368734` and `wa.me/923163368734` are present.
  - There is no `<audio`.
- [ ] **Step 2: Run them.** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** `src/home.html` and extend the build.
- [ ] **Step 4: Run the tests and the budget check.** `npm test && npm run budget`. Expected: tests pass. Budget: index.html + site.css + all JS referenced by index, gzipped, ≤ 120 KB, printed as `home: NN.N KB gz (limit 120)` with exit 0. Create `tools/check-budget.mjs` in this step using `zlib.gzipSync`.
- [ ] **Step 5: Screenshot it.** Home at 360 px and 1280 px, in Urdu (default) and English (`?lang=en` is honoured by Task 11; for now check Urdu only).
- [ ] **Step 6: Commit.** `git add -A && git commit -m "feat: story home page"`

### Task 11: Runtime: language, motion, settings, next clinic, emergency sheet

**Files:**
- Create: `assets/js/main.js`, `assets/js/config.js`
- Modify: `src/partials/head.html` (load `main.js` as a module on every page)
- Test: `tests/e2e/helpers.mjs`, `tests/e2e/site.e2e.mjs`

**Interfaces:**
- `config.js`: `API_BASE` is `'http://localhost:8787'` when `location.hostname` is `localhost` or `127.0.0.1`, and `'https://api.drwaseem.online'` otherwise.
- `main.js` on `DOMContentLoaded`:
  1. **Language.** Order of precedence: `?lang=en|ur`, then `localStorage.lang`, then `ur`. Toggle `html.en` plus the `lang`/`dir` attributes; the toggle button flips and saves the choice. *(The language preference is not patient data, so `localStorage` is fine.)*
  2. **Settings.** `applySettings(document, await loadSettings())`.
  3. **Next clinic.** `#next-clinic` text from `nextClinic(new Date(), settings ?? defaults)`, e.g. «آج کلینک کھلا ہے، رات 10 بجے تک» / «اگلا کلینک: ہفتہ 19 دسمبر، 3 بجے سہ پہر». Use the `closed` reason if relevant.
  4. **Motion.** An IntersectionObserver adds `.in` to `.rv` elements, and adds or removes `.play` on drawings' parents while they are on screen. Skip it entirely under `prefers-reduced-motion`.
  5. **Emergency sheet.** `[data-open-emergency]` calls `#emergency.showModal()`; there's a close button and Esc closes it.
  6. **Copy number.** `[data-copy]` writes to the clipboard and shows a 2 s confirmation.
- `tests/e2e/helpers.mjs`:
  - `startServer(port) → {close()}` (spawns `tools/serve.mjs`)
  - `browser() → playwright-core chromium.launch({channel:'msedge'})`
  - `routeSettings(page, settingsObj|null)`: intercepts `/data/settings.json`; `null` → 500.

- [ ] **Step 1: Write failing e2e tests.**
  - The default settings file shows the stroke emergency on `/amraz/stroke.html` and hides fever's on `/amraz/fever.html`.
  - `routeSettings(page, null)` gives the same result.
  - `{emergency:{fever:true}}` shows fever's.
  - `?lang=en` makes `html` get class `en` and `dir=ltr`; after a reload the choice persists.
  - With the clock set to Saturday 2026-12-19 12:00Z (`page.clock.setFixedTime`), `#next-clinic` contains `10`.
  - Clicking the bottom-bar Emergency button makes the dialog `open`, and Esc closes it.
  - With `reducedMotion: 'reduce'`, no element has a running animation (`document.getAnimations().length === 0`).
- [ ] **Step 2: Run them.** `npm run build && npm run e2e`. Expected: FAIL.
- [ ] **Step 3: Implement** `main.js` and `config.js`.
- [ ] **Step 4: Run them again.** `npm run build && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add -A && git commit -m "feat: runtime language, settings, motion, emergency sheet"`

### Task 12: Booking flow

**Files:**
- Create: `assets/js/booking.js`
- Modify: `src/home.html` (include the module, plus the markup for the done-screen `data-queue` lines)
- Test: `tests/booking-ui.test.mjs` (pure functions), `tests/e2e/booking.e2e.mjs`

**Interfaces:**
- Consumes:
  - `upcomingClinicDays`, `bookableDates` (Task 1)
  - `validateBooking`, `normalizePhone`, `whatsappText`, `CLINIC_WA` (Task 2)
  - `applySettings` (Task 3)
  - `API_BASE` (Task 11)
  - the `#problems` JSON and `#problem-icons` (Task 10)
  - Worker responses (Task 4)
- Exports, for unit tests:
  - `EMERGENCY_PROBLEMS = ['stroke','epilepsy']`
  - `submitBooking(value, fetchFn) → Promise<{ok:true,n,date,existing} | {ok:false, error, fallback:boolean}>`. A network error or a 5xx gives `fallback:true`.
  - `waLink(value, lang) → 'https://wa.me/923163368734?text=…'`
- Flow inside `#booking-app`:
  1. **Day buttons.** One per `upcomingClinicDays` entry; closed days are disabled and show their reason. Pre-select the problem from `#book?problem=<slug>` if present.
  2. **Problem tiles.** Choosing stroke or epilepsy opens an interruption, «کیا یہ ابھی ہو رہا ہے؟», with two buttons:
     - "Yes" shows the emergency steps (it opens `#emergency`) and stops.
     - "No, for a check-up" carries on.
  3. **Details.** Name, phone (`inputmode="tel"`), optional "for whom", and a visually hidden honeypot `website`. Validate client-side with `validateBooking`.
  4. **Submit.** The button is disabled while pending.
  5. **Done screen.** Day, date, hours, address, «اس کا اسکرین شاٹ لے لیں», and a WhatsApp share to self (`https://wa.me/?text=`). Then two lines:
     - `<p data-queue="off" hidden>` with the exact off-copy
     - `<div data-queue="on" hidden>` with the large `n` and the exact on-copy.

     Call `applySettings` after rendering.
  6. **Errors.**
     - `fallback:true` → a message plus `waLink` and call buttons. Never a dead end.
     - `full` → "this day is full", back to the days.
     - `rate` → "please wait a minute".
     - Field errors are shown inline in Urdu and English.

- [ ] **Step 1: Write failing unit tests.**
  - `submitBooking` with a throwing fetch → `{ok:false, fallback:true}`.
  - A 502 → `fallback:true`.
  - A 409 full → `{ok:false, error:'full', fallback:false}`.
  - A 200 → `ok:true` with `n`.
  - `waLink` encodes Urdu and starts with `https://wa.me/923163368734?text=`.
- [ ] **Step 2: Write failing e2e tests** using `page.route('**/book', …)`:
  - The happy path with default settings shows `[data-queue="off"]` and hides the number.
  - With `{showQueueNumber:true}` the number `7` (mocked) is visible and the off-line is hidden.
  - Choosing stroke → "Yes" opens `#emergency` and no `/book` request is made.
  - Choosing stroke → "No" carries on.
  - Double-clicking submit sends exactly one request.
  - The route aborts → WhatsApp and call fallback links are visible.
  - `/#book?problem=migraine` pre-selects migraine.
  - A phone typed as `۰۳۱۶ ۳۳۶۸۷۳۴` is accepted.
- [ ] **Step 3: Run them.** `npm test && npm run build && npm run e2e`. Expected: FAIL.
- [ ] **Step 4: Implement** `booking.js`.
- [ ] **Step 5: Run them again.** Same command. Expected: PASS.
- [ ] **Step 6: Commit.** `git add -A && git commit -m "feat: booking flow with queue toggle and fallbacks"`

### Task 13: Doctor page

**Files:**
- Create: `src/doctor.html`, `assets/js/doctor.js`
- Modify: `tools/build.mjs` (write `doctor/index.html`)
- Test: `tests/e2e/doctor.e2e.mjs`

**Interfaces:**
- Consumes: Worker `GET /list` (Task 4) and `API_BASE` (Task 11).
- Page:
  - `<meta name="robots" content="noindex,nofollow">`, not linked from anywhere.
  - A password form; on success store it in `sessionStorage.dpw`.
  - Tabs, one per day from `/list` (closed days labelled).
  - Rows: large `n`, name, "for whom", problem title (from `#problems`-style embedded JSON), `tel:` and `wa.me/92…` links.
  - A refresh button; a count per day.
  - A 401 clears `sessionStorage` and shows the form again with an error.
  - Urdu and English via the shared toggle.

- [ ] **Step 1: Write failing e2e tests** (mocking `**/list`):
  - A wrong password (401) shows the error and doesn't store anything.
  - The right one renders 2 tabs, with rows sorted by `n` and the `tel:` link on row 1.
  - Reloading within the session skips the form.
  - The page has a `noindex` meta.
  - No `/doctor` link exists in `index.html`.
- [ ] **Step 2: Run them.** `npm run build && npm run e2e`. Expected: FAIL.
- [ ] **Step 3: Implement** the doctor page and its script.
- [ ] **Step 4: Run them again.** `npm run build && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add -A && git commit -m "feat: private doctor list"`

### Task 14: Verification and launch prep

**Files:**
- Modify: whatever the checks below expose
- Create: `README.md` (short owner guide: edit `data/settings.json` on GitHub, what each switch does, where content lives, `npm test`/`npm run build`, link to `worker/DEPLOY.md`)

- [ ] **Step 1: Full test run.** `npm test && npm run build && npm run e2e && npm run budget`. Expected: all pass; budget ≤ 120 KB.
- [ ] **Step 2: Lighthouse** (Edge as Chrome):

  `CHROME_PATH="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" npx lighthouse http://localhost:8080/ --preset=perf --form-factor=mobile --quiet --chrome-flags="--headless" --only-categories=performance,accessibility --output=json --output-path="$TEMP/lh.json"`

  Expected: performance ≥ 0.90 and accessibility ≥ 0.95. Repeat for `/amraz/stroke.html`.
- [ ] **Step 3: Screenshots.** Home, stroke, fever and the booking done-screen at 360 px in Urdu and English. Check that:
  - no Urdu is clipped (Nastaliq ascenders)
  - numbers read LTR
  - red appears only on emergency elements
- [ ] **Step 4: Privacy grep.** `git grep -nE "localStorage|sessionStorage" -- assets/js` shows only `lang` (main.js) and `dpw` (doctor.js). `git ls-files | grep -E "^(source|templates)/"` is empty.
- [ ] **Step 5: Commit.** `git add -A && git commit -m "chore: launch checks and owner README"`
- [ ] **Step 6: Stop and report to the owner.**
  - Results: tests, budget, Lighthouse scores, screenshots.
  - Remind them of `worker/DEPLOY.md`.
  - Ask before merging to `main` and pushing, which publishes to drwaseem.online.
