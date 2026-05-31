# ⚖️ Weight Tracker

A small, installable web app for tracking weight over time — built for **two people**
(a "Me / Her" profile switcher), with each person's data kept separate.

- **Input:** weight (kg), date (day / month / year), and time of day (morning / afternoon / evening)
- **Shows:** a trend chart, summary stats (latest, total change, entry count), and an editable history
- **Profiles:** switch between **Me** and **Her** at the top — each has its own data
- **Private & offline:** data is stored on the device (no account, no server); installs to your home screen as a PWA
- **Backup:** Export / Import your data as a JSON file (handy when moving phones)

## How the two-person setup works (current version)

This is the **local-first** version we agreed on: data is stored in the browser on
**each device**. In practice:

- You use the app on your phone (your entries live there), your girlfriend on hers.
- The **Me / Her** switcher lets either dataset be entered/viewed on a device.
- Because storage is per-device, the two phones do **not** sync automatically yet —
  use **Export/Import** to move data, or see "Cloud sync later" below.

## Run it

It's a static site — no build step.

```bash
# from the project folder, any static server works, e.g.:
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` in a browser (note: the service worker / offline install
only activates when served over http(s), not via `file://`).

## Deploy (get a real weblink)

**GitHub Pages** is the easiest free option:

1. Push this repo to GitHub.
2. Repo **Settings → Pages → Build and deployment → Source: _Deploy from a branch_**.
3. Choose the branch and `/ (root)` folder, save.
4. Your link will be `https://<user>.github.io/<repo>/`.

On your phone, open that link and use **"Add to Home Screen"** to install it like a native app.

Any static host works too (Netlify, Vercel, Cloudflare Pages).

## Architecture (and "cloud sync later")

The code is intentionally structured so adding cloud sync later is a contained change:

- **`js/storage.js`** is the *only* file that touches the data store. The UI talks to a
  small `Store` interface (`getEntries`, `addEntry`, `updateEntry`, `deleteEntry`, …).
- Entries are already tagged with a `profile` (`"me"` / `"her"`), so a multi-device
  backend just needs to persist the same shape.

To upgrade to **shared, synced data across both phones**, reimplement `storage.js`
against a hosted backend (e.g. Supabase or Firebase) — the rest of the app stays the same.

```
index.html              UI markup
css/styles.css          mobile-first styling
js/storage.js           data layer  ← swap this for cloud sync
js/chart.js             dependency-free canvas line chart
js/app.js               UI wiring
manifest.webmanifest    PWA metadata (installable)
service-worker.js       offline app-shell cache
icon.svg                app icon
```
