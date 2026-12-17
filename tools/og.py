"""Render the Open Graph image (tools/og.html) with the site's own fonts and the hero still from tools/poster3d.py (run that first: it leaves tmp/hero-schema.png)."""
import subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
out = ROOT / "src" / "static" / "assets"
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        pg.goto("http://127.0.0.1:8766/tools/og.html"); pg.wait_for_timeout(900)
        pg.evaluate("document.fonts.ready")
        pg.screenshot(path=str(out / "og.png"))
        if (ROOT / "tmp" / "icon.html").exists():  # the touch icon only changes when its template is present
            pg = b.new_page(viewport={"width": 180, "height": 180})
            pg.goto("http://127.0.0.1:8766/tmp/icon.html"); pg.wait_for_timeout(300)
            pg.screenshot(path=str(out / "apple-touch-icon.png"))
        b.close()
finally:
    srv.terminate()
for f in ("og.png", "apple-touch-icon.png"):
    print(f, (out / f).stat().st_size // 1024, "KB")
from PIL import Image
Image.open(out / "og.png").convert("RGB").save(out / "og.jpg", "JPEG", quality=86, optimize=True, progressive=True)
print("og.jpg", (out / "og.jpg").stat().st_size // 1024, "KB")
