/* The request path in the Approach section: as each step reaches the middle of the screen,
   its layer lights up and the marker moves to it. Purely a reading aid; the steps make sense without it. */
import { $, $$ } from "./util.js";

export default function (root) {
  const steps = $$(".step", root), layers = $$(".layer", root), stack = $(".stack", root);
  const base = () => { const l = layers[0]; return l.offsetTop + l.offsetHeight / 2; };
  const activate = (s) => {
    const l = +s.dataset.l;
    steps.forEach((x) => x.classList.toggle("is-on", x === s));
    layers.forEach((x) => x.classList.toggle("is-on", +x.dataset.l === l));
    const layer = layers[l];
    if (layer) stack.style.setProperty("--fill", `${layer.offsetTop + layer.offsetHeight / 2 - base()}px`);
    root.classList.add("is-on");
  };
  if (!("IntersectionObserver" in window)) { activate(steps[0]); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) activate(e.target); }), { rootMargin: "-46% 0px -46% 0px" });
  steps.forEach((s) => io.observe(s));
  if (stack) new ResizeObserver(() => { const on = steps.find((s) => s.classList.contains("is-on")); if (on) activate(on); }).observe(stack);
}
