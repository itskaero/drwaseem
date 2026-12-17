# Booking service: one-time setup

The website saves bookings through a small free Cloudflare Worker. It writes each clinic day's list into a **private** GitHub repo. Only the doctor's page, with the password, can read them back.

You need: the GitHub account that owns `itskaero/drwaseem`, and the Cloudflare account that manages the `drwaseem.online` DNS.

1. **Create the private bookings repo.**
   - On GitHub: New repository → name `drwaseem-bookings` → **Private** → tick "Add a README" → Create.
   - Then: Add file → Create new file → name `bookings/.gitkeep` → Commit.

2. **Create an access key** that can only touch that repo.
   - GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Repository access: *Only select repositories* → `drwaseem-bookings`.
   - Permissions → Repository → **Contents: Read and write**. Nothing else.
   - Expiration: 1 year. Put a reminder in your calendar to renew it. Bookings stop saving when it expires; the site then falls back to WhatsApp.
   - Copy the token (`github_pat_…`).

3. **Log in to Cloudflare from this folder.**
   ```
   cd worker
   npx wrangler login
   ```

4. **Store the two secrets.** Paste them when asked; they are never saved in the code.
   ```
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put DOCTOR_PASSWORD
   ```
   Choose a doctor password of at least 12 characters and share it only with the doctors.

5. **Publish.**
   - In `wrangler.toml`, remove the `#` in front of the `routes = …` line.
   - Then run:
     ```
     npx wrangler deploy
     ```

6. **Check it.** Open https://api.drwaseem.online/health. It should say `ok`.

7. **Test end to end.**
   - On https://drwaseem.online, make a booking with your own name.
   - Open https://drwaseem.online/doctor/, enter the password, and confirm the booking shows.
   - In the private repo, delete the test file under `bookings/`.

## Later changes
- **Change the doctor password:** run step 4's `DOCTOR_PASSWORD` command again.
- **Change limits, closed days, or show the queue number:** edit `data/settings.json` in the website repo. The Worker picks it up within 5 minutes.
