/* Riders' Choice: each "purchase" is an INSERT into points_ledger, and the AFTER INSERT trigger re-totals
   the ledger and picks the tier. The tier table is the project's real one; the rider and amounts are examples. */
import { $, $$, reduced } from "./util.js";

const AMOUNTS = [180, 260, 120, 340, 210, 450, 380, 620, 900, 1500, 2400, 3000, 4100];

export default function (root) {
  const tiers = $$("#riders-tiers li", root).map((li) => ({ li, min: +li.dataset.min, name: li.querySelector("b").textContent }));
  const ptsEl = $("[data-pts]", root), tierEl = $("[data-tier]", root), track = $("[data-track]", root), next = $("[data-next]", root);
  const led = $("[data-led]", root), say = $("[data-say]", root), add = $("[data-add]", root), reset = $("[data-reset]", root);
  const lines = $$(".trig .l", root), logs = $$("[data-log] li", root);
  const calm = reduced();
  const pts2 = $("[data-pts2]", root), rewards = $$(".rw li", root);
  /* the phone's two screens, as ARIA tabs */
  const segTabs = $$('.seg [role="tab"]', root);
  segTabs.forEach((t, i) => {
    const pick = (focus) => {
      segTabs.forEach((x) => { const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
      if (focus) t.focus();
    };
    t.addEventListener("click", () => pick(false));
    t.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); segTabs[(i + 1) % 2].click(); segTabs[(i + 1) % 2].focus(); } });
  });
  const paintRewards = () => {
    pts2.textContent = total.toLocaleString("en-US");
    rewards.forEach((li) => {
      const cost = +li.dataset.cost, active = li.dataset.status === "Active", ok = active && total >= cost;
      li.classList.toggle("is-ok", ok);
      li.querySelector("[data-rw]").textContent = ok ? `${cost} pts · enough` : `${cost} pts`;
    });
  };
  let total = 0, count = 0, busy = false;

  const tierOf = (p) => tiers.filter((t) => t.min <= p).pop();
  const setStep = (s) => {
    lines.forEach((l) => l.classList.toggle("is-on", +l.dataset.s === s));
    logs.forEach((l) => l.classList.toggle("is-on", +l.dataset.s <= s && s > 0));
  };
  const count_up = (from, to) => new Promise((res) => {
    if (calm) { ptsEl.textContent = to.toLocaleString("en-US"); return res(); }
    const t0 = performance.now(), dur = 520;
    const f = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      ptsEl.textContent = Math.round(from + (to - from) * e).toLocaleString("en-US");
      if (k < 1) requestAnimationFrame(f); else res();
    };
    requestAnimationFrame(f);
  });
  const paintTier = (bump) => {
    const t = tierOf(total), i = tiers.indexOf(t), n = tiers[i + 1];
    tierEl.textContent = t.name;
    if (bump) { tierEl.classList.add("is-up"); setTimeout(() => tierEl.classList.remove("is-up"), 1400); }
    tiers.forEach((x) => x.li.classList.toggle("is-cur", x === t));
    track.style.setProperty("--p", n ? ((total - t.min) / (n.min - t.min)) * 100 : 100);
    next.textContent = n ? `${(n.min - total).toLocaleString("en-US")} points to ${n.name}` : "Top tier reached";
    paintRewards();
    return t;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));

  add.addEventListener("click", async () => {
    if (busy) return;
    busy = true; add.setAttribute("aria-disabled", "true");
    const amt = AMOUNTS[count % AMOUNTS.length]; count++;
    const before = tierOf(total);
    setStep(1);
    const li = document.createElement("li"); li.className = "is-new";
    const l = document.createElement("span"); l.textContent = `pos_purchase #${count}`;
    const r = document.createElement("b"); r.textContent = `+${amt.toLocaleString("en-US")}`;
    li.append(l, r); led.prepend(li);
    while (led.children.length > 4) led.lastElementChild.remove();
    await wait(450); setStep(2);
    const from = total; total += amt;
    await count_up(from, total);
    await wait(200); setStep(3);
    await wait(500); setStep(4);
    const after = paintTier(tierOf(total) !== before);
    say.textContent = `Purchase ${count}: +${amt.toLocaleString("en-US")} points. Ledger total ${total.toLocaleString("en-US")}. ${after !== before ? `The trigger moved the rider up to ${after.name}.` : `Still ${after.name}.`}`;
    await wait(700);
    busy = false; add.removeAttribute("aria-disabled");
  });
  reset.addEventListener("click", () => {
    total = 0; count = 0; led.replaceChildren(); ptsEl.textContent = "0"; setStep(0); paintTier(false);
    say.textContent = "Reset. The ledger is empty, so the rider is back to bronze.";
  });
  paintTier(false);
}
