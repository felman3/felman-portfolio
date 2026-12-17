import { $, $$, reduced, flash, toast } from "./util.js";

/* ---------- header: solid once scrolled, reading progress, current section ---------- */
const top = $(".top"), prog = $(".prog");
let ticking = false;
const onScroll = () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    top.classList.toggle("is-solid", y > 8);
    prog.style.setProperty("--p", h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
  });
};
addEventListener("scroll", onScroll, { passive: true }); onScroll();

const navLinks = $$('.nav a, .sheet a[href^="#"]');
if ("IntersectionObserver" in window) {
  const current = new Map();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => current.set(e.target.id, e.isIntersecting));
    const on = [...current].filter(([, v]) => v).map(([k]) => k).pop();
    navLinks.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + on ? "true" : "false"));
  }, { rootMargin: "-40% 0px -55% 0px" });
  ["approach", "work", "skills", "credentials", "code", "contact"].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* ---------- mobile menu ---------- */
const menuBtn = $(".menu-btn"), sheet = $("#sheet");
const setMenu = (open, focusBack = true) => {
  menuBtn.setAttribute("aria-expanded", String(open));
  sheet.hidden = !open; sheet.classList.toggle("is-open", open);
  document.documentElement.style.overflow = open ? "hidden" : "";
  if (open) $("a", sheet).focus(); else if (focusBack) menuBtn.focus();
};
menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
sheet.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false, false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) setMenu(false); });
matchMedia("(min-width: 981px)").addEventListener("change", (m) => { if (m.matches && !sheet.hidden) setMenu(false, false); });
sheet.addEventListener("keydown", (e) => { // keep Tab inside the open menu
  if (e.key !== "Tab") return;
  const f = $$("a, button", sheet), first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); menuBtn.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); menuBtn.focus(); }
});
menuBtn.addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey && !sheet.hidden) { e.preventDefault(); $("a", sheet).focus(); } });

/* ---------- reveal on scroll ---------- */
const revealEls = $$("[data-reveal]");
if ("IntersectionObserver" in window && !reduced()) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealEls.forEach((el) => io.observe(el));
} else revealEls.forEach((el) => el.classList.add("is-in"));

/* ---------- tabs (ARIA tabs with automatic activation) ---------- */
$$('[role="tablist"]:not(.seg)').forEach((list) => {
  const tabs = $$('[role="tab"]', list);
  const select = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
      const p = document.getElementById(x.getAttribute("aria-controls"));
      if (p) { p.hidden = !on; if (on) { p.classList.remove("is-run"); void p.offsetWidth; p.classList.add("is-run"); } }
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); select(tabs[(k + tabs.length) % tabs.length], true);
    });
  });
});

/* ---------- the shared viewer dialog: screenshots, manuscript figures and certificates ---------- */
const dlg = $("#dlg"), pic = $("[data-dlg-pic]", dlg), picBox = $("[data-dlg-img]", dlg);
let set = [], at = 0, opener = null;
const show = (i) => {
  at = (i + set.length) % set.length;
  const it = set[at];
  picBox.classList.remove("is-zoom");
  pic.removeAttribute("srcset"); pic.src = it.src; pic.alt = it.alt || "";
  if (it.w) { pic.width = it.w; pic.height = it.h; }
  $("[data-dlg-title]", dlg).textContent = it.title;
  $("[data-dlg-body]", dlg).innerHTML = it.body || "";
  const multi = set.length > 1;
  $(".dlg-nav", dlg).hidden = !multi;
  $("[data-dlg-hint]", dlg).textContent = multi ? `${at + 1} of ${set.length}. Select the image to zoom; use the arrow keys to move between items.` : "Select the image to zoom.";
};
const openDialog = (items, i, from) => {
  set = items; opener = from; show(i);
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
};
$("[data-dlg-prev]", dlg).addEventListener("click", () => show(at - 1));
$("[data-dlg-next]", dlg).addEventListener("click", () => show(at + 1));
$("[data-dlg-close]", dlg).addEventListener("click", () => dlg.close());
pic.addEventListener("click", () => picBox.classList.toggle("is-zoom"));
dlg.addEventListener("keydown", (e) => {
  if (set.length < 2) return;
  if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
});
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("close", () => { if (opener) opener.focus(); });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const metaList = (rows) => `<dl>${rows.filter((r) => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

/* Doon screenshots: dots switch the screen inside a tab, "Full size" opens the viewer */
$$("[data-shots]").forEach((panel) => {
  const figs = $$(".stage figure", panel), cap = $(".shot-cap", panel), dots = $$(".dots button", panel);
  let cur = 0;
  const go = (i) => {
    cur = i;
    figs.forEach((f, k) => f.classList.toggle("is-on", k === i));
    dots.forEach((d, k) => d.setAttribute("aria-pressed", String(k === i)));
    cap.innerHTML = `<b>${esc(figs[i].dataset.title)}</b>${esc(figs[i].dataset.cap)}`;
  };
  dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
  $("[data-zoom]", panel).addEventListener("click", (e) => {
    const items = figs.flatMap((f) => $$("img", f).map((img) => ({
      src: img.dataset.full || img.currentSrc || img.src, alt: img.alt, w: +img.getAttribute("width"), h: +img.getAttribute("height"),
      title: f.dataset.title, body: `<p class="muted" style="font-size:14.5px;line-height:1.6">${esc(f.dataset.cap)}</p>`,
    })));
    const start = figs.slice(0, cur).reduce((n, f) => n + $$("img", f).length, 0);
    openDialog(items, start, e.currentTarget);
  });
});

/* LayRate gallery and the manuscript figure */
const figItems = (btns) => btns.map((b) => ({ src: b.dataset.full, alt: $("img", b)?.alt || "", w: +b.dataset.w, h: +b.dataset.h, title: b.dataset.title, body: `<p class="muted" style="font-size:14.5px;line-height:1.6">${esc(b.dataset.cap)}</p><p class="note" style="margin-top:0">From the LayRate capstone manuscript.</p>` }));
const gal = $$(".gallery button");
gal.forEach((b, i) => b.addEventListener("click", () => openDialog(figItems(gal), i, b)));
$$(".dlg-open").forEach((b) => b.addEventListener("click", () => openDialog(figItems([b]), 0, b)));

/* certificates */
const certData = JSON.parse($("#certs-data")?.textContent || "[]");
const withImg = certData.filter((c) => c.img);
$$("[data-cert]").forEach((b) => b.addEventListener("click", () => {
  const items = withImg.map((c) => ({
    src: `/assets/certs/${c.img}.webp`, alt: `${c.title} certificate issued to Felman Eleponga`, w: c.w, h: c.h, title: c.title,
    body: metaList([["Issuer", esc(c.issuer)], ["Date", esc(c.date)], ["Length", c.hours ? `${c.hours} hours` : ""], ["Verification code", c.code ? `<span class="mono">${esc(c.code)}</span>` : ""]]) +
      `<div class="acts">${c.verify ? `<a class="link" href="${c.verify}" target="_blank" rel="noopener">Verify on Certiport</a>` : ""}<a class="link" href="/assets/certs/${c.img}.pdf" target="_blank" rel="noopener">Open the PDF</a></div>`,
  }));
  openDialog(items, withImg.findIndex((c) => c.id === b.dataset.cert), b);
}));

/* ---------- copy to clipboard ---------- */
$$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
  const v = b.dataset.copy;
  try { await navigator.clipboard.writeText(v); toast("Copied " + v); }
  catch { const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); toast("Copied " + v); } catch { toast(v); } t.remove(); }
}));

/* ---------- skills: each one lists its evidence, and the evidence lights up on the page ---------- */
const skills = JSON.parse($("#skills-data")?.textContent || "{}");
const ev = $("#ev"), skBtns = $$(".sk");
const LV = { 3: "Used in a live project", 2: "Used in team or course projects", 1: "Familiar, still learning" };
skBtns.forEach((b) => b.addEventListener("click", () => {
  const on = b.getAttribute("aria-pressed") !== "true";
  skBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b && on)));
  if (!on) { ev.innerHTML = `<h4>Pick a skill</h4><p>Selecting a skill lists the projects, code and certificates that back it, and highlights them on the page.</p>`; return; }
  const s = skills[b.dataset.sk];
  const items = s.ev.map((e) => e.href
    ? `<li><a href="${e.href}"${e.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(e.t)}<small>${esc(e.s || "")}</small></a></li>`
    : `<li><span>${esc(e.t)}<small>${esc(e.s || "")}</small></span></li>`).join("");
  ev.innerHTML = `<h4>${esc(s.name)}</h4><p class="lvl">${LV[s.lv].toUpperCase()}</p><p>${esc(s.text)}</p>${items ? `<ul>${items}</ul>` : `<p class="empty">No project on this page uses it yet.</p>`}`;
  if (matchMedia("(max-width: 980px)").matches) ev.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" });
}));
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute("href").slice(1); if (!id) return;
  const t = document.getElementById(id); if (!t) return;
  if (a.closest("#ev, .work-index, .hero-note")) setTimeout(() => flash(t), reduced() ? 0 : 650);
});

/* ---------- load the heavier pieces only when they come near the screen ---------- */
const lazy = (sel, load, margin = "400px") => {
  const els = $$(sel); if (!els.length) return;
  if (!("IntersectionObserver" in window)) { els.forEach((el) => load().then((m) => m.default(el))); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    load().then((m) => m.default(e.target)).catch((err) => console.warn("Module failed to load", err));
  }), { rootMargin: margin });
  els.forEach((el) => io.observe(el));
};
lazy("[data-flow]", () => import("./flow.js"));
lazy("[data-arch]", () => import("./arch.js"));
lazy(".erd", () => import("./erd.js"));
lazy("[data-map]", () => import("./map.js"));
lazy("[data-chart]", () => import("./charts.js"));
lazy("[data-riders]", () => import("./riders.js"));
lazy("#gh", () => import("./github.js"));

/* ---------- the hero's 3D schema: any screen with WebGL 2, unless the visitor saves data; the poster covers the rest ---------- */
const host = $("#hero-obj");
/* WebGL 2 with a real GPU. Software renderers (SwiftShader, llvmpipe) run the scene on the CPU and would block the page,
   so those visitors keep the still image, which is the same scene. */
const canGL = () => {
  try {
    const c = document.createElement("canvas"), gl = c.getContext("webgl2"); if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /[?&]force3d\b/.test(location.search) || !/swiftshader|llvmpipe|software|basic render/i.test(name); // ?force3d: local testing only
  } catch { return false; }
};
const pickTable = (name) => {
  const erd = $('.erd[data-erd="doon"]'), sec = $("#doon-db"); if (!erd || !sec) return;
  sec.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  const go = () => erd.dispatchEvent(new CustomEvent("erd:select", { detail: name }));
  if (erd.dataset.ready) setTimeout(go, reduced() ? 0 : 700); else erd.addEventListener("erd:ready", () => setTimeout(go, 200), { once: true });
};
if (host && !navigator.connection?.saveData && canGL()) {
  const start = () => import("./schema3d.js").then((m) => {
    const api = m.mount(host, { onPick: pickTable });
    if (api) { host._s3 = api; host.dispatchEvent(new Event("s3:ready")); }
  }).catch((err) => console.warn("3D view unavailable", err));
  /* the still image is the first paint; the live scene starts on the visitor's first sign of intent (pointer, touch,
     key, scroll), after load, so it never competes with the page for the first seconds */
  const EV = ["pointermove", "pointerdown", "touchstart", "keydown", "wheel", "scroll"];
  let started = false;
  const go = () => {
    if (started) return; started = true; EV.forEach((e) => removeEventListener(e, go));
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const run = () => idle(start, { timeout: 1200 });
    if (document.readyState === "complete") run(); else addEventListener("load", run, { once: true });
  };
  EV.forEach((e) => addEventListener(e, go, { passive: true }));
}

/* ---------- "hiring for a role?": dims the skills that don't fit and points to the most relevant project ---------- */
const ROLES = {
  all: null,
  backend: { sk: ["php", "laravel", "api", "security", "mysql", "sql", "dbdesign", "git", "python"], say: "a backend internship", go: ["#doon-architecture", "Doon’s request paths"] },
  "data-eng": { sk: ["mysql", "mariadb", "dbdesign", "sql", "python", "analysis", "git"], say: "database or data engineering work", go: ["#doon-db", "Doon’s 26-table schema"] },
  analyst: { sk: ["sql", "mysql", "analysis", "viz", "forecast", "ba", "excel", "python"], say: "a data or business analyst internship", go: ["#layrate-data", "LayRate’s production data"] },
  web: { sk: ["php", "laravel", "api", "js", "react", "ts", "html", "css", "mysql", "git", "vercel", "hostinger"], say: "web or full-stack work", go: ["#doon-screens", "Doon’s three portals"] },
};
const roleBtns = $$("[data-role]"), roleOut = $("[data-roles-out]");
roleBtns.forEach((b) => b.addEventListener("click", () => {
  const r = ROLES[b.dataset.role];
  roleBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  skBtns.forEach((k) => k.classList.toggle("is-dim", !!r && !r.sk.includes(k.dataset.sk)));
  $$(".sk-group").forEach((g) => g.classList.toggle("is-dim", !!r && !$$(".sk", g).some((k) => r.sk.includes(k.dataset.sk))));
  roleOut.innerHTML = r ? `${r.sk.length} skills fit ${r.say}. Best place to start: <a href="${r.go[0]}">${r.go[1]}</a>.` : "";
}));

/* ---------- a copy button on every code block ---------- */
$$("pre").forEach((pre) => {
  const box = document.createElement("div"); box.className = "pre-box";
  pre.parentNode.insertBefore(box, pre); box.appendChild(pre);
  const b = document.createElement("button");
  b.type = "button"; b.className = "copy-code"; b.textContent = "Copy";
  b.setAttribute("aria-label", "Copy this code");
  b.addEventListener("click", async () => {
    const text = pre.innerText.replace(/\u00a0/g, " ").trim();
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); }
    b.textContent = "Copied"; b.classList.add("is-done"); toast("Code copied");
    clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = "Copy"; b.classList.remove("is-done"); }, 1600);
  });
  box.appendChild(b);
});

/* ---------- motion: GSAP choreography, loaded unless the visitor prefers reduced motion ---------- */
const loadMotion = () => import("./motion.js").then((m) => m.default()).catch((err) => { console.warn("Motion unavailable", err); document.documentElement.classList.remove("intro"); });
/* wide screens need it now (the hero intro waits for it); phones get it once the page has loaded and gone quiet */
if (!reduced()) {
  if (matchMedia("(min-width: 981px)").matches) loadMotion();
  else {
    /* below the fold everything is scroll-driven, so it only needs to exist once the visitor starts to scroll or touch */
    const EVM = ["scroll", "touchstart", "pointerdown", "keydown", "wheel"]; let on = false;
    const goM = () => { if (on) return; on = true; EVM.forEach((e) => removeEventListener(e, goM)); loadMotion(); };
    EVM.forEach((e) => addEventListener(e, goM, { passive: true }));
  }
}
else document.documentElement.classList.remove("intro");

/* ---------- in-page links land where they should, even if something above changed height mid-scroll
   (lazy modules rendering, the pinned reel's spacer); one correction once the scroll settles ---------- */
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
  const id = a.getAttribute("href").slice(1), t = id && document.getElementById(id); if (!t) return;
  let done = false;
  const check = () => {
    if (done) return; done = true; removeEventListener("scrollend", check);
    const want = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 80;
    if (Math.abs(t.getBoundingClientRect().top - want) > 40) t.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  };
  if ("onscrollend" in window) addEventListener("scrollend", check, { once: true });
  setTimeout(check, 1600);
});
