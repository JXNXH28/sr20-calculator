# OFP improvements: name wrap, inspector, chart marks

Point 1 of the request (plate altitudes for dep/arr routes) needs no change: checked with the user on 2026-12-09, the current behaviour is correct.

Branch: `feature/ofp-improvements` → PR to `main` (merge commit). One commit per task, subjects `OFP …: …`.
Check every UI/PDF task with `FAKE_AUTH=1 node server.js` → http://localhost:8765/ofp.html; `node test.js` must print `ALL PASS`.

## Who does what (token budget)
| Task | Model | Why |
|---|---|---|
| 2. WPT name wrap in the PDF | Haiku | self-contained in `ofpprint.js` |
| 3a. Structured explain traces in `nav.js` | Sonnet | mechanical rewrite of the `how` strings |
| 3b. Inspector panel: table + PDF hotspots | Sonnet | follows the T/O sheet pattern |
| 4+5. Chart-prep visuals and dep/arr handling | Sonnet | `drawPrep` / `drawLegs` rewrite |
| Final review of the branch | Opus | `/code-review` before the PR |

Order: 2, 3a → 3b, 4+5. Tasks 2, 3 and 4+5 touch different code and can run in parallel
(2: `ofpprint.js`; 3a: `nav.js`, `test.js`; 3b and 4+5 both touch `ofp.js`, so run those one after the other).

---

## Task 2 — Long waypoint names wrap in the PDF (Haiku)
`ofpprint.js` `layout()` puts the name on WPT line 0 with `fit()`, which shrinks to 5.5 pt and then **cuts** characters.
- New `wrap(text, w, size, minSize, maxLines)`: break at spaces, then `-`/`/`; shrink only as far as needed for 2 lines; a single word longer than the cell is hyphen-broken, never cut silently.
- WPT cell (it spans both rows): one line → name on line 0, `(IDENT)` on line 1 as today. Two lines → name uses both lines, ident is left out (it is the same point; ForeFlight export is unaffected).
- Notes and remarks keep `fit()`.
- Test: `OfpPrint.layout` (export it if it is not) for `GILA CROSSING 1NM SW`, `WATERMAN WASH 1NM NE`, `HASSAYAMPA GRAVEL PIT` → two items, joined text equals the full name, size ≥ 5.5.
- Check in the browser: Preview PDF with the Gap ARR / Twin Lakes DEP sample.

## Task 3a — Structured explain traces (Sonnet)
`Nav` (`nav.js:180-247`) and `ofp.js:538-544` build one-line `how` strings. Replace them with entries in the T/O shape
used by `explain.js`: `r.explain[key] = { title, unit, steps: [{ label, expr, value }], notes: [] }`.
- Keys per leg: `alt, msa, mc, wca, gs, dist, eet, pto, legFuel, plFuel, minFuel`; header: `takeoffFuel, cruiseFf, magWind, totEet, totTrip`.
- `tas/ff` come from `Perf.cruise`: give it a trace like `takeoff()` (POH cruise table, rows/columns used, interpolation) and reference it from `alt`/`gs`/`legFuel`. No table values change.
- `msa`: highest terrain/obstacle, its position, round up to 500, +1000 (B02 p43), "verify on chart"; "entered" when overridden.
- `eet`: dist/GS → ceil, + climb (per 2000 ft, B02 p71–72), + remarks (B02 p80–81); fixed ATO legs cite the procedure and B02 p42.
- Rule from CLAUDE.md: **the last step's value equals the displayed value**. Add a test that walks every key of the sample route and checks that.
- Keep a derived `how` string (last steps joined) only if something else still reads it; otherwise remove it.

## Task 3b — Inspector panel (Sonnet)
Same look and behaviour as the T/O sheet (`app.js` + `explain.js` `panelHTML`): right panel on desktop, bottom sheet on phones, non-modal, ✕/Esc closes, ←/→ step through fields of the same leg.
- **Leg table**: the existing chips (`ofp.js:605`, `data-how`) open the panel instead of the small popover (`#how`). Header: "Leg 3 · NORTH TEST TRACK", field name, big value.
- **PDF preview** (`previewPdf`, `ofp.js:1126`): transparent focusable buttons over each value on the canvas. Positions come from `ofpprint.js` (`cell()` / `hbox()`) through one exported field list, the way `explain.js FIELDS` serves both `drawSheet` and the hotspots. Never place a hotspot from a second copy of the coordinates.
- Inputs (wind, typed altitude, takeoff fuel) show their source line only.
- Done when: every calculated number in the table and in the preview opens a panel whose last step matches it; the printed PDF is unchanged (compare bytes or a render before/after).

## Task 4+5 — Chart-prep visuals and dep/arr handling (Sonnet)
Target look: the user's reference picture and B02 p88, without coloured boxes behind the numbers. Changes in `drawLegs` (`ofp.js:790`) and `drawPrep` (`ofp.js:1611`) plus CSS in `ofp.html`.
- **Route line**: black, ~2.5 px with a thin white halo for contrast on the TAC. Red stays for legs with an error.
- **Checkpoint circles**: black, no fill, constant screen size (~14 px radius, `circleMarker`) instead of the magenta 1 NM circle.
- **Airports**: circled like a checkpoint when no procedure is used at that end. With a DEP/ARR procedure the airport is **not** circled and the chart starts/ends at the gate (B02 p88).
- **Fixed gate legs** (airport ↔ gate, B02 fixed time/NM): thin dashed line so it can still be seen and edited; no ticks, no leg arrow, no TOC/TOD.
- **Leg numbers**: counted from the gate, as on the B02 chart (first arrow after a DEP gate is 1). The OFP row numbers do not change.
- **Ticks**: black. 10 NM distance-remaining ticks on one side, labelled with plain numbers; 2-min ticks on the other side, every second one labelled `:04`, `:08`. Labels are black text with a white halo, no background box.
- **Leg arrow**: a black line parallel to the leg, offset to the side, ending in a **half arrowhead** (one barb, on the side away from the route). Fields `n | MC | EET | MSA/100` separated by short cross bars, text rotated along the arrow direction (no 180° flip).
- **TOC/TOD**: a short black bar across the route with the plain label `TOC` / `TOD`.
- **Highest elevation**: a short red underline bar with the elevation (B02 p87 "underline the highest elevation") instead of the ▲ marker. **Emergency fields**: red circles (now orange).
- Check in the browser at TAC zoom 10–12 with: a DEP + ARR route, a route from a non-GYR airport without procedures, a south- and a west-bound leg. Screenshot for the PR.

## Final
- `node test.js` → `ALL PASS`; browser check of table, preview hotspots, PDF and map.
- `/code-review` (Opus), then PR. README: one line for the inspector.

## Ideas (not in scope unless you say so)
- Print the chart-prep view as a second PDF page (the spec chose on-screen only).
- Show which plate a plate altitude came from (`FF Plate Binder p4`) in the alt inspector — cheap once 3a exists.
- Use the inspector also for the checks list ("below MSA", "airspace conflict") with the numbers behind each warning.
