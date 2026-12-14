"""Turn the real screenshots, figures and fonts into web assets: WebP at two widths, subset variable fonts."""
import os, json, subprocess
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
OUT = str(ROOT / "src" / "static" / "assets")
os.makedirs(OUT + "/img", exist_ok=True)
D = str(ROOT / "raw" / "doon-local") + "/"; L = str(ROOT / "raw" / "layrate") + "/"; R = str(ROOT / "raw" / "doon") + "/"
# name: (source, crop box or None)
IMGS = {
  "doon-home":        (R + "live_home.jpg", (186, 0, 1376, 744)),
  "doon-provinces":   (R + "live_provinces.jpg", (240, 150, 1330, 744)),
  "doon-recommend":   (D + "t_recommend.png", (0, 0, 1440, 900)),
  "doon-itinerary":   (D + "t_itin.png", (0, 0, 1280, 800)),
  "doon-assistant":   (D + "t_chat.png", (200, 0, 1280, 418)),
  "doon-listing":     (D + "l_new.png", (0, 0, 1280, 800)),
  "doon-approvals":   (D + "a_prov.png", (0, 0, 1280, 800)),
  "doon-insights":    (D + "a2.png", (0, 18, 853, 551)),
  "doon-m-home":      (D + "m_home.png", (0, 0, 390, 572)),
  "doon-m-dash":      (D + "m_dash.png", (0, 0, 390, 844)),
  "lr-dashboard":     (L + "p-015.jpg", (0, 0, 1440, 900)),
  "lr-forecast":      (L + "p-017.png", (0, 0, 1440, 900)),
  "lr-environment":   (L + "q-009.jpg", (0, 0, 1306, 816)),
  "lr-eggs":          (L + "p-022.png", (0, 0, 1440, 900)),
  "lr-feeds":         (L + "p-021.jpg", (0, 0, 1400, 875)),
  "lr-reports":       (L + "p-023.jpg", (0, 0, 1240, 775)),
  "lr-hardware":      (L + "p-026.jpg", (0, 0, 1440, 900)),
  "lr-cages":         (L + "p-016.png", (0, 0, 1440, 900)),
  "lr-fig23":         (L + "p-027.jpg", None),
}
meta = {}
for name, (src, box) in IMGS.items():
    im = Image.open(src).convert("RGB")
    if box: im = im.crop(box)
    w, h = im.size
    sizes = sorted({min(w, 1600), 800} if w > 900 else {w})
    out = {}
    for sw in sizes:
        r = im if sw == w else im.resize((sw, round(h * sw / w)), Image.LANCZOS)
        fn = f"img/{name}-{sw}.webp"
        r.save(f"{OUT}/{fn}", "WEBP", quality=80, method=6)
        out[sw] = fn
    meta[name] = {"w": w, "h": h, "src": out}
    print(name, w, h, {k: os.path.getsize(f"{OUT}/{v}") // 1024 for k, v in out.items()})
json.dump(meta, open(ROOT / "data" / "images.json", "w"), indent=1)
