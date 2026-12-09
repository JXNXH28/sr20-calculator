# T/O data sheet explanations – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clicking a value on the T/O data sheet preview opens a panel with the calculation steps and the source tables (cells used highlighted, interpolation written out).

**Architecture:** `perf.js` records an `explain` trace for each output while computing it (same code path, so the explanation can't disagree with the result). A new `explain.js` holds the sheet field map (shared with `drawSheet`) and renders the panel HTML. `app.js` overlays hotspot buttons on the rendered T/O pages and wires the panel.

**Tech Stack:** Plain browser JS (classic scripts, no build), pdf-lib / pdf.js already vendored, `node test.js` for engine tests.

**Spec:** `docs/superpowers/specs/2026-12-09-sheet-explain-design.md`

## Global Constraints
- No new dependencies, no build step. `perf.js` must keep working in node (`require`) and as a classic script.
- Printed PDF output must stay pixel-identical (only coordinates move into a shared map).
- Numeric results of `takeoff()` / `landing()` must not change: all existing `node test.js` cases keep passing.
- Table attribution text: "THB SR20 Rev 06".
- Values shown in the panel use the same rounding as the sheet (`r0`, `r10`, `r1` in app.js).

## Review Focus
- PA above 10000 ft or OAT above 50 °C / below table: lookup is clamped — panel must say "clamped to table edge" instead of pretending to interpolate. (Task 1 test `explain clamped`.)
- Weight between 2600 and 3150: notes must state "next higher table weight (3150), no weight interpolation". (Task 1 test.)
- Calm / missing weather: fields with no value get no hotspot; panel never shows NaN. (Task 3 manual check + `explain` entries absent when inputs missing — Task 1 test.)
- Pair mode (two sheets per takeoff, `pdfSheets`): hotspot sheet index must map to the printed sheet, including the arrival landing box. (Task 3 manual check.)
- Preview re-render (new input while panel open): panel closes or refreshes, never shows stale numbers. (Task 3.)

---

### Task 1: Explain traces in `perf.js`

**Files:**
- Modify: `perf.js` (helpers, `takeoff`, `landing`, export)
- Test: `test.js` (append a `// ==== explain ====` block before the final `console.log`)

**Interfaces:**
- Produces:
  - `lerp1T(xs, ys, x) -> { value, i0, i1, f, clamped }` — `f` is the fraction between `xs[i0]` and `xs[i1]`; `clamped` true if `x` was outside `[xs[0], xs.at(-1)]`.
  - `bilerpT(rAxis, cAxis, grid, r, c) -> { value, r: {i0,i1,f,clamped}, c: {i0,i1,f,clamped}, rowVals:[v@i0, v@i1] }` — `rowVals` are the column-interpolated values on the two bracketing rows (for the "two interpolation lines").
  - `lerp1`/`bilerp` keep their signatures and become thin wrappers (`.value`).
  - `takeoff(i).explain` and `landing(i).explain`: object keyed by output name. Entry shape:
    ```
    { title: string, unit: string,
      steps: [{ label: string, expr: string, value: number }],   // last step's value === the output
      tables: [{ name: string, rowLabel: string, rows: number[], colLabel?: string, cols?: number[],
                 grid: number[][] | number[], hit: <bilerpT or lerp1T result> | { row: index } }],
      notes: string[] }
    ```
  - Takeoff keys (present only when the output is a finite number): `pa, isa, da, ff, vr, vlof, wind, tor, tod, roc, vy, wca`. Landing keys: `pa, vref, vtgt, gr, tot`.
  - Export `lerp1T, bilerpT` on `Perf`.

- [ ] **Step 1: Write failing tests** in `test.js`:
  ```js
  // ==== explain ====
  const ex = P.takeoff({ elev: 0, qnh: 29.92, oat: 5, tow: 3150, wdir: 360, wspd: 12, hdg: 360, surf: 'dry', ac: true });
  const last = (e) => e.steps[e.steps.length - 1].value;
  eq('explain tor last step = tor', last(ex.explain.tor), ex.tor, 1e-9);
  eq('explain tod last step = tod', last(ex.explain.tod), ex.tod, 1e-9);
  eq('explain roc last step = roc', last(ex.explain.roc), ex.roc, 1e-9);
  eq('explain pa', last(ex.explain.pa), ex.pa, 1e-9);
  eq('explain da', last(ex.explain.da), ex.da, 1e-9);
  const h = ex.explain.tor.tables[0].hit;
  eq('tor hit col i0', h.c.i0, 0, 0); eq('tor hit col i1', h.c.i1, 1, 0); eq('tor hit col f', h.c.f, 0.5, 1e-9);
  eq('tor hit row i0', h.r.i0, 0, 0);
  const wmid = P.takeoff({ elev: 0, qnh: 29.92, oat: 0, tow: 2875 });
  tst('explain next-higher weight note', wmid.explain.tor.notes.some((n) => /3150/.test(n) && /next higher/i.test(n)));
  const hi = P.takeoff({ elev: 12000, qnh: 29.92, oat: 0, tow: 3150 });
  tst('explain clamped', hi.explain.tor.tables[0].hit.r.clamped === true);
  tst('explain absent without inputs', !('tor' in P.takeoff({ tow: 3150 }).explain));
  const le = P.landing({ elev: 0, qnh: 29.92, oat: 20, w: 3150, flaps: 100, surf: 'wet' });
  eq('explain landing tot', last(le.explain.tot), le.tot, 1e-9);
  eq('explain landing gr', last(le.explain.gr), le.gr, 1e-9);
  eq('explain vref', last(le.explain.vref), le.vref, 0);
  ```
  (`tst(name, cond)` already exists further up in test.js; if it is scoped inside a block, define a local equivalent.)
- [ ] **Step 2: Run** `node test.js` → the new lines FAIL (explain undefined), all old lines ok.
- [ ] **Step 3: Implement.** Add `lerp1T`/`bilerpT`; rewrite `lerp1`/`bilerp` as wrappers. In `takeoff`/`landing`, build `o.explain` alongside each existing computation using the traced helpers. Step sequences to mirror (exactly the code's order):
  - `pa`: elev, QNH, `elev + (1013 − QNH) × 30` or `elev + (29.92 − QNH) × 1000`.
  - `isa`/`da`: `ISA = 15 − 2 × PA/1000` (rounded), `DA = PA + 120 × (OAT − ISA)`.
  - `ff`: 1-D table `FF_ALT`/`FF_GPH` at DA.
  - `vr`/`vlof`: SPEEDS table, `hit: { row }`, note "next higher table weight, no interpolation".
  - `wind`: angle, steady/gust used, headwind, crosswind (variable-wind worst-case note when `vrb`).
  - `tor`: table value (TO[tbl].gr bilerp PA×OAT) → wind factor (expr shows `1 − 0.1×HW/12` or `1 + 0.1×TW/2`) → slope % (1-D SLOPE_PA table, up or down) → grass +15 % → added = gr × pct/100 → AC +300 → result. `tod`: same, with TO[tbl].tot, the *same* added amount (from ground roll), AC +400.
  - `roc`: ROC table (ROC_PA×ROC_T) → AC −75. `vy`: 1-D. `wca`: TAS = Vy × (1 + 0.02 × DA/1000), `asin(cross/TAS)`.
  - Landing `gr`/`tot`: LAND[flaps] table → wind factor `/13` → slope (−9 %/1 % up, +27 %/1 % down) → grass +20 % / wet +60 % → added from ground roll. `vref`: SPEEDS column for flaps. `vtgt`: Vref + half gust factor, rounded.
  - Table names e.g. `"Takeoff ground roll, 3150 lb (flaps 50%)"`, `"Landing distance over 50 ft, flaps 100%"`; rowLabel `"Pressure altitude (ft)"`, colLabel `"OAT (°C)"`.
- [ ] **Step 4: Run** `node test.js` → `ALL PASS`.
- [ ] **Step 5: Commit** `git add perf.js test.js && git commit -m "perf: explain traces for takeoff and landing outputs"`

### Task 2: Field map + panel renderer (`explain.js`)

**Files:**
- Create: `explain.js` (classic script, attaches `window.Explain`)
- Modify: `app.js` `drawSheet` (~line 415) to take coordinates from `Explain.FIELDS`; `index.html` add `<script src="explain.js"></script>` before `app.js`.

**Interfaces:**
- Consumes: `explain` entries from Task 1.
- Produces:
  - `Explain.FIELDS: Array<{ key, label, x, ly, w, h, kind: 'calc'|'input', src: 't'|'l'|'S', out: string }>` in form points, `ly` = label baseline as used in `drawSheet` today (value drawn at `ly − 14 + dy`). One entry per printed field: dateac, apt, elev, rwy, len (C1); tow, trim, vr, vlof (C2); tor, tod, roc (C3); wind string, cross/wca, head (C1 lower); qnh, pa, ff (C2 lower); oat, da (C3 lower); landing mass/vref/vtgt and landing distance (C4). `src`+`out` say where the explain entry lives (e.g. `{src:'t', out:'tod'}`, landing box `{src:'l', out:'tot'}`).
  - `Explain.panelHTML(S, field, ctx) -> string` where `ctx = { name, fmt: {r0,r1,r10}, source(key) -> string }`. For `kind:'calc'` render steps + tables; for `'input'` render `ctx.source(key)`.
  - `Explain.tableHTML(table) -> string`: `<table class="xt">` with header row/col, cells in `hit` bracket get `class="used"`, a caption with the interpolation lines (`at PA 1000: 1748 + 0.5 × (1877 − 1748) = 1812.5` style using `rowVals`), and "clamped to table edge" when clamped. 1-D tables render as two rows (axis, values).
- [ ] **Step 1: Move coordinates.** Replace the literal `C1..C4` / label-y literals in `drawSheet` with lookups into `Explain.FIELDS` (by key). Do not change any value or size.
- [ ] **Step 2: Verify PDF unchanged:** in the browser (Task 3 setup) download/preview a sheet before and after; or in node, assert every FIELDS entry's `x, ly` equals the literal it replaced (list them in a comment-free check run once, not committed).
- [ ] **Step 3: Implement `panelHTML` and `tableHTML`.** Escape all text. Numbers in steps use the sheet rounding for the final value, 1 decimal for intermediates.
- [ ] **Step 4: Commit** `git add explain.js app.js index.html && git commit -m "explain: shared sheet field map and panel renderer"`

### Task 3: Hotspot overlay + panel in the preview

**Files:**
- Modify: `app.js` (`preview()` ~line 691, the `buildPdf(...)` call ~line 1194, keydown handling), `index.html` CSS block (near `#pages` rules, line ~80) and a `<aside id="explain" hidden>` element.

**Interfaces:**
- Consumes: `Explain.FIELDS`, `Explain.panelHTML`, the printed sheet list `pdfSheets(sheets)`, `DY2`, `state.edited`.
- Produces: user-visible feature.

- [ ] **Step 1: Pass the printed sheets to `preview(bytes, printed)`.** For each canvas `n` with `n < ceil(printed.length/2)`, wrap it in `<div class="pg">` (position:relative) and add one `<button class="hs" data-s=i data-k=key aria-label="…">` per field with a finite/non-empty value, for sheet `i = 2n` (dy 0) and `2n+1` (dy DY2). Position in CSS px: `scale = cssWidth / base.width`; `left = x × scale`, `top = (base.height − (ly + dy + 9)) × scale`, `width = w × scale`, `height = h × scale` (start with `w=70, h=23`; tune visually so each box covers its form cell).
- [ ] **Step 2: Panel.** Click → fill `#explain` with `Explain.panelHTML(printed[i], field, ctx)`; `ctx.name` = "Leg n · APT RWY" or "Landing"; `ctx.source(key)` = "Edited by you" when `state.edited[`${S.p}.${key}`]`, otherwise "Fetched (METAR / airport data)" for weather/runway keys, "Load sheet (ZFM + fuel × 6 lb/USG)" for `tow`, "Flight setting" for trim/date. Mark the clicked hotspot `aria-pressed="true"`. ✕ button and Esc close; ←/→ move to previous/next field of the same sheet (skip absent fields). Close the panel when a new preview renders (`preview` replaces children).
- [ ] **Step 3: CSS.** `.hs`: transparent, `cursor:pointer`, hover/focus `outline:2px solid` accent with a faint fill; `[aria-pressed=true]` stronger. `#explain`: fixed right panel `width:min(420px,100vw)`, full height, scrollable, shadow; under `max-width:700px` a bottom sheet (`max-height:60vh`). `.xt` table: compact monospace numbers, `td.used` highlighted, sticky header.
- [ ] **Step 4: Verify in the browser** (preview server, signed-in session with a calculated result): click TOD, TOR, ROC, PA, DA, VR, wind, landing distance on sheet 1 and sheet 2 of a page; values in the panel header equal the printed values; ←/→/Esc work; phone width shows a bottom sheet; pair mode maps to the right printed sheet; no console errors.
- [ ] **Step 5: Run** `node test.js` → `ALL PASS`. **Commit** `git add app.js index.html && git commit -m "sheet: click a value to see its calculation"`
