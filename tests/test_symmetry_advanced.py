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
    page.get_by_label("جهت محور").select_option("diagonal")
    page.get_by_label("زاویه محور").fill("45")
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

    # Rotational symmetry is distinct from central symmetry and uses shape-specific orders.
    open_section(page, "دوران", "تقارن چرخشی")
    assert page.locator(".symmetry-subtabs button").filter(has_text="تقارن چرخشی").is_visible()
    assert page.locator(".symmetry-tabs button").count() == 4
    assert page.locator(".symmetry-rotational-panel").is_visible()
    page.locator(".symmetry-shape-picker summary").click()
    assert page.locator(".symmetry-shape-library button").count() == 22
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

    # The missing-half game launches its live drawing activity rather than only a quiz prompt.
    open_section(page, "تمرین‌ها", "بازی‌ها")
    page.get_by_role("button", name=re.compile("نیمهٔ گمشده")).click()
    assert page.locator(".symmetry-game-launch").is_visible()
    page.get_by_role("button", name="شروع فعالیت", exact=True).click()
    assert page.get_by_role("button", name="پایان رسم نیمه").is_visible()
    assert not errors, errors
    browser.close()
print("PASS coordinates, diagonal and saved axes, center dragging, regular-shape axes, score cap, game launch and responsive layout.")
