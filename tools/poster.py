"""Render the hero poster from the same three.js scene the page uses, then save WebP sizes."""
import base64, io, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=ROOT / "tmp", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"])
        pg = b.new_page(viewport={"width": 1100, "height": 1100})
        logs = []
        pg.on("console", lambda m: logs.append(m.text))
        pg.goto("http://127.0.0.1:8765/poster.html")
        pg.wait_for_function("window.__poster || window.__err", timeout=180000)
        err = pg.evaluate("window.__err")
        if err: raise SystemExit("poster failed: " + err)
        data = pg.evaluate("window.__poster")
        b.close()
finally:
    srv.terminate()
png = Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB")
png.save(ROOT / "tmp" / "hero-poster.png")
out = ROOT / "src" / "static" / "assets" / "img"; out.mkdir(parents=True, exist_ok=True)
for w in (700, 1100):
    im = png if w == 1100 else png.resize((w, w), Image.LANCZOS)
    im.save(out / f"hero-index-{w}.webp", "WEBP", quality=82, method=6)
    print(w, (out / f"hero-index-{w}.webp").stat().st_size // 1024, "KB")
