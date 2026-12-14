/* Doon's destinations map: category filter, hover details, and dots that keep the same on-screen size at any width. */
import { $, $$, onView } from "./util.js";

export default function (root) {
  const svg = $("svg", root), pts = $$(".pt", svg), tip = $(".dmap-tip", root), plot = $(".dmap-plot", root);
  const btns = $$(".dmap-filter button", root), status = $("[data-status]", root);
  const vb = svg.viewBox.baseVal;
  const size = () => {
    const s = svg.clientWidth / vb.width || 1;
    pts.forEach((p) => { p.setAttribute("r", (5 / s).toFixed(2)); p.setAttribute("stroke-width", (2 / s).toFixed(2)); });
  };
  new ResizeObserver(size).observe(svg); size();

  let cat = "all";
  btns.forEach((b) => b.addEventListener("click", () => {
    cat = b.dataset.cat === cat ? "all" : b.dataset.cat;
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.cat === cat)));
    let n = 0;
    pts.forEach((p) => {
      const on = cat === "all" || p.dataset.c === cat;
      p.classList.toggle("is-off", !on); p.classList.toggle("is-sel", on && cat !== "all");
      if (on) n++;
    });
    status.textContent = cat === "all" ? `Showing all ${pts.length} destinations.` : `Showing ${n} ${cat} destinations.`;
  }));

  let hov = null;
  const hide = () => { tip.classList.remove("is-on"); hov?.classList.remove("is-hov"); hov = null; };
  svg.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect(), s = r.width / vb.width;
    const x = (e.clientX - r.left) / s, y = (e.clientY - r.top) / s;
    let best = null, bd = (18 / s) ** 2;
    pts.forEach((p) => {
      if (p.classList.contains("is-off")) return;
      const dx = p.cx.baseVal.value - x, dy = p.cy.baseVal.value - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = p; }
    });
    if (!best) { hide(); return; }
    if (best !== hov) {
      hov?.classList.remove("is-hov"); hov = best; best.classList.add("is-hov");
      const b = document.createElement("b"); b.textContent = best.dataset.n;
      tip.replaceChildren(b, `${best.dataset.p} · ${best.dataset.c}`);
    }
    const pr = plot.getBoundingClientRect();
    tip.classList.add("is-on");
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const tx = best.cx.baseVal.value * s + (r.left - pr.left), ty = best.cy.baseVal.value * s + (r.top - pr.top);
    tip.style.left = `${Math.max(w / 2 + 4, Math.min(pr.width - w / 2 - 4, tx))}px`;
    tip.style.top = `${ty - h - 14 < 0 ? ty + h + 28 : ty}px`;
  });
  svg.addEventListener("pointerleave", hide);
  onView($(".bars", root), (b) => b.classList.add("is-in"));
}
