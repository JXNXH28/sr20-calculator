# CLAUDE.md

SR20 T/O data sheet, load sheet and VFR OFP tool for LAT flight training. It's a training aid, but pilots fly with its numbers, so treat a wrong number as a safety bug. README.md has the feature tour, and its **Developing** section is the place to start.

## Run and check
- `FAKE_AUTH=1 node server.js` serves http://localhost:8765. It needs no Supabase, signs in a fake user and loads a calculated sample flight (`?sample` resets it). Use it for every UI or PDF change and check the result in the browser.
- `node test.js` must print `ALL PASS`. Any change to calculation, weather, nav or snapshot logic gets a test there, using the `eq(name, got, want, tol)` / `tst(name, cond)` style.
- Real login locally requires `SUPABASE_URL` and `SUPABASE_ANON_KEY` (see `docs/SETUP.md`).

## How the code is built
- Plain browser JS: classic `<script>` files, no build step, no npm dependencies. Third-party code lives in `vendor/` only. Don't add a bundler, a framework or packages.
- Logic modules (`perf.js`, `wx.js`, `nav.js`, `snapshot.js`, `airports.js`, `ato.js`, `ofpprint.js`, …) work both as browser globals and through `require()` in node, so keep that wrapper.
- `app.js` is the T/O and load sheet page and `ofp.js` the OFP builder. Both are large single closures, so read the surrounding code before editing.
- The PDF is drawn onto the original LAT form 1002 (`form1002.js`, base64) with pdf-lib and previewed with pdf.js. Sheet field coordinates live in `explain.js` `FIELDS` and are shared by `drawSheet` and the clickable preview hotspots. Move a field there, never in only one of the two.

## Calculation rules (perf.js)
- Tables come from THB SR20 Rev 06 (LAT PA THB DE.ATO.018). Never change a table value or a correction factor without a THB or POH source, and say which in the commit.
- The method is deliberately conservative and matches the paper method: no weight interpolation (use the next higher table weight), gust for tailwind and crosswind, worst case for variable wind, ISA rounded to whole °C.
- `takeoff()` and `landing()` return an `explain` trace built on the same code path. Its last step must equal the output (tests check this). When you change a calculation, update its trace too.

## Auth and deploy
- Supabase handles auth and data. Access rules sit in `lib/verify.js` and are shared by `middleware.js` (Vercel) and `server.js`. Calculations spend tokens through the `calculate` RPC. Don't weaken any of this.
- Vercel deploys `main`. `dev/` (fake login) is excluded by `.vercelignore` and must never be loaded by a deployed page.

## Workflow
- Work on a feature branch and open a PR to `main`, merged with a merge commit. Commit subjects follow `area: what changed` (for example `perf: …`, `sheet: …`, `OFP weather: …`).
- Design docs and plans go in `docs/superpowers/specs/` and `docs/superpowers/plans/`.
- UI text is English and concise, in aviation terms (THB, POH, METAR, PA, DA, VR).
