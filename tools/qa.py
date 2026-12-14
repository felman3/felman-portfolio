"""QA pass: for each width, load the page, scroll through it (so reveals and lazy modules run), then report
console errors, CSP violations, failed requests, horizontal overflow outside scroll containers and tiny text,
and save viewport-by-viewport screenshots.
usage: python3 tools/qa.py <url> <outdir> [--shots] [--reduced] [--nogl] widths..."""
import json, os, sys, time
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith("--")]
flags = {a for a in sys.argv[1:] if a.startswith("--")}
url, out = args[0], args[1]
widths = [int(w) for w in args[2:]] or [1440, 390]
os.makedirs(out, exist_ok=True)
GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"]
if "--nogl" in flags: GL = ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"]

PROBE = """() => {
  const W = document.documentElement.clientWidth, bad = [];
  const scrollable = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
    if ((r.right > W + 1 || r.left < -1) && !scrollable(el)) bad.push((el.id ? '#' + el.id : (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase())) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  const tiny = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (el.closest('.vh, svg, [hidden]')) return;
    const fs = parseFloat(cs.fontSize); if (fs < 11) tiny.add(el.tagName.toLowerCase() + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : '') + ' ' + fs + 'px');
  });
  // SVG text that renders under 10px on screen
  const svgTiny = new Set();
  document.querySelectorAll('svg text').forEach((t) => {
    const svg = t.ownerSVGElement; if (!svg || !svg.viewBox.baseVal || !svg.viewBox.baseVal.width) return;
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width; if (!scale) return;
    const fs = parseFloat(getComputedStyle(t).fontSize) * scale; if (fs < 9.5) svgTiny.add((svg.closest('[id],[data-chart],[data-erd],[data-arch],[data-map]')?.id || svg.closest('[data-chart]')?.dataset.chart || svg.closest('[data-erd]')?.dataset.erd || 'svg') + ' ' + fs.toFixed(1) + 'px');
  });
  return { W, sw: document.documentElement.scrollWidth, H: document.documentElement.scrollHeight, bad: bad.slice(0, 20), tiny: [...tiny].slice(0, 12), svgTiny: [...svgTiny].slice(0, 12), live3d: !!document.querySelector('.hero-obj.is-live') };
}"""

report = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=GL)
    for w in widths:
        h = 900 if w > 800 else 800
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, reduced_motion="reduce" if "--reduced" in flags else "no-preference")
        ctx.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective + ' ' + e.blockedURI))")
        pg = ctx.new_page()
        logs = []
        pg.on("console", lambda m: logs.append(f"{m.type}: {m.text[:200]}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
        pg.on("requestfailed", lambda r: logs.append(f"reqfail: {r.url} {r.failure}"))
        pg.on("response", lambda r: logs.append(f"http {r.status}: {r.url}") if r.status >= 400 else None)
        pg.goto(url, wait_until="networkidle")
        time.sleep(1.5)
        H = pg.evaluate("document.documentElement.scrollHeight"); y = 0
        while y < H:
            pg.evaluate(f"window.scrollTo(0,{y})"); time.sleep(0.25); y += int(h * 0.7)
            H = pg.evaluate("document.documentElement.scrollHeight")
        time.sleep(1.2)
        res = pg.evaluate(PROBE)
        n = 0
        if "--shots" in flags:
            pg.evaluate("window.scrollTo(0,0)"); time.sleep(0.8)
            y = 0
            while y < res["H"] and n < 70:
                pg.evaluate(f"window.scrollTo(0,{y})"); time.sleep(0.45)
                pg.screenshot(path=f"{out}/w{w}-{n:02d}.png"); n += 1; y += h
        res["shots"] = n
        res["logs"] = [l for l in logs if "_vercel/insights" not in l][:30]
        report[w] = res
        ctx.close()
    b.close()
print(json.dumps(report, indent=1))
