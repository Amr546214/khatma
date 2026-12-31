<div align="center">

**ختمة: a Quran khatma organiser for the deceased**

A web app where a family or a group creates a khatma for someone who has passed away, shares the 30 juz between readers, and keeps the completion state and the duas in one place.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_·_Auth_·_Storage-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app)

[Overview](#overview) · [Tech stack](#tech-stack) · [Quick start](#quick-start) · [Configuration](#configuration) · [Scripts](#scripts) · [Structure](#project-structure) · [Notes](#notes) · [Deployment](#deployment)

</div>

---

## Overview

When someone dies, the family often asks relatives and friends to each read one or two juz of the Quran on their behalf. In practice that is organised in a WhatsApp group: who took which juz, who finished, who is reading for whom. **Khatma** replaces that thread with a shared page per deceased person: 30 juz cards that go from متاح (available) to محجوز (reserved) to مكتمل (completed), plus a dua counter that everyone can add to.

Every screen is Arabic and RTL. The interface strings live inline in the components.

| Surface | Who sees it | Where it lives |
|---|---|---|
| Sign-in | Guests | Google button on first load, in `src/components/AuthScreen.jsx` |
| Khatma page (tabs «الختمة» / «الأدعية») | Signed-in members | Pick a person in either sidebar |
| Search for a deceased person by name | Signed-in | «بحث» in the «ختماتي» sidebar, in `src/components/MyKhatmas.jsx` (`mode="search"`) |
| Create a deceased person + first khatma | Signed-in | «إنشاء» in the «ختماتي» sidebar, same file (`mode="create"`) |
| «ختماتي» sidebar: khatmas you belong to | Signed-in | `src/components/JoinedSidebar.jsx` |
| «كل الختمات» sidebar: every khatma, join or open | Signed-in | `src/components/AllKhatmasSidebar.jsx` |

What a member can do:

- **Sign in with Google.** Supabase OAuth; the session is restored on reload and signing out clears the local selection.
- **Create a khatma.** Name the deceased, optionally upload a photo, and the app creates the person, an `owner` membership, khatma number 1 and its 30 juz in one flow.
- **Join an existing khatma** from «كل الختمات», or by searching the name.
- **Reserve a juz.** The write is conditional on the juz still being available, so two readers cannot take the same part; the reader's name and an optional phone number are stored with it.
- **Mark a juz as read.** Only the member who reserved it can complete it («تمت القراءة»).
- **Read duas and count them.** «دعوت له» increments a per-deceased, per-dua counter on the server, with a running total for the person.
- **See progress.** Completed juz out of the total, on the person's card and in the progress bar.

## Tech stack

| Area | Technology |
|---|---|
| UI | React 19 function components and hooks; no router, no state library, no CSS framework |
| Build | Vite 8 with `@vitejs/plugin-react` |
| Backend | Supabase: Postgres, Google OAuth, file storage, and database functions |
| Data access | `@supabase/supabase-js` 2, all queries collected in `src/lib/supabase.js` |
| Styling | Hand-written CSS: `src/index.css` (global tokens, fonts, resets) and `src/App.css` (layout, cards, tabs, modals) |
| PWA | `vite-plugin-pwa` with `registerType: "autoUpdate"`; the manifest is generated from `vite.config.js` |
| Lint | ESLint 10 flat config (`eslint.config.js`) with `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` |

There is no TypeScript, no test framework and no E2E setup in this repository.

## Quick start

**Requirements:** Node.js `^20.19.0` or `>=22.12.0` (the range Vite 8 declares in its `engines`), and npm.

```bash
git clone https://github.com/Amr546214/khatma.git
cd khatma
npm install
cp .env.example .env      # then fill in the two Supabase values, see below
npm run dev               # http://localhost:5173
```

The app is useless without Supabase: without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` the client logs a warning at startup and the sign-in call fails. You also need a Supabase project that already has the Google provider and the app's own schema, as described in [Configuration](#configuration).

```bash
npm run build             # production build → dist/
npm run preview           # serve dist/ locally
```

## Configuration

### Environment variables

`src/lib/supabase.js` reads two variables at build time:

| Variable | Used for | Local value |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase client endpoint | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous (publishable) key | the project's anon key |

```bash
# .env, copied from .env.example. Never committed.
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Vite inlines every `VITE_*` value into the browser bundle, so only the anon key belongs there. The service-role key must never be added to this file. In production the same two variables are set in the Vercel project's environment settings; `.env`, `.env.local` and `.env.*.local` are git-ignored.

### Supabase project

The app needs a Supabase project with its own schema. That schema lives in the Supabase project, is created and maintained there by the project owner, and is not part of this repository: the client expects specific tables and functions to exist, and there are no migrations here.

**Auth:** the Google provider is enabled, and the site origins are allowed as redirect URLs: `http://localhost:5173` for local work and the deployed origin in production. `signInWithOAuth` redirects back to `window.location.origin`.

**Storage:** the project needs a public storage location for the photos uploaded when a person is created.

**Database:** point the two variables above at a project whose schema is already set up. Against an empty project the app loads and fails on the first query.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR on port 5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built output locally |
| `npm run lint` | ESLint over the repository |

## Project structure

```text
public/
├── 36def480-…-91965b623218.jpg   Header logo (the arch photo above the word ختمة)
├── favicon.ico · apple-touch-icon.png · icon-192.png · icon-512.png
│                                 The same photo, cropped square: the PWA icon set
src/
├── main.jsx                  React root
├── App.jsx                   Session, memberships, view mode and layout
├── App.css · index.css       All styling
├── lib/
│   ├── supabase.js           Client, every query, photo upload, database calls
│   └── deceased.js           Small image helper
└── components/
    ├── AuthScreen.jsx        Google sign-in card for guests
    ├── Header.jsx            Logo, verse line, selected name, user + logout
    ├── JoinedSidebar.jsx     «ختماتي»: the member's khatmas, بحث / إنشاء buttons
    ├── AllKhatmasSidebar.jsx «كل الختمات»: every khatma with join/open
    ├── MyKhatmas.jsx         Search and create panels
    ├── DeceasedKhatmaPage.jsx  One person: khatma tab + duas tab
    ├── PartCard.jsx          A single juz: status badge and its action
    ├── ReservePartModal.jsx  Reader name + optional phone (modal)
    ├── KhatmaProgress.jsx    Completed / total bar
    ├── DuasSection.jsx       Dua cards, counters and the total
    └── Avatar.jsx            Image with initials fallback
```

`App.jsx` renders one of four modes (`empty`, `khatma`, `search`, `create`) instead of routing. There are no URLs per person or per khatma.

## Notes

- **Reserving is a conditional write.** `reservePartForUser` only takes a juz that is still free; when the write matches nothing the UI shows «الجزء غير متاح الآن. حاول جزءًا آخر.» instead of overwriting another reader's juz.
- **Completing is owner-checked.** `completeReservedPart` only completes a juz that the signed-in user reserved and that is still waiting to be read, so a juz cannot be completed by someone who did not take it, or completed twice.
- **Missing juz are backfilled.** Opening a khatma calls `ensureKhatmaParts`, which adds any of the 30 juz that the khatma does not have yet. Old khatmas with a partial set repair themselves on first open.
- **A finished khatma does not roll over.** Completing all 30 juz does not close the khatma or start the next one. `checkAndCreateNextKhatma` in `src/lib/supabase.js` does that work, but no component calls it yet.
- **Duas have a fallback.** If the dua list comes back empty or the request fails, the tab renders one built-in dua, marks it as temporary, and disables «دعوت له» so nothing is counted against a placeholder.
- **Selected person is remembered.** `App.jsx` stores the chosen `deceasedId` in `localStorage` and restores it on reload; a stale id that no longer belongs to the member is dropped. Sign-out clears it.
- **Two sidebar sources, one list.** «كل الختمات» lists every khatma the app knows about; «ختماتي» lists only the ones the member belongs to. Joining from the first one records the membership and opens the khatma.
- **`src/lib/deceased.js` is not in use.** `getDeceasedImage` is imported by two components but never called, and its fallback path points at a photo that is not in the repository. The header uses `public/36def480-…jpg` directly.
- **Debug logging is left in.** Auth state, joins, membership loads and the all-khatmas query log to the console. Keep that in mind before reading the console as a list of failures.
- **The icon set comes from the logo.** `favicon.ico` (16/32/48), `apple-touch-icon.png` (180), `icon-192.png` and `icon-512.png` are a centred square crop of the header photo, so the tab icon and the header show the same image.
- **The service worker updates on its own.** `registerType: "autoUpdate"` activates a new build on the next load. If the shell or an icon still looks old after a deploy, a hard reload clears the cached copy.

## Deployment

Production runs on Vercel at **https://khatma-amr.vercel.app/**. The Vercel project `khatma` is connected to this repository and deploys every push to `main`. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set as project environment variables there, so no `.env` file is committed.

The build is the plain Vite static output: no server, no functions. Because the app has no client-side router, there are no deep links to rewrite; every visitor lands on `/` and the app decides what to show from the session.
