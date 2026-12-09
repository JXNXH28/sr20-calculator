// SR20 performance + weight & balance (LAT PA THB DE.ATO.018 Rev 06, 15Aug2026).
// Classic script (works from file://) and CommonJS (node test.js).
(function (root) {
'use strict';

/* ---------------- tables ---------------- */
const TEMPS = [0, 10, 20, 30, 40, 50];
const PAS = [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];

const TO = {
  3150: {
    gr: [[1503,1623,1748,1877,2011,2150],[1653,1784,1921,2063,2210,2363],[1818,1962,2133,2269,2431,2599],[2002,2161,2326,2498,2676,2862],[2206,2381,2563,2753,2950,3154],[2433,2626,2827,3037,3254,3479],[2687,2900,3122,3353,3592,3841],[2969,3205,3450,3705,3970,4245],[3322,3586,3861,4146,4442,4750],[3752,4050,4360,4682,5017,5364],[4240,4577,4927,5291,5670,6062]],
    tot: [[2273,2443,2618,2799,2986,3179],[2491,2675,2867,3065,3270,3482],[2730,2932,3142,3359,3584,3817],[2995,3217,3447,3686,3932,4187],[3288,3532,3785,4048,4319,4599],[3614,3883,4161,4449,4747,5055],[3976,4272,4578,4895,5224,5563],[4379,4705,5042,5392,5754,6127],[4883,5246,5622,6013,6416,6833],[5495,5904,6328,6767,7221,7691],[6188,6649,7127,7621,8133,8663]]
  },
  2600: {
    gr: [[913,986,1061,1140,1221,1305],[1004,1083,1166,1252,1342,1435],[1104,1192,1283,1378,1476,1578],[1215,1312,1412,1517,1625,1738],[1339,1446,1556,1671,1791,1915],[1477,1595,1717,1844,1975,2112],[1631,1761,1896,2036,2181,2332],[1803,1946,2095,2250,2411,2577],[2017,2178,2344,2518,2697,2884],[2278,2459,2647,2843,3046,3257],[2575,2779,2992,3213,3442,3681]],
    tot: [[1408,1513,1621,1732,1848,1967],[1542,1656,1775,1897,2024,2154],[1690,1815,1945,2079,2218,2361],[1854,1991,2133,2281,2433,2590],[2036,2186,2342,2504,2672,2844],[2237,2403,2574,2752,2936,3126],[2461,2643,2832,3028,3230,3440],[2710,2911,3119,3335,3558,3788],[3021,3245,3477,3718,3967,4224],[3399,3651,3913,4184,4464,4754],[3827,4112,4406,4711,5027,5353]]
  }
};

// Landing, 3150 lb, by flaps %
const LAND = {
  100: {
    gr: [[809,838,868,897,927,957],[838,869,900,931,961,992],[870,901,933,965,997,1029],[902,935,968,1001,1034,1067],[936,971,1005,1039,1073,1108],[972,1007,1043,1079,1114,1150],[1009,1046,1083,1120,1157,1194],[1048,1086,1125,1163,1201,1240],[1089,1128,1168,1208,1248,1288],[1131,1173,1214,1255,1297,1338],[1176,1219,1262,1305,1348,1391]],
    tot: [[2557,2609,2663,2717,2773,2829],[2610,2665,2722,2779,2838,2898],[2666,2725,2785,2846,2907,2970],[2726,2788,2852,2916,2981,3048],[2790,2856,2923,2991,3060,3130],[2858,2928,2999,3070,3143,3217],[2931,3004,3079,3155,3232,3310],[3008,3086,3165,3245,3326,3409],[3091,3173,3256,3341,3427,3513],[3179,3265,3353,3443,3533,3625],[3272,3364,3457,3551,3646,3743]]
  },
  50: {
    gr: [[1029,1066,1104,1141,1179,1217],[1067,1106,1145,1184,1223,1262],[1106,1147,1187,1228,1268,1309],[1148,1190,1232,1274,1316,1358],[1191,1234,1278,1322,1365,1409],[1236,1281,1327,1372,1417,1462],[1283,1330,1377,1424,1471,1518],[1333,1382,1431,1479,1528,1577],[1385,1435,1486,1537,1587,1638],[1439,1492,1544,1597,1650,1702],[1496,1550,1605,1660,1715,1769]],
    tot: [[2704,2768,2833,2899,2966,3033],[2768,2836,2904,2974,3044,3115],[2837,2908,2980,3053,3127,3202],[2909,2984,3060,3137,3216,3295],[2987,3066,3146,3227,3309,3392],[3069,3152,3236,3322,3408,3496],[3156,3243,3332,3422,3513,3605],[3248,3340,3434,3529,3624,3721],[3346,3443,3542,3642,3742,3844],[3450,3553,3656,3761,3867,3974],[3560,3668,3778,3888,4000,4112]]
  },
  0: {
    gr: [[1185,1228,1272,1315,1358,1402],[1229,1274,1319,1364,1409,1454],[1274,1321,1368,1414,1461,1508],[1322,1371,1419,1467,1516,1564],[1372,1422,1472,1523,1573,1623],[1424,1476,1528,1581,1633,1685],[1479,1533,1587,1641,1695,1749],[1536,1592,1648,1704,1760,1817],[1595,1654,1712,1770,1829,1887],[1658,1718,1779,1840,1900,1961],[1723,1786,1849,1912,1975,2038]],
    tot: [[2971,3037,3105,3174,3243,3314],[3038,3108,3179,3252,3325,3399],[3109,3183,3258,3335,3412,3490],[3185,3263,3342,3422,3504,3586],[3265,3348,3431,3515,3601,3688],[3351,3437,3525,3614,3704,3795],[3441,3533,3625,3719,3814,3910],[3537,3634,3731,3830,3930,4031],[3640,3741,3844,3948,4053,4159],[3748,3855,3963,4073,4183,4295],[3863,3976,4090,4205,4322,4439]]
  }
};

// Takeoff climb (flaps 50%): temps -20,0,20,40,50 ; PA 0..10000 step 2000
const ROC_T = [-20, 0, 20, 40, 50];
const ROC_PA = [0, 2000, 4000, 6000, 8000, 10000];
const ROC_VY = [88, 87, 86, 86, 85, 84];
const ROC = {
  3150: [[862,816,769,721,698],[752,706,658,610,586],[643,595,547,498,474],[533,485,435,386,361],[423,374,323,273,248],[313,262,211,160,134]],
  2600: [[1159,1109,1056,1003,976],[1033,981,928,874,847],[906,854,800,745,718],[780,726,671,616,589],[654,599,543,487,459],[527,471,415,358,329]]
};

// weight, VR, VLOF, VREF flaps 0/50/100
const SPEEDS = [
  [2600,65,68,79,74,71],[2700,66,69,81,76,72],[2800,67,71,82,77,74],[2900,68,72,83,78,75],
  [3000,69,73,85,80,76],[3100,70,74,86,81,77],[3150,71,75,87,82,78]
];

const FF_ALT = [0, 4000, 8000, 12000, 16000];
const FF_GPH = [20, 18, 16, 15, 13];

const SLOPE_PA = [0, 5000, 10000];
const TO_UP = [22, 30, 43];     // % of ground roll per 1% upslope
const TO_DOWN = [7, 10, 14];    // % of ground roll reduction per 1% downslope

/* ---------------- load sheet constants ---------------- */
const ARM = { s12: 143.5, s34: 180.0, bag: 208.0, fuel: 153.75 };
const LB_PER_USG = 6;
const MAX = { tom: 3150, lm: 3150, bag: 130, fuelUSG: 56 };
// Envelope corners read off the form chart: [moment/1000, lb]
const ENVELOPE = [[303, 2200], [325, 2200], [466, 3150], [444, 3150]];

/* ---------------- helpers ---------------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const isNum = (x) => typeof x === 'number' && isFinite(x);

// piecewise-linear interpolation, clamped to the table ends.
// Traced variant: { value, i0, i1, f (fraction between xs[i0] and xs[i1]), clamped }
function lerp1T(xs, ys, x) {
  const clamped = x < xs[0] || x > xs[xs.length - 1];
  x = clamp(x, xs[0], xs[xs.length - 1]);
  let i = 1;
  while (i < xs.length - 1 && x > xs[i]) i++;
  return {
    value: ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]),
    i0: i - 1, i1: i, f: (x - xs[i - 1]) / (xs[i] - xs[i - 1]), clamped
  };
}
const lerp1 = (xs, ys, x) => lerp1T(xs, ys, x).value;
// grid[row][col], rows along rAxis, cols along cAxis
// Traced variant: { value, r:{i0,i1,f,clamped}, c:{i0,i1,f,clamped}, rowVals:[value@i0, value@i1] }
function bilerpT(rAxis, cAxis, grid, r, c) {
  const per = grid.map((row) => lerp1T(cAxis, row, c));
  const rt = lerp1T(rAxis, per.map((p) => p.value), r);
  const cc = per[rt.i0];
  return {
    value: rt.value,
    r: { i0: rt.i0, i1: rt.i1, f: rt.f, clamped: rt.clamped },
    c: { i0: cc.i0, i1: cc.i1, f: cc.f, clamped: cc.clamped },
    rowVals: [per[rt.i0].value, per[rt.i1].value]
  };
}
const bilerp = (rAxis, cAxis, grid, r, c) => bilerpT(rAxis, cAxis, grid, r, c).value;

/* ---- explain helpers ---- */
const nf = (x, d = 1) => String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d));
const signed = (x) => (x >= 0 ? '+' : '\u2212') + nf(Math.abs(x));
const ent = (title, unit, steps, tables, notes) => ({ title, unit, steps, tables: tables || [], notes: notes || [] });
const tab2 = (name, rowLabel, rows, colLabel, cols, grid, hit) => ({ name, rowLabel, rows, colLabel, cols, grid, hit });
const tab1 = (name, rowLabel, rows, grid, hit) => ({ name, rowLabel, rows, grid, hit });
const clampNotes = (hit) => {
  const n = [];
  if (hit.r && hit.r.clamped) n.push('Pressure altitude outside the table: clamped to table edge.');
  if (hit.c && hit.c.clamped) n.push('OAT outside the table: clamped to table edge.');
  if (hit.clamped) n.push('Value outside the table: clamped to table edge.');
  return n;
};
function paExplain(elev, qnh, pa) {
  const hpa = qnh > 80;
  return ent('Pressure altitude', 'ft', [
    { label: 'Field elevation', expr: nf(elev, 0) + ' ft', value: elev },
    { label: 'QNH', expr: nf(qnh, hpa ? 0 : 2) + (hpa ? ' hPa' : ' inHg'), value: qnh },
    { label: 'Pressure altitude', expr: hpa ? `elev + (1013 \u2212 QNH) \u00d7 30 = ${nf(pa, 0)}` : `elev + (29.92 \u2212 QNH) \u00d7 1000 = ${nf(pa, 0)}`, value: pa }
  ], [], []);
}

function pressureAlt(elev, qnh) {
  if (!isNum(elev) || !isNum(qnh)) return NaN;
  return qnh > 80 ? elev + (1013 - qnh) * 30 : elev + (29.92 - qnh) * 1000; // 30 ft/hPa = 1000 ft/inHg
}
const isaTemp = (pa) => Math.round(15 - 2 * pa / 1000); // whole °C, as worked on paper
const densityAlt = (pa, oat) => pa + 120 * (oat - isaTemp(pa));

// Wind relative to runway. head>0 headwind, <0 tailwind; cross>0 from right.
// Headwind uses steady wind, tailwind/crosswind use gust (conservative).
function windComponents(dir, spd, gust, hdg, vrbWorst = true) {
  if (!isNum(dir) && isNum(spd) && isNum(hdg)) { // variable wind: assume the worst, full tailwind and full crosswind
    if (!vrbWorst) return { head: 0, cross: 0, angle: 0, vrb: true };
    const g = Math.max(isNum(gust) ? gust : 0, spd);
    return { head: -g, cross: g, angle: 0, vrb: true };
  }
  if (!isNum(dir) || !isNum(spd) || !isNum(hdg)) return null;
  const g = Math.max(isNum(gust) ? gust : 0, spd);
  const ang = ((dir - hdg) % 360 + 540) % 360 - 180;
  const r = ang * Math.PI / 180;
  const steady = spd * Math.cos(r);
  return { head: steady >= 0 ? steady : g * Math.cos(r), cross: g * Math.sin(r), angle: ang };
}
function windFactor(head, kPerTenHW) {
  return head >= 0 ? 1 - 0.1 * head / kPerTenHW : 1 + 0.1 * (-head) / 2;
}

// Table rows with weight >= w (no interpolation). Below 2600 -> 2600.
function speedRow(w) {
  for (const r of SPEEDS) if (r[0] >= w) return r;
  return SPEEDS[SPEEDS.length - 1];
}

/* ---------------- takeoff ---------------- */
const wfExpr = (head, k) => head >= 0 ? `1 \u2212 0.1 \u00d7 ${nf(head)} / ${k}` : `1 + 0.1 \u00d7 ${nf(-head)} / 2`;
const wtNote = (w, tbl) => (w === tbl ? [] : [`Weight ${nf(w, 0)} lb: next higher table weight (${tbl}), no weight interpolation.`]);

function takeoff(i) {
  const o = { warn: [] };
  const X = o.explain = {};
  const pa = pressureAlt(i.elev, i.qnh);
  o.pa = pa;
  if (isNum(pa)) X.pa = paExplain(i.elev, i.qnh, pa);
  if (isNum(pa) && isNum(i.oat)) {
    o.isa = isaTemp(pa); o.da = densityAlt(pa, i.oat);
    const isaStep = { label: 'ISA temperature', expr: `15 \u2212 2 \u00d7 ${nf(pa, 0)} / 1000 = ${o.isa} \u00b0C (whole degrees)`, value: o.isa };
    X.isa = ent('ISA temperature', '°C', [{ label: 'Pressure altitude', expr: nf(pa, 0) + ' ft', value: pa }, isaStep]);
    X.da = ent('Density altitude', 'ft', [
      { label: 'Pressure altitude', expr: nf(pa, 0) + ' ft', value: pa },
      { label: 'OAT', expr: nf(i.oat, 0) + ' °C', value: i.oat }, isaStep,
      { label: 'Density altitude', expr: `PA + 120 \u00d7 (OAT \u2212 ISA) = ${nf(pa, 0)} + 120 \u00d7 (${nf(i.oat, 0)} \u2212 ${o.isa}) = ${nf(o.da, 0)}`, value: o.da }
    ]);
  }
  if (isNum(o.da)) {
    const h = lerp1T(FF_ALT, FF_GPH, o.da);
    o.ff = h.value;
    X.ff = ent('Fuel flow', 'GPH', [
      { label: 'Density altitude', expr: nf(o.da, 0) + ' ft', value: o.da },
      { label: 'Fuel flow', expr: `${FF_GPH[h.i0]} + ${nf(h.f, 2)} \u00d7 (${FF_GPH[h.i1]} \u2212 ${FF_GPH[h.i0]}) = ${nf(o.ff)}`, value: o.ff }
    ], [tab1('Fuel flow vs density altitude', 'Density altitude (ft)', FF_ALT, FF_GPH, h)], clampNotes(h));
  }
  const w = i.tow;
  if (isNum(w)) {
    const row = speedRow(w);
    o.vr = row[1]; o.vlof = row[2];
    const ri = SPEEDS.indexOf(row);
    const spTab = (col, nm) => tab1(nm, 'Weight (lb)', SPEEDS.map((r) => r[0]), SPEEDS.map((r) => r[col]), { row: ri });
    const spNote = ['Next higher table weight (' + row[0] + ' lb), no interpolation.'];
    X.vr = ent('Rotation speed VR', 'KIAS', [{ label: 'T/O mass', expr: nf(w, 0) + ' lb', value: w }, { label: 'VR at ' + row[0] + ' lb', expr: 'table row ' + row[0] + ' lb', value: o.vr }], [spTab(1, 'Takeoff speeds, VR (KIAS)')], spNote);
    X.vlof = ent('Lift-off speed VLOF', 'KIAS', [{ label: 'T/O mass', expr: nf(w, 0) + ' lb', value: w }, { label: 'VLOF at ' + row[0] + ' lb', expr: 'table row ' + row[0] + ' lb', value: o.vlof }], [spTab(2, 'Takeoff speeds, VLOF (KIAS)')], spNote);
    if (w > 3150) o.warn.push('Takeoff weight above 3150 lb');
  }
  const wc = windComponents(i.wdir, i.wspd, i.wgust, i.hdg, i.vrbWorst !== false);
  o.wind = wc;
  if (wc) {
    o.head = wc.head; o.cross = wc.cross;
    if (wc.head < -10) o.warn.push('Tailwind above 10 kt – beyond handbook data');
    const g = Math.max(isNum(i.wgust) ? i.wgust : 0, i.wspd);
    const notes = ['Headwind uses the steady wind; tailwind and crosswind use the gust (conservative).'];
    if (wc.vrb) notes.unshift('Variable wind: worst case assumed, full tailwind and full crosswind' + (i.vrbWorst === false ? ' (switched off: no wind effect).' : '.'));
    const steps = [];
    if (!wc.vrb) {
      steps.push({ label: 'Wind', expr: `${nf(i.wdir, 0)}\u00b0 / ${nf(i.wspd, 0)} kt` + (g > i.wspd ? ` G${nf(g, 0)}` : ''), value: i.wspd });
      steps.push({ label: 'Angle to runway', expr: `${nf(i.wdir, 0)}\u00b0 \u2212 ${nf(i.hdg, 0)}\u00b0 = ${nf(wc.angle, 0)}\u00b0`, value: wc.angle });
    }
    steps.push({ label: wc.head >= 0 ? 'Headwind' : 'Tailwind', expr: wc.vrb ? 'variable wind' : `${nf(wc.head >= 0 ? i.wspd : g, 0)} \u00d7 cos(${nf(wc.angle, 0)}\u00b0) = ${nf(wc.head)} kt`, value: wc.head });
    steps.push({ label: 'Crosswind', expr: wc.vrb ? 'variable wind' : `${nf(g, 0)} \u00d7 sin(${nf(wc.angle, 0)}\u00b0) = ${nf(wc.cross)} kt`, value: wc.cross });
    X.wind = ent('Wind components', 'kt', steps, [], notes);
  }
  if (isNum(pa) && isNum(i.oat) && isNum(w)) {
    if (pa > 10000) o.warn.push('Pressure altitude above table (10000 ft)');
    if (i.oat > 50) o.warn.push('OAT above table (50 °C) – use caution');
    const tbl = w <= 2600 ? 2600 : 3150; // no weight interpolation: next higher table weight (conservative)
    const grH = bilerpT(PAS, TEMPS, TO[tbl].gr, pa, i.oat), totH = bilerpT(PAS, TEMPS, TO[tbl].tot, pa, i.oat);
    let gr = grH.value, tot = totH.value;
    const head = wc ? wc.head : 0;
    const wf = windFactor(head, 12);
    gr *= wf; tot *= wf;
    const slope = isNum(i.slope) ? i.slope : 0;
    const slopeH = slope >= 0 ? lerp1T(SLOPE_PA, TO_UP, pa) : lerp1T(SLOPE_PA, TO_DOWN, pa);
    let pct = slope >= 0 ? slopeH.value * slope : -slopeH.value * -slope;
    if (i.surf === 'dry') pct += 15;
    if (i.surf === 'wet') o.warn.push('No takeoff data for wet grass');
    const add = gr * pct / 100;
    gr += add; tot += add;
    if (i.ac) { gr += 300; tot += 400; }
    o.tor = gr; o.tod = tot;
    if (isNum(i.len) && tot > i.len) o.warn.push('Takeoff distance over 50 ft exceeds runway length');
    // explain: same numbers as above, recorded step by step
    const mk = (title, h, base, tabName, acAdd, key) => {
      const steps = [{ label: 'Table value', expr: `PA ${nf(pa, 0)} ft, OAT ${nf(i.oat, 0)} \u00b0C, ${tbl} lb`, value: base }];
      let v = base * wf;
      steps.push({ label: 'Wind correction', expr: `\u00d7 (${wfExpr(head, 12)} = ${nf(wf, 3)})`, value: v });
      if (slope !== 0) steps.push({ label: 'Slope', expr: `${nf(slopeH.value)} %/1 % ${slope >= 0 ? 'up' : 'down'} \u00d7 ${nf(Math.abs(slope))} % = ${signed(slopeH.value * slope)} %`, value: slope >= 0 ? slopeH.value * slope : -slopeH.value * -slope });
      if (i.surf === 'dry') steps.push({ label: 'Grass (dry)', expr: '+15 %', value: 15 });
      steps.push({ label: 'Added by slope / surface', expr: `ground roll ${nf(grW)} \u00d7 ${signed(pct)} % = ${signed(add)} ft`, value: add });
      v += add;
      steps.push({ label: 'After corrections', expr: nf(v, 0) + ' ft', value: v });
      if (i.ac) { v += acAdd; steps.push({ label: 'Air conditioning', expr: '+' + acAdd + ' ft', value: v }); }
      steps.push({ label: title, expr: nf(v, 0) + ' ft', value: v });
      const notes = wtNote(w, tbl).concat(clampNotes(h));
      if (i.surf === 'wet') notes.push('No takeoff data for wet grass.');
      if (wc && wc.head < 0) notes.push('Tailwind: +10 % per 2 kt.');
      return ent(title, 'ft', steps, [tab2(tabName, 'Pressure altitude (ft)', PAS, 'OAT (°C)', TEMPS, TO[tbl][key], h)], notes);
    };
    const grW = grH.value * wf; // ground roll after wind: base for the slope/surface addition
    X.tor = mk('Takeoff ground roll', grH, grH.value, `Takeoff ground roll, ${tbl} lb (flaps 50%)`, 300, 'gr');
    X.tod = mk('Takeoff distance over 50 ft', totH, totH.value, `Takeoff distance over 50 ft, ${tbl} lb (flaps 50%)`, 400, 'tot');
  }
  if (isNum(pa) && isNum(i.oat) && isNum(w)) {
    const tbl = w <= 2600 ? 2600 : 3150; // no weight interpolation: next higher table weight
    const h = bilerpT(ROC_PA, ROC_T, ROC[tbl], pa, i.oat);
    let roc = h.value;
    const steps = [{ label: 'Table value', expr: `PA ${nf(pa, 0)} ft, OAT ${nf(i.oat, 0)} \u00b0C, ${tbl} lb`, value: h.value }];
    if (i.ac) { roc -= 75; steps.push({ label: 'Air conditioning', expr: '−75 ft/min', value: roc }); }
    o.roc = roc;
    steps.push({ label: 'Rate of climb', expr: nf(roc, 0) + ' ft/min', value: roc });
    X.roc = ent('Rate of climb', 'ft/min', steps, [tab2(`Rate of climb, ${tbl} lb (flaps 50%)`, 'Pressure altitude (ft)', ROC_PA, 'OAT (°C)', ROC_T, ROC[tbl], h)], wtNote(w, tbl).concat(clampNotes(h)));
  }
  if (isNum(pa)) {
    const h = lerp1T(ROC_PA, ROC_VY, pa);
    o.vy = h.value;
    X.vy = ent('Best rate of climb speed Vy', 'KIAS', [
      { label: 'Pressure altitude', expr: nf(pa, 0) + ' ft', value: pa },
      { label: 'Vy', expr: `${ROC_VY[h.i0]} + ${nf(h.f, 2)} \u00d7 (${ROC_VY[h.i1]} \u2212 ${ROC_VY[h.i0]}) = ${nf(o.vy)}`, value: o.vy }
    ], [tab1('Vy vs pressure altitude', 'Pressure altitude (ft)', ROC_PA, ROC_VY, h)], clampNotes(h));
    if (wc && isNum(o.da)) {
      const tas = o.vy * (1 + 0.02 * o.da / 1000);
      o.wca = Math.asin(clamp(wc.cross / tas, -1, 1)) * 180 / Math.PI;
      X.wca = ent('Wind correction angle', '°', [
        { label: 'Vy', expr: nf(o.vy) + ' kt', value: o.vy },
        { label: 'TAS', expr: `Vy \u00d7 (1 + 0.02 \u00d7 DA/1000) = ${nf(o.vy)} \u00d7 (1 + 0.02 \u00d7 ${nf(o.da / 1000, 2)}) = ${nf(tas)} kt`, value: tas },
        { label: 'Crosswind', expr: nf(wc.cross) + ' kt', value: wc.cross },
        { label: 'Wind correction angle', expr: `asin(${nf(wc.cross)} / ${nf(tas)}) = ${nf(o.wca)}\u00b0`, value: o.wca }
      ]);
    }
  }
  for (const k of Object.keys(X)) {
    const st = X[k].steps;
    if (!st.length || !isNum(st[st.length - 1].value)) delete X[k];
  }
  return o;
}

/* ---------------- landing ---------------- */
function landing(i) {
  const o = { warn: [] };
  const X = o.explain = {};
  const pa = pressureAlt(i.elev, i.qnh);
  o.pa = pa;
  if (isNum(pa)) X.pa = paExplain(i.elev, i.qnh, pa);
  const w = i.w;
  if (isNum(w)) {
    const idx = i.flaps === 0 ? 3 : i.flaps === 50 ? 4 : 5;
    const row = speedRow(w);
    o.vref = row[idx];
    X.vref = ent('Reference speed VREF', 'KIAS', [
      { label: 'Landing mass', expr: nf(w, 0) + ' lb', value: w },
      { label: `VREF at ${row[0]} lb, flaps ${idx === 3 ? 0 : idx === 4 ? 50 : 100}%`, expr: 'table row ' + row[0] + ' lb', value: o.vref }
    ], [tab1(`Landing speeds, VREF flaps ${idx === 3 ? 0 : idx === 4 ? 50 : 100}% (KIAS)`, 'Weight (lb)', SPEEDS.map((r) => r[0]), SPEEDS.map((r) => r[idx]), { row: SPEEDS.indexOf(row) })], ['Next higher table weight (' + row[0] + ' lb), no interpolation.']);
    if (w > 3150) o.warn.push('Landing weight above 3150 lb');
    const wc = windComponents(i.wdir, i.wspd, i.wgust, i.hdg, i.vrbWorst !== false);
    o.wind = wc;
    const half = Math.max(0, ((isNum(i.wgust) ? i.wgust : 0) - (isNum(i.wspd) ? i.wspd : 0)) / 2);
    o.vtgt = Math.round(o.vref + half);
    X.vtgt = ent('Target speed', 'KIAS', [
      { label: 'VREF', expr: nf(o.vref, 0) + ' kt', value: o.vref },
      { label: 'Half gust factor', expr: `(${nf(isNum(i.wgust) ? i.wgust : 0, 0)} \u2212 ${nf(isNum(i.wspd) ? i.wspd : 0, 0)}) / 2 = ${nf(half)} kt`, value: half },
      { label: 'Target speed', expr: `round(${nf(o.vref, 0)} + ${nf(half)}) = ${o.vtgt}`, value: o.vtgt }
    ]);
    if (wc) o.head = wc.head, o.cross = wc.cross;
    if (wc && wc.head < -10) o.warn.push('Landing tailwind above 10 kt – beyond handbook data');
    if (isNum(pa) && isNum(i.oat)) {
      if (pa > 10000) o.warn.push('Landing: pressure altitude above table');
      if (i.oat > 50) o.warn.push('Landing: OAT above table – use caution');
      const t = LAND[i.flaps];
      const grH = bilerpT(PAS, TEMPS, t.gr, pa, i.oat), totH = bilerpT(PAS, TEMPS, t.tot, pa, i.oat);
      let gr = grH.value, tot = totH.value;
      const head = wc ? wc.head : 0;
      const wf = windFactor(head, 13);
      gr *= wf; tot *= wf;
      const slope = isNum(i.slope) ? i.slope : 0;
      let pct = slope < 0 ? 27 * -slope : -9 * slope; // downslope increases
      if (i.surf === 'dry') pct += 20;
      if (i.surf === 'wet') pct += 60;
      const add = gr * pct / 100;
      o.gr = gr + add; o.tot = tot + add;
      if (isNum(i.len) && o.tot > i.len) o.warn.push('Landing distance over 50 ft exceeds runway length');
      const mk = (title, h, key, nm) => {
        const steps = [{ label: 'Table value', expr: `PA ${nf(pa, 0)} ft, OAT ${nf(i.oat, 0)} \u00b0C, flaps ${i.flaps}%`, value: h.value }];
        steps.push({ label: 'Wind correction', expr: `\u00d7 (${wfExpr(head, 13)} = ${nf(wf, 3)})`, value: h.value * wf });
        if (slope !== 0) steps.push({ label: 'Slope', expr: slope < 0 ? `27 %/1 % \u00d7 ${nf(-slope)} % down = +${nf(27 * -slope)} %` : `\u22129 %/1 % \u00d7 ${nf(slope)} % up = \u2212${nf(9 * slope)} %`, value: slope < 0 ? 27 * -slope : -9 * slope });
        if (i.surf === 'dry') steps.push({ label: 'Grass (dry)', expr: '+20 %', value: 20 });
        if (i.surf === 'wet') steps.push({ label: 'Grass (wet)', expr: '+60 %', value: 60 });
        steps.push({ label: 'Added by slope / surface', expr: `ground roll ${nf(gr)} \u00d7 ${signed(pct)} % = ${signed(add)} ft`, value: add });
        const v = key === 'gr' ? o.gr : o.tot;
        steps.push({ label: title, expr: `${nf(h.value * wf)} + ${nf(add)} = ${nf(v, 0)} ft`, value: v });
        const notes = clampNotes(h);
        if (wc && wc.head < 0) notes.push('Tailwind: +10 % per 2 kt.');
        return ent(title, 'ft', steps, [tab2(nm, 'Pressure altitude (ft)', PAS, 'OAT (°C)', TEMPS, t[key], h)], notes);
      };
      X.gr = mk('Landing ground roll', grH, 'gr', `Landing ground roll, flaps ${i.flaps}%`);
      X.tot = mk('Landing distance over 50 ft', totH, 'tot', `Landing distance over 50 ft, flaps ${i.flaps}%`);
    }
  }
  return o;
}

/* ---------------- cruise (SR20 POH Sec. 5, 2600 lb, zero wind) ---------------- */
// Row: [pa, rpm, MAP, [pwr%, KTAS, GPH] at ISA-30, ISA, ISA+30]. Rows within a block run from high to low power.
const CRUISE = [
  [2000,2700,27.1,[94,151,16.5],[90,156,15.8],[85,158,15.2]],
  [2000,2500,27.1,[86,148,14.9],[82,151,14.2],[78,153,13.7]],
  [2000,2500,26,[81,145,14.2],[77,148,13.6],[73,150,11.5]],
  [2000,2500,24.9,[77,142,13.5],[73,144,12.3],[69,146,10.9]],
  [2000,2500,23.8,[72,139,13.3],[68,140,11.6],[65,142,10.3]],
  [2000,2500,22.7,[67,135,12.5],[64,136,10.9],[61,138,9.7]],
  [2000,2500,21.6,[62,130,11.7],[59,132,10.3],[56,132,9.1]],
  [2000,2500,20.5,[58,126,11],[55,127,9.6],[52,127,8.5]],
  [2000,2500,19.4,[53,121,10.2],[50,121,9],[48,121,8]],
  [4000,2700,25.2,[88,152,15.6],[84,155,14.9],[80,157,14.4]],
  [4000,2500,25.2,[80,147,14.1],[76,150,13.4],[73,152,11.2]],
  [4000,2500,24.1,[76,144,13.4],[72,146,12],[68,148,10.6]],
  [4000,2500,23,[71,140,13],[67,142,11.3],[64,144,10]],
  [4000,2500,21.9,[66,136,12.2],[63,138,10.6],[60,139,9.4]],
  [4000,2500,20.8,[61,132,11.4],[58,133,9.9],[55,134,8.8]],
  [4000,2500,19.7,[57,127,10.6],[54,128,9.3],[51,128,8.2]],
  [4000,2500,18.6,[52,121,9.9],[49,122,8.6],[47,122,7.7]],
  [4000,2500,17.5,[47,115,9.1],[45,115,8],[42,115,7.1]],
  [6000,2700,23.4,[82,151,14.7],[78,154,14.1],[74,156,11.4]],
  [6000,2500,23.4,[75,146,13.5],[71,148,11.7],[68,150,10.4]],
  [6000,2500,22.3,[70,142,12.7],[66,144,11],[63,145,9.7]],
  [6000,2500,21.2,[65,138,11.9],[62,140,10.3],[59,141,9.1]],
  [6000,2500,20.1,[60,133,11.1],[57,135,9.7],[55,136,8.6]],
  [6000,2500,19,[56,128,10.3],[53,129,9],[50,129,8]],
  [6000,2500,17.9,[51,123,9.6],[48,123,8.4],[46,123,7.4]],
  [6000,2500,16.8,[46,116,8.8],[44,116,7.7],[42,115,6.9]],
  [8000,2700,21.6,[76,150,13.9],[72,152,11.9],[69,154,10.5]],
  [8000,2500,21.6,[70,144,12.5],[66,146,10.8],[63,148,9.5]],
  [8000,2500,20.5,[65,140,11.6],[61,142,10.1],[58,143,8.9]],
  [8000,2500,19.4,[60,135,10.9],[57,137,9.4],[54,137,8.4]],
  [8000,2500,18.3,[55,130,10.1],[52,131,8.8],[50,131,7.8]],
  [8000,2500,17.2,[50,124,9.3],[48,124,8.1],[45,124,7.2]],
  [8000,2500,16.1,[45,117,8.6],[43,117,7.5],[41,116,6.7]],
  [10000,2700,20,[71,148,12.7],[67,150,11],[64,151,9.7]],
  [10000,2500,20,[65,142,11.5],[61,144,10],[58,145,8.8]],
  [10000,2500,18.9,[60,138,10.7],[56,139,9.3],[54,139,8.2]],
  [10000,2500,17.8,[55,132,9.9],[52,133,8.6],[49,133,7.6]],
  [10000,2500,16.7,[50,126,9.1],[47,126,8],[45,126,7.1]],
  [10000,2500,15.6,[45,119,8.4],[43,118,7.3],[41,117,6.5]],
  [12000,2700,18.5,[66,146,11.7],[62,147,10.1],[59,148,8.9]],
  [12000,2500,18.5,[60,140,10.6],[57,141,9.2],[54,142,8.1]],
  [12000,2500,17.4,[55,135,9.8],[52,135,8.5],[49,135,7.5]],
  [12000,2500,16.3,[50,128,9],[47,128,7.9],[45,128,6.9]],
  [12000,2500,15.2,[45,121,8.3],[43,120,7.2],[40,119,6.4]],
  [14000,2700,17.1,[61,143,10.8],[57,144,9.3],[54,145,8.2]],
  [14000,2500,17.1,[55,137,9.8],[52,138,8.5],[50,138,7.5]],
  [14000,2500,16,[50,131,9],[48,131,7.8],[45,130,6.9]],
  [14000,2500,14.9,[45,123,8.2],[43,123,7.1],[41,121,6.3]]
];
const CRUISE_PA = [2000, 4000, 6000, 8000, 10000, 12000, 14000];
const CRUISE_ISA = [-30, 0, 30];

// One altitude block at one ISA column: interpolate between rows to the target power.
// Above the block's top power the top row is used (capped).
function cruiseCol(pa, col, pwr) {
  const r = CRUISE.filter((x) => x[0] === pa).map((x) => x[3 + col]);
  if (pwr >= r[0][0]) return { pwr: r[0][0], tas: r[0][1], ff: r[0][2], capped: pwr > r[0][0] };
  const last = r[r.length - 1];
  if (pwr <= last[0]) return { pwr: last[0], tas: last[1], ff: last[2], capped: false };
  const xs = r.map((x) => x[0]).reverse(), ts = r.map((x) => x[1]).reverse(), fs = r.map((x) => x[2]).reverse();
  const tt = lerp1T(xs, ts, pwr), ft = lerp1T(xs, fs, pwr);
  return {
    pwr, capped: false, tas: tt.value, ff: ft.value,
    br: { p0: xs[tt.i0], p1: xs[tt.i1], f: tt.f, tas: [ts[tt.i0], ts[tt.i1]], ff: [fs[ft.i0], fs[ft.i1]] }
  };
}

// {pa, isaDev, pwr=75} -> {pwr, tas (kt, integer), ff (USG/h, rounded up to 0.1), capped?, how}
// pwr = power actually reached (lower than requested when the table can't reach it).
function cruise(i) {
  const pwr = isNum(i.pwr) ? i.pwr : 75;
  const isaDev = clamp(isNum(i.isaDev) ? i.isaDev : 0, -30, 30);
  const pa = clamp(isNum(i.pa) ? i.pa : 0, CRUISE_PA[0], CRUISE_PA[CRUISE_PA.length - 1]);
  let capped = false;
  // only blocks and ISA columns that actually feed the interpolation count towards "capped"
  const bi = Math.min(CRUISE_PA.length - 2, Math.max(0, CRUISE_PA.filter((b) => b <= pa).length - 1));
  const ci = Math.min(1, Math.max(0, CRUISE_ISA.filter((d) => d <= isaDev).length - 1));
  const blocks = CRUISE_PA.map((b, k) => {
    const cols = [0, 1, 2].map((c) => cruiseCol(b, c, pwr));
    const w = (k === bi && pa < b + 2000 || k === bi + 1 && pa > b - 2000);
    if (w && cols.some((c, j) => c.capped && (j === ci && isaDev < CRUISE_ISA[ci + 1] || j === ci + 1 && isaDev > CRUISE_ISA[ci]))) capped = true;
    const at = (k) => lerp1(CRUISE_ISA, cols.map((c) => c[k]), isaDev);
    return { pwr: at('pwr'), tas: at('tas'), ff: at('ff'), cols };
  });
  const at = (k) => lerp1(CRUISE_PA, blocks.map((b) => b[k]), pa);
  const o = {
    pwr: Math.round(at('pwr') * 10) / 10,
    tas: Math.round(at('tas')),
    ff: Math.ceil(at('ff') * 10 - 1e-9) / 10
  };
  if (capped) o.capped = true;
  o.how = `POH cruise 2600 lb, PA ${Math.round(pa)} ft, ISA${isaDev >= 0 ? '+' : ''}${Math.round(isaDev)}: ` +
    (capped ? `target ${pwr}% not reachable, ${o.pwr}% max` : `${o.pwr}%`) + ` - ${o.tas} KTAS, ${o.ff} GPH`;
  o.explain = cruiseExplain({ pa, isaDev, pwr, blocks, o, capped });
  return o;
}

// Trace of the cruise lookup: per altitude block and ISA column the power interpolation, then ISA, then pressure altitude.
function cruiseExplain({ pa, isaDev, pwr, blocks, o, capped }) {
  const isaLbl = (d) => 'ISA' + (d >= 0 ? '+' : '\u2212') + Math.abs(d);
  const paT0 = lerp1T(CRUISE_PA, blocks.map((b) => b.tas), pa);
  const isaT = lerp1T(CRUISE_ISA, blocks[0].cols.map((c) => c.tas), isaDev);
  const used = [paT0.i0, paT0.i1].filter((v, i, a) => a.indexOf(v) === i);
  const icols = [isaT.i0, isaT.i1].filter((v, i, a) => a.indexOf(v) === i);
  const build = (k, title, unit, fin, finLbl) => {
    const paT = lerp1T(CRUISE_PA, blocks.map((b) => b[k]), pa);
    const steps = [
      { label: 'Pressure altitude', expr: nf(pa, 0) + ' ft', value: pa },
      { label: 'ISA deviation', expr: isaLbl(Math.round(isaDev)) + ' (' + nf(isaDev, 1) + ' \u00b0C)', value: isaDev },
      { label: 'Target power', expr: pwr + '% (2600 lb, POH Sec. 5)', value: pwr }
    ];
    used.forEach((bi) => {
      icols.forEach((ci) => {
        const c = blocks[bi].cols[ci];
        let expr;
        if (c.br) expr = nf(c.br.p0, 0) + '%\u2013' + nf(c.br.p1, 0) + '% rows: ' + nf(c.br[k][0], 1) + ' + ' + nf(c.br.f, 3) + ' \u00d7 (' + nf(c.br[k][1], 1) + ' \u2212 ' + nf(c.br[k][0], 1) + ') = ' + nf(c[k], 2);
        else expr = pwr + '% is ' + (c.capped ? 'above the top row, top row used (' + nf(c.pwr, 0) + '%)' : 'below the lowest row, lowest row used') + ' = ' + nf(c[k], 2);
        steps.push({ label: CRUISE_PA[bi] + ' ft, ' + isaLbl(CRUISE_ISA[ci]), expr, value: c[k] });
      });
      const v = blocks[bi][k], a = blocks[bi].cols[isaT.i0][k], b = blocks[bi].cols[isaT.i1][k];
      steps.push({ label: CRUISE_PA[bi] + ' ft at ' + isaLbl(Math.round(isaDev)), expr: nf(a, 2) + ' + ' + nf(isaT.f, 3) + ' \u00d7 (' + nf(b, 2) + ' \u2212 ' + nf(a, 2) + ') = ' + nf(v, 2), value: v });
    });
    const v0 = blocks[paT.i0][k], v1 = blocks[paT.i1][k], vv = paT.value;
    steps.push({ label: 'At pressure altitude', expr: nf(v0, 2) + ' + ' + nf(paT.f, 3) + ' \u00d7 (' + nf(v1, 2) + ' \u2212 ' + nf(v0, 2) + ') = ' + nf(vv, 2), value: vv });
    steps.push({ label: title, expr: finLbl + nf(paT.value, 3) + ' = ' + fin, value: fin });
    const tables = used.map((bi) => ({
      name: 'Cruise, 2600 lb, PA ' + CRUISE_PA[bi] + ' ft', rowLabel: 'RPM / MAP', colLabel: 'ISA \u00b0C (power %, KTAS, GPH)',
      rows: CRUISE.filter((x) => x[0] === CRUISE_PA[bi]).map((x) => x[1] + ' / ' + x[2]), cols: CRUISE_ISA.map(isaLbl),
      grid: CRUISE.filter((x) => x[0] === CRUISE_PA[bi]).map((x) => [3, 4, 5].map((j) => x[j][0] + '%, ' + x[j][1] + ', ' + x[j][2])), hit: {}
    }));
    const notes = ['SR20 POH Sec. 5 cruise table, 2600 lb, zero wind. Power at the target %, then ISA, then pressure altitude, all linear.'];
    if (capped) notes.push('Target ' + pwr + '% is not reachable here: the highest table power (' + o.pwr + '%) is used.');
    if (paT.clamped) notes.push('Pressure altitude outside the table: clamped to table edge.');
    if (isaT.clamped) notes.push('ISA deviation outside the table: clamped to \u00b130.');
    return ent(title, unit, steps, tables, notes);
  };
  return {
    tas: build('tas', 'True airspeed', 'kt', o.tas, 'rounded to whole kt: '),
    ff: build('ff', 'Fuel flow', 'USG/h', o.ff, 'rounded up to 0.1: ')
  };
}

/* ---------------- mass & balance ---------------- */
function inPoly(pt, poly) {
  let c = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [xa, ya] = poly[a], [xb, yb] = poly[b];
    if ((ya > pt[1]) !== (yb > pt[1]) && pt[0] < (xb - xa) * (pt[1] - ya) / (yb - ya) + xa) c = !c;
  }
  return c;
}

function loadSheet(i) {
  const o = { warn: [], rows: {} };
  const n = (x) => (isNum(x) ? x : 0);
  const bag = n(i.bag);
  const fTO = n(i.fuelTO), fTrip = n(i.fuelTrip);
  const w = {
    bem: i.bem, s12: n(i.w1) + n(i.w2), s34: n(i.w3) + n(i.w4), bag,
    fuelTO: fTO * LB_PER_USG, trip: fTrip * LB_PER_USG
  };
  const mom = (lb, arm) => lb * arm / 1000;
  const m = { bem: i.bemMom, s12: mom(w.s12, ARM.s12), s34: mom(w.s34, ARM.s34), bag: mom(w.bag, ARM.bag), fuelTO: mom(w.fuelTO, ARM.fuel), trip: mom(w.trip, ARM.fuel) };
  o.w = w; o.m = m;
  if (!isNum(w.bem)) return o;
  const zfm = w.bem + w.s12 + w.s34 + w.bag;
  const tom = zfm + w.fuelTO;
  const lm = tom - w.trip;
  o.zfm = zfm; o.tom = tom; o.lm = lm;
  if (isNum(m.bem)) {
    const c1 = m.bem + m.s12, c2 = c1 + m.s34, c3 = c2 + m.bag, c4 = c3 + m.fuelTO, c5 = c4 - m.trip;
    o.cum = { bem: m.bem, s12: c1, s34: c2, bag: c3, zfm: c3, fuel: c4, tom: c4, lm: c5 };
    o.mz = c3; o.mt = c4; o.ml = c5;
    o.inside = { zfm: inPoly([c3, zfm], ENVELOPE), tom: inPoly([c4, tom], ENVELOPE), lm: inPoly([c5, lm], ENVELOPE) };
    if (!o.inside.zfm) o.warn.push('Zero fuel mass / CG outside envelope');
    if (!o.inside.tom) o.warn.push('Takeoff mass / CG outside envelope');
    if (!o.inside.lm) o.warn.push('Landing mass / CG outside envelope');
  }
  if (tom > MAX.tom) o.warn.push('Takeoff mass exceeds 3150 lb');
  if (lm > MAX.lm) o.warn.push('Landing mass exceeds 3150 lb');
  if (w.bag > MAX.bag) o.warn.push('Baggage exceeds 130 lb');
  if (fTO > MAX.fuelUSG) o.warn.push('Takeoff fuel exceeds 56 USG');
  if (fTrip > fTO) o.warn.push('Trip fuel exceeds takeoff fuel');
  return o;
}

// Fuel and T/O weight for every takeoff of a multi-leg flight.
// legs: [{ trip, refuel }] in USG; trip = fuel burned on that leg, refuel = fuel on board at that takeoff after refuelling
// (ignored for the first leg, whose fuel is fuelTO). Returns { legs: [{ fuel, tow }], loadTrip, endFuel, lm, warn }.
// endFuel / lm: fuel and mass at the destination, after the last leg.
// loadTrip: trip fuel for the load sheet = everything burned before the first refuel.
function legWeights(zfm, fuelTO, legs) {
  const o = { legs: [], loadTrip: 0, warn: [] };
  let fuel = fuelTO, refuelled = false;
  legs.forEach((l, i) => {
    if (i > 0 && isNum(l.refuel) && l.refuel > 0) { fuel = l.refuel; refuelled = true; }
    if (fuel < 0) o.warn.push(`Leg ${i + 1}: fuel on board at takeoff below zero – check trip fuel`);
    o.legs.push({ fuel, tow: isNum(zfm) && isNum(fuel) ? zfm + fuel * LB_PER_USG : NaN });
    const trip = isNum(l.trip) ? l.trip : 0;
    if (!refuelled) o.loadTrip += trip;
    if (trip > fuel) o.warn.push(`Leg ${i + 1}: trip fuel exceeds fuel on board`);
    fuel -= trip;
  });
  o.endFuel = fuel;
  o.lm = isNum(zfm) && isNum(fuel) ? zfm + fuel * LB_PER_USG : NaN;
  return o;
}

const Perf = { TO, LAND, ROC, SPEEDS, ENVELOPE, ARM, MAX, LB_PER_USG, lerp1, bilerp, lerp1T, bilerpT, pressureAlt, isaTemp, densityAlt, cruise, windComponents, speedRow, takeoff, landing, loadSheet, legWeights, inPoly, isNum };
if (typeof module !== 'undefined' && module.exports) module.exports = Perf; else root.Perf = Perf;
})(this);
