# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## What this is

A **static music video library** — the whole site is one grid of videos plus a
player modal. There is no backend, no database, no authentication, and no
third-party API. Treat any suggestion to add one as out of scope unless asked.

## Commands

```bash
npm install
npm run dev          # Vite dev server on :5173
npm run build        # production build to dist/
npm run preview      # serve the production build

npm run lint         # ESLint, zero warnings allowed
npx tsc --noEmit     # typecheck
npm test             # Vitest
npm run test:e2e     # Playwright, against a production build on :4175

npm run add-video      # append a video from its Firebase download URL
npm run check-media    # verify every thumbnail/video still serves bytes
npm run transcode-hls  # encode one video into an adaptive-bitrate HLS ladder
npm run transcode-all  # do that for every video still lacking a streamUrl
```

Pre-commit hooks (Husky + lint-staged) lint changed files.

**e2e runs against the production build, not the dev server.** The two disagree
about layout: the dev server builds CSS incrementally, so colliding Tailwind
utilities (`w-full` and `w-auto` on one element) can resolve the other way round
from the built file. That is how the Filters-button overlap shipped past every
check. `playwright.config.ts` therefore runs `npm run build` and serves `dist/`
on port 4175, and never adopts a server already running there.
`tests/e2e/production-build.spec.ts` fails if someone points it back at the dev
server, and `tests/e2e/layout.spec.ts` checks overlap and overflow at 320, 390,
768 and 1280px. CI runs it as its own `e2e` job, Chromium only.

## Architecture

```
src/
  data/projects.json      ← all site content lives here
  data/people.json        the names the People filter offers
  data/locations.json     the regions the Location filter files places under
  constants.ts            parses that JSON into the VIDEOS array
  index.tsx               router: "/" and "/vids/:slug"
  App.tsx                 layout shell
  pages/
    VideosPage.tsx        the grid + player route
    NotFoundPage.tsx
  components/
    ProjectGrid.tsx       grid + modal state, keyboard paging
    ProjectCard.tsx       one thumbnail card
    FilterBar.tsx         the three axes (folded behind a button on a phone)
    MultiSelect.tsx       one axis: a button opening a list of checkboxes
    PortfolioModal.tsx    the video player
    Header.tsx, Container.tsx, PageMetadata.tsx, ErrorBoundary.tsx
    aura/                 AuraButton, AuraCard (design system)
  hooks/
    useAdaptiveVideoSource.ts   HLS where possible, the file otherwise
    useFocusTrap.ts             keeps keyboard focus inside the open player
    usePlayerShortcuts.ts       space/arrows/J L/M/F, shift+arrows to page
    useRememberedVolume.ts      volume and mute persist across videos
    useScrollLock.ts            pins the page behind the overlay (iOS-safe)
  utils/
    projectData.ts        JSON → Project, validates and derives `year`
    projectDates.ts       MM/YYYY parsing and sort
    slugs.ts              title → URL slug
    socialMetadata.ts     the og:/twitter: tags a page should carry
    videoFilters.ts       matching on three axes, facets, URL round trip
scripts/
  add-video.mjs           append an entry from a Firebase download URL
  check-media.mjs         verify media still serves, report size and caching
  prerender.mjs           post-build: static HTML per video, plus sitemap.xml
  transcode-hls.mjs       ffmpeg → adaptive-bitrate ladder + upload script
  transcode-all.mjs       runs that over the whole backlog, resumably
```

Stack: React 19, React Router 7, TypeScript, TailwindCSS 3.4, Vite 6.

## Conventions

- **Content changes go in `src/data/projects.json`, not in code.** Adding a video
  requires no code change — prefer `npm run add-video`, which validates the URL
  and checks it actually loads. Field reference is in `README.md`.
- `imageUrl` is optional. A video without a thumbnail (or whose thumbnail token
  is revoked) renders a placeholder tile rather than a broken image.
- **Types-first**: `src/types.ts` defines `Project`; extend it there.
- **Tailwind inline**, using the Aura palette in `tailwind.config.ts`. No
  per-component CSS files.
- Routing: `/` is the library; `/vids/:slug` deep-links one video. Slugs are
  derived from titles, so renaming a video changes its URL.
- `/vids/latest` redirects to the video with the newest `date`, worked out at
  load time, so adding a newer video moves it with no code change. "latest" is
  therefore a reserved slug. `scripts/prerender.mjs` also writes
  `dist/vids/latest/` with the newest video's tags so the link unfurls.
- `npm run build` runs `scripts/prerender.mjs` and then copies `index.html` to
  `404.html`, in that order. Prerendering writes a static page per video so a
  shared link unfurls with the right thumbnail; the `404.html` copy makes deep
  links work on GitHub Pages. Don't drop or reorder either step.
- **Link-preview tags live in `src/utils/socialMetadata.ts`**, and
  `scripts/prerender.mjs` mirrors it because the script is plain Node and
  cannot import TypeScript. `tests/scripts/prerender.test.ts` asserts the two
  stay in agreement — if you change one, change both.
- `streamUrl` on a video is an optional HLS playlist. Videos without one play
  the progressive file exactly as before, so adaptive playback rolls out one
  video at a time. See `docs/VIDEO-DELIVERY.md`.
- **The player uses native `<video controls>` on purpose.** They carry iOS
  fullscreen, Picture-in-Picture, AirPlay and the system caption menu, none of
  which a custom control bar gets for free. Everything around the controls --
  focus handling, keyboard, states, paging -- is ours.
- **Stacking order is named in `tailwind.config.ts`**: `z-nav` (header), then
  `z-skip-link`, then `z-modal` (player). Use those rather than a raw number.
- **Use only palette colours that `tailwind.config.ts` defines**, and keep small
  text at 4.5:1 and focus rings at 3:1. `tests/utils/contrast.test.ts` checks the
  pairs in use. `aura-accent` is too faint for a focus ring.
- `src/index.css` stops all animation and transition under reduced motion. A
  scroll or animation started from script has to check the setting itself.
- `App.tsx` moves focus to `<main>` on navigation, but not on first load, where
  it would put the first Tab past the skip link. It also skips it while a
  `[role="dialog"][aria-modal="true"]` is open: paging the player changes the
  URL every step and would otherwise drag focus out of the dialog.
- **Filters live in the URL** (`?year=`, `?person=`, `?location=`), so a narrowed
  view is shareable, and they survive opening a video. Several picks on one axis
  repeat the parameter (`?year=2020&year=2021`); a single-value link from before
  multiple selection reads the same. A deep link wins over them: a
  `/vids/<slug>` the filters exclude still opens. There is no text search, and
  `?q=` / `?tag=` from old links are ignored rather than carried along.
- **Filtering has three axes: year, people, location.** Each takes any number of
  picks. Picks within an axis are alternatives (2020 *or* 2021); axes combine
  (2020 *and* Emily). Year is derived from `date`. People come from
  `src/data/people.json` and are matched against `tags` -- curated because a
  name is not distinguishable from any other tag by shape, and split out because
  the two most-tagged people are on 100% and 82% of the library, so any "too
  common to be a useful filter" rule threw exactly them away.
- **Locations are filed under regions in `src/data/locations.json`**, keyed by
  the exact `location` value, each with the label the list shows ("Maui" reads
  "Maui, HI"). A place may sit under two regions -- "Seattle and Vancouver" is
  both -- and either checkbox picks it. A region with nothing in it yet is
  hidden, so Midwest can wait in the data. A location the file does not mention
  is never lost: it appears under "Other" until someone files it. Adding a video
  somewhere new is a content edit to this file, like adding a person.
- **A region's heading is a checkbox too**: it picks every place under it, and
  shows as half-ticked when only some are. It writes each place into the URL
  rather than a region parameter, so there is still only `?location=`.
- **A card is a real link** (`ProjectCard.tsx`), so it opens in a new tab. The
  link is the title, stretched over the card with `::after`; don't position
  anything between it and `AuraCard`.
- **Tags are data, not display.** The site shows them nowhere and there is no
  tag filter or search, but they stay in `projects.json` because People reads
  names from them.
- **Each axis is a button opening checkboxes, not a native `<select multiple>`**
  (`MultiSelect.tsx`). That control cannot nest a heading inside a heading,
  which Location needs, and on a desktop it only takes a second pick with Ctrl
  or Cmd held. One list opens at a time; it stays open while picking and closes
  on Escape, a click elsewhere, or its button.

## Gotchas

Things that cost real time once; don't relearn them.

- **Verify layout against a production build, never `npm run dev`.** Tailwind
  utilities that collide on one element (`w-full` plus `w-auto`) are ordered
  differently in the built CSS than in the dev server's. `npm run test:e2e` already
  does this; for a one-off look use `npm run build && npm run preview`.
- **CI and deploy run on Node 22.** vitest 5 needs `Map.groupBy`, which Node 20
  lacks. Workflows set `permissions: contents: read`; keep any new job on it.
- **Test setup defines `localStorage` rather than assigning it** (`tests/setup.ts`):
  jsdom exposes it as a getter-only property and an assignment throws.
- **The cloud sandbox has one Chromium at `/opt/pw-browsers/chromium`** and no
  outbound media network, so the e2e specs assert `toBeAttached`, not
  `toBeVisible`, for video. To run the suite there, use a throwaway config that
  spreads `playwright.config.ts` and overrides `projects` with a single chromium
  project using `launchOptions.executablePath`; don't commit it.
- **Never `pkill -f` in the sandbox**; it matches and kills your own shell.
- **Firebase download tokens in `projects.json` are public by design.** The repo
  is public and the tokens are the delivery mechanism, so never put anything
  private in that bucket.
- **Mojibake in `projects.json`** (`mÃ¡gnifica`) is UTF-8 read as Latin-1; repair
  it at the byte level and keep the file UTF-8.

## External connections

The site needs no API keys. Its one dependency is the Firebase Storage bucket
hosting the media, referenced by absolute URL from `projects.json`. If you
change media hosts you must also widen the CSP in `index.html`.

The bucket is not publicly listable and objects are readable only via their
per-object download token, so new videos cannot be discovered automatically —
they are added by hand (see `README.md`). `npm run check-media` verifies the
existing ones still load and reports how they are being delivered.

Adding a media host means widening `connect-src` as well as `media-src` in the
CSP: hls.js fetches playlists and segments over XHR rather than through the
`<video>` element. See `docs/VIDEO-DELIVERY.md`.

See `docs/CONNECTIONS.md` for the full rundown.
