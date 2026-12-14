"""Exercise every interactive piece and capture what it looks like afterwards."""
import json, sys, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/ix"
import os; os.makedirs(OUT, exist_ok=True)
GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"]
res, errs = {}, []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=GL)
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "insights" not in m.text and "jogruber" not in m.text and "ERR_TUNNEL" not in m.text and "404" not in m.text else None)
    pg.goto(URL, wait_until="networkidle"); time.sleep(1)

    def at(sel):
        pg.locator(sel).first.scroll_into_view_if_needed(); time.sleep(0.9)

    # Doon screenshots: tab + dot + full size viewer
    at("#doon-screens")
    pg.click("#dv-tab-2"); time.sleep(0.4)
    pg.click("#dv-panel-2 .dots button:nth-child(3)"); time.sleep(0.7)
    res["shot caption"] = pg.inner_text("#dv-panel-2 .shot-cap")
    pg.locator("#doon-screens .viewer").screenshot(path=f"{OUT}/01-viewer.png")
    pg.hover("#dv-panel-2 .stage"); pg.click("#dv-panel-2 [data-zoom]"); time.sleep(0.6)
    res["dialog open"] = pg.evaluate("document.getElementById('dlg').open")
    res["dialog title"] = pg.inner_text("[data-dlg-title]")
    pg.screenshot(path=f"{OUT}/02-dialog.png")
    pg.keyboard.press("ArrowRight"); time.sleep(0.3)
    res["dialog after arrow"] = pg.inner_text("[data-dlg-title]")
    pg.keyboard.press("Escape"); time.sleep(0.3)
    res["dialog closed"] = not pg.evaluate("document.getElementById('dlg').open")
    res["focus back"] = pg.evaluate("document.activeElement && document.activeElement.matches('[data-zoom]')")

    # architecture: role trace
    at("[data-arch]")
    pg.click("[data-role='l']"); time.sleep(0.5)
    res["arch hot boxes"] = pg.evaluate("[...document.querySelectorAll('[data-arch] .box.is-hot')].map(b => b.dataset.id)")
    pg.locator("[data-arch]").screenshot(path=f"{OUT}/03-arch.png")
    pg.click("[data-role='l']")

    # ERD: select from the list, then jump via the inspector
    at("#doon-db .erd")
    pg.click("#doon-db .erd-list button[data-t='destinations']"); time.sleep(0.5)
    res["erd selected"] = pg.inner_text("#doon-db .erd-insp h6")
    res["erd hot edges"] = pg.evaluate("document.querySelectorAll('#doon-db .e.is-hot').length")
    pg.locator("#doon-db .erd").screenshot(path=f"{OUT}/04-erd.png")
    pg.click("#doon-db .erd-insp [data-go='provinces']"); time.sleep(0.4)
    res["erd jumped"] = pg.inner_text("#doon-db .erd-insp h6")
    pg.keyboard.press("Escape")

    # SQL tabs by keyboard
    at("#doon-sql")
    pg.focus("#q-tab-1"); pg.keyboard.press("ArrowRight"); time.sleep(0.5)
    res["sql tab"] = pg.evaluate("document.activeElement.id + ' ' + document.querySelector('#q-panel-2').hidden")
    res["sql rows"] = pg.evaluate("document.querySelectorAll('#q-panel-2 tbody tr').length")
    pg.locator("#doon-sql").screenshot(path=f"{OUT}/05-sql.png")

    # map filter + hover
    at("[data-map]")
    pg.click("[data-map] button[data-cat='Beach & Water']"); time.sleep(0.4)
    res["map on"] = pg.evaluate("document.querySelectorAll('[data-map] .pt:not(.is-off)').length")
    box = pg.locator("[data-map] .pt.is-sel").first.bounding_box()
    pg.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2); time.sleep(0.3)
    res["map tip"] = pg.inner_text("[data-map] .dmap-tip")
    pg.locator("[data-map]").screenshot(path=f"{OUT}/06-map.png")

    # HDEP: month filter + hover
    at("#hdep")
    pg.click("#hdep .months button[data-m='5']"); time.sleep(0.4)
    res["month summary"] = pg.inner_text("#hdep .month-sum")
    hb = pg.locator("#hdep [data-hit]").bounding_box()
    pg.mouse.move(hb["x"] + hb["width"] * 0.88, hb["y"] + hb["height"] * 0.5); time.sleep(0.3)
    res["hdep tip"] = pg.inner_text("#hdep .tip")
    pg.locator("#hdep").screenshot(path=f"{OUT}/07-hdep.png")

    # bar tooltip
    at("[data-chart='rt']")
    bb = pg.locator("[data-chart='rt'] [data-tip]").first.bounding_box()
    pg.mouse.move(bb["x"] + 30, bb["y"] + 5); time.sleep(0.3)
    res["rt tip"] = pg.inner_text("[data-chart='rt'] .tip")
    pg.locator(".chart-grid").nth(1).screenshot(path=f"{OUT}/08-perf.png")

    # Riders: three purchases
    at("[data-riders]")
    for _ in range(3):
        pg.click("[data-add]"); time.sleep(2.2)
    res["riders points"] = pg.inner_text("[data-pts]")
    res["riders tier"] = pg.inner_text("[data-tier]")
    res["riders say"] = pg.inner_text("[data-say]")
    pg.locator("[data-riders]").screenshot(path=f"{OUT}/09-riders.png")

    # skills evidence + jump
    at("#skills")
    pg.click(".sk[data-sk='mysql']"); time.sleep(0.4)
    res["evidence"] = pg.inner_text("#ev")[:200]
    pg.locator("#skills .skills").screenshot(path=f"{OUT}/10-skills.png")
    pg.click("#ev a[href='#layrate-db']"); time.sleep(1.2)
    res["flash"] = pg.evaluate("!!document.querySelector('.is-flash')")

    # certificates
    at("#credentials")
    pg.click("[data-cert='certiport-databases']"); time.sleep(0.6)
    res["cert dialog"] = pg.inner_text("[data-dlg-title]") + " | " + pg.inner_text("[data-dlg-body]")[:120]
    pg.screenshot(path=f"{OUT}/11-cert.png")
    pg.keyboard.press("Escape")

    # LayRate gallery
    at("#layrate-screens")
    pg.click(".gallery button:nth-child(3)"); time.sleep(0.6)
    res["gallery dialog"] = pg.inner_text("[data-dlg-title]")
    pg.keyboard.press("Escape")

    # keyboard: first tabs from the top
    pg.evaluate("scrollTo(0,0)"); time.sleep(0.3)
    pg.keyboard.press("Tab"); res["tab1"] = pg.evaluate("document.activeElement.textContent.trim()")
    pg.keyboard.press("Tab"); res["tab2"] = pg.evaluate("document.activeElement.textContent.trim()")
    b.close()

    # phone menu
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": 390, "height": 800})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="networkidle"); time.sleep(0.6)
    pg.click(".menu-btn"); time.sleep(0.3)
    res["menu open"] = pg.evaluate("!document.getElementById('sheet').hidden")
    pg.screenshot(path=f"{OUT}/12-menu.png")
    pg.click("#sheet a[href='#skills']"); time.sleep(1.2)
    res["menu closed after nav"] = pg.evaluate("document.getElementById('sheet').hidden")
    b.close()
print(json.dumps(res, indent=1, ensure_ascii=False))
print("errors:", errs[:10])
