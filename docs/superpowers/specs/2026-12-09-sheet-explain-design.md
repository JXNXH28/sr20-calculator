# T/O data sheet: tap a value to see how it was calculated

## Intent
Pilots (and instructors checking them) want to verify every number on the T/O data sheet against the THB the way they would on paper: which table, which rows/columns, how it was interpolated, which corrections were applied. Today the sheet is a PDF preview with no trail.

## Goals
- Every computed value on the T/O data sheet preview is clickable and opens an explanation.
- The explanation shows: the result, the ordered calculation steps with the real numbers, and each source table with the cells used highlighted and the interpolation written out.
- Input values (airport, elevation, runway, length, QNH, OAT, wind, T/O mass, trim) say where they came from (fetched / edited by you / load sheet).

## Non-goals
- Load sheet page (page after the T/O pages) – possible later.
- Any change to the printed/downloaded PDF.
- Explanations in the draft (pre-result) panel or the left-column tiles.

## Anti-goals
- An explanation that disagrees with the calculation. The trace must be produced by the same code path in `perf.js` that produces the value.
- Hotspots that drift from the printed values.

## Approaches
- **A. Hotspots over the PDF preview + side panel (chosen).** Click exactly what you're checking; PDF untouched.
- B. Clickable left-column tiles – easier, but many sheet values have no tile and it isn't "the sheet".
- C. HTML replica of the sheet – a second layout of the form to maintain.

## Design
- **Engine (`perf.js`)**: `takeoff()` and `landing()` additionally return `o.explain`, keyed by output (`pa, da, ff, vr, vlof, tor, tod, roc, wind, vy/wca` for takeoff; `vref, vtgt, gr, tot` for landing). Each entry: `{ title, unit, steps:[{label, expr, value}], tables:[…], notes:[…] }`. Table lookups go through a tracing variant of `bilerp`/`lerp1` that reports the bracketing indices, fractions and whether the input was clamped to the table edge. Rules such as "no weight interpolation: next higher table weight" go in `notes`.
- **Field map**: one list of sheet field positions (form coordinates) used both by `drawSheet` to print and by the overlay to place hotspots.
- **Overlay**: after the preview renders, each T/O page canvas gets transparent buttons over each field (both sheets on the page; pair mode respected). Hover outline; focusable; selected field stays outlined.
- **Panel**: right-side panel on desktop, bottom sheet on phones (non-modal so the sheet stays visible). Header: sheet name (e.g. "Leg 1 · KGYR RWY 21"), field, big value. Steps list, then tables (THB SR20 Rev 06 + table name) with used cells highlighted and the input position marked, then the two interpolation lines. ✕ / Esc closes; ←/→ go to previous/next field on the same sheet.
- **Inputs**: source line only (fetched METAR / airport data / edited by you / load sheet / leg fuel).

## Left to the builder
Exact hotspot padding, panel styling within the existing CSS look, wording of step labels.
