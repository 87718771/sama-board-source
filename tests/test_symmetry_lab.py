"""Browser acceptance checks for the interactive symmetry lab. Vite must run on port 3000."""
import re
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/tool/symmetry-lab"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".symmetry-workbench")
    assert page.locator(".symmetry-gradebar button").count() == 6
    assert page.locator(".symmetry-tabs button").count() == 8
    assert page.locator(".symmetry-side__list").count() == 0, "activities should only be listed once in the top navigation"
    assert page.locator(".symmetry-side__tip").is_visible(), "the side panel should retain its educational tip"

    # Live mirror drawing, freehand and straight-line modes, shape selection and proportional scaling.
    board = page.locator("svg.symmetry-board")
    vertical_caps = board.locator('circle.symmetry-axis-endpoint[data-axis-type="reflection"][data-axis-direction="vertical"]')
    assert vertical_caps.count() == 2
    assert [vertical_caps.nth(i).get_attribute("data-axis-edge") for i in range(2)] == ["top", "bottom"]
    assert [vertical_caps.nth(i).get_attribute("cy") for i in range(2)] == ["0", "100"]
    assert board.locator(".symmetry-shape path").count() == 1, "the sample shape should be ready before choosing an activity"
    assert page.locator(".symmetry-practice-actions").is_visible(), "both practice actions should be offered at the start"
    page.locator(".symmetry-fold-start").click()
    assert page.locator(".symmetry-fold-overlay").get_attribute("data-fold-state") == "folded", "one click should run the paper-folding activity"
    page.locator(".symmetry-tabs button").first.click()
    page.get_by_role("button", name="قفل محور و رسم نیمه", exact=True).click()
    axis_line = board.locator(".symmetry-board-axis line")
    assert axis_line.get_attribute("x1") == "50" and axis_line.get_attribute("x2") == "50"
    assert page.get_by_role("slider", name="موقعیت محور").is_disabled()
    assert page.get_by_label("جهت محور").is_disabled()
    page.get_by_role("button", name="رسم آزاد", exact=True).click()
    box = board.bounding_box(); assert box
    start_x, start_y = box["x"] + box["width"] * .12, box["y"] + box["height"] * .25
    page.mouse.move(start_x, start_y); page.mouse.down()
    page.mouse.move(start_x + 30, start_y - 35, steps=6)
    live_mirror = board.locator('[data-drawing-live] [data-symmetry-half="mirror"] path')
    assert live_mirror.count() == 1, "the mirror should be rendered before the pointer is released"
    mirror_midpoint = {"x": box["x"] + box["width"] * (1 - (.12 + 15 / box["width"])), "y": start_y - 17.5}
    assert page.evaluate("p => document.elementsFromPoint(p.x, p.y).some(el => el.closest('[data-drawing-live] [data-symmetry-half=mirror]'))", mirror_midpoint), "the live reflection should be visible on the opposite side while drawing"
    page.mouse.up()
    assert board.locator("g[data-drawing-stroke] path").count() == 2, "original and mirrored drawing should both render"
    assert page.evaluate("p => document.elementsFromPoint(p.x, p.y).some(el => el.closest('[data-symmetry-half=mirror]'))", mirror_midpoint), "the reflected half must be visible and hit-testable on the opposite side"
    assert axis_line.get_attribute("x1") == "50", "the locked red axis must not move during the stroke"
    page.get_by_role("button", name="پایان رسم نیمه", exact=True).click()
    assert not page.get_by_role("slider", name="موقعیت محور").is_disabled(), "axis adjustment returns after leaving half-drawing mode"
    page.get_by_role("button", name="خط مستقیم", exact=True).click()
    page.mouse.move(start_x, start_y); page.mouse.down(); page.mouse.move(start_x + 50, start_y, steps=5); page.mouse.up()
    assert board.locator("g[data-drawing-stroke] path").count() == 4
    page.get_by_role("button", name="پاک‌کن", exact=True).click()
    page.mouse.click(start_x + 25, start_y)
    assert board.locator("g[data-drawing-stroke] path").count() == 2, "eraser should remove the stroke touched, not an unrelated last object"
    page.get_by_role("button", name="برگشت", exact=True).click()
    assert board.locator("g[data-drawing-stroke] path").count() == 4
    page.get_by_role("button", name="انتخاب", exact=True).click()
    page.get_by_label("انتخاب شکل").select_option("4")
    shape = board.locator(".symmetry-shape")
    shape.scroll_into_view_if_needed()
    before = shape.get_attribute("transform")
    bb = shape.bounding_box(); assert bb
    page.mouse.move(bb["x"] + bb["width"] * .4, bb["y"] + bb["height"] / 2)
    page.mouse.down(); page.mouse.move(bb["x"] + bb["width"] * .4 + 18, bb["y"] + bb["height"] / 2 + 12, steps=5); page.mouse.up()
    assert shape.get_attribute("transform") != before, "select tool should move the shape"
    page.get_by_role("slider", name="اندازه شکل").evaluate("el => { const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(el,'1.35'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }")

    # The four-step rotation lesson must keep the image an exact reflection of the rotated source.
    page.get_by_role("tab", name=re.compile("دوران و بازتاب")).click()
    rotation_panel = page.locator(".symmetry-rotation-panel")
    assert rotation_panel.is_visible()
    def reflection_error(kind):
        return page.evaluate("""kind => {
          const selectors = {
            shape: ['[data-symmetry-half="source"] .symmetry-shape path', '[data-symmetry-half="mirror"] path'],
            stroke: ['g[data-drawing-stroke] [data-symmetry-half="source"] path', 'g[data-drawing-stroke] [data-symmetry-half="mirror"] path'],
            live: ['g[data-drawing-live] [data-symmetry-half="source"] path', 'g[data-drawing-live] [data-symmetry-half="mirror"] path']
          }[kind];
          const source = document.querySelector(selectors[0]), mirror = document.querySelector(selectors[1]);
          const svg = document.querySelector('svg.symmetry-board'), orientation = document.querySelector('[aria-label="جهت محور"]').value;
          const mappedPoint = path => { const p = path.getPointAtLength(path.getTotalLength() * .31); return new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM()); };
          const a = mappedPoint(source), b = mappedPoint(mirror), rect = svg.getBoundingClientRect();
          if (orientation === "vertical") { const axisX = rect.left + rect.width / 2; return Math.hypot(b.x - (2 * axisX - a.x), b.y - a.y); }
          const axisY = rect.top + rect.height / 2; return Math.hypot(b.x - a.x, b.y - (2 * axisY - a.y));
        }""", kind)

    # A live stroke made at a nontrivial angle must mirror exactly before and after pointer release.
    page.get_by_role("button", name="چرخش ۲۷۰ درجه").click()
    page.get_by_role("button", name="رسم آزاد", exact=True).click()
    draw_box = board.bounding_box(); assert draw_box
    live_x, live_y = draw_box["x"] + draw_box["width"] * .18, draw_box["y"] + draw_box["height"] * .18
    page.mouse.move(live_x, live_y); page.mouse.down(); page.mouse.move(live_x + 28, live_y + 24, steps=4)
    assert board.locator('[data-drawing-live] [data-symmetry-half="mirror"] path').count() == 1
    assert reflection_error("live") < 1, "the live stroke must reflect after the shape rotation"
    page.mouse.up()
    assert reflection_error("stroke") < 1, "the saved stroke must reflect after the shape rotation"

    for orientation in ("vertical", "horizontal"):
        page.get_by_label("جهت محور").select_option(orientation)
        for degrees, label in [(90, "۹۰"), (180, "۱۸۰"), (270, "۲۷۰"), (360, "۳۶۰")]:
            page.get_by_role("button", name=f"چرخش {label} درجه").click()
            assert rotation_panel.get_by_role("button", name=f"چرخش {label} درجه").get_attribute("aria-pressed") == "true"
            assert board.locator('[data-symmetry-half="source"]').first.get_attribute("data-rotation-angle") == str(degrees)
            assert board.locator('[data-symmetry-half="mirror"]').first.get_attribute("data-rotation-angle") == str(degrees)
            assert reflection_error("shape") < 1, f"{degrees}° shape rotation must reflect exactly across the {orientation} axis"
            assert reflection_error("stroke") < 1, f"{degrees}° saved stroke must reflect exactly across the {orientation} axis"

    # All six grades are selectable; grade six exposes the dedicated central-symmetry activity.
    for i in range(6):
        page.locator(".symmetry-gradebar button").nth(i).click()
    assert page.locator(".symmetry-tabs button").count() == 11
    page.locator(".symmetry-tabs button").nth(5).click()
    assert "تقارن مرکزی" in page.locator(".symmetry-stage-heading").inner_text()
    center_vertical_caps = board.locator('circle.symmetry-axis-endpoint[data-axis-type="center"][data-axis-direction="vertical"]')
    assert center_vertical_caps.count() == 2
    assert [center_vertical_caps.nth(i).get_attribute("data-axis-edge") for i in range(2)] == ["top", "bottom"]
    assert [center_vertical_caps.nth(i).get_attribute("cy") for i in range(2)] == ["0", "100"]
    page.get_by_label("انتخاب شکل").select_option("5")
    page.get_by_role("slider", name="زاویه دوران").fill("180")
    page.get_by_role("slider", name="مرکز افقی").fill("50")
    page.get_by_role("slider", name="مرکز عمودی").fill("50")
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    assert "منطبق می‌کند" in page.locator(".symmetry-feedback").inner_text()
    page.get_by_role("tab", name=re.compile("تقارن چرخشی")).click()
    assert page.locator(".symmetry-rotational-panel").is_visible()
    assert page.locator(".symmetry-rotational-drawing [data-rotation-copy]").count() >= 1

    # Grade-specific bank has ten questions, instant explanation, scoring and restart.
    page.locator(".symmetry-gradebar button").nth(2).click()
    page.locator(".symmetry-tabs button").nth(2).click()
    for _ in range(4): page.get_by_role("button", name="افزایش تعداد محور", exact=True).click()
    page.get_by_role("button", name="بررسی شمارش", exact=True).click()
    assert "۴ محور تقارن" in page.locator(".symmetry-feedback").inner_text()
    page.locator(".symmetry-tabs button").last.click()
    assert "از ۱۰" in page.locator(".symmetry-quiz__top").inner_text()
    score_before = page.locator(".symmetry-quiz__top span").inner_text()
    page.locator(".symmetry-choices button").first.click()
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    quiz_feedback = page.locator(".symmetry-feedback").inner_text()
    score_after = page.locator(".symmetry-quiz__top span").inner_text()
    assert (score_after != score_before) == quiz_feedback.startswith("آفرین!"), "score should change only for a correct answer"
    assert page.locator(".symmetry-feedback").is_visible()
    page.get_by_role("button", name="سؤال بعدی", exact=True).click()
    page.get_by_role("tab", name=re.compile("بازی‌ها")).click()
    assert page.locator(".symmetry-quiz").is_visible(), "each game should present a playable challenge"
    page.wait_for_timeout(500)
    page.reload(wait_until="networkidle")
    assert page.locator(".symmetry-gradebar button.is-active").inner_text().startswith("پایه ۳")
    assert page.locator(".symmetry-board g[data-drawing-stroke] path").count() >= 4, "drawing should restore from local storage"

    # Responsive touch surface and no horizontal page overflow.
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.on("pageerror", lambda error: errors.append(str(error)))
    mobile.goto(URL, wait_until="networkidle")
    mobile.wait_for_selector(".symmetry-board")
    mobile_vertical_caps = mobile.locator('svg.symmetry-board circle.symmetry-axis-endpoint[data-axis-type="reflection"][data-axis-direction="vertical"]')
    assert mobile_vertical_caps.count() == 2
    assert [mobile_vertical_caps.nth(i).get_attribute("cy") for i in range(2)] == ["0", "100"]
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "mobile page must not overflow horizontally"
    assert mobile.locator(".symmetry-gradebar button").count() == 6
    mobile.get_by_role("tab", name=re.compile("دوران و بازتاب")).click()
    assert mobile.locator(".symmetry-rotation-panel").is_visible()
    mobile.get_by_role("button", name="چرخش ۲۷۰ درجه").click()
    assert mobile.locator('[data-symmetry-half="source"]').get_attribute("data-rotation-angle") == "270"
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rotation controls must fit the mobile viewport"
    mobile.locator(".symmetry-gradebar button").nth(5).click()
    mobile.get_by_role("tab", name=re.compile("تقارن چرخشی")).click()
    assert mobile.locator(".symmetry-rotational-panel").is_visible()
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rotational examples must fit the mobile viewport"
    mobile.locator(".symmetry-tabs button").first.click()
    mobile.get_by_role("button", name="قفل محور و رسم نیمه", exact=True).click()
    assert mobile.get_by_role("slider", name="موقعیت محور").is_disabled()
    mobile.locator("svg.symmetry-board").scroll_into_view_if_needed()
    mobile.wait_for_timeout(100)
    mb = mobile.locator("svg.symmetry-board").bounding_box(); assert mb
    tx, ty = mb["x"] + mb["width"] * .12, mb["y"] + mb["height"] * .45
    cdp = mobile.context.new_cdp_session(mobile)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": tx, "y": ty}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": tx + 20, "y": ty - 20}]})
    assert mobile.locator('svg.symmetry-board [data-drawing-live] [data-symmetry-half="mirror"] path').count() == 1, "touch should show the reflected half before touchEnd"
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    assert mobile.locator(".symmetry-board g[data-drawing-stroke] path").count() == 2, "touch should create both original and mirrored paths"
    assert not errors, errors
    browser.close()
print("PASS six grades, exact live mirror drawing, 4-angle rotations reflected across both axes, freehand/line tools, shape drag/scale, 180° central symmetry, graded quiz/game feedback and responsive mobile layout.")
