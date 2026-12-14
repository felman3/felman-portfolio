"""Render the Open Graph image and the touch icon with the site's own fonts and poster."""
import subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
out = ROOT / "src" / "static" / "assets"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        pg.goto("http://127.0.0.1:8766/tmp/og.html"); pg.wait_for_timeout(600)
        pg.evaluate("document.fonts.ready")
        pg.screenshot(path=str(out / "og.png"))
        pg = b.new_page(viewport={"width": 180, "height": 180})
        pg.goto("http://127.0.0.1:8766/tmp/icon.html"); pg.wait_for_timeout(300)
        pg.screenshot(path=str(out / "apple-touch-icon.png"))
        b.close()
finally:
    srv.terminate()
for f in ("og.png", "apple-touch-icon.png"):
    print(f, (out / f).stat().st_size // 1024, "KB")
