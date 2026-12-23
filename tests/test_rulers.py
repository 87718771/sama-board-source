"""Browser acceptance checks for the two independent precision rulers."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/samasarv"
CM_LABEL = "خط‌کش سانتی‌متری دقیق (۲۰ سانتی‌متر)"
MM_LABEL = "خط‌کش میلی‌متری دقیق (۲۰۰ میلی‌متر)"


def open_picker(page):
    if not page.locator(".whiteboard-instrument-list").is_visible():
        page.locator(".whiteboard-app-tool--instruments").click()


def add(page, label):
    open_picker(page)
    page.locator(".whiteboard-instrument-list").get_by_role("button", name=label, exact=True).click()


def item(page, kind):
    return page.locator(f'[data-instrument-kind="{kind}"]').last


def drag(page, locator, dx, dy):
    box = locator.bounding_box()
    assert box
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + dx, y + dy, steps=8)
    page.mouse.up()


def percent_position(locator):
    return locator.evaluate("el => [el.style.left, el.style.top]")


def scale(locator):
    return locator.evaluate("el => Number(el.style.transform.match(/scale\\(([^)]+)\\)/)[1])")


def add_controls_visible(tool):
    tool.hover()
    assert tool.locator(".ruler-controls").is_visible()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".whiteboard-canvas")

    add(page, CM_LABEL)
    add(page, MM_LABEL)
    cm, mm = item(page, "rulerCm"), item(page, "rulerMm")
    assert page.locator('[data-instrument-kind="rulerCm"]').count() == 1
    assert page.locator('[data-instrument-kind="rulerMm"]').count() == 1
    assert cm.locator("[data-tick-mm]").count() == 21
    assert cm.locator("[data-cm-label]").count() == 20
    assert mm.locator("[data-tick-mm]").count() == 201
    assert mm.locator('[data-tick-major="true"]').count() == 21
    assert mm.locator('[data-tick-medium="true"]').count() == 20
    assert mm.locator("[data-cm-label]").count() == 20
    assert mm.locator('[data-tick-mm="123"]').count() == 1
    assert float(cm.locator("svg.ruler-visual").get_attribute("width")) >= 1000
    assert float(mm.locator("svg.ruler-visual").get_attribute("width")) >= 1000

    open_picker(page)
    assert page.locator(".whiteboard-instrument-list").get_by_role("button", name="خط‌کش زیبا", exact=True).count() == 0
    page.locator(".whiteboard-instrument-panel__head button").click()

    add_controls_visible(mm)
    # Convert a known SVG-axis coordinate through its real screen transform and hover it.
    point = mm.locator("svg.ruler-visual").evaluate("""svg => {
      const p = svg.createSVGPoint(); p.x = 528; p.y = 70;
      const q = p.matrixTransform(svg.getScreenCTM()); return [q.x, q.y];
    }""")
    page.mouse.move(point[0], point[1])
    assert mm.locator("svg.ruler-visual").get_attribute("data-hover-mm") == "120"
    assert mm.get_by_text("۱۲۰ میلی‌متر", exact=True).count() >= 1

    # Resize preserves all ticks and dimensions proportionally; rotation remains independent.
    before_scale = scale(mm)
    drag(page, mm.get_by_role("button", name="تغییر اندازه خط‌کش میلی‌متری", exact=True), 34, 28)
    page.wait_for_timeout(100)
    assert scale(mm) > before_scale
    assert mm.locator("[data-tick-mm]").count() == 201
    before_rotation = mm.locator(".board-instrument__rotating-visual").get_attribute("style")
    stage = mm.locator(".board-instrument__rotating-visual").bounding_box()
    grip = mm.get_by_role("button", name="چرخش خط‌کش میلی‌متری", exact=True).bounding_box()
    cx, cy = stage["x"] + stage["width"] / 2, stage["y"] + stage["height"] / 2
    hx, hy = grip["x"] + grip["width"] / 2, grip["y"] + grip["height"] / 2
    page.mouse.move(hx, hy); page.mouse.down(); page.mouse.move(cx + 70, cy, steps=10); page.mouse.up()
    page.wait_for_timeout(100)
    assert mm.locator(".board-instrument__rotating-visual").get_attribute("style") != before_rotation

    # Lock truly disables dragging and removes the resize/rotation affordances; unlock restores them.
    add_controls_visible(mm)
    mm.get_by_role("button", name="قفل", exact=True).click()
    assert mm.get_by_role("button", name="آزادکردن", exact=True).is_visible()
    frozen_pos, frozen_scale = percent_position(mm), scale(mm)
    drag(page, mm.locator(".ruler-visual"), 55, 35)
    assert percent_position(mm) == frozen_pos
    assert scale(mm) == frozen_scale
    assert mm.locator(".board-instrument__resize").count() == 0
    mm.get_by_role("button", name="آزادکردن", exact=True).click()
    assert mm.get_by_role("button", name="تغییر اندازه خط‌کش میلی‌متری", exact=True).count() == 1

    # The direction toggle changes the SVG axis, not the logical tick count.
    mm.get_by_role("button", name="عمودی", exact=True).click()
    assert mm.locator("svg.ruler-visual").get_attribute("viewBox") == "0 0 140 900"
    assert mm.locator("[data-tick-mm]").count() == 201
    mm.get_by_role("button", name="افقی", exact=True).click()

    # Calibration accepts the physically observed full length and stores the viewport fingerprint.
    before_calibration = scale(mm)
    page.once("dialog", lambda dialog: dialog.accept("160"))
    mm.get_by_role("button", name="کالیبراسیون فیزیکی", exact=True).click()
    page.wait_for_timeout(100)
    assert "کالیبره" in mm.locator(".ruler-controls__status").inner_text()
    assert abs(scale(mm) - before_calibration * 1.25) < .02
    page.set_viewport_size({"width": 1350, "height": 950})
    page.wait_for_timeout(100)
    assert "نیاز به تکرار" in mm.locator(".ruler-controls__status").inner_text()

    # Hide removes it from the board but not the saved model; picker manager restores it.
    drag(page, mm.locator(".ruler-visual"), 0, 280)
    add_controls_visible(cm)
    cm.get_by_role("button", name="پنهان‌کردن", exact=True).click()
    assert page.locator('[data-instrument-kind="rulerCm"]').count() == 0
    open_picker(page)
    manager = page.locator(".ruler-manager")
    manager.get_by_role("button", name="نمایش خط‌کش سانتی‌متری", exact=True).click()
    cm = item(page, "rulerCm")
    assert cm.locator("[data-tick-mm]").count() == 21

    # Local IndexedDB retains both kinds and state across a page reload.
    page.wait_for_timeout(700)
    saved = page.evaluate("""() => new Promise((resolve, reject) => {
      const request = indexedDB.open('sama-mathboard', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const read = request.result.transaction('boards', 'readonly').objectStore('boards').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      };
    })""")
    saved_cm = next(tool for tool in saved["instruments"] if tool["kind"] == "rulerCm")
    saved_mm = next(tool for tool in saved["instruments"] if tool["kind"] == "rulerMm")
    assert saved_cm["rulerVisible"] is True
    assert saved_mm["rulerOrientation"] == "horizontal"
    assert saved_mm["rulerCalibrationMeasuredMm"] == 160
    page.reload(wait_until="networkidle")
    page.wait_for_function("document.querySelectorAll('[data-instrument-kind=\\\"rulerCm\\\"]').length === 1 && document.querySelectorAll('[data-instrument-kind=\\\"rulerMm\\\"]').length === 1")
    assert item(page, "rulerCm").locator("[data-cm-label]").count() == 20
    assert item(page, "rulerMm").locator("[data-tick-mm]").count() == 201
    assert "نیاز به تکرار" in item(page, "rulerMm").locator(".ruler-controls__status").inner_text()

    # Mobile layout: both ruler SVGs fit the viewport, and touch resize is available.
    mobile_context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile = mobile_context.new_page()
    mobile.goto(URL, wait_until="networkidle")
    add(mobile, CM_LABEL)
    add(mobile, MM_LABEL)
    mobile_cm, mobile_mm = item(mobile, "rulerCm"), item(mobile, "rulerMm")
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rulers must not create horizontal page overflow"
    # Tap the ruler body to reveal its touch controls, then use a real CDP touch gesture.
    body = mobile_mm.locator(".ruler-visual").bounding_box()
    mx, my = body["x"] + body["width"] / 2, body["y"] + body["height"] / 2
    cdp = mobile_context.new_cdp_session(mobile)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": mx, "y": my}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    mobile.wait_for_timeout(100)
    grip = mobile_mm.get_by_role("button", name="تغییر اندازه خط‌کش میلی‌متری", exact=True).bounding_box()
    assert grip
    tx, ty = grip["x"] + grip["width"] / 2, grip["y"] + grip["height"] / 2
    before = scale(mobile_mm)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": tx, "y": ty}]})
    for step in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": tx - step * 3, "y": ty - step * 2}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    mobile.wait_for_timeout(100)
    smaller = scale(mobile_mm)
    assert smaller < before, "mobile touch should shrink the mm ruler"
    grip = mobile_mm.get_by_role("button", name="تغییر اندازه خط‌کش میلی‌متری", exact=True).bounding_box()
    assert grip
    tx, ty = grip["x"] + grip["width"] / 2, grip["y"] + grip["height"] / 2
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": tx, "y": ty}]})
    for step in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": tx + step * 3, "y": ty + step * 2}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    mobile.wait_for_timeout(100)
    assert scale(mobile_mm) > smaller, "mobile touch should enlarge the mm ruler up to the viewport limit"
    assert mobile_cm.locator("[data-tick-mm]").count() == 21
    assert not errors, errors
    browser.close()

print("PASS independent cm/mm rulers, exact marks, hover measurement, resize/rotate/lock/orientation/hide/show, calibration invalidation, IndexedDB restore and mobile touch.")
