/* Chart renderers shared by the build (static SVG in the HTML) and the browser (re-drawn at the real width,
   so labels stay 11–12px on a phone instead of shrinking with a viewBox). Pure functions: data in, SVG string out. */

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const fmt = (n, d = 0) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const r1 = (v) => Math.round(v * 10) / 10;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* rounded data-end bar: square at the baseline, 4px radius at the value end */
const hbar = (x, y, w, h, cls, extra = "") => {
  const r = Math.min(4, w / 2, h / 2);
  if (w <= 0) return "";
  return `<path class="${cls}" ${extra} d="M${r1(x)} ${r1(y)}H${r1(x + w - r)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)}V${r1(y + h - r)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - r)} ${r1(y + h)}H${r1(x)}Z"/>`;
};

/* ---------------- LayRate: daily hen-day egg production ---------------- */
export function hdepModel(d) {
  const day = (i) => new Date(Date.UTC(2026, 2, 23 + i));
  const pct = d.eggs.map((e) => (e / d.hens) * 100);
  const n = pct.length;
  const avg = pct.reduce((a, b) => a + b, 0) / n;
  const months = [];
  pct.forEach((v, i) => {
    const dt = day(i), m = dt.getUTCMonth();
    let g = months[months.length - 1];
    if (!g || g.m !== m) { g = { m, from: i, to: i, vals: [] }; months.push(g); }
    g.to = i; g.vals.push(v);
  });
  months.forEach((g) => {
    g.short = MONTHS[g.m]; g.name = MONTHS_LONG[g.m];
    g.days = g.vals.length; g.avg = g.vals.reduce((a, b) => a + b, 0) / g.days;
    g.lo = Math.min(...g.vals); g.hi = Math.max(...g.vals);
    g.loDay = g.from + g.vals.indexOf(g.lo); g.hiDay = g.from + g.vals.indexOf(g.hi);
  });
  const label = (i) => { const t = day(i); return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`; };
  return { day, label, pct, n, avg, months, eggs: d.eggs, hens: d.hens, holdout: d.holdout || 32 };
}

export function hdepGeo(W, n) {
  const compact = W < 560;
  const H = compact ? 230 : 300;
  const m = { l: compact ? 34 : 44, r: compact ? 6 : 12, t: 34, b: 28 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b, y0 = 75, y1 = 95;
  return { W, H, m, pw, ph, y0, y1, compact, X: (i) => m.l + (pw * i) / (n - 1), Y: (v) => m.t + ph * (1 - (v - y0) / (y1 - y0)) };
}

export function hdep(md, W) {
  const g = hdepGeo(W, md.n), { H, m, X, Y } = g;
  const o = [];
  o.push(`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="hdep-t hdep-d">`);
  o.push(`<title id="hdep-t">Daily hen-day egg production, March 23 to August 27, 2026</title>`);
  o.push(`<desc id="hdep-d">Production stays between about 88 and 92 percent for most of the period, averaging ${fmt(md.avg, 1)} percent. It dips in early August, to 427 eggs (80.9 percent) on August 9. The last 32 days were held back to test the forecasts.</desc>`);
  // holdout band
  const hs = md.n - md.holdout, step = g.pw / (md.n - 1);
  const bx = X(hs) - step / 2;
  o.push(`<rect class="band" x="${r1(bx)}" y="${m.t}" width="${r1(X(md.n - 1) - bx)}" height="${g.ph}"/>`);
  o.push(`<text class="band-l" x="${r1(bx + 8)}" y="${m.t + 16}">${g.compact ? "HOLDOUT" : "HOLDOUT · 32 DAYS"}</text>`);
  // grid
  for (let v = g.y0; v <= g.y1; v += 5) {
    const y = r1(Y(v));
    o.push(`<line class="${v === g.y0 ? "base" : "grid"}" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`);
    o.push(`<text class="axis" x="${m.l - 8}" y="${y + 4}" text-anchor="end">${v}%</text>`);
  }
  // month ticks
  md.months.forEach((mo, k) => {
    if (k === 0) { o.push(`<text class="axis" x="${m.l}" y="${H - 8}">${g.compact ? "Mar" : "Mar 23"}</text>`); return; }
    const x = r1(X(mo.from));
    o.push(`<line class="grid" x1="${x}" x2="${x}" y1="${H - m.b}" y2="${H - m.b + 5}"/>`);
    o.push(`<text class="axis" x="${x}" y="${H - 8}" text-anchor="middle">${mo.short}</text>`);
  });
  // average
  const ay = r1(Y(md.avg));
  o.push(`<line class="avg" x1="${m.l}" x2="${W - m.r}" y1="${ay}" y2="${ay}"/>`);
  // line
  const d = md.pct.map((v, i) => `${i ? "L" : "M"}${r1(X(i))} ${r1(Y(v))}`).join("");
  o.push(`<path class="ln draw" data-line d="${d}"/>`);
  o.push(`<clipPath id="hdep-clip"><rect data-clip x="0" y="0" width="${W}" height="${H}"/></clipPath>`);
  o.push(`<path class="ln" data-line-hi clip-path="url(#hdep-clip)" d="${d}" style="display:none"/>`);
  // annotation: the dip both models missed
  const lo = md.pct.indexOf(Math.min(...md.pct.slice(hs)), hs);
  const lx = r1(X(lo)), ly = r1(Y(md.pct[lo]));
  o.push(`<circle class="dot" cx="${lx}" cy="${ly}" r="4.5" fill="var(--series-1)"/>`);
  o.push(`<text class="anno" x="${lx - 10}" y="${ly + 4}" text-anchor="end">${md.eggs[lo]} eggs, ${md.label(lo)}</text>`);
  // crosshair
  o.push(`<g class="cross" data-cross style="opacity:0"><line y1="${m.t}" y2="${H - m.b}" x1="0" x2="0"/><circle r="4.5" cx="0" cy="0"/></g>`);
  o.push(`<rect data-hit x="${m.l}" y="${m.t}" width="${g.pw}" height="${g.ph}" fill="transparent"/>`);
  o.push(`</svg>`);
  return o.join("");
}

/* ---------------- LayRate: forecast error, small multiples (each metric on its own scale) ---------------- */
export const ACC = [
  { k: "MAE", unit: "mean absolute error, eggs per day", a: 19.52, b: 20.91, d: 2 },
  { k: "RMSE", unit: "root mean squared error, eggs per day", a: 24.3, b: 24.73, d: 2 },
  { k: "MAPE", unit: "mean absolute percentage error", a: 4.33, b: 4.62, d: 2, s: "%" },
];
export function acc(rows, W) {
  const compact = W < 480, lw = compact ? 0 : 150, vw = 52, bh = 14, gap = 3;
  const bw = W - lw - vw;
  const o = [];
  let y = 0;
  const parts = [];
  rows.forEach((r) => {
    const max = Math.max(r.a, r.b) * 1.04;
    const ty = y;
    if (compact) {
      parts.push(`<text class="lbl" x="0" y="${ty + 12}"><tspan style="fill:var(--text);font-weight:500">${r.k}</tspan> · ${esc(r.unit)}</text>`);
      y += 22;
    } else {
      parts.push(`<text class="lbl" x="0" y="${ty + 13}" style="fill:var(--text);font-weight:500">${r.k}</text>`);
      const words = r.unit.split(", ");
      words.forEach((w, i) => parts.push(`<text class="axis" x="0" y="${ty + 29 + i * 14}">${esc(w)}</text>`));
    }
    const x0 = lw;
    [["a", "bar1", "XGBoost"], ["b", "bar2", "SARIMA"]].forEach(([key, cls, nm], i) => {
      const v = r[key], w = (bw * v) / max, by = y + i * (bh + gap);
      parts.push(hbar(x0, by, w, bh, `${cls} grow`, `style="--i:${i}" data-tip="${nm}: ${r.k} ${fmt(v, r.d)}${r.s || ""}"`));
      parts.push(`<text class="val" x="${r1(x0 + w + 8)}" y="${by + 11}">${fmt(v, r.d)}${r.s || ""}</text>`);
    });
    parts.push(`<line class="base" x1="${x0}" x2="${x0}" y1="${y - 4}" y2="${y + 2 * bh + gap + 4}"/>`);
    y += 2 * bh + gap + (compact ? 22 : 34);
  });
  const H = y - (compact ? 14 : 22);
  o.push(`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Forecast error on the 32-day holdout. MAE: XGBoost 19.52, SARIMA 20.91 eggs per day. RMSE: XGBoost 24.30, SARIMA 24.73. MAPE: XGBoost 4.33 percent, SARIMA 4.62 percent.">`);
  o.push(parts.join(""));
  o.push(`</svg>`);
  return o.join("");
}

/* ---------------- LayRate: response time per interaction ---------------- */
export const RT = [
  { k: "Dashboard loading", v: 1087, lo: 1067, hi: 1228 },
  { k: "Forecast retrieval", v: 749, lo: 129, hi: 894, note: "page render only; the forecast itself runs as a separate job" },
  { k: "Historical report generation", v: 273, lo: 265, hi: 319 },
  { k: "Real-time sensor data retrieval", v: 135, lo: 129, hi: 178 },
  { k: "Alert threshold configuration", v: 28, lo: 20, hi: 62 },
];
export function rt(rows, W, avg = 455) {
  const vw = 70, bh = 14, rowH = 46, top = 26, max = 1300;
  const bw = W - vw;
  const X = (v) => (bw * v) / max;
  const H = top + rows.length * rowH + 22;
  const o = [`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Average response time per interaction, 100 requests each: dashboard loading 1,087 ms, forecast retrieval 749 ms, historical report generation 273 ms, real-time sensor data retrieval 135 ms, alert threshold configuration 28 ms. Overall average 455 ms.">`];
  const ticks = W < 420 ? [0, 500, 1000] : [0, 250, 500, 750, 1000, 1250];
  ticks.forEach((t) => {
    const x = r1(X(t));
    o.push(`<line class="grid" x1="${x}" x2="${x}" y1="${top - 4}" y2="${H - 22}"/>`);
    o.push(`<text class="axis" x="${x}" y="${H - 6}" text-anchor="${t ? "middle" : "start"}">${fmt(t)}${t === ticks[ticks.length - 1] ? " ms" : ""}</text>`);
  });
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    o.push(`<text class="lbl" x="0" y="${y + 12}">${esc(r.k)}</text>`);
    o.push(hbar(0, y + 18, X(r.v), bh, "bar1 grow", `style="--i:${i}" data-tip="${esc(r.k)}: ${fmt(r.v)} ms average (fastest ${fmt(r.lo)}, slowest ${fmt(r.hi)})${r.note ? ". " + esc(r.note) : ""}"`));
    o.push(`<text class="val" x="${r1(X(r.v) + 8)}" y="${y + 29}">${fmt(r.v)} ms</text>`);
  });
  const ax = r1(X(avg));
  o.push(`<line class="avg" x1="${ax}" x2="${ax}" y1="${top - 10}" y2="${H - 22}"/>`);
  o.push(`<text class="anno" x="${ax + 6}" y="${top - 12}">Overall average ${avg} ms</text>`);
  o.push(`</svg>`);
  return o.join("");
}

/* ---------------- LayRate: scalability, two small multiples on one shared x ---------------- */
export const SCALE = [
  { u: 1, ms: 136, rps: 7.3 }, { u: 5, ms: 215, rps: 21.7 }, { u: 10, ms: 400, rps: 23.0 }, { u: 25, ms: 988, rps: 22.3 }, { u: 50, ms: 2087, rps: 19.3 },
];
export function scale(rows, W) {
  const stacked = W < 520;
  const gapX = 28, pH = 150, padL = 40, padT = 30, padB = 30;
  const pW = stacked ? W : (W - gapX) / 2;
  const panels = [
    { key: "ms", title: "Average response time (ms)", max: 2500, ticks: [0, 1000, 2000], lab: [0, 2, 4], f: (v) => fmt(v) },
    { key: "rps", title: "Throughput (requests per second)", max: 25, ticks: [0, 10, 20], lab: [2, 4], f: (v) => fmt(v, 1) },
  ];
  const H = stacked ? 2 * (padT + pH + padB) + 16 : padT + pH + padB;
  const o = [`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="As concurrent users rise from 1 to 50, average response time grows from 136 ms to 2,087 ms, while throughput peaks at 23.0 requests per second at 10 users and then falls to 19.3. No errors at any level.">`];
  panels.forEach((p, k) => {
    const ox = stacked ? 0 : k * (pW + gapX), oy = stacked ? k * (padT + pH + padB + 16) : 0;
    const x0 = ox + padL, x1 = ox + pW - 10, y0 = oy + padT, y1 = oy + padT + pH;
    const X = (i) => x0 + ((x1 - x0) * i) / (rows.length - 1);
    const Y = (v) => y1 - (pH * v) / p.max;
    o.push(`<text class="lbl" x="${ox}" y="${oy + 12}" style="fill:var(--text);font-weight:500">${p.title}</text>`);
    p.ticks.forEach((t) => {
      const y = r1(Y(t));
      o.push(`<line class="${t ? "grid" : "base"}" x1="${x0}" x2="${x1}" y1="${y}" y2="${y}"/>`);
      o.push(`<text class="axis" x="${x0 - 8}" y="${y + 4}" text-anchor="end">${fmt(t)}</text>`);
    });
    // the 10-user threshold where throughput peaks
    const px = r1(X(2));
    o.push(`<line class="avg" x1="${px}" x2="${px}" y1="${y0}" y2="${y1}" stroke-dasharray="3 3"/>`);
    if (k === 1) o.push(`<text class="anno" x="${px + 6}" y="${y1 - 8}">Peak, 10 users</text>`);
    rows.forEach((r, i) => o.push(`<text class="axis" x="${r1(X(i))}" y="${y1 + 18}" text-anchor="middle">${r.u}${i === rows.length - 1 ? (stacked ? "" : " users") : ""}</text>`));
    const d = rows.map((r, i) => `${i ? "L" : "M"}${r1(X(i))} ${r1(Y(r[p.key]))}`).join("");
    o.push(`<path class="ln draw" d="${d}"/>`);
    rows.forEach((r, i) => {
      const cx = r1(X(i)), cy = r1(Y(r[p.key]));
      o.push(`<circle class="dot" cx="${cx}" cy="${cy}" r="4.5" fill="var(--series-1)" data-tip="${r.u} ${r.u === 1 ? "user" : "users"}: ${fmt(r.ms)} ms average, ${fmt(r.rps, 1)} requests per second, 0% errors"/>`);
      if (p.lab.includes(i)) {
        const anchor = i === 0 ? "start" : i === rows.length - 1 ? "end" : "middle";
        o.push(`<text class="val" x="${cx + (i === 0 ? 2 : 0)}" y="${cy - 11}" text-anchor="${anchor}">${p.f(r[p.key])}</text>`);
      }
    });
  });
  o.push(`</svg>`);
  return o.join("");
}
