/* Motion. GSAP + ScrollTrigger + SplitText, loaded only when the visitor has not asked for reduced motion.
   Rules this file keeps (see CLAUDE.md):
   - Everything starts readable without it: CSS hides only [data-intro] while .intro is on <html>, and a CSS
     failsafe shows it after 3 s even if this file never runs.
   - One choreography per moment. The hero intro is the only sequence that plays on load; everything else is tied
     to scroll, plays once, and is short.
   - Transforms and opacity only. No scroll hijacking: the one pinned section scrolls at the page's own speed.
   - Everything is created inside gsap.matchMedia(), so it reverts cleanly when the media conditions change. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { $, $$ } from "./util.js";

gsap.registerPlugin(ScrollTrigger, SplitText);
/* Time, not frames: if the browser throttles frames (a busy GPU, a window in the background), animations finish
   on schedule instead of stretching out, so the hero is never left half-revealed. */
gsap.ticker.lagSmoothing(0);

const EASE = "expo.out", EASE_IO = "power3.inOut";

/* count a fact up from zero, keeping its decimals and its unit ("4.33%") */
function countUp(el, delay = 0) {
  const raw = el.textContent.trim(), m = raw.match(/^([^\d]*)([\d,.]+)(.*)$/);
  if (!m) return;
  const [, pre, num, post] = m, target = parseFloat(num.replace(/,/g, "")), dec = (num.split(".")[1] || "").length;
  const o = { v: 0 };
  el.setAttribute("aria-label", raw);
  gsap.to(o, { v: target, duration: 1.6, delay, ease: "power2.out",
    onUpdate: () => { el.textContent = pre + o.v.toFixed(dec) + post; },
    onComplete: () => { el.textContent = raw; el.removeAttribute("aria-label"); } });
}

function heroIntro() {
  const root = $(".hero"); if (!root) return;
  const h1 = $("h1", root), statement = $(".hero-statement", root);
  /* splits are reverted when the intro ends: the real text comes back with its kerning, and transformed glyph boxes stop clipping overhangs */
  let name, words;
  const tl = gsap.timeline({ defaults: { ease: EASE }, onComplete: () => { name?.revert(); words?.revert(); document.documentElement.classList.remove("intro"); } });
  gsap.set("[data-intro]", { visibility: "visible" });

  name = SplitText.create(h1, { type: "lines,chars", mask: "lines", linesClass: "sl", charsClass: "sc" });
  words = SplitText.create(statement, { type: "words", mask: "words", wordsClass: "sw" });
  tl.from($(".kicker", root), { autoAlpha: 0, y: 12, duration: 0.8 }, 0)
    .from(name.chars, { yPercent: 115, duration: 1.15, stagger: 0.028 }, 0.05)
    .from(words.words, { yPercent: 110, duration: 0.9, stagger: 0.018 }, 0.45)
    .from([$(".hero-lede", root), $(".hero-status", root), $(".hero-cta", root), $(".hero-note", root)], { autoAlpha: 0, y: 16, duration: 0.9, stagger: 0.08 }, 0.7)
    .from($(".hero-fig", root), { autoAlpha: 0, scale: 0.94, duration: 1.8, ease: "power2.out" }, 0.15)
    .from($$(".facts > div", root), { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.07 }, 0.95)
    .add(() => $$(".facts dd", root).forEach((dd, i) => countUp(dd, i * 0.08)), 1.0);
  /* hard stop: whatever happens, the hero is complete 3.2 s after the intro starts */
  setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 3200);
  return tl;
}

/* headings rise out of a mask, line by line, the first time they scroll in */
function headings() {
  $$("h2[data-reveal], .part-head h4").forEach((h) => {
    h.removeAttribute("data-reveal"); h.classList.add("is-in");
    const s = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "sl", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.1, ease: EASE, stagger: 0.09, onComplete: () => self.revert(),
        scrollTrigger: { trigger: h, start: "top 88%", once: true } }) });
    return s;
  });
  /* project titles: by character, larger, with the "Project 0n" label wiping in first */
  $$(".case-title").forEach((h) => {
    h.removeAttribute("data-reveal"); h.classList.add("is-in");
    const num = h.parentElement.querySelector(".case-num");
    const s = SplitText.create(h, { type: "chars", mask: "chars", charsClass: "sc" });
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: "top 85%", once: true }, onComplete: () => s.revert() });
    if (num) tl.from(num, { clipPath: "inset(0 100% 0 0)", duration: 0.8, ease: EASE_IO }, 0);
    tl.from(s.chars, { yPercent: 110, rotate: 4, duration: 1.2, ease: EASE, stagger: 0.035 }, 0.1);
  });
}

/* the hero recedes as you leave it: copy drifts up and fades, the 3D camera pushes in (schema3d.setScroll) */
function heroScroll() {
  const hero = $(".hero"), host = $("#hero-obj"); if (!hero) return;
  gsap.to(".hero-copy", { yPercent: -12, autoAlpha: 0.15, ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 } });
  const drive = (p) => host?._s3?.setScroll(p);
  ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top", scrub: true, onUpdate: (st) => drive(st.progress) });
}

/* the project reel: on wide screens the three cards travel sideways while the strip is pinned */
function reel(mm) {
  const wrap = $("[data-reel]"), track = $(".reel-track", wrap || document); if (!wrap || !track) return;
  mm.add("(min-width: 981px)", () => {
    wrap.classList.add("is-h");
    const dist = () => Math.max(0, track.scrollWidth - wrap.clientWidth);
    const tween = gsap.to(track, { x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: wrap, start: "center center", end: () => "+=" + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
    /* each card's image eases against the travel for a little depth, not a parallax show */
    $$(".reel-card", track).forEach((c) => {
      const img = $(".reel-media img, .reel-media .tiers", c);
      if (img) gsap.fromTo(img, { xPercent: 3 }, { xPercent: -3, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
    });
    /* keyboard: tabbing to a card that is off to the side scrolls the page to where that card is in view */
    const cards = $$(".reel-card", track);
    const onFocus = (e) => {
      const i = cards.findIndex((c) => c.contains(e.target)); if (i < 0) return;
      wrap.scrollLeft = 0;
      const st = tween.scrollTrigger, p = cards.length > 1 ? i / (cards.length - 1) : 0;
      window.scrollTo({ top: st.start + (st.end - st.start) * p, behavior: "auto" });
    };
    track.addEventListener("focusin", onFocus);
    return () => { track.removeEventListener("focusin", onFocus); wrap.classList.remove("is-h"); gsap.set(track, { clearProps: "transform" }); };
  });
  mm.add("(max-width: 980px)", () => {
    gsap.from($$(".reel-card", track), { autoAlpha: 0, y: 30, duration: 1, ease: EASE, stagger: 0.12, scrollTrigger: { trigger: track, start: "top 85%", once: true } });
  });
  /* tier ladder in the Riders' Choice card climbs when it comes into view */
  $$(".reel-media--tiers .tiers > span").forEach((t, i) => gsap.from(t, { scaleX: 0, transformOrigin: "left center", duration: 0.9, ease: EASE, delay: i * 0.08,
    scrollTrigger: { trigger: t.closest(".reel-card"), start: "top 75%", once: true } }));
}

/* ER diagrams: the foreign keys draw themselves once, from the hubs outward */
function erdDraw() {
  $$(".erd svg").forEach((svg) => {
    const paths = $$("path.e", svg); if (!paths.length) return;
    paths.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    const boxes = $$(".t", svg);
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: "top 80%", once: true },
      onComplete: () => paths.forEach((p) => { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; }) });
    tl.from(boxes, { autoAlpha: 0, y: 8, duration: 0.6, ease: EASE, stagger: { each: 0.025, from: "center" } }, 0)
      .to(paths, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", stagger: 0.02 }, 0.25);
  });
}

/* buttons lean toward a fine pointer, and spring back */
function magnetic() {
  $$(".hero-cta .btn, .btn--primary, .contact .btn, [data-magnetic]").forEach((b) => {
    const xTo = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" }), yTo = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
    b.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = b.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22); yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    b.addEventListener("pointerleave", () => { gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.45)" }); });
  });
}

/* one indicator slides between nav links instead of each link drawing its own underline */
function navIndicator() {
  const nav = $(".nav"); if (!nav) return;
  const ind = document.createElement("span"); ind.className = "nav-ind"; ind.setAttribute("aria-hidden", "true"); nav.appendChild(ind);
  nav.classList.add("has-ind");
  const move = () => {
    const a = $('a[aria-current="true"]', nav);
    if (!a) { gsap.to(ind, { autoAlpha: 0, duration: 0.3 }); return; }
    const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    gsap.to(ind, { x: r.left - n.left + 12, width: r.width - 24, autoAlpha: 1, duration: 0.6, ease: "expo.out" });
  };
  new MutationObserver(move).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  addEventListener("resize", move); move();
}

/* the LayRate pipeline: stages light up in order as the strip crosses the middle of the screen */
function pipeline() {
  const nodes = $$(".pipe-row > .node"); if (!nodes.length) return;
  gsap.from(nodes, { autoAlpha: 0, y: 20, duration: 0.8, ease: EASE, stagger: 0.09, scrollTrigger: { trigger: nodes[0].closest(".pipe"), start: "top 80%", once: true } });
}

/* section labels ("01 About") slide in from the left the first time */
function kickers() {
  $$(".sec-head .kicker, .part-label").forEach((k) => gsap.from(k, { autoAlpha: 0, x: -14, duration: 0.8, ease: EASE, scrollTrigger: { trigger: k, start: "top 90%", once: true } }));
}

export default async function motion() {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]); } catch {}
  const mm = gsap.matchMedia();
  if (matchMedia("(min-width: 981px)").matches) heroIntro(); else document.documentElement.classList.remove("intro");
  headings();
  kickers();
  heroScroll();
  reel(mm);
  erdDraw();
  pipeline();
  mm.add("(pointer: fine)", () => { magnetic(); });
  navIndicator();
  /* images and lazy modules change heights after load; one debounced refresh keeps the triggers honest */
  let t; const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250); };
  addEventListener("load", refresh); new ResizeObserver(refresh).observe(document.body);
}
