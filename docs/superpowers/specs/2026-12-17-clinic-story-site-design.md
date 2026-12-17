# Diabetes & Neuromedicine Clinic Jampur: story site redesign

Date: 2026-12-17 · Repo: `itskaero/drwaseem` (public, GitHub Pages, custom domain `drwaseem.online` via `CNAME`)

## 1. Intent

Rebuild drwaseem.online as a **story-led** site for Dr. Waseem Sajjad Pitafi's clinic in Jampur. It should:

1. **Promote the clinic:** who the doctors are, what the clinic treats, the services on site, and where and when it is open.
2. **Educate through stories:** each disease is told as a short story that ends with two clear answers: *when to come to the clinic* and *when to go straight to a hospital emergency*.
3. **Make booking easy,** and give the doctor a private list of who to expect.

**Why:** the clinic already does this education on Facebook with poster infographics (`source/`). The site should carry that same voice and content in a form that works for people who struggle with small text and dense posters, and it should turn awareness into visits.

### Audience
- People in and around Jampur (Rajanpur district), many of them **elderly or from villages**, some with limited reading ability.
- They are mostly on **cheap Android phones over weak 3G/4G**. Often a son, daughter or grandchild reads the page to them.
- **Urdu first.** English is a secondary switch.

## 2. Goals, non-goals, anti-goals

**Goals**
- A person who reads little Urdu can still tell, from pictures and colour alone, whether something is "go to the hospital now" (red), "come to the clinic" (amber/teal) or "look after it at home" (green).
- Booking takes three steps or fewer and works with one thumb.
- The doctor opens one page on a phone and sees this weekend's list in queue order.
- First load is fast on a slow connection (see §4).
- Every disease chapter has its own URL, so a Facebook post can link straight to it.
- Chapter storyboards are stored as **structured data**, so phase 2 (HyperFrames videos) can reuse them.

**Non-goals (this phase)**
- Appointment confirmations, SMS or WhatsApp notifications to patients. Patients just turn up; the list only shows who to expect.
- Patient accounts, online payment, medical records.
- A chatbot or symptom checker.
- Marking patients "arrived" or "seen", or editing bookings from the doctor page.
- HyperFrames explainer videos. That is **phase 2**, in a separate spec built on this one's storyboards.

**Anti-goals** (failure even if it technically works)
- Anything that leads someone having an emergency to *book* instead of *going to hospital*. Emergency guidance must always be one tap away, and it must interrupt the booking form when an emergency-type problem is picked.
- Patient names, phones or problems ever showing up in the public repo or anywhere publicly readable.
- A heavy, flashy page that stutters on old phones or uses up mobile data.
- Small text, medical jargon, or frightening imagery (gore, distressing photos).
- Giving a diagnosis. The site states that it is awareness, not a replacement for an examination (the existing disclaimer stays).

## 3. Decisions made with the clinic owner

| Topic | Decision |
|---|---|
| Who sees appointments | **Only the doctor.** No patient-side tracking. |
| Confirmation | **None.** People turn up; the list shows who to expect. |
| Booking storage | **Free Cloudflare Worker → private GitHub repo.** Data lives only on GitHub (as the owner wanted); the Worker holds the key. |
| Animation on the site | **Hand-drawn inline SVG + CSS motion, no animation library.** |
| Claude plugin for animation/storyboard | **HyperFrames** (already installed), used in **phase 2** to turn each chapter's storyboard into a 30–60 s Urdu video for Facebook/WhatsApp. |
| Content source | `source/` = the clinic's Facebook page posts. `templates/` = visual inspiration only. |
| Emergency sections | **Written for every chapter**, each shown or hidden by a flag in `data/settings.json`, because the owner must confirm them with the doctors. |
| Queue number | **Built** (the Worker always assigns it) but **hidden for now** via `data/settings.json`. While hidden, the done screen says patients are seen in order of arrival. When it's turned on, that line goes and the number appears, with "seen in this order if you arrive on time". |
| Doctors | **One shared list.** Both doctors work the same Saturday/Sunday hours; no "which doctor" step. |
| Launch | **Publish straight to drwaseem.online.** Content and settings get adjusted afterwards; no staging step. |

## 4. Constraints

- **Hosting:** GitHub Pages, static files only, served from the public repo. Keep `CNAME`.
- **No framework, no bundler required.** Plain HTML/CSS/JS. A tiny Node script for generating chapter pages from data is fine if the builder wants one. The output must still be committed static files.
- **Performance budget (mobile, slow 4G):** HTML + CSS + JS for the home page ≤ 120 KB gzipped, excluding fonts and images. Images lazy-loaded, WebP, sized for 360–420 px wide screens. Lighthouse mobile Performance ≥ 90, Accessibility ≥ 95.
- **Motion:** animate only `transform` and `opacity`. Pause animations off-screen (IntersectionObserver). Honour `prefers-reduced-motion` (static drawings, no motion). No autoplaying audio.
- **Accessibility for elderly users:** Urdu body text ≥ 18 px (Nastaliq needs the size), buttons ≥ 56 px tall, high contrast (WCAG AA minimum), one idea per screen, large tap targets.
- **Privacy:** no patient data in the public repo, in client-side storage, or in analytics. No third-party trackers.
- **Time zone:** Asia/Karachi for all "next clinic day" and booking-date logic.

## 5. Content

### Sources
- **`source/` Facebook posts.** Use all except `FB_IMG_1796929289394.jpg` (PRP induction, which isn't clinic content). They supply:
  - signs, causes and emergency boxes for each disease
  - the services post
  - credentials
  - taglines: «آپ کی صحت، ہماری ترجیح», «آج کی بہتر صحت، کل کا روشن جام پور», «Your health | Our priority»
  - the round logo (`FB_IMG_1797508899684.jpg`).
- **Existing `index.html`.** Reuse its verified text:
  - FAST stroke signs and icons
  - seizure do / don't and when to go to emergency
  - ADA sugar and BP targets, with their caveat
  - the conditions list, FAQ, timings logic and disclaimer
  - the WhatsApp message format.

  It also embeds the doctor's photos and logo as base64 WebP. Extract those to image files.

### Clinic facts (from sources; must stay accurate)
- **Clinic:** Diabetes & Neuromedicine Clinic, Jampur. New Market, near Bhatti Chowk, Jampur.
- **Phone / WhatsApp:** 0316 3368734 (`+923163368734`).
- **Timings:** Saturday 3 PM – 10 PM · Sunday 9 AM – 5 PM.
- **Dr. Waseem Sajjad Pitafi:** MBBS, MD (Internal Medicine); Certified in Clinical Neurology (AKU); Certified in Stroke Management; Consultant Physician, Neurology Department, Bahawal Victoria Hospital, Bahawalpur.
- **Dr. Fatima Tahir:** MBBS, FCPS (Community Medicine), General Physician.
- **Services:** blood sugar check, blood pressure check, weight check, pharmacy, diet and lifestyle counselling.

### Chapters (one story each, one URL each)
1. Stroke (فالج), including "not only the old": young people and risk factors (BP, diabetes, smoking, inactivity)
2. Epilepsy and seizures (مرگی), including the spoon myth vs fact
3. Diabetes, and how sugar harms the brain (شوگر)
4. Migraine (آدھے سر کا درد)
5. Dementia (ڈیمنشیا)
6. Parkinson's / tremor (رعشہ)
7. Sciatica: back-to-leg pain (کمر سے ٹانگ تک درد)
8. Restless legs (بے چین ٹانگیں)
9. Muscle pain (پٹھوں کا درد)
10. High fever (تیز بخار), including "no self-medication or antibiotics"
11. Chronic cough (پرانی کھانسی)

**Story structure for every chapter.** Store it as data, one object per chapter, so phase 2 can render the same scenes as video:

| Scene | Content | Visual |
|---|---|---|
| 1. Someone notices | A named local character and the first moment: «ابا جی کا ہاتھ کانپنے لگا…» | Character and an animated drawing |
| 2. The signs | 4–6 signs, each an icon and 3–6 Urdu words (English term in brackets only) | Icon grid |
| 3. Myth vs fact *(if the post has one)* | ✗ / ✓ panels | Red / green |
| 4. The danger moment | **"Go to the hospital emergency now if…"** | Full-width red panel and a phone icon |
| 5. What the clinic does | Diagnosis, treatment, follow-up; when to come | Teal; "Book for Saturday/Sunday" button |

**Scene 4 is written for all 11 chapters, and its visibility is controlled by settings (§8).**
- Where a post or the existing site already has an emergency box, it is copied faithfully and tagged `source: "post"`. This applies to stroke, epilepsy, migraine, sciatica, dementia, fever and cough.
- Where none exists (restless legs, muscle pain, Parkinson's, diabetes), the builder drafts standard red flags in the same plain style and tags them `source: "draft"`.
- *(My call on defaults:)* `post` sections start **visible**. `draft` sections start **hidden** until the doctors confirm them.
- The home-page "look after it at home" (green) lane is also drafted and starts hidden. While it's hidden, the traffic light shows only red and teal.

Apart from those tagged drafts, medical wording comes **only** from the clinic's posts and the existing site. The builder must not invent other clinical claims. Characters and their one-line openings are new creative writing. They must be plausible, non-alarming and respectful.

## 6. Site structure

**Home page (single scroll, in this order)**
1. **Opening:**
   - logo, clinic name, tagline
   - Dr. Waseem photo with one-line credentials
   - a live "next clinic" line (existing logic)
   - two big buttons: **وقت لیں (Book)** and **فون کریں (Call)**.
2. **Emergency strip:** FAST stroke signs, «فوراً ہسپتال جائیں، وقت نوٹ کریں».
3. **When to come (traffic light):**
   - 🔴 go to hospital now
   - 🟡/teal come to the clinic on Saturday or Sunday
   - 🟢 look after it at home and follow up.

   Each lane has pictures and very few words.
4. **"What's troubling you?" (آپ کو کیا تکلیف ہے؟):** a picture menu of the 11 chapters. Each tile is an icon and a short Urdu name, and links to its chapter page.
5. **About the clinic:** what it does, the 5 services, the doctors.
6. **Booking** (see §8).
7. **Address and timings:** map link, copy number, call, WhatsApp.
8. **FAQ** (existing), then the footer with the disclaimer.

**Chapter pages:** the shared header with the language toggle and emergency button, the 5 scenes, a "book" CTA, and links to the previous and next chapter.

**Always visible on phones:** a bottom bar with **Book**, **Call** and a red **Emergency** button. The Emergency button opens a sheet with what to do for stroke, seizure and severe breathing or chest problems.

**Doctor page:** an unlinked URL (for example `/doctor/`), `noindex`, password-protected (see §8).

## 7. Visual and motion direction

- **Look:** follow the Facebook posts, not the dark existing site.
  - Light, airy backgrounds with soft Genesys-style teal-to-white gradients (`templates/1fc5…jpg`).
  - Deep navy for text and headers, teal as the brand accent.
  - **Red reserved for emergencies.**
  - Flat, friendly figures like the posts, and rounded cards.
  - *(My call: drop the dusk-dark theme and the background music from the current site, for readability and data cost.)*
- **Urdu font:** **Gulzar** (Google Fonts), a Nastaliq with tighter line height and lighter weight than Noto Nastaliq Urdu. Load it with `display=swap`; subset or self-host if that keeps the size down. *(My call: before committing, render a test line at 18 px on a 360 px viewport in Gulzar, Noto Nastaliq Urdu and Noto Naskh Arabic, and keep Gulzar unless it is clearly worse.)* English uses a system or light sans, as now. **Changed 2026-12-18 at the owner's request:** Gulzar read as "a bit off" (cramped body text), so every page now uses **Noto Nastaliq Urdu**, the standard print style, with line height 2.2 for body text; English uses Inter Tight.
- **Numbers and phone numbers:** Latin digits in an isolated LTR span (existing `.n` / `.lat` pattern).
- **Drawings (inline SVG, original, one per chapter plus a few general ones):**
  - heartbeat / ECG line (general, footer)
  - brain with a spark travelling an artery (stroke)
  - small lightning storm inside a brain (epilepsy)
  - a blood drop falling to a glucose meter, linking to the brain (diabetes)
  - a pulsing half-head (migraine)
  - puzzle pieces drifting from a head (dementia)
  - a hand trembling (Parkinson's)
  - a nerve glowing from the back down the leg (sciatica)
  - legs restless under a moon (RLS)
  - a muscle flexing and relaxing (muscle pain)
  - a thermometer rising (fever)
  - lungs breathing (cough).
- **Motion:** subtle.
  - Reveal on scroll, plus one slow loop per drawing (3–6 s).
  - No parallax, no scroll-jacking, no pinned scenes.
  - The existing button hover style can stay.

## 8. Booking and the doctor's list

### Patient flow (Urdu-first, one thumb)
1. **Day:** big buttons for the **next 4 clinic days** (two weekends), each showing the weekday, date and hours. Days in the closed-dates list (below) are greyed out with the reason.
2. **Problem:** picture tiles for the 11 chapters, plus «عام معائنہ / کچھ اور» (general check-up / something else). If **stroke** or **seizure** is tapped, a red interruption first asks «کیا یہ ابھی ہو رہا ہے؟». "Yes" shows the emergency steps and does not continue the booking; "No, it's for a check-up" carries on.
3. **Name and phone:**
   - name (required)
   - phone (required; Pakistani mobile `03XXXXXXXXX`, spaces tolerated)
   - an optional "for whom" text, for a family member booking.
4. **Done screen:** the day, date, hours and address, «اس کا اسکرین شاٹ لے لیں» (take a screenshot of this), and an optional button to share the details to the patient's own WhatsApp. Then, depending on `showQueueNumber`:
   - **Off (launch default):** no number. A line reads, in effect: «یہ صرف ملاقات کا وقت ہے۔ مریضوں کو آمد کی ترتیب سے دیکھا جاتا ہے۔» *(This is an appointment only; patients are seen in the order they arrive.)*
   - **On:** the arrival line disappears. A large **queue number** appears with «وقت پر پہنچیں تو آپ کو اسی ترتیب سے دیکھا جائے گا۔» *(If you arrive on time, you'll be seen in this order.)*

   The Worker always assigns and stores `n` either way, so turning the setting on needs no data change.

### Settings file: `data/settings.json` (public, in the site repo)
The owner edits this file on GitHub to change the site without code changes. Both the site and the Worker read it; the Worker caches it for a few minutes. Shape *(field names are the builder's call; the meaning is fixed)*:
```json
{
  "showQueueNumber": false,
  "showHomeCareLane": false,
  "emergency": { "stroke": true, "epilepsy": true, "restless-legs": false, "...": "one flag per chapter" },
  "bookingDaysAhead": 4,
  "maxBookingsPerDay": 100,
  "closed": [{ "date": "2027-03-20", "ur": "عید", "en": "Eid" }]
}
```
`closed` replaces the separate `data/closed.json` mentioned below. All emergency content stays in the chapter data; the flags only show or hide it. The always-visible **Emergency** button and the home-page stroke strip are **not** behind flags.

**Fallback:** if the Worker can't be reached or returns an error, show the existing WhatsApp-prefilled message button and a call button. Never a dead end.

### Accounts and deploy split *(my call)*
- `drwaseem.online` DNS is already on Cloudflare (nameservers `clayton`/`elinore.ns.cloudflare.com`, checked 2026-12-17). So the Worker gets a custom route at **`api.drwaseem.online`**, with `workers.dev` as the dev URL.
- The builder builds and tests the Worker **locally against a mock GitHub API** (and `wrangler dev`). The builder also writes an **owner deploy checklist** (`worker/DEPLOY.md`) covering:
  - creating the private bookings repo
  - issuing the fine-grained PAT
  - running `wrangler login` and setting the secrets
  - setting the `DOCTOR_PASSWORD`
  - adding the route.
- The owner runs that checklist. The real end-to-end booking test happens with the owner, against the deployed Worker. (`gh` and `wrangler` are not installed on this machine; `npx wrangler` works.)

### Cloudflare Worker (`worker/` folder in this repo, deployed with Wrangler)
- **Secrets** (Worker secrets, never in the repo):
  - `GITHUB_TOKEN`: a fine-grained PAT with **Contents: read/write on the private bookings repo only**
  - `DOCTOR_PASSWORD`.
- **Storage:** a private repo (for example `itskaero/drwaseem-bookings`), one file per clinic day: `bookings/YYYY-MM-DD.json`, an array of `{n, name, phone, forWhom, problem, lang, createdAt}`.
- **`POST /book`:**
  - Validate the day: it must be one of the next 4 open clinic days.
  - Validate the fields and drop the request if the honeypot is filled.
  - If the same phone already booked that day, return the existing number.
  - Otherwise append with `n = length + 1` using the Contents API with the file `sha`, retrying on a 409 conflict.
  - Return `{n, day}`.
- **`GET /list`** (header `Authorization: Bearer <password>`): returns the open days from today onwards with their entries.
- **Abuse limits:** CORS allows only `https://drwaseem.online` (and localhost in dev); a per-IP rate limit; a cap of 100 bookings per day (configurable).
- **Closed dates:** the `closed` list in `data/settings.json`. The site reads it to grey out days and the Worker reads it to reject them.
- **Doctor list order:** always sorted by `n` (booking order), whatever `showQueueNumber` says.

### Doctor page
- A password field; the password is kept in `sessionStorage` only.
- Tabs for the upcoming days. Each row shows:
  - the queue number, large
  - the name and "for whom"
  - the problem
  - a tap-to-call link and a WhatsApp link.
- Pull-to-refresh or a refresh button. Phone-first layout, Urdu and English.

## 9. Phase 2 (separate spec, not built now)
Use the HyperFrames plugin to render each chapter's storyboard data (§5) as a 30–60 s vertical video in Urdu, reusing the site's SVG drawings, for the Facebook page and WhatsApp. On the site, chapters can then show a tap-to-play video. Never autoplay.

## 10. Repo hygiene
- **Don't commit `templates/`:** third-party inspiration, with 3.3 MB of video. Add it to `.gitignore`.
- **Don't publish raw `source/` posts.** Commit only the optimised assets derived from them (logo, doctor photos) under `assets/`. Add `source/` to `.gitignore`. *(My call.)*

## 11. Left to the builder
- File and folder layout, CSS architecture, and the JS module split.
- Exact drawings, icon set and palette values (within §7).
- Whether chapter pages are hand-written or generated by a small script from the chapter data.
- Worker implementation details, rate-limit mechanism, and Wrangler config.
- Wording of characters' opening lines (within §5 rules).
- Verification: Lighthouse runs, 360 px screenshots in Urdu and English, reduced-motion check, a booking end-to-end test against a test bookings repo.
