/* Doon's architecture diagram: wires draw in once, and a role button (or hovering a box) traces one path. */
import { $$, onView } from "./util.js";

export default function (fig) {
  const svg = fig.querySelector("svg");
  const wires = $$(".wire", svg), boxes = $$(".box[data-id]", svg), btns = $$("[data-role]", fig);
  wires.forEach((w) => w.style.setProperty("--len", Math.ceil(w.getTotalLength()) + 1));
  onView(fig, () => fig.classList.add("is-in"), { threshold: 0.25 });

  let role = null;
  const clear = () => { fig.classList.remove("is-dim"); [...wires, ...boxes].forEach((x) => x.classList.remove("is-hot")); };
  const byRole = (r) => {
    clear(); if (!r) return;
    fig.classList.add("is-dim");
    [...wires, ...boxes].forEach((x) => { if ((x.dataset.r || "").split(" ").includes(r)) x.classList.add("is-hot"); });
  };
  const byBox = (id) => {
    clear(); fig.classList.add("is-dim");
    const hot = new Set([id]);
    wires.forEach((w) => { if (w.dataset.a === id || w.dataset.b === id) { w.classList.add("is-hot"); hot.add(w.dataset.a); hot.add(w.dataset.b); } });
    boxes.forEach((b) => { if (hot.has(b.dataset.id)) b.classList.add("is-hot"); });
  };
  btns.forEach((b) => b.addEventListener("click", () => {
    role = role === b.dataset.role ? null : b.dataset.role;
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.role === role)));
    byRole(role);
  }));
  boxes.forEach((b) => {
    b.addEventListener("pointerenter", () => byBox(b.dataset.id));
    b.addEventListener("pointerleave", () => byRole(role));
  });
}
