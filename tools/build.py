"""Build the portfolio: static SVG for every diagram, one HTML page rendered from verified data,
bundled and hashed JS/CSS, and the Vercel config. Output: ./site"""
import base64, hashlib, html, json, re, shutil, subprocess, sys
from datetime import date, timedelta
from pathlib import Path
from jinja2 import Environment, FileSystemLoader
from markupsafe import Markup

sys.path.insert(0, str(Path(__file__).parent))
import content as C

ROOT = Path(__file__).resolve().parent.parent
SITE, DATA = ROOT / "site", ROOT / "data"
CERTS = ROOT / "src" / "static" / "assets" / "certs"
E = html.escape
j = lambda f: json.loads((DATA / f).read_text())

IM = j("images.json")
for k, v in IM.items():
    ws = sorted(int(w) for w in v["src"])
    v["ws"], v["src_max"] = ws, "/assets/" + v["src"][str(ws[-1])]


def img(name, alt, sizes, lazy=True, max=None):
    v = IM[name]
    ws = [w for w in v["ws"] if not max or w <= max] or v["ws"][:1]
    srcset = ", ".join(f"/assets/{v['src'][str(w)]} {w}w" for w in ws)
    src = f"/assets/{v['src'][str(ws[-1])]}"
    return Markup(f'<img src="{src}" srcset="{srcset}" sizes="{sizes}" width="{v["w"]}" height="{v["h"]}" alt="{E(alt)}" data-full="{v["src_max"]}"'
                  + (' loading="lazy"' if lazy else ' fetchpriority="high"') + ' decoding="async">')


# ---------------------------------------------------------------- ER diagrams
def erd(d, key):
    pad = 4
    W, H = d["W"], d["H"]
    o = [f'<svg viewBox="{-pad} {-pad} {W + 2 * pad} {H + 2 * pad}" style="min-width:{W + 2 * pad:.0f}px" role="img" aria-label="Entity relationship diagram: {len(d["tables"])} tables connected by {d["fkCount"]} foreign keys. Use the table list to explore it.">']
    for p in d["paths"]:
        o.append(f'<path class="e" data-a="{p["a"]}" data-b="{p["b"]}" d="{p["d"]}"/>')
    if d["alone"]:
        y = d["graphH"] + 18
        o.append(f'<text class="alone-lbl" x="0" y="{y}">NO FOREIGN KEYS</text>')
    for t in d["tables"]:
        b = t["box"]
        o.append(f'<g class="t{" is-hub" if t["hub"] else ""}" data-t="{t["n"]}" transform="translate({b["x"]},{b["y"]})"><rect width="{b["w"]}" height="{b["h"]}" rx="3"/><text x="13" y="17">{t["n"]}</text></g>')
    o.append("</svg>")
    svg = "".join(o)
    groups = {}
    for t in d["tables"]:
        groups.setdefault(t["g"], []).append(t)
    lst = []
    for g in d["groups"]:
        ts = sorted(groups.get(g, []), key=lambda t: (not t["hub"], t["n"]))
        btns = "".join(f'<li><button type="button" data-t="{t["n"]}" aria-pressed="false">{t["n"]}<small>{len(t["cols"])}</small></button></li>' for t in ts)
        lst.append(f'<div><h5>{E(g)}<span>{len(ts)}</span></h5><ul>{btns}</ul></div>')
    hubs = [t["n"] for t in d["tables"] if t["hub"]]
    insp = (f'<h6>Select a table<span>{len(d["tables"])} tables · {d["fkCount"]} foreign keys · {len(d["groups"])} areas</span></h6>'
            f'<p>Each line is one or more foreign keys. Hub tables, drawn brighter, are the ones most keys point to: {", ".join(hubs)}.</p>')
    return Markup(f'''<div class="erd hl" data-erd="{key}">
<div class="erd-list" aria-label="Tables by area">{"".join(lst)}</div>
<div class="erd-main">
<div class="erd-bar"><span><b>{len(d["tables"])} tables</b> · {d["fkCount"]} foreign keys</span><span class="erd-hint">Select a table in the list or the diagram</span><button type="button" data-clear hidden>Clear selection</button></div>
<div class="erd-canvas" tabindex="0" aria-label="Diagram, scrollable">{svg}</div>
<div class="erd-insp">{insp}</div>
<div class="erd-key"><span><i class="pk"></i>Primary key</span><span><i class="fk"></i>Foreign key</span><span><i></i>Other column</span></div>
<p class="vh" aria-live="polite" data-status></p>
</div></div>''')


def erd_json(d):
    return {"tables": {t["n"]: {"g": t["g"], "hub": t["hub"], "cols": t["cols"], "refs": t["refs"], "by": t["by"]} for t in d["tables"]}}


# ---------------------------------------------------------------- Doon architecture
def arch_svg():
    B = {  # id: x, y, w, h, label, sub, roles, kind
        "A_t": (0, 93, 150, 54, "Tourists", "plan, save, review", "t", ""),
        "A_l": (0, 213, 150, 54, "Local businesses", "list their services", "l", ""),
        "A_a": (0, 333, 150, 54, "Admins", "approve and report", "a", ""),
        "Maps": (200, 8, 170, 48, "Google Maps JS API", "runs in the browser", "t", ""),
        "P_t": (200, 93, 170, 54, "Tourist portal", "React · /tourist", "t a", ""),
        "P_l": (200, 213, 170, 54, "Business portal", "React · /local", "l a", ""),
        "P_a": (200, 333, 170, 54, "Admin portal", "React · /admin", "a", ""),
        "R": (420, 8, 150, 379, "Routes", "auth · EnsureRole", "t l a", "routes"),
        "C_api": (620, 8, 170, 48, "ApiController", "api/ routes, JSON", "t", ""),
        "C_t": (620, 93, 170, 54, "TouristController", "recommend · trips", "t a", ""),
        "C_l": (620, 213, 170, 54, "LocalController", "listings · services", "l a", ""),
        "C_a": (620, 333, 170, 54, "AdminController", "approvals · reports", "a", ""),
        "X_g": (840, 8, 160, 48, "Gemini API", "AI assistant", "t", ""),
        "X_w": (840, 70, 160, 48, "OpenWeather", "forecasts, cached", "t", ""),
        "DB": (840, 150, 160, 180, "MySQL", "MariaDB on Hostinger", "t l a", "db"),
    }
    # a, (x1, y1), b, (x2, y2), roles, dashed
    W = [
        ("A_t", (150, 120), "P_t", (200, 120), "t", 0), ("A_l", (150, 240), "P_l", (200, 240), "l", 0), ("A_a", (150, 360), "P_a", (200, 360), "a", 0),
        ("A_a", (150, 350), "P_l", (200, 252), "a", 1), ("A_a", (150, 344), "P_t", (200, 132), "a", 1),
        ("P_t", (285, 93), "Maps", (285, 56), "t", 0),
        ("P_t", (370, 120), "R", (420, 120), "t a", 0), ("P_l", (370, 240), "R", (420, 240), "l a", 0), ("P_a", (370, 360), "R", (420, 360), "a", 0),
        ("R", (570, 32), "C_api", (620, 32), "t", 0), ("R", (570, 120), "C_t", (620, 120), "t a", 0),
        ("R", (570, 240), "C_l", (620, 240), "l a", 0), ("R", (570, 360), "C_a", (620, 360), "a", 0),
        ("C_api", (790, 28), "X_g", (840, 32), "t", 0), ("C_api", (790, 34), "X_w", (840, 94), "t", 0),
        ("C_api", (790, 40), "DB", (840, 172), "t", 0), ("C_t", (790, 120), "DB", (840, 204), "t a", 0),
        ("C_l", (790, 240), "DB", (840, 250), "l a", 0), ("C_a", (790, 360), "DB", (840, 306), "a", 0),
    ]
    o = ['<svg viewBox="0 -30 1000 425" role="img" aria-labelledby="arch-t arch-d">',
         '<title id="arch-t">Doon system architecture</title>',
         '<desc id="arch-d">Tourists, local businesses and admins each use their own React portal; admins can also open the other two. '
         'Every request goes through Laravel routes and the EnsureRole middleware to one controller per role. The controllers read and write one '
         'MySQL (MariaDB) database. The API controller calls Gemini for the AI assistant and OpenWeather for forecasts. Google Maps runs in the browser.</desc>']
    for x, t in [(0, "PEOPLE"), (200, "INTERFACE"), (420, "LARAVEL 12"), (620, "LOGIC"), (840, "DATA AND SERVICES")]:
        o.append(f'<text class="lbl" x="{x}" y="-14">{t}</text>')
    for k, (a, (x1, y1), b, (x2, y2), roles, dashed) in enumerate(W):
        if x1 == x2:
            d = f"M{x1} {y1}V{y2}"
        else:
            dx = (x2 - x1) * 0.55
            d = f"M{x1} {y1}C{x1 + dx:.1f} {y1} {x2 - dx:.1f} {y2} {x2} {y2}"
        attr = ' data-dash' if dashed else ' data-draw'
        o.append(f'<path class="wire"{attr} data-a="{a}" data-b="{b}" data-r="{roles}" style="--d:{k * 45}" d="{d}"/>')
    for i, (x, y, w, h, label, sub, roles, kind) in B.items():
        o.append(f'<g class="box" data-id="{i}" data-r="{roles}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4"/>')
        o.append(f'<text x="{x + 14}" y="{y + (22 if h >= 54 else 20)}">{E(label)}</text><text class="s" x="{x + 14}" y="{y + (40 if h >= 54 else 36)}">{E(sub)}</text>')
        lines = []
        if kind == "routes":
            lines = ["/tourist", "/local", "/admin", "/api  → JSON", "", "Rate limits", "login  10/min", "chatbot 20/min", "", "CSRF tokens"]
            base = y + 92
        elif kind == "db":
            lines = ["26 tables", "35 foreign keys", "", "hubs: users,", "provinces,", "destinations"]
            base = y + 72
        for n, line in enumerate(lines):
            if line:
                o.append(f'<text class="s" x="{x + 14}" y="{base + n * 18}" xml:space="preserve">{E(line)}</text>')
        o.append("</g>")
    o.append("</svg>")
    return "".join(o)


# ---------------------------------------------------------------- Doon map
def rdp(pts, eps):
    """Ramer-Douglas-Peucker: drop outline points that don't change the shape by more than eps units."""
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** .5
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if L > 1e-9 else ((x - x1) ** 2 + (y - y1) ** 2) ** .5
        if d > dmax: dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]


def simplify(d, eps=0.6):
    out = []
    for sp in re.findall(r"M[^M]+", d):
        nums = list(map(float, re.findall(r"-?\d+\.?\d*", sp)))
        pts = rdp(list(zip(nums[0::2], nums[1::2])), eps)
        if len(pts) >= 3:
            out.append("M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in pts) + ("Z" if sp.strip().endswith("Z") else ""))
    return "".join(out)


def map_svg(m):
    W, H = m["w"], m["h"]
    o = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Map of CALABARZON with {len(m["pts"])} destinations from Doon\'s database, one dot each, across Batangas, Cavite, Laguna, Quezon and Rizal.">']
    for p in m["paths"]:
        o.append(f'<path class="prov" d="{simplify(p)}"/>')
    for i, p in enumerate(m["pts"]):
        o.append(f'<circle class="pt" cx="{p["x"] * W / 100:.1f}" cy="{p["y"] * H / 100:.1f}" r="6" data-n="{E(p["n"])}" data-p="{E(p["p"])}" data-c="{E(p["c"])}"/>')
    o.append("</svg>")
    labs = "".join(f'<span class="dlab{" w" if l["w"] else ""}" style="left:{l["x"]}%;top:{l["y"]}%">{E(l["t"])}</span>' for l in m["labs"])
    return "".join(o) + labs


# ---------------------------------------------------------------- GitHub calendar
def gh_calendar(g):
    year = g["year"]
    act = {}
    for tok in g["active"].split():
        md, c, lv = tok.split(":")
        act[f"{year}-{md}"] = (int(c), int(lv))
    start = date(year, 1, 1)
    off = (start.weekday() + 1) % 7  # Sunday = 0
    cell, gap, L, T = 11, 3, 30, 18
    days = (date(year, 12, 31) - start).days + 1
    cols = (days - 1 + off) // 7 + 1
    W, H = L + cols * (cell + gap), T + 7 * (cell + gap)
    o = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Contribution calendar for {year}: {g["total"]} public contributions on {g["days"]} days, mostly from June to November.">']
    mn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    for m in range(12):
        d0 = date(year, m + 1, 1); c = ((d0 - start).days + off) // 7
        o.append(f'<text class="m" x="{L + c * (cell + gap)}" y="10">{mn[m]}</text>')
    for r, lab in [(1, "Mon"), (3, "Wed"), (5, "Fri")]:
        o.append(f'<text class="m" x="0" y="{T + r * (cell + gap) + 9}">{lab}</text>')
    for k in range(days):
        d = start + timedelta(days=k)
        idx = k + off
        x, y = L + (idx // 7) * (cell + gap), T + (idx % 7) * (cell + gap)
        iso = d.isoformat()
        c, lv = act.get(iso, (0, 0))
        cls = f' class="l{lv}"' if lv else ""
        tip = f'<title>{mn[d.month - 1]} {d.day}: {c} contribution{"s" if c != 1 else ""}</title>' if c else ""
        o.append(f'<rect x="{x}" y="{y}" width="{cell}" height="{cell}"{cls} data-d="{iso}">{tip}</rect>')
    o.append("</svg>")
    return "".join(o)


# ---------------------------------------------------------------- code highlighting
SQL_KW = r"\b(SELECT|FROM|JOIN|ON|WHERE|AND|ORDER BY|GROUP BY|DESC|LIMIT|AS|COUNT|IS NOT NULL|DATABASE|CREATE|TRIGGER|AFTER|BEFORE|INSERT|UPDATE|DELETE|FOR EACH ROW|BEGIN|END|DECLARE|DEFAULT|INTO|SET|IFNULL|SUM|BIGINT|INT)\b"


def hl_sql(s):
    out = []
    for part in re.split(r"('[^']*'|`[^`]*`)", s):
        if part.startswith("'"):
            out.append(f'<span class="s">{E(part)}</span>')
        elif part.startswith("`"):
            out.append(f'<span class="t">{E(part)}</span>')
        else:
            out.append(re.sub(SQL_KW, r'<span class="k">\1</span>', E(part)))
    return "".join(out)


def trigger_html(src):
    lines = src.strip("\n").split("\n")
    # display only: break the long CREATE TRIGGER line before AFTER, so it fits the panel without scrolling
    first = lines[0]
    if " AFTER " in first:
        a, b = first.split(" AFTER ", 1)
        lines = [a, "  AFTER " + b] + lines[1:]
    step = 0
    out = []
    for ln in lines:
        s = ln.strip()
        if s.startswith(("CREATE TRIGGER", "AFTER INSERT")): step = 1
        elif s.startswith("SELECT IFNULL"): step = 2
        elif s.startswith("SELECT t.tier_id"): step = 3
        elif s.startswith("UPDATE customers"): step = 4
        elif s.startswith(("DECLARE", "END")) or not s: step = 0
        out.append(f'<span class="l" data-s="{step}">{hl_sql(ln) or " "}</span>')
        if s.startswith(("WHERE pl.customer_id", "LIMIT 1", "WHERE c.customer_id")): step = 0
    return "".join(out)


# ---------------------------------------------------------------- page
def main():
    subprocess.run(["node", "tools/render-charts.mjs"], cwd=ROOT, check=True)
    charts = j("charts.json")
    erd_doon, erd_lr = j("erd_doon.json"), j("erd_layrate.json")
    riders, gh = j("riders_schema.json"), j("github.json")
    dmap = j("doon_map.json")

    # map context
    cats = {}
    for p in dmap["pts"]:
        cats[p["c"]] = cats.get(p["c"], 0) + 1
    provs = {}
    for p in dmap["pts"]:
        provs[p["p"]] = provs.get(p["p"], 0) + 1
    mctx = dict(pts=dmap["pts"], cats=[dict(name=k, n=v) for k, v in sorted(cats.items(), key=lambda kv: -kv[1])],
                provs=[dict(name=k, n=v) for k, v in sorted(provs.items(), key=lambda kv: -kv[1])],
                provmax=max(provs.values()), sorted=sorted(dmap["pts"], key=lambda p: (p["p"], p["n"])))

    certs = []
    for c in C.CERTS:
        c = dict(c)
        if c.get("img"):
            from PIL import Image
            w, h = Image.open(CERTS / f'{c["img"]}.webp').size
            sm = Image.open(CERTS / f'{c["img"]}-sm.webp')
            sw, sh = sm.size
            xs = sm.convert("RGB").resize((180, round(180 * sh / sw)), Image.LANCZOS)
            (SITE / "assets" / "certs").mkdir(parents=True, exist_ok=True)
            xs.save(SITE / "assets" / "certs" / f'{c["img"]}-xs.webp', "WEBP", quality=80, method=6)
            c.update(w=w, h=h, sw=sw, sh=sh, xw=xs.size[0], xh=xs.size[1])
        certs.append(c)

    skills, sk_json = [], {}
    for gname, items in C.SKILLS:
        skills.append(dict(name=gname, list=[dict(id=i, name=n, lv=lv) for i, n, lv, _, _ in items]))
        for i, n, lv, text, ev in items:
            sk_json[i] = dict(name=n, lv=lv, text=text, ev=[dict(t=t, s=s, href=h) for t, s, h in ev])

    doon_shots = [dict(name=n, first=(k == 0), shots=items) for k, (n, items) in enumerate(C.DOON_SHOTS)]
    lr_shots = []
    for s in C.LR_SHOTS:
        v = IM[s["img"]]
        lr_shots.append(dict(s, full=v["src_max"], w=v["w"], h=v["h"], cls="", alt=f'LayRate {s["title"].lower()} screen: {s["cap"]}'))

    queries = [dict(q, html=hl_sql(q["sql"])) for q in C.QUERIES]
    tiers = riders["tiers"]

    ld = {
        "@context": "https://schema.org", "@type": "Person", "name": "Felman Eleponga",
        "url": "https://felman-portfolio.vercel.app/", "email": "mailto:felmaneleponga0030@gmail.com",
        "jobTitle": "IT student, backend and database development",
        "description": "IT student majoring in Business Analytics who designed Doon's 26-table MySQL database and built the live platform on Laravel 12 and React.",
        "affiliation": {"@type": "CollegeOrUniversity", "name": "Batangas State University, The National Engineering University – ARASOF-Nasugbu Campus"},
        "address": {"@type": "PostalAddress", "addressLocality": "Lian", "addressRegion": "Batangas", "addressCountry": "PH"},
        "sameAs": ["https://github.com/felman3", "https://www.linkedin.com/in/felman-eleponga-74b1562b1"],
        "knowsAbout": ["PHP", "Laravel", "MySQL", "Database design", "SQL", "REST APIs", "React", "Data analysis"],
    }

    # ---- bundle JS and CSS
    build = SITE / "assets" / "build"
    shutil.rmtree(build, ignore_errors=True); build.mkdir(parents=True)
    meta = ROOT / "tmp" / "meta.json"; meta.parent.mkdir(exist_ok=True)
    subprocess.run(["node_modules/.bin/esbuild", "src/js/main.js", "--bundle", "--splitting", "--format=esm", "--minify", "--target=es2020",
                    "--outdir=site/assets/build", "--entry-names=[name]-[hash]", "--chunk-names=c-[hash]", f"--metafile={meta}",
                    "--legal-comments=none", "--log-level=warning"], cwd=ROOT, check=True)
    m = json.loads(meta.read_text())
    main_js = next(k for k, v in m["outputs"].items() if v.get("entryPoint") == "src/js/main.js")
    css = subprocess.run(["node_modules/.bin/esbuild", "src/css/site.css", "--minify", "--log-level=warning"], cwd=ROOT, check=True, capture_output=True, text=True).stdout
    ch = hashlib.sha1(css.encode()).hexdigest()[:10]
    (build / f"site-{ch}.css").write_text(css)
    asset = dict(css=f"/assets/build/site-{ch}.css", main="/" + main_js.replace("site/", "", 1))

    env = Environment(loader=FileSystemLoader(ROOT / "src/tpl"), autoescape=True, trim_blocks=True, lstrip_blocks=True)
    env.globals.update(img=img, erd=lambda d, k: erd(d, k))
    tpl = env.get_template("index.html.j2")
    page = tpl.render(
        asset=asset, ld_json=Markup(json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")),
        images=IM, doon_shots=doon_shots, lr_shots=lr_shots,
        arch_svg=Markup(arch_svg()), erd_doon=erd_doon, erd_layrate=erd_lr,
        queries=queries, map=mctx, map_svg=Markup(map_svg(dmap)),
        pipe=[dict(p, icon=Markup(C.ICONS[p["icon"]]), text=Markup(p["text"]), cls=p.get("cls", "")) for p in C.PIPE],
        hdep=dict(charts["hdep"], svg=Markup(charts["hdep"]["svg"]), json=Markup(json.dumps(charts["hdepData"]))),
        acc_svg=Markup(charts["acc"]["svg"]), rt_svg=Markup(charts["rt"]["svg"]), scale_svg=Markup(charts["scale"]["svg"]),
        charts=charts,
        trigger_html=Markup(trigger_html(riders["triggerSource"])), tiers=tiers, tiers_max=tiers[-1]["min"],
        riders=riders, rewards=C.RIDERS_REWARDS, riders_groups=[dict(name=n, tables=t) for n, t in C.RIDERS_GROUPS],
        skills=skills, levels=C.LEVELS, skills_json=Markup(json.dumps(sk_json, ensure_ascii=False).replace("</", "<\\/")),
        certs_feat=[c for c in certs if c.get("feat")], certs_courses=[c for c in certs if not c.get("feat")],
        certs_json=Markup(json.dumps([{k: c.get(k) for k in ("id", "title", "issuer", "date", "hours", "img", "code", "verify", "w", "h")} for c in certs], ensure_ascii=False)),
        gh=dict(year=gh["year"], total=gh["total"], days=gh["days"], asof_h="December 14, 2026", svg=Markup(gh_calendar(gh))),
        repos=C.REPOS,
    )
    # sanity: no template leftovers
    assert "{{" not in page and "{%" not in page, "template leftovers"
    (SITE / "index.html").write_text(page)

    # ---- data files loaded on demand
    dd = SITE / "assets" / "data"; dd.mkdir(parents=True, exist_ok=True)
    (dd / "erd-doon.json").write_text(json.dumps(erd_json(erd_doon), separators=(",", ":")))
    (dd / "erd-layrate.json").write_text(json.dumps(erd_json(erd_lr), separators=(",", ":")))

    # ---- static files: favicon, share image, poster, certificates, résumé
    shutil.copytree(ROOT / "src" / "static", SITE, dirs_exist_ok=True)

    # ---- CSP hash for the one inline script
    inline = re.findall(r"<script>(.*?)</script>", page, re.S)
    hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in inline)
    csp = ("default-src 'self'; script-src 'self' " + hashes + "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; "
           "connect-src 'self' https://github-contributions-api.jogruber.de; object-src 'none'; base-uri 'self'; form-action 'self'; "
           "frame-ancestors 'none'; upgrade-insecure-requests")
    vercel = {
        "$schema": "https://openapi.vercel.sh/vercel.json",
        "framework": None, "buildCommand": "", "installCommand": "", "outputDirectory": ".",
        "cleanUrls": True, "trailingSlash": False,
        "redirects": [{"source": "/legacy.html", "destination": "/", "permanent": True}, {"source": "/legacy", "destination": "/", "permanent": True}],
        "headers": [
            {"source": "/(.*)", "headers": [
                {"key": "Content-Security-Policy", "value": csp},
                {"key": "X-Content-Type-Options", "value": "nosniff"},
                {"key": "Referrer-Policy", "value": "strict-origin-when-cross-origin"},
                {"key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), interest-cohort=()"},
                {"key": "X-Frame-Options", "value": "DENY"}]},
            {"source": "/assets/build/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]},
            {"source": "/assets/fonts/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]},
            {"source": "/assets/(img|certs|data)/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=604800, stale-while-revalidate=86400"}]},
        ],
    }
    (SITE / "vercel.json").write_text(json.dumps(vercel, indent=2))
    size = sum(f.stat().st_size for f in SITE.rglob("*") if f.is_file())
    print(f"built site/: index.html {len(page) // 1024} KB, css {len(css) // 1024} KB, main {asset['main']}, total {size // 1024} KB")


if __name__ == "__main__":
    main()
