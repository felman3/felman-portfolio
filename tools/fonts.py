"""Subset the three font families to the characters the site uses and limit the variable axes to the range in use."""
import subprocess, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
NM = str(ROOT / "node_modules") + "/"
OUT = str(ROOT / "src" / "static" / "assets" / "fonts") + "/"
os.makedirs(OUT, exist_ok=True)
U = "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2002-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20B1,U+2122,U+2190-2199,U+2212,U+2215,U+2248,U+2260,U+2264-2265,U+2713,U+00D7,U+25CF,U+2197"
jobs = [
  ("newsreader-latin-opsz-normal.woff2", "@fontsource-variable/newsreader/files/", "serif.woff2", {"opsz": 60, "wght": (300, 560)}),
  ("newsreader-latin-opsz-italic.woff2", "@fontsource-variable/newsreader/files/", "serif-italic.woff2", {"opsz": 60, "wght": 400}),
  ("geist-latin-wght-normal.woff2", "@fontsource-variable/geist/files/", "sans.woff2", {"wght": (400, 700)}),
  ("geist-mono-latin-wght-normal.woff2", "@fontsource-variable/geist-mono/files/", "mono.woff2", {"wght": (400, 600)}),
]
for src, d, out, axes in jobs:
    f = TTFont(NM + d + src)
    have = {a.axisTag: (a.minValue, a.maxValue) for a in f["fvar"].axes}
    lim = {k: (v if not isinstance(v, tuple) else (max(v[0], have[k][0]), min(v[1], have[k][1]))) for k, v in axes.items() if k in have}
    f = instancer.instantiateVariableFont(f, lim)
    tmp = "/tmp/" + out.replace(".woff2", ".ttf"); f.flavor = None; f.save(tmp)
    subprocess.run(["pyftsubset", tmp, "--unicodes=" + U, "--layout-features=kern,liga,calt,onum,lnum,tnum,pnum,frac,case,ss01,ss02,ss03,zero", "--flavor=woff2", "--output-file=" + OUT + out], check=True)
    print(out, have, "->", lim, os.path.getsize(OUT + out) // 1024, "KB")
