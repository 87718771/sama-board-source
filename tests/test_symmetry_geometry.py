"""Browser acceptance checks for fold animation and exact symmetry classification of standard shapes."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/tool/symmetry-lab"


def choose_grade(page, grade):
    page.locator(".symmetry-gradebar select").select_option(str(grade))

def open_section(page, group, activity=None):
    page.locator(".symmetry-tabs button").filter(has_text=group).click()
    if activity:
        subtab = page.locator(".symmetry-subtabs button").filter(has_text=activity)
        if subtab.count():
            subtab.click()

def choose_shape(page, name):
    picker = page.locator(".symmetry-shape-picker")
    if picker.get_attribute("open") is None:
        picker.locator("summary").click()
    picker.get_by_role("button", name=f"استفاده از شکل {name}", exact=True).click()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1360, "height": 950})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".symmetry-workbench")

    # Fold the actual selected half on either axis and reopen it.
    open_section(page, "تقارن محوری", "تا زدن کاغذ")
    axis = page.get_by_label("جهت محور")
    overlay = page.locator(".symmetry-fold-overlay")
    assert page.locator('[data-shape-copy="source"]').count() == 1
    assert page.locator('[data-shape-copy="mirror"]').count() == 0, "folding should not start with a separate reflected duplicate"
    assert page.locator("[data-fold-shape]").count() == 1
    open_overlay = page.evaluate("""() => { const a=document.querySelector('[data-shape-copy="source"] .symmetry-shape path').getBoundingClientRect(), b=document.querySelector('[data-fold-shape]').getBoundingClientRect(); return {source:[a.width,a.height], fold:[b.width,b.height], opacity:getComputedStyle(document.querySelector('.symmetry-fold-overlay')).opacity}; }""")
    assert open_overlay["opacity"] == "0", "the fold sheet should remain hidden until the learner folds it"
    assert all(abs(a-b) < 0.5 for a,b in zip(open_overlay["source"], open_overlay["fold"])), f"the fold overlay must use the selected shape's transform: {open_overlay}"
    fold = page.get_by_role("button", name="تا زدن کاغذ", exact=True)
    fold.click()
    assert overlay.get_attribute("data-fold-state") == "folded"
    assert "scaleX(-1)" in overlay.get_attribute("style")
    assert page.locator('[data-shape-copy="mirror"]').count() == 0
    assert page.locator('[data-shape-copy="source"]').get_attribute("clip-path") == "url(#symmetry-mirror-half)", "the folded half should disappear from its original side"
    page.wait_for_function("getComputedStyle(document.querySelector('.symmetry-fold-overlay')).opacity === '1'", timeout=1000)
    folded_overlay = page.evaluate("""() => { const a=document.querySelector('[data-shape-copy="source"] .symmetry-shape path').getBoundingClientRect(), b=document.querySelector('[data-fold-shape]').getBoundingClientRect(); return {source:[a.width,a.height], fold:[b.width,b.height], opacity:getComputedStyle(document.querySelector('.symmetry-fold-overlay')).opacity}; }""")
    assert folded_overlay["opacity"] == "1"
    assert all(a <= b + 0.5 for a,b in zip(folded_overlay["fold"], folded_overlay["source"])), f"vertical folding should clip and flip the selected half without enlarging it: {folded_overlay}"
    page.wait_for_timeout(700)
    page.get_by_role("button", name="بازکردن کاغذ", exact=True).click()
    assert overlay.get_attribute("data-fold-state") == "open"
    assert page.locator('[data-shape-copy="source"]').get_attribute("clip-path") is None, "opening the sheet should restore the whole original shape"
    axis.select_option("horizontal")
    page.get_by_role("button", name="تا زدن کاغذ", exact=True).click()
    assert "scaleY(-1)" in overlay.get_attribute("style")
    page.wait_for_function("getComputedStyle(document.querySelector('.symmetry-fold-overlay')).opacity === '1'", timeout=1000)
    horizontal_overlay = page.evaluate("""() => { const a=document.querySelector('[data-shape-copy="source"] .symmetry-shape path').getBoundingClientRect(), b=document.querySelector('[data-fold-shape]').getBoundingClientRect(); return {source:[a.width,a.height], fold:[b.width,b.height]}; }""")
    assert all(a <= b + 0.5 for a,b in zip(horizontal_overlay["fold"], horizontal_overlay["source"])), f"horizontal folding should clip and flip the selected half without enlarging it: {horizontal_overlay}"
    page.get_by_role("button", name="بازکردن کاغذ", exact=True).click()
    assert overlay.get_attribute("data-fold-state") == "open"

    # Match the exact reflection-axis counts, including the circle's infinite axes.
    open_section(page, "تقارن محوری", "محورهای شکل")
    cases = [("مربع", 4), ("مستطیل", 2), ("مثلث متساوی‌الاضلاع", 3), ("متوازی‌الأضلاع", 0)]
    for name, count in cases:
        choose_shape(page, name)
        page.get_by_role("button", name="رسم / نمایش همهٔ محورهای شکل", exact=True).click()
        drawn_lines = page.locator(".symmetry-known-axes line")
        assert drawn_lines.count() == count, (name, drawn_lines.count(), count)
        page.get_by_role("button", name="پنهان‌کردن محورهای رسم‌شده", exact=True).click()
        for _ in range(count):
            page.get_by_role("button", name="افزایش تعداد محور", exact=True).click()
        page.get_by_role("button", name="بررسی شمارش", exact=True).click()
        assert "آفرین!" in page.locator(".symmetry-feedback").inner_text(), (name, page.locator(".symmetry-feedback").inner_text())
    choose_shape(page, "دایره")
    page.get_by_role("button", name="رسم / نمایش همهٔ محورهای شکل", exact=True).click()
    assert page.locator(".symmetry-known-axes line").count() == 1
    page.get_by_label("چرخش محور دایره").fill("45")
    page.get_by_role("button", name="پنهان‌کردن محورهای رسم‌شده", exact=True).click()
    page.get_by_role("button", name="انتخاب بی‌شمار محور", exact=True).click()
    page.get_by_role("button", name="بررسی شمارش", exact=True).click()
    assert "بی‌شمار محور تقارن" in page.locator(".symmetry-feedback").inner_text()
    choose_shape(page, "متوازی‌الأضلاع")
    page.get_by_role("button", name="رسم / نمایش همهٔ محورهای شکل", exact=True).click()
    assert page.locator(".symmetry-known-axes line").count() == 0
    page.get_by_role("button", name="پنهان‌کردن محورهای رسم‌شده", exact=True).click()
    requested_shapes = [
        ("مثلث قائم‌الزاویه", 0), ("مثلث قائم‌الزاویهٔ متساوی‌الساقین", 1), ("نیم‌دایره", 1),
        ("فلش", 1), ("+", 4), ("T", 1), ("L", 0), ("ستارهٔ چهارپر", 4),
        ("ستارهٔ شش‌پر", 6), ("ستارهٔ هشت‌پر", 8), ("ذوزنقه با یک جفت ضلع موازی", 0),
    ]
    for name, count in requested_shapes:
        choose_shape(page, name)
        page.get_by_role("button", name="رسم / نمایش همهٔ محورهای شکل", exact=True).click()
        assert page.locator(".symmetry-known-axes line").count() == count, (name, count)
        page.get_by_role("button", name="پنهان‌کردن محورهای رسم‌شده", exact=True).click()

    # Check actual 180-degree overlay and distinguish shapes without central symmetry.
    choose_grade(page, 6)
    open_section(page, "تقارن مرکزی")
    angle = page.get_by_label("زاویه دوران")
    center_x, center_y = page.get_by_label("مرکز افقی"), page.get_by_label("مرکز عمودی")
    page.evaluate("""() => localStorage.setItem('sama-symmetry-lab-v1', JSON.stringify({grade:6,section:'center',shape:5,shapeOffset:{x:0,y:0},shapeScale:.3,shapePlacementVersion:4,rotation:0,center:{x:50,y:50},showMirror:true}))""")
    page.reload(wait_until="networkidle")
    page.wait_for_selector(".symmetry-workbench")
    page.wait_for_function("JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).centerLayoutVersion === 1 && JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).shapeOffset.x === -24")
    central_layout = page.evaluate("""() => {
      const svg=document.querySelector('svg.symmetry-board'), source=svg.querySelector('.symmetry-shape > path'), image=svg.querySelector('[data-center-mirror]'), marker=svg.querySelector('[data-center-handle]');
      const center={x:Number(marker.getAttribute('cx')),y:Number(marker.getAttribute('cy'))};
      const midpoint=(element)=>{const box=element.getBoundingClientRect();return new DOMPoint((box.left+box.right)/2,(box.top+box.bottom)/2).matrixTransform(svg.getScreenCTM().inverse())};
      const a=midpoint(source), b=midpoint(image);
      return {source:{x:a.x,y:a.y},image:{x:b.x,y:b.y},center,stored:JSON.parse(localStorage.getItem('sama-symmetry-lab-v1'))};
    }""")
    assert central_layout["source"]["x"] < central_layout["center"]["x"] and central_layout["source"]["y"] < central_layout["center"]["y"], central_layout
    assert central_layout["image"]["x"] > central_layout["center"]["x"] and central_layout["image"]["y"] > central_layout["center"]["y"], central_layout
    assert abs((central_layout["source"]["x"]+central_layout["image"]["x"])/2-central_layout["center"]["x"]) < .1, central_layout
    assert abs((central_layout["source"]["y"]+central_layout["image"]["y"])/2-central_layout["center"]["y"]) < .1, central_layout
    assert central_layout["stored"]["shapeScale"] == .45 and central_layout["stored"]["rotation"] == 180, central_layout["stored"]
    assert angle.input_value() == "180", "central symmetry should open at a half-turn"
    page.get_by_role("button", name="شروع دوبارهٔ فعالیت").click()
    page.wait_for_function("JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).shapeOffset.x === -24 && JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).rotation === 180")
    restarted_layout = page.evaluate("""() => {const svg=document.querySelector('svg.symmetry-board'),a=svg.querySelector('.symmetry-shape > path').getBoundingClientRect(),b=svg.querySelector('[data-center-mirror]').getBoundingClientRect(),board=svg.getBoundingClientRect(),center=svg.querySelector('[data-center-handle]');return {source:{right:(a.right-board.left)/board.width*100,bottom:(a.bottom-board.top)/board.height*100},image:{left:(b.left-board.left)/board.width*100,top:(b.top-board.top)/board.height*100},center:{x:Number(center.getAttribute('cx')),y:Number(center.getAttribute('cy'))}}}""")
    assert restarted_layout["source"]["right"] < restarted_layout["center"]["x"] and restarted_layout["source"]["bottom"] < restarted_layout["center"]["y"], restarted_layout
    assert restarted_layout["image"]["left"] > restarted_layout["center"]["x"] and restarted_layout["image"]["top"] > restarted_layout["center"]["y"], restarted_layout
    choose_shape(page, "مربع")
    assert angle.input_value() == "180", "changing the selected shape should keep the half-turn"
    page.get_by_role("button", name="نمایش انیمیشنی تقارن مرکزی").click()
    page.wait_for_function("document.querySelector('[data-center-mirror]')?.getAttribute('data-center-angle') === '0'", timeout=1000)
    page.wait_for_function("document.querySelector('[data-center-mirror]')?.getAttribute('data-center-angle') === '180'", timeout=2000)
    assert page.evaluate("getComputedStyle(document.querySelector('[data-center-mirror]')).transitionDuration") == "0.85s"
    for name in ["مربع", "دایره", "مستطیل", "متوازی‌الأضلاع"]:
        choose_shape(page, name)
        angle.fill("180")
        page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
        assert "دوران ۱۸۰ درجه" in page.locator(".symmetry-feedback").inner_text()
    choose_shape(page, "مثلث متساوی‌الاضلاع")
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    assert "مرکز تقارن ندارد" in page.locator(".symmetry-feedback").inner_text()
    choose_shape(page, "مربع")
    center_x.fill("60")
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    assert "درست است" in page.locator(".symmetry-feedback").inner_text()
    center_x.fill("50")
    center_y.fill("50")
    angle.fill("180")
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    assert "دوران ۱۸۰ درجه" in page.locator(".symmetry-feedback").inner_text()

    assert not errors, errors
    browser.close()
print("PASS vertical/horizontal fold reflection, square/circle/triangle/rectangle/parallelogram axis counts and central-symmetry validation.")
