export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Reveal an element once, the first time it comes into view */
export const onView = (el, fn, opts = { threshold: 0.15 }) => {
  if (!("IntersectionObserver" in window)) { fn(el); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opts);
  io.observe(el);
};

/* One spring for every physical movement, so the 3D object and the UI share the same weight.
   Damping ratio about 0.7: it follows with a little inertia and settles. */
export class Spring {
  constructor(x = 0, k = 90, c = 13) { this.x = x; this.v = 0; this.t = x; this.k = k; this.c = c; }
  step(dt) {
    let n = Math.ceil(dt / (1 / 120)); const h = dt / n;
    while (n--) { const a = this.k * (this.t - this.x) - this.c * this.v; this.v += a * h; this.x += this.v * h; }
    return this.x;
  }
  get moving() { return Math.abs(this.t - this.x) > 1e-4 || Math.abs(this.v) > 1e-4; }
}

/* Run a draw loop only while the element is on screen and something is still moving */
export const loop = (el, tick) => {
  let raf = 0, last = 0, visible = false;
  const frame = (now) => {
    raf = 0; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (tick(dt, now) && visible && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { rootMargin: "80px" }).observe(el);
  document.addEventListener("visibilitychange", kick);
  return kick;
};

/* Flash a highlight on the evidence a skill link points to */
export const flash = (el) => {
  if (!el) return;
  const t = el.classList.contains("hl") ? el : el.querySelector(".hl") || el;
  t.classList.remove("is-flash"); void t.offsetWidth; t.classList.add("is-flash");
  clearTimeout(t._fl); t._fl = setTimeout(() => t.classList.remove("is-flash"), 1800);
};

let toastT;
export const toast = (msg) => {
  const el = $(".toast"); if (!el) return;
  el.textContent = msg; el.classList.add("is-on");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("is-on"), 1800);
};
