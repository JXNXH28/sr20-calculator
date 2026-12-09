// VFR navigation maths and B02 OFP time/fuel rules (LAT "overhead-overhead" method, B02 SEP-26).
// Pure functions. Classic script (works from file://) and CommonJS (node test.js).
// Courses and winds in the OFP are MAGNETIC. Distances NM, altitudes ft MSL, fuel USG, times whole minutes.
(function (root) {
'use strict';

const WMM = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./vendor/wmm.js') : root.WMM;

const R_NM = 3440.065;                 // mean earth radius in NM
const RAD = Math.PI / 180, DEG = 180 / Math.PI;

const isNum = (v) => typeof v === 'number' && isFinite(v);
// Round to 0.1 with a tiny nudge so exact halves (6.35, 0.25) round up like a human would on the form.
const round1 = (x) => Math.round(x * 10 + 1e-9) / 10;
// Cruise time uses ceil, ignoring up to 6 s of rounding noise: B02 prints distance and GS to whole units, and
// its worked example (18 NM / 153 kt = 7.06 min -> :07, 19 NM / 141 kt = 8.09 min -> :08) only reconciles that way.
const EET_EPS = 0.1;

/* ---------------- angles ---------------- */
function norm360(d) { return ((d % 360) + 360) % 360; }
// a - b folded to -180..180 (so 002 vs 358 is +4, not -356)
function angDiff(a, b) { const d = norm360(a - b); return d > 180 ? d - 360 : d; }

/* ---------------- great circle (spherical earth) ---------------- */
function dist(a, b) {
  const la = a.lat * RAD, lb = b.lat * RAD, dl = (b.lon - a.lon) * RAD;
  const h = Math.sin((lb - la) / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dl / 2) ** 2;
  return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(h)));
}
function brg(a, b) {
  const la = a.lat * RAD, lb = b.lat * RAD, dl = (b.lon - a.lon) * RAD;
  return norm360(Math.atan2(Math.sin(dl) * Math.cos(lb), Math.cos(la) * Math.sin(lb) - Math.sin(la) * Math.cos(lb) * Math.cos(dl)) * DEG);
}
function along(a, b, frac) {
  const d = dist(a, b) / R_NM;
  if (d < 1e-12) return { lat: a.lat, lon: a.lon };
  const la = a.lat * RAD, lo = a.lon * RAD, lb = b.lat * RAD, ob = b.lon * RAD;
  const A = Math.sin((1 - frac) * d) / Math.sin(d), B = Math.sin(frac * d) / Math.sin(d);
  const x = A * Math.cos(la) * Math.cos(lo) + B * Math.cos(lb) * Math.cos(ob);
  const y = A * Math.cos(la) * Math.sin(lo) + B * Math.cos(lb) * Math.sin(ob);
  const z = A * Math.sin(la) + B * Math.sin(lb);
  return { lat: Math.atan2(z, Math.hypot(x, y)) * DEG, lon: Math.atan2(y, x) * DEG };
}
function mid(a, b) { return along(a, b, 0.5); }
function offset(p, brgDeg, nm) {
  const d = nm / R_NM, t = brgDeg * RAD, la = p.lat * RAD, lo = p.lon * RAD;
  const lat = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(t));
  const lon = lo + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(lat));
  return { lat: lat * DEG, lon: ((lon * DEG + 540) % 360) - 180 };
}
// Distance from p to the SEGMENT a-b (nearest endpoint when p is beyond either end).
function xtrack(p, a, b) {
  const dab = dist(a, b);
  if (dab < 1e-9) return dist(p, a);
  const dap = dist(a, p) / R_NM;
  const th = angDiff(brg(a, p), brg(a, b)) * RAD;
  const xt = Math.asin(Math.max(-1, Math.min(1, Math.sin(dap) * Math.sin(th))));
  const at = Math.atan2(Math.sin(dap) * Math.cos(th), Math.cos(dap)) * R_NM;     // signed along-track NM
  if (at < 0) return dist(p, a);
  if (at > dab) return dist(p, b);
  return Math.abs(xt) * R_NM;
}

/* ---------------- magnetic variation and courses ---------------- */
// East positive. date: Date (default now).
function variation(p, date) {
  const d = date instanceof Date ? date : (date ? new Date(date) : new Date());
  return WMM.declination(p.lat, p.lon, 0, WMM.decimalYear(d));
}
// MC = TC - East variation (TC 100 with 10 E -> MC 090). True course is taken at the leg midpoint.
function magCourse(a, b, date) {
  const m = mid(a, b);
  return Math.round(norm360(brg(m, b) - variation(m, date))) % 360;
}

/* ---------------- wind triangle ---------------- */
// mc magnetic course, tas kt, wdir magnetic wind FROM, wspd kt. heading = mc + wca.
// A wind from the right of track gives a positive WCA. All angle maths goes through angDiff, so 358/002 wraps correctly.
function windTriangle({ mc, tas, wdir, wspd }) {
  if (!isNum(mc) || !isNum(tas) || tas <= 0) return { error: 'wind' };
  const ws = isNum(wspd) ? wspd : 0, wd = isNum(wdir) ? wdir : mc;
  const wa = angDiff(wd, mc) * RAD;                 // wind direction relative to course
  const cross = ws * Math.sin(wa);
  if (Math.abs(cross) >= tas) return { error: 'wind' };
  const wcaRad = Math.asin(cross / tas);
  const gs = tas * Math.cos(wcaRad) - ws * Math.cos(wa);
  if (!(gs > 0)) return { error: 'wind' };
  const wca = Math.round(wcaRad * DEG);
  return { wca: wca === 0 ? 0 : wca, hdg: norm360(mc + wca), gs: Math.round(gs) };
}

/* ---------------- B02 time and fuel rules ---------------- */
// Cruise EET in whole minutes, always rounded up (B02 p79: "8 NM / 147 kt = 3.3 -> :04").
function eet(distNm, gs) { return Math.max(0, Math.ceil(distNm / gs * 60 - EET_EPS)); }

// Climb additional time/fuel (B02 p71-72): climb height to the nearest 1000 ft, +1 min and +0.5 gal per 2000 ft
// (minutes rounded up, fuel pro rata). Descents add nothing. gal is rounded to 0.1 (rawGal keeps the exact figure).
function climbAdd(fromFt, toFt) {
  const d = Math.round((toFt - fromFt) / 1000) * 1000;
  if (!(d > 0)) return { min: 0, gal: 0, rawGal: 0 };
  return { min: Math.ceil(d / 2000), gal: round1(d / 2000 * 0.5), rawGal: d / 2000 * 0.5 };
}

// Approach additional time (B02 p80-81): +10 first arrival incl. first touch-down, +5 per further pattern
// (touch-and-go, and the final pattern to a full stop), +10 per full-stop taxi-back after the first touch-down,
// plus airwork minutes. +0.5 gal for the first taxi-back. The cruise-FF fuel for `min` is added by the caller.
// Airwork alone (no landing) adds only its minutes.
function pattern({ touchGo = 0, taxiBack = 0, fullStop = false, airwork = 0 } = {}) {
  const tg = Math.max(0, touchGo | 0), tb = Math.max(0, taxiBack | 0), aw = Math.max(0, airwork || 0);
  const fiveKind = tg + (fullStop ? 1 : 0);          // patterns costing +5
  let min = aw;
  if (fiveKind + tb > 0) min += fiveKind > 0 ? 10 + 5 * (fiveKind - 1) + 10 * tb : 10 + 10 * (tb - 1);
  return { min, gal: tb > 0 ? 0.5 : 0 };
}

// MSA: highest elevation rounded up to the next 500 ft, plus 1000 ft (4512 -> 5000 -> 6000).
function msa(maxElevFt) { return Math.ceil(maxElevFt / 500) * 500 + 1000; }

// Top of climb: from `fromFt` (1000 ft AGL) to `toFt` at 105 kt and 500 fpm.
function tocNm(fromFt, toFt) { return Math.max(0, (toFt - fromFt) / 500) * 105 / 60; }
// Top of descent (B02 p91): (altitude to lose / 1000) x 3 + 5 NM.
function todNm(cruiseFt, tpaFt) { return Math.max(0, (cruiseFt - tpaFt) / 1000) * 3 + 5; }

/* ---------------- semicircular altitudes ---------------- */
// Courses 000-179: odd thousands + 500; 180-359: even thousands + 500. The rule applies above 3000 ft AGL.
function semicircularOk(mc, altFt, groundFt) {
  if (altFt - (groundFt || 0) <= 3000) return true;
  const k = Math.round((altFt - 500) / 1000);
  if (Math.abs(altFt - (k * 1000 + 500)) > 1e-6) return false;
  return norm360(mc) < 180 ? k % 2 === 1 : k % 2 === 0;
}
function semicircularAlts(mc, minFt, maxFt) {
  const east = norm360(mc) < 180, out = [];
  for (let k = Math.max(0, Math.ceil((minFt - 500) / 1000)); k * 1000 + 500 <= maxFt; k++) {
    if ((k % 2 === 1) === east) out.push(k * 1000 + 500);
  }
  return out;
}

// Glide reach (POH about 9:1, safety factor 0.8, no wind). Never below zero.
function glideReachNm(altFt, elevFt) { return Math.max(0, (altFt - elevFt) / 6076 * 9 * 0.8); }

/* ---------------- time formatting ---------------- */
function fmtEet(min) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60), r = m % 60;
  return (h ? h : '') + ':' + String(r).padStart(2, '0');
}
function addHHMM(hhmm, min) {
  const s = String(hhmm || '').replace(/\D/g, '').padStart(4, '0');
  const t = ((parseInt(s.slice(0, 2), 10) * 60 + parseInt(s.slice(2, 4), 10) + Math.round(min)) % 1440 + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, '0') + String(t % 60).padStart(2, '0');
}

/* ---------------- explain traces ---------------- */
// Same shape as Perf takeoff() explain entries (rendered by explain.js panelHTML):
// { title, unit, steps: [{ label, expr, value }], tables: [], notes: [] }. The LAST step's value equals the number the OFP shows.
const nf = (x, d = 1) => (isNum(x) ? String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d)) : '');
const MINUS = '\u2212';
const sgn = (x) => (x > 0 ? '+' : x < 0 ? MINUS : '') + nf(Math.abs(x), 0);
const sgn1 = (x) => (x < 0 ? MINUS : '') + nf(Math.abs(x));
const ent = (title, unit, steps, notes) => ({ title, unit, steps, tables: [], notes: notes || [] });
const p3 = (n) => String(Math.round(n) % 360 || 360).padStart(3, '0');
const NOTE_ROUND = 'Cruise EET is always rounded up to the next whole minute (B02 p79).';

// Wind triangle intermediates for the traces (same maths as windTriangle).
function triangleParts({ mc, tas, wdir, wspd }) {
  const ws = isNum(wspd) ? wspd : 0, wd = isNum(wdir) ? wdir : mc;
  const wa = angDiff(wd, mc), cross = ws * Math.sin(wa * RAD), head = ws * Math.cos(wa * RAD);
  const wcaRad = Math.asin(cross / tas);
  return { ws, wd, wa, cross, head, wcaRad, wcaRaw: wcaRad * DEG, gsRaw: tas * Math.cos(wcaRad) - head };
}
function explainWca(r, t) {
  const p = triangleParts(r);
  return ent('Wind correction angle', '\u00b0', [
    { label: 'Magnetic course', expr: p3(r.mc) + '\u00b0 MC', value: r.mc },
    { label: 'Wind (magnetic, from)', expr: p3(p.wd) + '/' + nf(p.ws, 0) + ' kt', value: p.ws },
    { label: 'Wind angle', expr: p3(p.wd) + ' ' + MINUS + ' ' + p3(r.mc) + ' = ' + sgn(p.wa) + '\u00b0 (+ = wind from the right)', value: p.wa },
    { label: 'Crosswind', expr: nf(p.ws, 0) + ' kt \u00d7 sin(' + sgn(p.wa) + '\u00b0) = ' + sgn1(p.cross) + ' kt', value: p.cross },
    { label: 'WCA', expr: 'asin(' + sgn1(p.cross) + ' / ' + r.tas + ' kt TAS) = ' + sgn1(p.wcaRaw) + '\u00b0 \u2192 ' + sgn(t.wca) + '\u00b0', value: t.wca }
  ], ['Positive WCA = correct to the right; heading = MC + WCA = ' + p3(t.hdg) + '\u00b0.', 'Whole degrees, as on the paper E6B.']);
}
function explainGs(r, t) {
  const p = triangleParts(r);
  return ent('Ground speed', 'kt', [
    { label: 'TAS', expr: r.tas + ' kt (' + (r.perfHow ? 'POH cruise' : 'cruise performance') + ')', value: r.tas },
    { label: 'Wind component along track', expr: nf(p.ws, 0) + ' kt \u00d7 cos(' + sgn(p.wa) + '\u00b0) = ' + sgn1(p.head) + ' kt (+ = headwind)', value: p.head },
    { label: 'Ground speed', expr: r.tas + ' \u00d7 cos(' + sgn1(p.wcaRaw) + '\u00b0) ' + MINUS + ' (' + sgn1(p.head) + ') = ' + nf(p.gsRaw) + ' kt \u2192 ' + t.gs + ' kt', value: t.gs }
  ], ['Whole knots.']);
}

// MC (OFP "MC"): true course at the leg midpoint minus East variation. mc = the value the OFP shows.
function explainMc({ tc, variation: vr, mc }) {
  return ent('Magnetic course', '\u00b0', [
    { label: 'True course at the leg midpoint', expr: nf(tc) + '\u00b0 T', value: tc },
    { label: 'Magnetic variation', expr: nf(Math.abs(vr)) + '\u00b0 ' + (vr >= 0 ? 'E' : 'W') + ' (East positive)', value: vr },
    { label: 'Magnetic course', expr: 'TC ' + MINUS + ' variation = ' + nf(tc) + ' ' + MINUS + ' (' + sgn1(vr) + ') = ' + nf(norm360(tc - vr)) + ' \u2192 ' + p3(mc) + '\u00b0', value: mc }
  ], ['MC = TC ' + MINUS + ' East variation (WMM, taken at the leg midpoint), whole degrees.']);
}
// Leg distance: great circle rounded to whole NM (minimum 1), or the fixed ATO procedure distance.
function explainDist({ raw, dist: d, fixedNm, procName }) {
  if (isNum(fixedNm)) return ent('Leg distance', 'NM', [
    { label: 'ATO procedure distance' + (procName ? ' (' + procName + ')' : ''), expr: nf(fixedNm, 0) + ' NM', value: fixedNm }
  ], ['Fixed ATO legs use the published time and distance (B02 p42).']);
  return ent('Leg distance', 'NM', [
    { label: 'Great circle distance', expr: nf(raw) + ' NM', value: raw },
    { label: 'Whole NM', expr: nf(raw) + ' NM \u2192 ' + nf(d, 0) + ' NM' + (raw >= 0.05 && raw < 0.5 ? ' (minimum 1)' : ''), value: d }
  ], ['Distance is rounded to whole NM (minimum 1 NM for a leg).']);
}
// MSA (B02 p43): highest terrain/obstacle near the leg, up to the next 500 ft, plus 1000 ft. entered = typed override.
function explainMsa({ highFt, msa: m, lat, lon, entered }) {
  if (isNum(entered)) return ent('MSA', 'ft', [{ label: 'Entered MSA', expr: nf(entered, 0) + ' ft (typed in)', value: entered }],
    ['Typed value; the automatic MSA is not used. Verify on the chart.']);
  const steps = [];
  if (isNum(highFt)) {
    const up = Math.ceil(highFt / 500) * 500;
    steps.push({ label: 'Highest terrain / obstacle', expr: nf(highFt, 0) + ' ft' + (isNum(lat) && isNum(lon) ? ' at ' + nf(lat, 3) + ', ' + nf(lon, 3) : ''), value: highFt });
    steps.push({ label: 'Round up to the next 500 ft', expr: nf(highFt, 0) + ' \u2192 ' + nf(up, 0) + ' ft', value: up });
    steps.push({ label: 'MSA', expr: nf(up, 0) + ' + 1000 = ' + nf(up + 1000, 0) + ' ft', value: m });
  } else steps.push({ label: 'MSA', expr: nf(m, 0) + ' ft', value: m });
  return ent('MSA', 'ft', steps, ['Highest elevation + 1000 ft, rounded up to the next 500 ft (B02 p43). Automatic value: verify on chart.']);
}
// ETO / PTO: T/O time + cumulative EET. pto = 'HHMM' as shown.
function explainPto({ toTime, cumEet, pto }) {
  return ent('PTO', '', [
    { label: 'T/O time', expr: String(toTime), value: Number(toTime) },
    { label: 'Total EET to this point', expr: fmtEet(cumEet) + ' (' + nf(cumEet, 0) + ' min)', value: cumEet },
    { label: 'PTO', expr: 'T/O ' + toTime + ' + ' + fmtEet(cumEet) + ' = ' + pto, value: Number(pto) }
  ], ['Time of arrival at the leg end point.']);
}
// Header totals from a computeOfp result: { totEet, totTrip }.
function explainTotals(out) {
  const rows = out.rows || [], tot = out.totals || {};
  const lbl = (r, i) => 'Leg ' + (i + 1) + (r.name ? ' ' + r.name : '');
  const note = tot.incomplete ? ['Incomplete: a leg with a wind error adds nothing to the totals.'] : [];
  const e = rows.filter((r) => isNum(r.eet)).map((r) => ({ label: lbl(r, rows.indexOf(r)), expr: fmtEet(r.eet), value: r.eet }));
  const f = rows.filter((r) => isNum(r.legFuel)).map((r) => ({ label: lbl(r, rows.indexOf(r)), expr: nf(r.legFuel) + ' USG', value: r.legFuel }));
  e.push({ label: 'Total EET', expr: fmtEet(tot.eet) + ' (' + nf(tot.eet, 0) + ' min)', value: tot.eet });
  f.push({ label: 'Trip fuel', expr: 'sum of the leg fuels = ' + nf(tot.trip) + ' USG', value: tot.trip });
  return { totEet: ent('Total EET', 'min', e, note), totTrip: ent('Trip fuel', 'USG', f, note) };
}
// Header cruise fuel flow: from the longest cruise leg (or typed). ff = the value shown.
function explainCruiseFf({ ff, override, alt, dist: d }) {
  if (isNum(override)) return ent('Cruise fuel flow', 'USG/h', [{ label: 'Entered cruise fuel flow', expr: nf(override) + ' USG/h (typed in)', value: ff }], []);
  return ent('Cruise fuel flow', 'USG/h', [
    { label: 'Longest cruise leg', expr: (isNum(d) ? nf(d, 0) + ' NM at ' : '') + (isNum(alt) ? nf(alt, 0) + ' ft' : ''), value: isNum(d) ? d : 0 },
    { label: 'Fuel flow at that altitude', expr: nf(ff) + ' USG/h (POH cruise table)', value: ff }
  ], ['Used for approach, airwork and reserve fuel.']);
}
// Header cruise magnetic wind: the wind at the altitude flown over the most distance. str = 'DDD/SS' as printed.
function explainMagWind({ wdir, wspd, alt, str }) {
  return ent('Cruise magnetic wind', 'kt', [
    { label: 'Wind at the main cruise altitude', expr: (isNum(alt) ? nf(alt, 0) + ' ft: ' : '') + p3(wdir) + '/' + nf(wspd, 0) + ' kt (magnetic)', value: wspd },
    { label: 'Direction to 10\u00b0, speed to whole kt', expr: String(str), value: Math.round(wspd) }
  ], ['Printed as DDD/SS.']);
}

/* ---------------- the OFP ---------------- */
// computeOfp rounding decisions (derived from the B02 worked example, SEP-26 pp. 60-85):
//  * Cruise EET = ceil(dist / GS * 60) (see EET_EPS above). Leg EET = cruise EET + climb minutes + extra minutes.
//    A fixed-time ATO leg (row.fixed) uses its fixed minutes and skips the wind triangle and the climb add.
//  * Leg fuel = round1( round1(cruiseEET / 60 * row.ff) + exact climb gal + extra min / 60 * cruiseFf + extra gal ).
//    The cruise part is rounded first, from the WHOLE-minute EET (B02 p81: leg fuel 1.5, approach fuel 5.3, leg 6.8;
//    7 min x 12.7 = 1.48 -> 1.5, so cruise fuel is on the rounded-up minutes, not the 6.81 raw minutes). Climb and
//    approach/airwork fuel are added unrounded and the SUM is rounded once (Motown: 1.7 + 0.25 + 6.35 = 8.3 as printed;
//    rounding each part gives 8.4). Each row uses its own altitude's FF (row.ff); approach and airwork use cruiseFf.
//  * Pl. Fuel = takeoff fuel minus the running sum of the rounded leg fuels, to 0.1.
//  * Min. Fuel: destination row = round1(reserveMin / 60 * cruiseFf); each row above = next row's Min. Fuel + next
//    row's leg fuel.
//  * Known B02 inconsistencies (the example is not reproducible by pure maths): the GS/WCA printed come from an E6B
//    and differ by 1-4 kt / 1 deg from 250/10 maths, and the 4-min Tire Farm leg is printed 0.9 gal (12.7 GPH would
//    give 0.8; 12.9 GPH gives 0.9). The test therefore feeds per-row winds/FF that reproduce the printed rows.
// A leg whose wind triangle fails keeps `error: 'wind'` with null gs/eet/fuel; it adds nothing to the totals and
// totals.incomplete is set.
function computeOfp(input) {
  const cruiseFf = input.cruiseFf;
  const out = { rows: [], totals: { eet: 0, trip: 0 }, reserveGal: 0 };
  let cumMin = 0, cumFuel = 0, incomplete = false;
  (input.rows || []).forEach((r) => {
    const ff = isNum(r.ff) ? r.ff : cruiseFf;
    const o = Object.assign({}, r, { wca: null, gs: null, eet: null, pto: null, legFuel: null, plFuel: null, minFuel: null,
      climb: { min: 0, gal: 0 }, extra: { min: 0, gal: 0 }, how: {}, explain: {} });
    const how = o.how, X = o.explain;
    let tri = null;
    let cruiseMin = null;
    if (r.fixed && isNum(r.fixed.min)) {
      cruiseMin = r.fixed.min;
      how.eet = 'ATO procedure: ' + fmtEet(cruiseMin) + (isNum(r.fixed.nm) ? ' for ' + r.fixed.nm + ' NM' : '');
    } else {
      const t = windTriangle({ mc: r.mc, tas: r.tas, wdir: r.wdir, wspd: r.wspd });
      if (t.error) {
        o.error = t.error;
        how.gs = 'Wind too strong for ' + r.tas + ' kt TAS on MC ' + r.mc;
        incomplete = true;
        out.rows.push(o);
        return;
      }
      o.wca = t.wca; o.gs = t.gs; tri = t;
      X.wca = explainWca(r, t); X.gs = explainGs(r, t);
      cruiseMin = eet(r.dist, t.gs);
      how.wca = 'asin(' + r.wspd + ' kt x sin(wind angle ' + Math.round(angDiff(r.wdir, r.mc)) + ') / ' + r.tas + ' kt TAS) = ' + (t.wca > 0 ? '+' : '') + t.wca + '°';
      how.gs = r.tas + ' kt TAS, wind ' + String(Math.round(r.wdir)).padStart(3, '0') + '/' + r.wspd + ', WCA ' + t.wca + '° = ' + t.gs + ' kt';
      how.eet = r.dist + ' NM / ' + t.gs + ' kt = ' + (r.dist / t.gs * 60).toFixed(1) + ' min → ' + fmtEet(cruiseMin);
    }
    // climb add
    let climbGal = 0, climbH = 0;
    if (!r.fixed && isNum(r.prevAlt) && isNum(r.alt)) {
      const c = climbAdd(r.prevAlt, r.alt);
      o.climb = { min: c.min, gal: c.gal };
      climbGal = c.rawGal;
      climbH = Math.round((r.alt - r.prevAlt) / 1000) * 1000;
    }
    // approach / airwork remarks
    let extraGal = 0, patMin = 0;
    const xSteps = [];
    if (r.pattern) {
      const p = pattern(r.pattern);
      extraGal = p.min / 60 * cruiseFf + p.gal;
      o.extra = { min: p.min, gal: round1(extraGal) };
      patMin = p.min;
      const tg = Math.max(0, r.pattern.touchGo | 0), tb = Math.max(0, r.pattern.taxiBack | 0), aw = Math.max(0, r.pattern.airwork || 0);
      const fiveKind = tg + (r.pattern.fullStop ? 1 : 0);
      if (fiveKind + tb > 0) {
        xSteps.push({ label: 'First arrival (incl. first touch-down)', expr: '+10 min', value: 10 });
        if (fiveKind > 1) xSteps.push({ label: 'Further patterns', expr: (fiveKind - 1) + ' \u00d7 5 min (touch-and-go / final full stop)', value: 5 * (fiveKind - 1) });
        const tbMin = fiveKind > 0 ? 10 * tb : 10 * (tb - 1);
        if (tbMin > 0) xSteps.push({ label: 'Full-stop taxi-back', expr: (fiveKind > 0 ? tb : tb - 1) + ' \u00d7 10 min', value: tbMin });
      }
      if (aw > 0) xSteps.push({ label: 'Airwork', expr: nf(aw, 0) + ' min', value: aw });
    }
    // Optional fixed extra minutes (ATO rule, e.g. Power Plant DEP into KGEU +10): charged at cruise FF, no remark.
    if (isNum(r.extraMin) && r.extraMin > 0) {
      extraGal += r.extraMin / 60 * cruiseFf;
      o.extra = { min: o.extra.min + r.extraMin, gal: round1(extraGal) };
      xSteps.push({ label: r.extraHow || 'Extra (ATO rule)', expr: '+' + r.extraMin + ' min at ' + cruiseFf + ' GPH', value: r.extraMin });
      how.extra = (r.extraHow || 'Extra') + ': +' + r.extraMin + ' min at ' + cruiseFf + ' GPH';
    }
    const totalMin = cruiseMin + o.climb.min + o.extra.min;
    o.eet = totalMin;
    const cruiseFuel = round1(cruiseMin / 60 * ff);
    const legFuel = round1(cruiseFuel + climbGal + extraGal);
    o.legFuel = legFuel;
    cumMin += totalMin; cumFuel += legFuel;
    o.pto = addHHMM(input.toTime, cumMin);
    o.plFuel = round1(input.takeoffFuel - cumFuel);
    // ---- explain traces (same numbers as above, step by step) ----
    {
      const eSteps = [], eNotes = [];
      if (r.fixed && isNum(r.fixed.min)) {
        eSteps.push({ label: 'ATO procedure time', expr: fmtEet(cruiseMin) + (isNum(r.fixed.nm) ? ' for ' + r.fixed.nm + ' NM' : ''), value: cruiseMin });
        eNotes.push('Fixed ATO legs use the published time (B02 p42); no wind triangle and no climb add.');
      } else {
        const raw = r.dist / tri.gs * 60;
        eSteps.push({ label: 'Distance', expr: r.dist + ' NM', value: r.dist });
        eSteps.push({ label: 'Ground speed', expr: tri.gs + ' kt', value: tri.gs });
        eSteps.push({ label: 'Cruise time', expr: r.dist + ' / ' + tri.gs + ' \u00d7 60 = ' + raw.toFixed(1) + ' min', value: raw });
        eSteps.push({ label: 'Rounded up', expr: raw.toFixed(1) + ' \u2192 ' + cruiseMin + ' min', value: cruiseMin });
        eNotes.push(NOTE_ROUND);
      }
      if (o.climb.min) {
        eSteps.push({ label: 'Climb add', expr: nf(r.prevAlt, 0) + ' \u2192 ' + nf(r.alt, 0) + ' ft, ' + nf(climbH, 0) + ' ft to the nearest 1000 / 2000 \u2192 +' + o.climb.min + ' min', value: o.climb.min });
        eNotes.push('Climb: +1 min and +0.5 gal per 2000 ft, minutes rounded up (B02 p71-72).');
      }
      if (o.extra.min) {
        eSteps.push({ label: 'Remarks (approach / airwork / extra)', expr: '+' + o.extra.min + ' min', value: o.extra.min });
        eNotes.push('Approach and airwork minutes (B02 p80-81).');
      }
      eSteps.push({ label: 'Leg EET', expr: (o.climb.min || o.extra.min ? fmtEet(cruiseMin) + ' + ' + fmtEet(o.climb.min + o.extra.min) + ' = ' : '') + fmtEet(totalMin) + ' (' + totalMin + ' min)', value: totalMin });
      X.eet = ent('Leg EET', 'min', eSteps, eNotes);
      if (o.extra.min || o.extra.gal) {
        const xs = xSteps.slice();
        xs.push({ label: 'Extra minutes', expr: '= ' + o.extra.min + ' min', value: o.extra.min });
        X.extra = ent('Approach / airwork / extra', 'min', xs, ['Fuel: ' + o.extra.min + ' min \u00d7 ' + cruiseFf + ' GPH' + (r.pattern && r.pattern.taxiBack > 0 ? ' + 0.5 gal taxi-back' : '') + ' = ' + extraGal.toFixed(2) + ' gal, added to the leg fuel.', 'B02 p80-81: +10 first arrival, +5 per further pattern, +10 per full-stop taxi-back, plus airwork minutes.']);
      }
      const fSteps = [
        { label: 'Cruise time', expr: cruiseMin + ' min', value: cruiseMin },
        { label: 'Fuel flow', expr: ff + ' GPH' + (isNum(r.ff) ? ' (this altitude)' : ' (cruise)'), value: ff },
        { label: 'Cruise fuel', expr: cruiseMin + ' / 60 \u00d7 ' + ff + ' = ' + cruiseFuel.toFixed(1) + ' gal', value: cruiseFuel }
      ];
      if (climbGal) fSteps.push({ label: 'Climb fuel', expr: nf(climbH, 0) + ' ft / 2000 \u00d7 0.5 = ' + climbGal.toFixed(2) + ' gal', value: climbGal });
      if (extraGal) fSteps.push({ label: 'Remarks fuel', expr: o.extra.min + ' min \u00d7 ' + cruiseFf + ' GPH' + (r.pattern && r.pattern.taxiBack > 0 ? ' + 0.5 taxi-back' : '') + ' = ' + extraGal.toFixed(2) + ' gal', value: extraGal });
      fSteps.push({ label: 'Leg fuel', expr: cruiseFuel.toFixed(1) + (climbGal ? ' + ' + climbGal.toFixed(2) : '') + (extraGal ? ' + ' + extraGal.toFixed(2) : '') + ' = ' + legFuel.toFixed(1) + ' gal', value: legFuel });
      X.legFuel = ent('Leg fuel', 'USG', fSteps, ['Cruise fuel is on the whole-minute EET and rounded first; climb and remarks fuel are added unrounded and the sum is rounded once to 0.1 (B02 p81).']);
      X.plFuel = ent('Planned fuel remaining', 'USG', [
        { label: 'Takeoff fuel', expr: input.takeoffFuel.toFixed(1) + ' USG', value: input.takeoffFuel },
        { label: 'Burned so far', expr: 'sum of leg fuels to here = ' + round1(cumFuel).toFixed(1) + ' USG', value: round1(cumFuel) },
        { label: 'Pl. fuel', expr: input.takeoffFuel.toFixed(1) + ' ' + MINUS + ' ' + round1(cumFuel).toFixed(1) + ' = ' + o.plFuel.toFixed(1) + ' USG', value: o.plFuel }
      ], ['Takeoff fuel minus the running sum of the leg fuels, to 0.1.']);
      X.pto = explainPto({ toTime: input.toTime, cumEet: cumMin, pto: o.pto });
    }
    if (o.climb.min || o.extra.min) {
      how.eet += ' + ' + fmtEet(o.climb.min + o.extra.min) + (o.climb.min ? ' climb' : '') + (o.climb.min && o.extra.min ? ' +' : '') + (o.extra.min ? ' remarks' : '') + ' = ' + fmtEet(totalMin);
    }
    how.legFuel = fmtEet(cruiseMin) + ' x ' + ff + ' GPH = ' + cruiseFuel.toFixed(1)
      + (o.climb.gal ? ' + ' + o.climb.gal.toFixed(1) + ' climb' : '')
      + (o.extra.gal ? ' + ' + o.extra.gal.toFixed(1) + ' remarks' : '') + ' = ' + legFuel.toFixed(1);
    how.plFuel = input.takeoffFuel.toFixed(1) + ' - ' + round1(cumFuel).toFixed(1) + ' burned = ' + o.plFuel.toFixed(1);
    out.rows.push(o);
  });
  // minimum fuel, working upward from the destination
  const rows = out.rows;
  const reserve = round1((input.reserveMin || 0) / 60 * cruiseFf);
  out.reserveGal = reserve;
  let below = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (below === null) {
      r.minFuel = reserve; r.how.minFuel = (input.reserveMin || 0) + ' min x ' + cruiseFf + ' GPH = ' + reserve.toFixed(1);
      r.explain.minFuel = ent('Minimum fuel', 'USG', [
        { label: 'Reserve time', expr: (input.reserveMin || 0) + ' min', value: input.reserveMin || 0 },
        { label: 'Cruise fuel flow', expr: cruiseFf + ' GPH', value: cruiseFf },
        { label: 'Min. fuel at destination', expr: (input.reserveMin || 0) + ' / 60 \u00d7 ' + cruiseFf + ' = ' + reserve.toFixed(1) + ' USG', value: reserve }
      ], ['Final reserve 30 min by day, 45 min by night, at cruise fuel flow.']);
    } else {
      r.minFuel = round1(below.minFuel + (below.legFuel || 0));
      r.how.minFuel = below.minFuel.toFixed(1) + ' + ' + (below.legFuel || 0).toFixed(1) + ' next leg = ' + r.minFuel.toFixed(1);
      r.explain.minFuel = ent('Minimum fuel', 'USG', [
        { label: 'Min. fuel at the next point', expr: below.minFuel.toFixed(1) + ' USG', value: below.minFuel },
        { label: 'Next leg fuel', expr: (below.legFuel || 0).toFixed(1) + ' USG', value: below.legFuel || 0 },
        { label: 'Min. fuel here', expr: below.minFuel.toFixed(1) + ' + ' + (below.legFuel || 0).toFixed(1) + ' = ' + r.minFuel.toFixed(1) + ' USG', value: r.minFuel }
      ], ['Working upward from the destination: reserve plus the fuel of all legs still to fly.']);
    }
    below = r;
  }
  out.totals = { eet: rows.reduce((s, r) => s + (r.eet || 0), 0), trip: round1(rows.reduce((s, r) => s + (r.legFuel || 0), 0)) };
  if (incomplete) out.totals.incomplete = true;
  return out;
}

const Nav = { dist, brg, mid, along, offset, xtrack, norm360, angDiff, variation, magCourse, windTriangle, eet, climbAdd, pattern, msa,
  tocNm, todNm, semicircularOk, semicircularAlts, glideReachNm, computeOfp, fmtEet, addHHMM,
  explainMc, explainDist, explainMsa, explainPto, explainTotals, explainCruiseFf, explainMagWind };
if (typeof module !== 'undefined' && module.exports) module.exports = Nav; else root.Nav = Nav;
})(this);
