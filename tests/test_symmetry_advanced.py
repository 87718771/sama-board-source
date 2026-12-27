"""Acceptance checks for newly completed symmetry-lab activities and math controls."""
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

def measure_axis_gaps(page):
    return page.evaluate("""() => {
      const svg = document.querySelector('svg.symmetry-board');
      const source = document.querySelector('[data-symmetry-half="source"] .symmetry-shape path');
      const mirror = document.querySelector('[data-symmetry-half="mirror"] path');
      const line = document.querySelector('.symmetry-board-axis line');
      const vertical = line.getAttribute('x1') === line.getAttribute('x2');
      const axis = Number(vertical ? line.getAttribute('x1') : line.getAttribute('y1'));
      const bounds = (path) => {
        const box = path.getBBox(), matrix = svg.getScreenCTM().inverse().multiply(path.getScreenCTM());
        const points = [
          new DOMPoint(box.x, box.y), new DOMPoint(box.x + box.width, box.y),
          new DOMPoint(box.x, box.y + box.height), new DOMPoint(box.x + box.width, box.y + box.height),
        ].map((point) => point.matrixTransform(matrix));
        return {
          minX: Math.min(...points.map((point) => point.x)), maxX: Math.max(...points.map((point) => point.x)),
          minY: Math.min(...points.map((point) => point.y)), maxY: Math.max(...points.map((point) => point.y)),
        };
      };
      const a = bounds(source), b = bounds(mirror);
      return {
        vertical, sourceGap: vertical ? axis - a.maxX : axis - a.maxY,
        mirrorGap: vertical ? b.minX - axis : b.minY - axis,
        source: a, mirror: b,
      };
    }""")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("localStorage.removeItem('sama-symmetry-coordinates-v1')")
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".symmetry-workbench")
    assert page.locator(".symmetry-gradebar select option").count() == 6
    assert page.locator(".symmetry-tabs button").count() == 3

    # The reflected shape must match the source bounds and visual stroke/fill weight.
    shape_measure = page.evaluate("""() => {
      const source = document.querySelector('[data-symmetry-half="source"] .symmetry-shape path');
      const mirror = document.querySelector('[data-symmetry-half="mirror"] path');
      const a = source.getBoundingClientRect(), b = mirror.getBoundingClientRect();
      return {
        widthDelta: Math.abs(a.width - b.width), heightDelta: Math.abs(a.height - b.height),
        sourceStroke: getComputedStyle(source).strokeWidth, mirrorStroke: getComputedStyle(mirror).strokeWidth,
        sourceOpacity: getComputedStyle(source).opacity, mirrorOpacity: getComputedStyle(mirror).opacity,
      };
    }""")
    assert shape_measure["widthDelta"] < 0.01 and shape_measure["heightDelta"] < 0.01, shape_measure
    assert shape_measure["sourceStroke"] == shape_measure["mirrorStroke"], shape_measure
    assert shape_measure["sourceOpacity"] == shape_measure["mirrorOpacity"], shape_measure

    # Grade-six coordinate plane: plotting by value, exact mirror, and four-quadrant transition.
    choose_grade(page, 6)
    open_section(page, "تمرین‌ها", "مختصات")
    coordinate_tab = page.locator(".symmetry-subtabs button").filter(has_text="مختصات")
    assert coordinate_tab.is_visible()
    coord = page.locator(".symmetry-coordinate-lab")
    assert coord.is_visible()
    page.get_by_label("مختصات x").fill("2")
    page.get_by_label("مختصات y").fill("3")
    page.get_by_role("button", name="افزودن رأس").click()
    readout = page.locator(".symmetry-coordinate-readout")
    assert "A = (۲، ۳)" in readout.inner_text(), readout.inner_text()
    assert "A′ = (۲، ۷)" in readout.inner_text(), readout.inner_text()
    # Vertices at the positive-quadrant boundary must stay visible after entering four-quadrant mode.
    page.get_by_label("مختصات x").fill("9")
    page.get_by_label("مختصات y").fill("10")
    page.get_by_role("button", name="افزودن رأس").click()
    page.get_by_role("button", name="چهار ربع").click()
    assert "B = (۹، ۱۰)" in readout.inner_text(), readout.inner_text()
    board_box = page.locator(".symmetry-coordinate-board").bounding_box()
    boundary_point = page.locator(".symmetry-coordinate-board [aria-label^='نقطه B'] circle").bounding_box()
    assert board_box and boundary_point
    assert board_box["x"] <= boundary_point["x"] and boundary_point["x"] + boundary_point["width"] <= board_box["x"] + board_box["width"], (board_box, boundary_point)
    assert board_box["y"] <= boundary_point["y"] and boundary_point["y"] + boundary_point["height"] <= board_box["y"] + board_box["height"], (board_box, boundary_point)
    page.get_by_role("button", name="محور x", exact=True).click()
    assert "A′ = (۲، -۳)" in readout.inner_text(), readout.inner_text()
    assert page.locator(".symmetry-coordinate-board circle").count() >= 3
    page.get_by_role("button", name="ربع اول").click()
    assert page.get_by_role("button", name="ربع اول").get_attribute("aria-pressed") == "true"
    assert "B = (۹، ۱۰)" in readout.inner_text(), readout.inner_text()
    page.get_by_role("button", name="چهار ربع").click()
    page.get_by_label("مختصات x").fill("-5")
    page.get_by_label("مختصات y").fill("4")
    page.get_by_role("button", name="افزودن رأس").click()
    page.get_by_role("button", name="ربع اول").click()
    assert page.get_by_role("button", name="چهار ربع").get_attribute("aria-pressed") == "true"
    assert "چهارربع حفظ شد" in page.get_by_role("status").inner_text()
    assert "C = (-۵، ۴)" in readout.inner_text(), readout.inner_text()

    # Coordinate mode must remain usable on narrow screens and not create horizontal overflow.
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.on("pageerror", lambda error: errors.append(str(error)))
    mobile.goto(URL, wait_until="networkidle")
    choose_grade(mobile, 6)
    open_section(mobile, "تمرین‌ها", "مختصات")
    assert mobile.locator(".symmetry-coordinate-lab").is_visible()
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    # A diagonal axis is rendered through the requested angle; its matrix does exact reflection.
    open_section(page, "تقارن محوری", "کشف تقارن")
    page.get_by_label("جهت محور").select_option("vertical")
    choose_shape(page, "مستطیل")
    # Preset shapes are rendered as complete source and reflection copies; only the half-draw activity clips them.
    source_copy = page.locator('[data-shape-copy="source"]')
    mirror_copy = page.locator('[data-shape-copy="mirror"]')
    assert source_copy.count() == 1 and mirror_copy.count() == 1
    assert source_copy.get_attribute("clip-path") is None and mirror_copy.get_attribute("clip-path") is None
    assert page.locator(".symmetry-rotation-trail").count() == 0, "reflection view must not retain rotation trails"
    axis_slider = page.get_by_label("موقعیت محور")
    safe_min, safe_max = float(axis_slider.get_attribute("min")), float(axis_slider.get_attribute("max"))
    assert safe_min > 0 and safe_max < 100, (safe_min, safe_max)
    axis_slider.fill("100")
    assert float(axis_slider.input_value()) <= safe_max + .11, "an out-of-range request must clamp to the safe edge"
    page.wait_for_timeout(50)
    bounds = page.evaluate("""() => {
      const svg=document.querySelector('svg.symmetry-board').getBoundingClientRect();
      const source=document.querySelector('[data-symmetry-half="source"] .symmetry-shape path').getBoundingClientRect();
      const mirror=document.querySelector('[data-symmetry-half="mirror"] path').getBoundingClientRect();
      const line=document.querySelector('.symmetry-board-axis line');
      const vertical=line.getAttribute('x1') === line.getAttribute('x2');
      const axisPixel=vertical ? svg.left + svg.width * Number(line.getAttribute('x1')) / 100 : svg.top + svg.height * Number(line.getAttribute('y1')) / 100;
      return {svg:{left:svg.left,top:svg.top,right:svg.right,bottom:svg.bottom},source:{left:source.left,top:source.top,right:source.right,bottom:source.bottom},mirror:{left:mirror.left,top:mirror.top,right:mirror.right,bottom:mirror.bottom},vertical,axisPixel};
    }""")
    for shape_box in (bounds["source"], bounds["mirror"]):
        assert shape_box["left"] >= bounds["svg"]["left"] - 1 and shape_box["top"] >= bounds["svg"]["top"] - 1 and shape_box["right"] <= bounds["svg"]["right"] + 1 and shape_box["bottom"] <= bounds["svg"]["bottom"] + 1, bounds
    assert bounds["vertical"] and bounds["source"]["right"] < bounds["axisPixel"] < bounds["mirror"]["left"], bounds
    page.get_by_label("جهت محور").select_option("horizontal")
    page.get_by_label("موقعیت محور").fill("35")
    page.wait_for_timeout(50)
    horizontal_bounds = page.evaluate("""() => {
      const svg=document.querySelector('svg.symmetry-board').getBoundingClientRect();
      const source=document.querySelector('[data-symmetry-half="source"] .symmetry-shape path').getBoundingClientRect();
      const mirror=document.querySelector('[data-symmetry-half="mirror"] path').getBoundingClientRect();
      const line=document.querySelector('.symmetry-board-axis line');
      return {svg:{left:svg.left,top:svg.top,right:svg.right,bottom:svg.bottom},source:{left:source.left,top:source.top,right:source.right,bottom:source.bottom},mirror:{left:mirror.left,top:mirror.top,right:mirror.right,bottom:mirror.bottom},axisPixel:svg.top+svg.height*Number(line.getAttribute('y1'))/100};
    }""")
    assert horizontal_bounds["source"]["bottom"] < horizontal_bounds["axisPixel"] < horizontal_bounds["mirror"]["top"], horizontal_bounds
    for shape_box in (horizontal_bounds["source"], horizontal_bounds["mirror"]):
        assert shape_box["left"] >= horizontal_bounds["svg"]["left"] - 1 and shape_box["top"] >= horizontal_bounds["svg"]["top"] - 1 and shape_box["right"] <= horizontal_bounds["svg"]["right"] + 1 and shape_box["bottom"] <= horizontal_bounds["svg"]["bottom"] + 1, horizontal_bounds
    shape_picker = page.locator(".symmetry-shape-picker")
    if shape_picker.get_attribute("open") is None:
        shape_picker.locator("summary").click()
    shape_names = shape_picker.locator(".symmetry-shape-library button").evaluate_all("buttons => buttons.map(button => button.getAttribute('aria-label').replace('استفاده از شکل ', ''))")
    assert len(shape_names) == 32, f"expected every library shape, found {len(shape_names)}"
    gap_selector = page.get_by_label("فاصله شکل از محور")
    for direction in ("vertical", "horizontal"):
        page.get_by_label("جهت محور").select_option(direction)
        for gap_cells in (0, 1, 2):
            gap_selector.select_option(str(gap_cells))
            page.get_by_label("موقعیت محور").fill("50")
            page.wait_for_timeout(40)
            axis_slider = page.get_by_label("موقعیت محور")
            safe_min, safe_max = float(axis_slider.get_attribute("min")), float(axis_slider.get_attribute("max"))
            assert safe_max - safe_min > 5, (direction, gap_cells, safe_min, safe_max)
            moved_position = safe_min + (safe_max - safe_min) * .35
            axis_slider.fill(str(moved_position))
            page.wait_for_timeout(30)
            assert abs(float(axis_slider.input_value()) - moved_position) < .2, (direction, gap_cells, axis_slider.input_value(), moved_position)
            expected_gap = gap_cells * 10
            moved_gaps = measure_axis_gaps(page)
            assert abs(moved_gaps["sourceGap"] - expected_gap) < .05 and abs(moved_gaps["mirrorGap"] - expected_gap) < .05, (direction, gap_cells, moved_gaps)
            axis_slider.fill("50")
            page.wait_for_timeout(30)
            for name in shape_names:
                choose_shape(page, name)
                gaps = measure_axis_gaps(page)
                assert gaps["vertical"] == (direction == "vertical"), (name, direction, gap_cells, gaps)
                assert abs(gaps["sourceGap"] - expected_gap) < 0.05 and abs(gaps["mirrorGap"] - expected_gap) < 0.05, (name, direction, gap_cells, gaps)
                assert min(gaps["source"]["minX"], gaps["source"]["minY"], gaps["mirror"]["minX"], gaps["mirror"]["minY"]) >= -0.5, (name, direction, gap_cells, gaps)
                assert max(gaps["source"]["maxX"], gaps["source"]["maxY"], gaps["mirror"]["maxX"], gaps["mirror"]["maxY"]) <= 100.5, (name, direction, gap_cells, gaps)
    choose_shape(page, "مستطیل")
    page.get_by_label("جهت محور").select_option("diagonal")
    page.get_by_label("موقعیت محور").fill("50")
    page.get_by_role("button", name="۴۵°", exact=True).click()
    assert page.get_by_label("زاویه محور", exact=True).input_value() == "45"
    page.get_by_role("button", name="۱۳۵°", exact=True).click()
    assert page.get_by_label("زاویه محور", exact=True).input_value() == "135"
    page.get_by_role("button", name="۴۵°", exact=True).click()
    axis_line = page.locator(".symmetry-board-axis line")
    coords = [float(axis_line.get_attribute(key)) for key in ("x1", "y1", "x2", "y2")]
    assert abs(coords[0] - coords[1]) < 0.01 and abs(coords[2] - coords[3]) < 0.01, coords
    error = page.evaluate("""() => {
      const svg = document.querySelector('svg.symmetry-board');
      const source = document.querySelector('[data-symmetry-half="source"] .symmetry-shape path');
      const mirror = document.querySelector('[data-symmetry-half="mirror"] path');
      const sample = (path) => {
        const p = path.getPointAtLength(path.getTotalLength() * .31);
        const screen = new DOMPoint(p.x, p.y).matrixTransform(path.getScreenCTM());
        return new DOMPoint(screen.x, screen.y).matrixTransform(svg.getScreenCTM().inverse());
      };
      const a = sample(source), b = sample(mirror);
      const reflected = { x: 50 + (a.y - 50), y: 50 + (a.x - 50) };
      return Math.hypot(b.x - reflected.x, b.y - reflected.y);
    }""")
    assert error < 0.05, f"diagonal reflection error: {error}"

    # Save multiple reflection axes, preserve them across reload, then remove them cleanly.
    page.get_by_role("button", name="ثبت محور فعلی").click()
    assert page.locator(".symmetry-multiaxis-controls output").inner_text() == "۱"
    page.get_by_label("جهت محور").select_option("horizontal")
    page.get_by_label("موقعیت محور").fill("35")
    page.get_by_role("button", name="ثبت محور فعلی").click()
    assert page.locator(".symmetry-multiaxis-controls output").inner_text() == "۲"
    assert page.locator(".symmetry-saved-axes line").count() == 2
    page.wait_for_function("JSON.parse(localStorage.getItem('sama-symmetry-lab-v1')).savedAxes.length === 2")
    page.reload(wait_until="networkidle")
    assert page.locator(".symmetry-saved-axes line").count() == 2
    page.get_by_role("button", name="حذف آخرین").click()
    assert page.locator(".symmetry-saved-axes line").count() == 1
    page.get_by_role("button", name="پاک‌کردن همه").click()
    assert page.locator(".symmetry-saved-axes line").count() == 0

    # The central-symmetry point can be moved directly on the SVG board.
    open_section(page, "تقارن مرکزی")
    center_handle = page.locator("[data-center-handle]")
    center_handle.scroll_into_view_if_needed()
    before_center = float(center_handle.get_attribute("cx"))
    box = center_handle.bounding_box()
    assert box
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.mouse.move(box["x"] + box["width"] / 2 + 45, box["y"] + box["height"] / 2 + 22, steps=4)
    page.mouse.up()
    after_center = float(page.locator("[data-center-handle]").get_attribute("cx"))
    assert after_center > before_center + 2, (before_center, after_center)
    page.get_by_role("button", name="بازگرداندن مرکز").click()
    assert float(page.locator("[data-center-handle]").get_attribute("cx")) == 50
    assert float(page.locator("[data-center-handle]").get_attribute("cy")) == 50
    page.get_by_role("button", name="انتخاب مرکز با کلیک روی بوم").click()
    center_board = page.locator("svg.symmetry-board").bounding_box()
    assert center_board
    page.mouse.click(center_board["x"] + center_board["width"] * .62, center_board["y"] + center_board["height"] * .38)
    assert abs(float(page.locator("[data-center-handle]").get_attribute("cx")) - 62) < 1
    assert abs(float(page.locator("[data-center-handle]").get_attribute("cy")) - 38) < 1
    page.get_by_role("button", name="بازگرداندن مرکز").click()

    # Rotational symmetry is distinct from central symmetry and uses shape-specific orders.
    open_section(page, "دوران", "تقارن چرخشی")
    assert page.locator(".symmetry-subtabs button").filter(has_text="تقارن چرخشی").is_visible()
    assert page.locator(".symmetry-tabs button").count() == 4
    assert page.locator(".symmetry-rotational-panel").is_visible()
    page.locator(".symmetry-shape-picker summary").click()
    assert page.locator(".symmetry-shape-library button").count() == 32
    choose_shape(page, "مربع")
    assert page.locator(".symmetry-rotational-drawing").get_attribute("data-rotational-order") == "4"
    assert page.locator("[data-rotation-copy]").count() == 4
    page.get_by_label("زاویهٔ آزمایش تقارن چرخشی").fill("90")
    page.get_by_role("button", name="بررسی انطباق").click()
    assert page.locator(".symmetry-feedback").inner_text().startswith("آفرین!")
    choose_shape(page, "پنج‌ضلعی منتظم")
    assert page.locator(".symmetry-shape-facts").get_attribute("data-shape") == "پنج‌ضلعی منتظم"
    assert "مرکز تقارن: ندارد" in page.locator(".symmetry-shape-facts").inner_text()
    page.get_by_label("زاویهٔ آزمایش تقارن چرخشی").fill("180")
    page.get_by_role("button", name="بررسی انطباق").click()
    assert "منطبق نمی‌شود" in page.locator(".symmetry-feedback").inner_text()
    page.get_by_label("زاویهٔ آزمایش تقارن چرخشی").fill("72")
    page.get_by_role("button", name="بررسی انطباق").click()
    assert page.locator(".symmetry-feedback").inner_text().startswith("آفرین!")

    # The regular-shape library exposes correct axis counts and the one-axis trapezoid is vertical.
    open_section(page, "تقارن محوری", "محورهای شکل")
    choose_shape(page, "شش‌ضلعی منتظم")
    page.get_by_role("button", name=re.compile("نمایش همهٔ محورهای شکل")).click()
    assert page.locator(".symmetry-known-axes line").count() == 6
    choose_shape(page, "ذوزنقهٔ متساوی‌الساقین")
    assert page.locator(".symmetry-known-axes line").count() == 1
    trapezoid_axis = page.locator(".symmetry-known-axes line").first
    assert abs(float(trapezoid_axis.get_attribute("x1")) - float(trapezoid_axis.get_attribute("x2"))) < .01

    # Repeatedly checking the same correct challenge must only award one point.
    choose_shape(page, "مربع")
    for _ in range(4):
        page.get_by_role("button", name="افزایش تعداد محور").click()
    page.get_by_role("button", name="بررسی شمارش").click()
    page.get_by_role("button", name="بررسی شمارش").click()
    assert "امتیاز: ۳" in page.locator(".symmetry-status").last.inner_text()

    # Exact diagonal-angle input is limited to 0..179 and the focused reset preserves drawings.
    open_section(page, "تقارن محوری", "کشف تقارن")
    page.get_by_label("جهت محور").select_option("diagonal")
    angle_input = page.get_by_label("زاویه محور", exact=True)
    assert angle_input.get_attribute("min") == "0" and angle_input.get_attribute("max") == "179"
    angle_input.fill("179")
    assert angle_input.input_value() == "179"
    angle_input.fill("180")
    assert angle_input.input_value() == "179", "180° duplicates the 0° reflection line"
    page.get_by_role("button", name="بازگرداندن محور به مرکز").click()
    assert page.get_by_label("جهت محور").input_value() == "vertical"
    assert page.locator("[data-drawing-stroke]").count() == 0

    # Random challenges require a prediction before execution, reveal the result, and update metrics.
    open_section(page, "تقارن محوری", "محورهای شکل")
    attempts_before = int(page.locator(".symmetry-performance").get_attribute("data-attempts"))
    page.get_by_role("button", name="چالش تازه").click()
    first_challenge = page.locator(".symmetry-random-challenge__heading span").inner_text()
    page.get_by_role("radio", name="بله، منطبق می‌شود").click()
    page.get_by_role("button", name="اجرای آزمایش").click()
    assert page.locator(".symmetry-random-challenge__result").is_visible()
    assert int(page.locator(".symmetry-performance").get_attribute("data-attempts")) == attempts_before + 1
    page.get_by_role("button", name="چالش تازه").click()
    assert page.locator(".symmetry-random-challenge__heading span").inner_text() != first_challenge, "do not repeat the immediately previous scenario"

    # A and A′ are geometrically paired across the active axis and point A can be dragged.
    choose_shape(page, "مربع")
    page.get_by_label("نمایش نقاط متناظر A و A′").check()
    pair = page.locator("[data-point-pair]")
    assert pair.is_visible()
    measures = page.locator(".symmetry-point-measures")
    distance_a = float(measures.get_attribute("data-distance-a"))
    distance_aprime = float(measures.get_attribute("data-distance-aprime"))
    assert abs(distance_a - distance_aprime) < .01, (distance_a, distance_aprime)
    old_a_x = float(pair.get_attribute("data-a-x"))
    marker = page.locator("[data-point-a-handle]")
    marker_box = marker.bounding_box()
    assert marker_box
    page.mouse.move(marker_box["x"] + marker_box["width"] / 2, marker_box["y"] + marker_box["height"] / 2)
    page.mouse.down()
    page.mouse.move(marker_box["x"] + marker_box["width"] / 2 + 36, marker_box["y"] + marker_box["height"] / 2 + 18, steps=4)
    page.mouse.up()
    assert abs(float(pair.get_attribute("data-a-x")) - old_a_x) > 1
    page.get_by_label("نمایش نقاط متناظر A و A′").uncheck()

    # The five requested regular-polygon presets reuse the existing parametric polygon.
    choose_shape(page, "چندضلعی دلخواه")
    page.get_by_role("button", name="۹ ضلعی").click()
    assert "۹ ضلع" in page.locator(".symmetry-custom-polygon output").inner_text()
    assert "محورهای بازتاب: ۹" in page.locator(".symmetry-shape-facts").inner_text()

    # Draw a stroke, reset only the axis, and verify no user work was cleared.
    open_section(page, "تقارن محوری", "کشف تقارن")
    page.get_by_role("button", name="رسم آزاد").click()
    board = page.locator("svg.symmetry-board").bounding_box()
    assert board
    page.mouse.move(board["x"] + board["width"] * .25, board["y"] + board["height"] * .35)
    page.mouse.down()
    page.mouse.move(board["x"] + board["width"] * .32, board["y"] + board["height"] * .42, steps=4)
    page.mouse.up()
    assert page.locator("[data-drawing-stroke]").count() == 1
    page.get_by_label("جهت محور").select_option("diagonal")
    page.get_by_label("زاویه محور", exact=True).fill("37")
    page.get_by_role("button", name="بازگرداندن محور به مرکز").click()
    assert page.get_by_label("جهت محور").input_value() == "vertical"
    assert page.locator("[data-drawing-stroke]").count() == 1, "axis reset must preserve drawing history"

    # Restart must restore fit-to-board placement and keep the requested clearance.
    choose_shape(page, "مستطیل")
    page.get_by_role("button", name="شروع دوبارهٔ فعالیت").click()
    page.wait_for_timeout(100)
    restarted_gaps = measure_axis_gaps(page)
    assert abs(restarted_gaps["sourceGap"] - 20) < .1 and abs(restarted_gaps["mirrorGap"] - 20) < .1, restarted_gaps

    # The missing-half game launches its live drawing activity rather than only a quiz prompt.
    open_section(page, "تمرین‌ها", "بازی‌ها")
    page.get_by_role("button", name=re.compile("نیمهٔ گمشده")).click()
    assert page.locator(".symmetry-game-launch").is_visible()
    page.get_by_role("button", name="شروع فعالیت", exact=True).click()
    assert page.get_by_role("button", name="پایان رسم نیمه").is_visible()
    page.get_by_role("button", name="پایان رسم نیمه").click()
    page.get_by_label("جهت محور").select_option("diagonal")
    page.get_by_label("زاویه محور", exact=True).fill("45")
    page.get_by_role("button", name="قفل محور و رسم نیمه").click()
    assert page.get_by_label("جهت محور").is_disabled()
    assert page.get_by_label("موقعیت محور").is_disabled()
    source_clip = page.locator("#symmetry-source-half path")
    mirror_clip = page.locator("#symmetry-mirror-half path")
    assert source_clip.count() == 1 and mirror_clip.count() == 1
    assert "L" in source_clip.get_attribute("d") and "L" in mirror_clip.get_attribute("d")
    page.locator("svg.symmetry-board").scroll_into_view_if_needed()
    diagonal_board = page.locator("svg.symmetry-board").bounding_box()
    assert diagonal_board
    page.mouse.move(diagonal_board["x"] + diagonal_board["width"] * .2, diagonal_board["y"] + diagonal_board["height"] * .7)
    page.mouse.down()
    page.mouse.move(diagonal_board["x"] + diagonal_board["width"] * .3, diagonal_board["y"] + diagonal_board["height"] * .75, steps=3)
    page.mouse.up()
    assert page.locator("[data-drawing-stroke]").count() >= 1
    assert not errors, errors
    browser.close()
print("PASS coordinates, diagonal and saved axes, center dragging, regular-shape axes, score cap, game launch and responsive layout.")
