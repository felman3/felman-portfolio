/* ER diagram explorer. The diagram itself is static SVG in the page; this adds selection, the inspector
   and the hover preview. Column details load from a small JSON file only when the diagram is near. */
import { $, $$ } from "./util.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export default async function (root) {
  const name = root.dataset.erd;
  let data;
  try { data = await (await fetch(`/assets/data/erd-${name}.json`)).json(); } catch { return; }
  const svg = $("svg", root), canvas = $(".erd-canvas", root), insp = $(".erd-insp", root), clearBtn = $("[data-clear]", root), status = $("[data-status]", root);
  const nodes = new Map($$(".t", svg).map((g) => [g.dataset.t, g]));
  const edges = $$(".e", svg), list = $$(".erd-list button", root);
  const vbW = svg.viewBox.baseVal.width;
  const initial = insp.innerHTML;
  let sel = null;

  const mark = (n, sticky) => {
    root.classList.toggle("is-sel", !!n);
    nodes.forEach((g) => g.classList.remove("is-sel", "is-hot"));
    edges.forEach((e) => e.classList.remove("is-hot"));
    if (!n) return;
    const t = data.tables[n];
    nodes.get(n)?.classList.add("is-sel");
    edges.forEach((e) => { if (e.dataset.a === n || e.dataset.b === n) e.classList.add("is-hot"); });
    [...new Set([...t.refs.map((r) => r.ref), ...t.by])].forEach((m) => nodes.get(m)?.classList.add("is-hot"));
    if (sticky) render(n);
  };
  const tableBtn = (m) => `<button type="button" data-go="${m}">${m}</button>`;
  const render = (n) => {
    const t = data.tables[n];
    const out = [...new Set(t.refs.map((r) => r.ref))], inn = t.by;
    const cols = t.cols.map(([c, ty, pk, fk]) => `<li class="${pk ? "pk" : fk ? "fk" : ""}">${esc(c)}<i>${esc(ty.replace(/\(.*$/, ""))}${pk ? " · PK" : fk ? " · FK" : ""}</i></li>`).join("");
    insp.innerHTML = `<h6>${n}<span>${esc(t.g)} · ${t.cols.length} columns</span></h6>
      <p>${out.length ? `Points to ${out.length} ${out.length === 1 ? "table" : "tables"}` : "Points to no other table"}; ${inn.length ? `${inn.length} ${inn.length === 1 ? "table points" : "tables point"} to it.` : "no table points to it."}</p>
      <ul class="cols">${cols}</ul>
      <div class="keys">${out.length ? `<span><b>References</b> ${out.map(tableBtn).join(", ")}</span>` : ""}${inn.length ? `<span><b>Referenced by</b> ${inn.map(tableBtn).join(", ")}</span>` : ""}</div>`;
  };
  const select = (n, scroll = true) => {
    sel = sel === n ? null : n;
    list.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === sel)));
    clearBtn.hidden = !sel;
    mark(sel, true);
    if (!sel) insp.innerHTML = initial;
    status.textContent = sel ? `Selected ${sel}.` : "Selection cleared.";
    if (sel && scroll && canvas.scrollWidth > canvas.clientWidth + 4) {
      const g = nodes.get(sel), s = svg.clientWidth / vbW, box = g.getBBox();
      canvas.scrollTo({ left: Math.max(0, (box.x + box.width / 2) * s - canvas.clientWidth / 2), behavior: "smooth" });
    }
  };
  list.forEach((b) => b.addEventListener("click", () => select(b.dataset.t)));
  nodes.forEach((g, n) => {
    g.addEventListener("click", () => select(n, false));
    g.addEventListener("pointerenter", () => { if (!sel) mark(n, false); });
    g.addEventListener("pointerleave", () => { if (!sel) mark(null); });
  });
  insp.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) { sel = null; select(b.dataset.go); } });
  clearBtn.addEventListener("click", () => select(sel));
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && sel) select(sel); });
  /* the hero's 3D schema asks for a table by name */
  root.addEventListener("erd:select", (e) => { const n = e.detail; if (!nodes.has(n)) return; if (sel !== n) { sel = null; select(n); } });
  root.dataset.ready = "1"; root.dispatchEvent(new Event("erd:ready"));
}
