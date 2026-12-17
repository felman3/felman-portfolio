"""Render the hero's still from the same three.js scene the page uses (src/js/schema3d.js), then save WebP sizes.
usage: python3 tools/poster3d.py [--preview]"""
import base64, io, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
tmp = ROOT / "tmp"; tmp.mkdir(exist_ok=True)
subprocess.run(["node_modules/.bin/esbuild", "src/js/poster3d-entry.js", "--bundle", "--format=esm", "--outfile=tmp/poster3d.js", "--log-level=warning"], cwd=ROOT, check=True)
(tmp / "poster3d.html").write_text('<!doctype html><body style="margin:0;background:#070A12"><script type="module" src="poster3d.js"></script>')
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "--bind", "127.0.0.1"], cwd=tmp, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"])
        pg = b.new_page(viewport={"width": 1400, "height": 1400})
        pg.goto("http://127.0.0.1:8766/poster3d.html?w=1400&h=1400")
        pg.wait_for_function("window.__poster || window.__err", timeout=180000)
        err = pg.evaluate("window.__err")
        if err: raise SystemExit("poster failed: " + err)
        data = pg.evaluate("window.__poster")
        b.close()
finally:
    srv.terminate()
png = Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB")
png.save(tmp / "hero-schema.png")
if "--preview" in sys.argv: raise SystemExit("preview at tmp/hero-schema.png")
out = ROOT / "src" / "static" / "assets" / "img"; out.mkdir(parents=True, exist_ok=True)
for w in (760, 1400):
    im = png if w == 1400 else png.resize((w, w), Image.LANCZOS)
    im.save(out / f"hero-schema-{w}.webp", "WEBP", quality=80, method=6)
    print(w, (out / f"hero-schema-{w}.webp").stat().st_size // 1024, "KB")
