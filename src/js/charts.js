/* LayRate charts: re-drawn at the container's real width (so labels stay readable on phones),
   with a crosshair on the production line, tooltips on every bar and point, and a month filter. */
import * as C from "./charts-core.js";
import { $, $$, onView } from "./util.js";

const fmt = C.fmt;

export default function (el) {
  const kind = el.dataset.chart;
  const cv = $(".cv", el), tip = $(".tip", el);
  if (!cv) return;
  let md = null, month = "all";
  if (kind === "hdep") md = C.hdepModel(JSON.parse($("#hdep-data").textContent));
  const draw = (w) => {
    if (kind === "hdep") return C.hdep(md, w);
    if (kind === "acc") return C.acc(C.ACC, w);
    if (kind === "rt") return C.rt(C.RT, w);
    if (kind === "scale") return C.scale(C.SCALE, w);
  };
  let W = +cv.dataset.w || 0;
  const setLens = () => $$(".draw", cv).forEach((p) => p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + 1));
  const redraw = () => {
    const w = Math.floor(cv.clientWidth);
    if (!w || Math.abs(w - W) < 2) return;
    W = w; cv.innerHTML = draw(w); setLens(); bind();
    if (kind === "hdep") applyMonth();
  };

  const showTip = (html, x, y) => {
    tip.innerHTML = html; tip.classList.add("is-on");
    const w = tip.offsetWidth, h = tip.offsetHeight, cw = tip.parentElement.clientWidth;
    tip.style.left = `${Math.max(w / 2 + 2, Math.min(cw - w / 2 - 2, x))}px`;
    const below = y - h - 14 < -8; // no room above: show it under the point
    tip.style.top = `${below ? y + h + 28 : y}px`;
  };
  const hideTip = () => tip.classList.remove("is-on");

  function bind() {
    const svg = $("svg", cv);
    if (kind === "hdep") {
      const g = C.hdepGeo(W, md.n), cross = $("[data-cross]", svg), hit = $("[data-hit]", svg);
      const at = (e) => {
        const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
        let i = Math.round(((x - g.m.l) / g.pw) * (md.n - 1));
        if (month !== "all") { const mo = md.months[month]; i = Math.max(mo.from, Math.min(mo.to, i)); }
        return Math.max(0, Math.min(md.n - 1, i));
      };
      const move = (e) => {
        const i = at(e), x = g.X(i), y = g.Y(md.pct[i]);
        cross.style.opacity = 1;
        cross.querySelector("line").setAttribute("x1", x); cross.querySelector("line").setAttribute("x2", x);
        const c = cross.querySelector("circle"); c.setAttribute("cx", x); c.setAttribute("cy", y);
        const s = svg.getBoundingClientRect().width / W;
        const hold = i >= md.n - md.holdout ? `<br><span style="opacity:.7">In the 32-day holdout</span>` : "";
        showTip(`<b>${fmt(md.pct[i], 1)}%</b>${md.label(i)}, 2026 · ${md.eggs[i]} eggs from ${md.hens} hens${hold}`, x * s, y * s);
      };
      hit.addEventListener("pointermove", move);
      hit.addEventListener("pointerdown", move);
      hit.addEventListener("pointerleave", () => { cross.style.opacity = 0; hideTip(); });
    }
    $$("[data-tip]", svg).forEach((m) => {
      m.addEventListener("pointerenter", () => {
        const r = m.getBoundingClientRect(), pr = cv.getBoundingClientRect();
        const [head, ...rest] = m.dataset.tip.split(": ");
        showTip(`<b>${head}</b>${rest.join(": ")}`, r.left - pr.left + r.width / 2, r.top - pr.top);
      });
      m.addEventListener("pointerleave", hideTip);
    });
  }

  /* month filter: everything else fades back, and the summary line explains the month */
  const sum = $(".month-sum", el);
  function applyMonth() {
    const svg = $("svg", cv), base = $("[data-line]", svg), hi = $("[data-line-hi]", svg), clip = $("[data-clip]", svg);
    if (month === "all") {
      base.style.opacity = ""; hi.style.display = "none";
      sum.innerHTML = `Across all ${md.n} days: average <b>${fmt(md.avg, 1)}%</b>, lowest <b>${fmt(Math.min(...md.pct), 1)}%</b> on ${md.label(md.pct.indexOf(Math.min(...md.pct)))}, highest <b>${fmt(Math.max(...md.pct), 1)}%</b> on ${md.label(md.pct.indexOf(Math.max(...md.pct)))}.`;
      return;
    }
    const mo = md.months[month], g = C.hdepGeo(W, md.n), step = g.pw / (md.n - 1);
    base.style.opacity = ".22"; hi.style.display = "";
    clip.setAttribute("x", g.X(mo.from) - step / 2); clip.setAttribute("width", g.X(mo.to) - g.X(mo.from) + step);
    const partial = mo.from === 0 ? " (from March 23)" : mo.to === md.n - 1 ? " (to August 27)" : "";
    sum.innerHTML = `${mo.name}${partial}: <b>${mo.days}</b> days, average <b>${fmt(mo.avg, 1)}%</b>, lowest <b>${fmt(mo.lo, 1)}%</b> on ${md.label(mo.loDay)}, highest <b>${fmt(mo.hi, 1)}%</b> on ${md.label(mo.hiDay)}.`;
  }
  $$(".months button", el).forEach((b) => b.addEventListener("click", () => {
    month = b.dataset.m === "all" ? "all" : +b.dataset.m;
    $$(".months button", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    applyMonth();
  }));

  setLens(); bind();
  new ResizeObserver(redraw).observe(cv);
  redraw();
  onView(el, () => el.classList.add("is-in"), { threshold: 0.2 });
}
