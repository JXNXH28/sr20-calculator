// T/O data sheet: field map (shared by drawSheet and the click-to-explain overlay) and explanation panel renderer.
// Classic script (works from file://); attaches window.Explain.
(function (root) {
'use strict';

const C1 = 169.2, C2 = 241.2, C3 = 313.2, C4 = 385.3;
// x, ly: form points; ly is the label baseline, the value is drawn at ly - 14 (+ the sheet's dy). w, h: hotspot size in points.
// src: where the explanation lives ('t' takeoff result, 'l' landing result, 'S' plain sheet input), out: entry key there.
const F = (key, label, x, ly, kind, src, out, fmt, w, h) => ({ key, label, x, ly, w: w || 70, h: h || 23, kind, src, out, fmt: fmt || '' });
const FIELDS = [
  F('dateac', 'Date / aircraft', C1, 646.3, 'input', 'S', 'dateac'),
  F('apt', 'Airport', C1, 622.5, 'input', 'S', 'apt'),
  F('elev', 'Elevation', C1, 598.9, 'input', 'S', 'elev'),
  F('rwy', 'Runway', C1, 575.1, 'input', 'S', 'rwy'),
  F('len', 'Runway length', C1, 551.4, 'input', 'S', 'len'),
  F('tow', 'T/O mass', C2, 646.3, 'input', 'S', 'tow'),
  F('trim', 'Trim', C2, 598.9, 'input', 'S', 'trim'),
  F('vr', 'VR', C2, 575.1, 'calc', 't', 'vr', 'r0'),
  F('vlof', 'VLOF', C2, 551.4, 'calc', 't', 'vlof', 'r0'),
  F('tor', 'T/O ground roll', C3, 646.3, 'calc', 't', 'tor', 'r10'),
  F('tod', 'T/O distance over 50 ft', C3, 620.3, 'calc', 't', 'tod', 'r10'),
  F('roc', 'Rate of climb', C3, 559.1, 'calc', 't', 'roc', 'r0'),
  F('wind', 'Wind', C1, 526.0, 'input', 'S', 'wind'),
  F('cross', 'Crosswind / WCA', C1, 502.3, 'calc', 't', 'wind'),
  F('head', 'Head / tailwind', C1, 478.6, 'calc', 't', 'wind'),
  F('qnh', 'QNH', C2, 526.0, 'input', 'S', 'qnh'),
  F('pa', 'Pressure altitude', C2, 502.3, 'calc', 't', 'pa', 'r0'),
  F('ff', 'Fuel flow', C2, 478.6, 'calc', 't', 'ff', 'r1'),
  F('oat', 'OAT', C3, 525.1, 'input', 'S', 'oat'),
  F('da', 'Density altitude', C3, 488.5, 'calc', 't', 'da', 'r0'),
  F('ldw', 'Landing mass / VREF / target speed', C4, 502.3, 'calc', 'l', 'vref', '', 90),
  F('ltot', 'Landing distance over 50 ft', C4, 478.6, 'calc', 'l', 'tot', 'r10', 118)
];
const BY = {};
FIELDS.forEach((f) => { BY[f.key] = f; });

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (x, d = 1) => (typeof x === 'number' && isFinite(x) ? String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d)) : '');
const MINUS = '−';
const ATTR = 'THB SR20 Rev 06';

// "a + f × (b − a) = v"
function interp(a, b, f, v) {
  return `${nf(a)} + ${nf(f, 3)} × (${nf(b)} ${MINUS} ${nf(a)}) = ${nf(v)}`;
}

function captionLines(t) {
  const h = t.hit || {};
  const out = [];
  if (h.r && h.c && Array.isArray(t.grid[0])) { // two-dimensional
    const r = h.r, c = h.c;
    [r.i0, r.i1].forEach((ri, k) => {
      if (k === 1 && r.i1 === r.i0) return;
      const row = t.grid[ri];
      const lbl = `${t.rowLabel.replace(/ \(.*/, '')} ${t.rows[ri]}`;
      if (c.clamped) out.push(`${lbl}: OAT clamped to table edge, column ${t.cols[c.f >= 0.5 ? c.i1 : c.i0]} = ${nf(h.rowVals[k])}`);
      else out.push(`${lbl}: ${interp(row[c.i0], row[c.i1], c.f, h.rowVals[k])}`);
    });
    if (r.clamped) out.push(`${t.rowLabel.replace(/ \(.*/, '')} outside the table: clamped to table edge, row ${t.rows[r.f >= 0.5 ? r.i1 : r.i0]} = ${nf(h.value)}`);
    else out.push(`Between the rows: ${interp(h.rowVals[0], h.rowVals[1], r.f, h.value)}`);
  } else if (typeof h.i0 === 'number') { // one-dimensional interpolation
    if (h.clamped) out.push(`Outside the table: clamped to table edge, value ${nf(h.value)}`);
    else out.push(interp(t.grid[h.i0], t.grid[h.i1], h.f, h.value));
  } else if (typeof h.row === 'number') {
    out.push(`Row ${t.rows[h.row]}: ${nf(t.grid[h.row], 0)}`);
  }
  return out;
}

function tableHTML(t) {
  const h = t.hit || {};
  let body;
  if (Array.isArray(t.grid[0])) {
    const r = h.r || {}, c = h.c || {};
    const used = (ri, ci) => (ri === r.i0 || ri === r.i1) && (ci === c.i0 || ci === c.i1);
    body = '<thead><tr><th>' + esc(t.rowLabel) + ' \\ ' + esc(t.colLabel || '') + '</th>' + t.cols.map((x) => `<th>${esc(x)}</th>`).join('') + '</tr></thead><tbody>' +
      t.rows.map((rv, ri) => `<tr><th>${esc(rv)}</th>` + t.grid[ri].map((v, ci) => `<td${used(ri, ci) ? ' class="used"' : ''}>${esc(v)}</td>`).join('') + '</tr>').join('') + '</tbody>';
  } else {
    const on = (i) => (typeof h.row === 'number' ? i === h.row : i === h.i0 || i === h.i1);
    body = `<tbody><tr><th>${esc(t.rowLabel)}</th>` + t.rows.map((x, i) => `<th${on(i) ? ' class="used"' : ''}>${esc(x)}</th>`).join('') + '</tr><tr><th></th>' +
      t.grid.map((v, i) => `<td${on(i) ? ' class="used"' : ''}>${esc(v)}</td>`).join('') + '</tr></tbody>';
  }
  const lines = captionLines(t);
  const clamped = (h.r && h.r.clamped) || (h.c && h.c.clamped) || h.clamped;
  return `<div class="xtw"><table class="xt">${body}</table></div>` +
    `<p class="xcap"><span>${esc(ATTR)} · ${esc(t.name)}</span>${clamped ? ' <b class="xclamp">clamped to table edge</b>' : ''}</p>` +
    (lines.length ? '<ul class="xint">' + lines.map((l) => `<li>${esc(l)}</li>`).join('') + '</ul>' : '');
}

// ctx = { name, fmt: {r0,r1,r10}, source(key) -> string, shown(field) -> string (printed text) }
function panelHTML(S, field, ctx) {
  const head = (value, sub) =>
    `<header class="xh"><div><div class="xn">${esc(ctx.name)}</div><div class="xf">${esc(field.label)}</div></div>` +
    `<div class="xbtns"><button type="button" data-x="prev" aria-label="Previous field">←</button><button type="button" data-x="next" aria-label="Next field">→</button><button type="button" data-x="close" aria-label="Close">✕</button></div></header>` +
    `<div class="xv">${esc(value)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const shown = ctx.shown ? ctx.shown(field) : '';
  if (field.kind === 'input') {
    return head(shown, '') + `<p class="xsrc">${esc(ctx.source(field.key))}</p>`;
  }
  const R = S && S[field.src];
  const e = R && R.explain && R.explain[field.out];
  if (!e) return head(shown, '') + '<p class="xsrc">No calculation available for this value.</p>';
  const last = e.steps[e.steps.length - 1];
  const fm = field.fmt && ctx.fmt ? ctx.fmt[field.fmt] : null;
  const big = shown || (fm ? fm(last.value) : nf(last.value));
  let h = head(big, e.unit && !shown ? e.unit : '');
  h += `<h4 class="xt1">${esc(e.title)}</h4><ol class="xsteps">` + e.steps.map((st, i) => {
    const isLast = i === e.steps.length - 1;
    const val = isLast && fm ? fm(st.value) : nf(st.value);
    return `<li${isLast ? ' class="xlast"' : ''}><span class="xl">${esc(st.label)}</span><span class="xe">${esc(st.expr || '')}</span><b class="xval">${esc(val)}${isLast && e.unit ? ' ' + esc(e.unit) : ''}</b></li>`;
  }).join('') + '</ol>';
  if (e.notes && e.notes.length) h += '<ul class="xnotes">' + e.notes.map((n) => `<li>${esc(n)}</li>`).join('') + '</ul>';
  (e.tables || []).forEach((t) => { h += tableHTML(t); });
  return h;
}

root.Explain = { FIELDS, F: BY, panelHTML, tableHTML };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Explain;
})(typeof window !== 'undefined' ? window : this);
