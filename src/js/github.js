/* GitHub calendar: the page ships a labelled snapshot; if GitHub's public contribution data can be fetched,
   the calendar is refreshed and relabelled as live. If not, the snapshot stays, labelled as a snapshot. */
import { $, $$ } from "./util.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nice = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}`; };

export default async function (root) {
  const scroller = $(".cal-scroll", root);
  if (scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = scroller.scrollWidth; // most recent weeks first on small screens
  const user = root.dataset.user, year = root.dataset.year;
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
  let data;
  try {
    const r = await fetch(`https://github-contributions-api.jogruber.de/v4/${user}?y=${year}`, { signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
  } catch { return; } finally { clearTimeout(to); }
  const days = new Map((data.contributions || []).map((c) => [c.date, c]));
  if (!days.size) return;
  let total = 0, active = 0;
  $$("rect[data-d]", root).forEach((rect) => {
    const c = days.get(rect.dataset.d); if (!c) return;
    rect.setAttribute("class", c.level ? `l${c.level}` : "");
    let t = rect.querySelector("title");
    if (c.count) {
      if (!t) { t = document.createElementNS("http://www.w3.org/2000/svg", "title"); rect.appendChild(t); }
      t.textContent = `${nice(rect.dataset.d)}: ${c.count} contribution${c.count === 1 ? "" : "s"}`;
    } else if (t) t.remove();
  });
  days.forEach((c) => { if (c.date.startsWith(year)) { total += c.count; if (c.count) active++; } });
  $("[data-gh-total]", root).textContent = total.toLocaleString("en-US");
  const sum = $("[data-gh-sum]", root);
  sum.firstChild.textContent = `contributions in ${year} across ${active} days on `;
  $("[data-gh-asof]", root).textContent = "Public contributions, refreshed from GitHub when this page loaded.";
}
