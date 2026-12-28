"""Browser acceptance checks for the interactive symmetry lab. Vite must run on port 3000."""
import math
import re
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
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".symmetry-workbench")
    assert page.locator(".symmetry-gradebar select option").count() == 6
    assert page.locator(".symmetry-tabs button").count() == 3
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
    mirror_toggle = page.locator(".symmetry-mirror-toggle")
    if mirror_toggle.get_attribute("aria-pressed") != "true":
        mirror_toggle.click()
    assert board.locator('[data-shape-copy="mirror"]').count() == 1, "the discovery activity should retain its optional mirror"
    page.locator(".symmetry-fold-start").click()
    assert page.locator(".symmetry-fold-overlay").get_attribute("data-fold-state") == "folded", "one click should run the paper-folding activity"
    assert board.locator('[data-shape-copy="source"]').count() == 1
    assert board.locator('[data-shape-copy="mirror"]').count() == 0, "folding should not retain the discovery mirror as another shape"
    assert board.locator('[data-shape-copy="source"]').get_attribute("clip-path") == "url(#symmetry-mirror-half)", "the moved half must leave its original position"
    assert board.locator("[data-fold-shape]").count() == 1, "the animated sheet should be one transformed layer, not a third shape"
    fold_sizes = page.evaluate("""() => { const a=document.querySelector('[data-shape-copy="source"] .symmetry-shape path').getBoundingClientRect(), b=document.querySelector('[data-fold-shape]').getBoundingClientRect(); return [a.width,a.height,b.width,b.height]; }""")
    assert abs(fold_sizes[0]-fold_sizes[2]) < 0.5 and abs(fold_sizes[1]-fold_sizes[3]) < 0.5, f"the folded layer must match the original scale: {fold_sizes}"
    open_section(page, "تقارن محوری", "کشف تقارن")
    assert board.locator('[data-shape-copy="mirror"]').count() == 1, "returning to discovery should restore its selected mirror setting"
    assert board.locator('[data-shape-copy="source"]').get_attribute("clip-path") is None, "returning to discovery should restore the complete base shape"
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
    page.get_by_role("button", name="انتخاب و جابه‌جایی", exact=True).click()
    choose_shape(page, "بادبادک")
    shape = board.locator(".symmetry-shape")
    shape.scroll_into_view_if_needed()
    before = shape.get_attribute("transform")
    bb = shape.bounding_box(); assert bb
    page.mouse.move(bb["x"] + bb["width"] * .4, bb["y"] + bb["height"] / 2)
    page.mouse.down(); page.mouse.move(bb["x"] + bb["width"] * .4 + 18, bb["y"] + bb["height"] / 2 + 12, steps=5); page.mouse.up()
    assert shape.get_attribute("transform") != before, "select tool should move the shape"
    page.get_by_role("slider", name="اندازه شکل").evaluate("el => { const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(el,'1.35'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }")

    # Rotation is a separate, teachable sequence around a fixed center.
    open_section(page, "دوران", "دوران مرحله‌ای")
    rotation_panel = page.locator(".symmetry-rotation-panel")
    assert rotation_panel.is_visible()
    gallery = page.locator(".symmetry-example-gallery")
    assert gallery.is_visible() and gallery.locator("figure").count() == 6, "the six supplied examples should appear in the rotation lesson"
    gallery.scroll_into_view_if_needed()
    page.wait_for_function("Array.from(document.querySelectorAll('.symmetry-example-gallery img')).every(image => image.complete && image.naturalWidth > 0)")
    assert gallery.locator("a[target='_blank']").count() == 6, "each reference image should open at full size"
    board.scroll_into_view_if_needed()
    demo = board.locator(".symmetry-rotation-demo")
    assert rotation_panel.locator(".symmetry-rotation-milestones button").count() == 7
    assert demo.get_attribute("data-rotation-angle") == "0"
    assert board.locator("[data-rotation-origin]").count() == 0, "the old starting position must stay hidden by default"
    assert board.locator("[data-rotation-trail]").count() == 0, "angle ghosts must stay hidden by default"
    page.get_by_label("زاویه دوران").fill("73")
    assert demo.get_attribute("data-rotation-angle") == "73"
    assert board.locator("[data-rotation-origin], [data-rotation-trail]").count() == 0, "direct angle changes must not leave the previous image visible"
    assert page.evaluate("getComputedStyle(document.querySelector('[data-rotation-active]')).transitionDuration") == "0s", "manual angle changes should not animate through stale positions"
    page.get_by_label("زاویه دوران").fill("0")
    assert board.locator("[data-rotation-center]").count() == 1
    point_trace = board.locator("[data-point-a-trace]")
    assert point_trace.count() == 1 and point_trace.get_attribute("data-rotation-radius")
    assert board.locator(".symmetry-point-a-orbit").count() == 1 and board.locator(".symmetry-point-a-radius").count() == 1
    assert not page.get_by_label("جهت محور").is_visible(), "the rotation lesson should not show reflection-axis controls"
    assert page.get_by_label("سرعت پخش دوران").input_value() == "normal"
    page.get_by_label("سرعت پخش دوران").select_option("fast")
    assert page.get_by_label("سرعت پخش دوران").input_value() == "fast"
    page.get_by_role("checkbox", name="چرخش مستقل شکل و قرینه").check()
    assert board.locator("[data-independent-mirror]").get_attribute("data-mirror-rotation") == "0"
    page.get_by_label("زاویه دوران قرینه").fill("120")
    assert board.locator("[data-independent-mirror]").get_attribute("data-mirror-rotation") == "120"
    page.get_by_role("checkbox", name="چرخش مستقل شکل و قرینه").uncheck()
    page.get_by_label("سرعت پخش دوران").select_option("normal")

    # Optional snapping catches principal angles while unchecked dragging remains fully free.
    choose_shape(page, "مستطیل")
    assert page.get_by_role("checkbox", name="جذب به زاویه‌های اصلی").is_checked()
    rectangle_box = board.locator("[data-rotation-active] path").bounding_box(); assert rectangle_box
    assert rectangle_box["width"] > rectangle_box["height"], "the sample rectangle should begin horizontal"
    handle = board.locator("[data-rotation-handle]")
    handle.scroll_into_view_if_needed()
    handle_box = handle.bounding_box(); board_box = board.bounding_box(); assert handle_box and board_box
    page.mouse.move(handle_box["x"] + handle_box["width"] / 2, handle_box["y"] + handle_box["height"] / 2)
    page.mouse.down(); page.mouse.move(board_box["x"] + board_box["width"] * .89, board_box["y"] + board_box["height"] / 2, steps=18); page.mouse.up()
    assert float(demo.get_attribute("data-rotation-angle")) == 90, f"snap should catch the nearby 90° stop; actual={demo.get_attribute('data-rotation-angle')}"
    page.wait_for_timeout(760)
    rectangle_box = board.locator("[data-rotation-active] path").bounding_box(); assert rectangle_box
    assert rectangle_box["height"] > rectangle_box["width"], "a 90° drag should turn the rectangle vertical"
    handle.focus(); page.keyboard.press("ArrowRight")
    assert round(float(demo.get_attribute("data-rotation-angle"))) == 95, "the focused handle should support keyboard angle changes"
    page.get_by_role("checkbox", name="جذب به زاویه‌های اصلی").uncheck()
    choose_shape(page, "متوازی‌الأضلاع")
    handle.scroll_into_view_if_needed()
    handle_box = handle.bounding_box(); board_box = board.bounding_box(); assert handle_box and board_box
    page.mouse.move(handle_box["x"] + handle_box["width"] / 2, handle_box["y"] + handle_box["height"] / 2)
    page.mouse.down(); page.mouse.move(board_box["x"] + board_box["width"] * (.5 + .39 * 2 ** -.5), board_box["y"] + board_box["height"] * (.5 - .39 * 2 ** -.5), steps=12); page.mouse.up()
    assert 43 <= float(demo.get_attribute("data-rotation-angle")) <= 47, "the parallelogram should rotate freely to an intermediate angle"
    free_angle = float(demo.get_attribute("data-rotation-angle"))
    assert 40 < free_angle < 50, "turning snapping off must preserve arbitrary pointer angles"
    page.get_by_role("checkbox", name="جذب به زاویه‌های اصلی").check()
    handle.scroll_into_view_if_needed()
    handle_box = handle.bounding_box(); board_box = board.bounding_box(); assert handle_box and board_box
    page.mouse.move(handle_box["x"] + handle_box["width"] / 2, handle_box["y"] + handle_box["height"] / 2)
    page.mouse.down(); page.mouse.move(board_box["x"] + board_box["width"] * (.5 + .39 * math.sin(math.radians(86))), board_box["y"] + board_box["height"] * (.5 - .39 * math.cos(math.radians(86))), steps=12); page.mouse.up()
    assert float(demo.get_attribute("data-rotation-angle")) == 90, "re-enabling snapping should catch a nearby principal angle"
    rotation_panel.get_by_role("button", name="چرخش ۰ درجه").click()

    for degrees, label in [(0, "۰"), (45, "۴۵"), (90, "۹۰"), (120, "۱۲۰"), (180, "۱۸۰"), (270, "۲۷۰"), (360, "۳۶۰")]:
        rotation_panel.get_by_role("button", name=f"چرخش {label} درجه").click()
        assert demo.get_attribute("data-rotation-angle") == str(degrees)
        assert rotation_panel.get_by_role("button", name=f"چرخش {label} درجه").get_attribute("aria-pressed") == "true"
        assert rotation_panel.get_by_role("progressbar").get_attribute("aria-valuenow") == str(degrees)
        actual_radius = page.evaluate("""() => { const trace=document.querySelector('[data-point-a-trace]'), center=document.querySelector('[data-rotation-center]'); return Math.hypot(Number(trace.dataset.currentPointX)-Number(center.getAttribute('cx')), Number(trace.dataset.currentPointY)-Number(center.getAttribute('cy'))); }""")
        expected_radius = float(point_trace.get_attribute("data-rotation-radius"))
        assert abs(actual_radius - expected_radius) < .02, f"distance from A to the rotation center changed at {degrees}°"
        board_box, shape_box = board.bounding_box(), board.locator(".symmetry-rotation-active").bounding_box()
        assert board_box and shape_box and shape_box["x"] >= board_box["x"] - 1 and shape_box["y"] >= board_box["y"] - 1 and shape_box["x"] + shape_box["width"] <= board_box["x"] + board_box["width"] + 1 and shape_box["y"] + shape_box["height"] <= board_box["y"] + board_box["height"] + 1, f"rotated shape escaped the board at {degrees}°: {shape_box}, {board_box}"
    assert board.locator("[data-rotation-trail]").count() == 0, "manual angle selection should never accumulate old images"
    page.get_by_role("checkbox", name="نمایش رد مسیر دوران").check()
    assert board.locator("[data-rotation-trail]").count() == 5, "the optional trail remains available when explicitly enabled"
    page.get_by_role("checkbox", name="نمایش رد مسیر دوران").uncheck()
    assert board.locator("[data-rotation-trail]").count() == 0
    page.get_by_role("checkbox", name="نمایش شکل آغازین").check()
    assert board.locator("[data-rotation-origin]").count() == 1
    page.get_by_role("checkbox", name="نمایش شکل آغازین").uncheck()
    assert board.locator("[data-rotation-origin]").count() == 0

    page.get_by_role("button", name=re.compile("پادساعت‌گرد")).click()
    rotation_panel.get_by_role("button", name="چرخش ۹۰ درجه").click()
    assert demo.get_attribute("data-rotation-direction") == "counterclockwise"
    assert demo.get_attribute("data-applied-angle") == "-90"
    page.get_by_role("checkbox", name="نمایش رد مسیر دوران").uncheck()
    assert board.locator("[data-rotation-trail]").count() == 0

    rotation_panel.get_by_role("button", name="چرخش ۰ درجه").click()
    page.get_by_role("button", name="پخش دوران").click()
    assert demo.get_attribute("data-rotation-angle") == "0", "playback must wait for a checked correct prediction"
    assert "پیش‌بینی" in page.locator(".symmetry-feedback").inner_text()
    page.get_by_role("radio", name="کم می‌شود").click()
    page.get_by_role("button", name="بررسی پیش‌بینی").click()
    assert page.locator(".symmetry-rotation-prediction").get_attribute("data-answered") != "true", "a wrong prediction must not unlock playback"
    page.get_by_role("button", name="پخش دوران").click()
    assert demo.get_attribute("data-rotation-angle") == "0"
    page.get_by_role("radio", name="ثابت می‌ماند").click()
    page.get_by_role("button", name="بررسی پیش‌بینی").click()
    assert page.locator(".symmetry-rotation-prediction").get_attribute("data-answered") == "true"
    assert page.locator(".symmetry-feedback").inner_text().startswith("آفرین!")
    page.get_by_role("button", name="پخش دوران").click()
    page.wait_for_function("document.querySelector('.symmetry-rotation-demo')?.getAttribute('data-rotation-angle') === '360'", timeout=7000)
    page.wait_for_function("document.querySelector('[aria-label=\"پخش دوران\"]')?.getAttribute('aria-pressed') === 'false'", timeout=2000)

    # All six grades are selectable; grade six exposes the dedicated central-symmetry activity.
    for grade in range(1, 7):
        choose_grade(page, grade)
    assert page.locator(".symmetry-tabs button").count() == 5
    assert page.get_by_label("زاویه دوران").input_value() == "180", "central symmetry must reset to a half-turn after earlier rotations"
    open_section(page, "تقارن مرکزی")
    assert "تقارن مرکزی" in page.locator(".symmetry-stage-heading").inner_text()
    assert page.locator(".symmetry-example-gallery figure").count() == 6, "the same examples should be available in the central-symmetry lesson"
    center_vertical_caps = board.locator('circle.symmetry-axis-endpoint[data-axis-type="center"][data-axis-direction="vertical"]')
    assert center_vertical_caps.count() == 2
    assert [center_vertical_caps.nth(i).get_attribute("data-axis-edge") for i in range(2)] == ["top", "bottom"]
    assert [center_vertical_caps.nth(i).get_attribute("cy") for i in range(2)] == ["0", "100"]
    choose_shape(page, "مربع")
    assert page.get_by_label("زاویه دوران").input_value() == "180", "choosing another shape must preserve the central-symmetry starting angle"
    page.get_by_role("slider", name="زاویه دوران").fill("180")
    page.get_by_role("slider", name="مرکز افقی").fill("50")
    page.get_by_role("slider", name="مرکز عمودی").fill("50")
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    assert "درست است" in page.locator(".symmetry-feedback").inner_text()
    open_section(page, "تقارن چرخشی")
    assert page.locator(".symmetry-rotational-panel").is_visible()
    assert page.locator(".symmetry-tabs button").filter(has_text="تقارن چرخشی").count() == 1, "rotational symmetry should be directly accessible as a unique grade-six tab"
    assert page.locator(".symmetry-example-gallery figure").count() == 6, "examples should also be available in rotational symmetry"
    assert page.locator(".symmetry-rotational-drawing [data-rotation-copy]").count() >= 1

    # Grade-specific bank has ten questions, instant explanation, scoring and restart.
    choose_grade(page, 3)
    open_section(page, "تقارن محوری", "محورهای شکل")
    choose_shape(page, "چندضلعی دلخواه")
    page.get_by_label("تعداد ضلع‌های چندضلعی").evaluate("el => { const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(el,'6'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }")
    for _ in range(6): page.get_by_role("button", name="افزایش تعداد محور", exact=True).click()
    page.get_by_role("button", name="بررسی شمارش", exact=True).click()
    assert "۶ محور تقارن" in page.locator(".symmetry-feedback").inner_text()
    choose_shape(page, "مربع")
    for _ in range(4): page.get_by_role("button", name="افزایش تعداد محور", exact=True).click()
    page.get_by_role("button", name="بررسی شمارش", exact=True).click()
    assert "۴ محور تقارن" in page.locator(".symmetry-feedback").inner_text()
    open_section(page, "تمرین‌ها", "آزمون")
    assert "از ۱۰" in page.locator(".symmetry-quiz__top").inner_text()
    score_before = page.locator(".symmetry-quiz__top span").inner_text()
    page.locator(".symmetry-choices button").first.click()
    page.get_by_role("button", name="بررسی پاسخ", exact=True).last.click()
    quiz_feedback = page.locator(".symmetry-feedback").inner_text()
    score_after = page.locator(".symmetry-quiz__top span").inner_text()
    assert (score_after != score_before) == quiz_feedback.startswith("آفرین!"), "score should change only for a correct answer"
    assert page.locator(".symmetry-feedback").is_visible()
    page.get_by_role("button", name="سؤال بعدی", exact=True).click()
    open_section(page, "تمرین‌ها", "بازی‌ها")
    assert page.locator(".symmetry-quiz").count() == 0, "games and quiz must be separate activities"
    open_section(page, "تمرین‌ها", "آزمون")
    assert page.locator(".symmetry-quiz").is_visible(), "the separate quiz should remain available"
    page.wait_for_timeout(500)
    saved_stroke_count = page.evaluate("JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).strokes.length")
    assert saved_stroke_count >= 1, "at least one drawing should be saved before reload"
    page.reload(wait_until="networkidle")
    assert page.locator(".symmetry-gradebar select").input_value() == "3"
    assert page.locator(".symmetry-board g[data-drawing-stroke] path").count() >= saved_stroke_count * 2, "all saved drawings should restore from local storage"

    # Responsive touch surface and no horizontal page overflow.
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.on("pageerror", lambda error: errors.append(str(error)))
    mobile.goto(URL, wait_until="networkidle")
    mobile.wait_for_selector(".symmetry-board")
    mobile_vertical_caps = mobile.locator('svg.symmetry-board circle.symmetry-axis-endpoint[data-axis-type="reflection"][data-axis-direction="vertical"]')
    assert mobile_vertical_caps.count() == 2
    assert [mobile_vertical_caps.nth(i).get_attribute("cy") for i in range(2)] == ["0", "100"]
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "mobile page must not overflow horizontally"
    assert mobile.locator(".symmetry-gradebar select option").count() == 6
    open_section(mobile, "دوران", "دوران مرحله‌ای")
    assert mobile.locator(".symmetry-rotation-panel").is_visible()
    assert mobile.locator(".symmetry-example-gallery figure").count() == 6, "the image gallery should adapt to the phone layout"
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "the rotation gallery must not cause horizontal overflow on phones"
    mobile.get_by_role("button", name="چرخش ۲۷۰ درجه").click()
    assert mobile.locator(".symmetry-rotation-demo").get_attribute("data-rotation-angle") == "270"
    assert mobile.locator("[data-rotation-center]").is_visible()
    mobile.locator("svg.symmetry-board").scroll_into_view_if_needed()
    mobile_handle = mobile.locator("[data-rotation-handle]"); mobile_handle_box = mobile_handle.bounding_box(); mobile_board_box = mobile.locator("svg.symmetry-board").bounding_box(); assert mobile_handle_box and mobile_board_box
    mobile_cdp = mobile.context.new_cdp_session(mobile)
    mobile_cx, mobile_cy = mobile_board_box["x"] + mobile_board_box["width"] / 2, mobile_board_box["y"] + mobile_board_box["height"] / 2
    mobile_cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": mobile_handle_box["x"] + mobile_handle_box["width"] / 2, "y": mobile_handle_box["y"] + mobile_handle_box["height"] / 2}]})
    for angle in range(280, 361, 10):
        radians = angle * math.pi / 180
        mobile_cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": mobile_cx + mobile_board_box["width"] * .39 * math.sin(radians), "y": mobile_cy - mobile_board_box["height"] * .39 * math.cos(radians)}]})
    mobile_cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    assert round(float(mobile.locator(".symmetry-rotation-demo").get_attribute("data-rotation-angle"))) == 360, "touch-drag should rotate the handle on a phone"
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rotation controls must fit the mobile viewport"
    mobile.get_by_role("button", name="چرخش ۲۷۰ درجه").click()
    choose_grade(mobile, 6)
    open_section(mobile, "تقارن چرخشی")
    assert mobile.locator(".symmetry-rotational-panel").is_visible()
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rotational examples must fit the mobile viewport"
    open_section(mobile, "تقارن محوری", "کشف تقارن")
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
    tablet = browser.new_page(viewport={"width": 820, "height": 1180}, is_mobile=True, has_touch=True)
    tablet.on("pageerror", lambda error: errors.append(str(error)))
    tablet.goto(URL, wait_until="networkidle")
    open_section(tablet, "دوران", "دوران مرحله‌ای")
    tablet_board = tablet.locator("svg.symmetry-board")
    assert tablet.locator(".symmetry-rotation-panel").is_visible() and tablet.locator("[data-rotation-handle]").is_visible()
    assert tablet.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "rotation lesson must not overflow a tablet viewport"
    tablet_board_box = tablet_board.bounding_box(); tablet_panel_box = tablet.locator(".symmetry-rotation-panel").bounding_box(); assert tablet_board_box and tablet_panel_box
    assert tablet_board_box["y"] >= 0 and tablet_panel_box["y"] >= 0 and tablet_board_box["y"] + tablet_board_box["height"] <= 1180 and tablet_panel_box["y"] + tablet_panel_box["height"] <= 1180, "tablet should show the whole shape and its controls together without scrolling"
    choose_shape(tablet, "مستطیل")
    tablet_board_box = tablet_board.bounding_box(); assert tablet_board_box and tablet_board_box["width"] <= 420, "tablet rotation board should remain compact enough to expose its handle"
    assert not errors, errors
    browser.close()
print("PASS six grades, live reflection, 0°–360° stepwise rotation, optional angle snapping, tracked point A with invariant radius, prediction-gated playback, draggable rotation handle, keyboard/touch input, tablet/mobile layout, saved drawings and central symmetry.")
