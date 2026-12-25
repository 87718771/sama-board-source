"""Browser acceptance checks for the separate fraction-operations instrument."""
from math import hypot
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/samasarv"


def add_tool(page, label):
    page.locator(".whiteboard-app-tool--instruments").click()
    page.locator(".whiteboard-instrument-list").get_by_role("button", name=label, exact=True).click()


def resize_fraction(page, item, factor):
    item.hover()
    graphic = item.locator(".fraction-instrument__graphic")
    visual = graphic.bounding_box()
    grip = graphic.locator(".board-instrument__resize")
    grip.wait_for(state="visible")
    knob = grip.bounding_box()
    center_x = visual["x"] + visual["width"] / 2
    center_y = visual["y"] + visual["height"] / 2
    start_x = knob["x"] + knob["width"] / 2
    start_y = knob["y"] + knob["height"] / 2
    dx, dy = start_x - center_x, start_y - center_y
    radius = hypot(dx, dy)
    page.mouse.move(start_x, start_y)
    page.mouse.down()
    page.mouse.move(center_x + dx / radius * radius * factor,
                    center_y + dy / radius * radius * factor, steps=8)
    page.mouse.up()
    page.wait_for_timeout(100)
    return item.bounding_box()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 1280, "height": 900})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".whiteboard-canvas")

    add_tool(page, "کسر تصویری")
    fraction = page.locator('[data-instrument-kind="fraction"]').last
    assert fraction.locator(".fraction-operation").count() == 0, "calculation controls should not be inside the pictorial fraction"
    diagram = fraction.locator(".fraction-instrument__circle").bounding_box()
    settings = fraction.locator(".fraction-instrument__settings").bounding_box()
    assert settings["x"] + settings["width"] < diagram["x"], "numerator and denominator settings should stay left of the figure"

    add_tool(page, "محاسبات کسرها")
    calculator_item = page.locator('[data-instrument-kind="fractionCalculator"]').last
    calculator = calculator_item.get_by_role("region", name="محاسبات کسرها")
    result = calculator.locator(".fraction-operation__answer output")
    assert result.inner_text() == "۵ / ۶", result.inner_text()

    # In a wide layout, the model and calculator sit beside each other without overlap.
    fraction_box = fraction.bounding_box()
    calculator_box = calculator_item.bounding_box()
    assert fraction_box["x"] + fraction_box["width"] <= calculator_box["x"] or calculator_box["x"] + calculator_box["width"] <= fraction_box["x"], "desktop model and calculator overlap"
    toggle = calculator.locator(".fraction-operation__toggle")
    assert toggle.get_attribute("aria-expanded") == "true"
    toggle.click()
    assert toggle.get_attribute("aria-expanded") == "false"
    assert calculator.locator(".fraction-operation__body").count() == 0
    toggle.click()
    assert calculator.locator(".fraction-operation__body").is_visible()

    # The visible handle must allow both a larger and a smaller fraction figure.
    original_width = fraction.bounding_box()["width"]
    reduced = resize_fraction(page, fraction, .8)
    assert reduced["width"] < original_width * .9, "fraction resize handle did not reduce the figure"
    enlarged = resize_fraction(page, fraction, 1.2)
    assert enlarged["width"] > reduced["width"] * 1.1, "fraction resize handle did not enlarge the figure"
    page.screenshot(path="/tmp/fraction-desktop.png", full_page=True)

    operation = calculator.get_by_label("عملیات کسر")
    operation.select_option("subtract")
    calculator.get_by_label("صورت کسر اول").fill("۳")
    calculator.get_by_label("مخرج کسر اول").fill("۴")
    calculator.get_by_label("صورت کسر دوم").fill("۱")
    calculator.get_by_label("مخرج کسر دوم").fill("۲")
    assert result.inner_text() == "۱ / ۴"

    operation.select_option("multiply")
    calculator.get_by_label("صورت کسر اول").fill("۲")
    calculator.get_by_label("مخرج کسر اول").fill("۳")
    calculator.get_by_label("صورت کسر دوم").fill("۹")
    calculator.get_by_label("مخرج کسر دوم").fill("۴")
    assert result.inner_text() == "۳ / ۲"

    operation.select_option("divide")
    calculator.get_by_label("صورت کسر اول").fill("۱")
    calculator.get_by_label("مخرج کسر اول").fill("۲")
    calculator.get_by_label("صورت کسر دوم").fill("۱")
    calculator.get_by_label("مخرج کسر دوم").fill("۳")
    assert result.inner_text() == "۳ / ۲"

    calculator.get_by_label("صورت کسر دوم").fill("۰")
    assert "تقسیم بر صفر" in calculator.locator(".fraction-operation__answer").inner_text()
    page.wait_for_timeout(700)
    saved = page.evaluate('''() => new Promise((resolve, reject) => {
      const open = indexedDB.open('sama-mathboard', 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const request = open.result.transaction('boards', 'readonly').objectStore('boards').get('current');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      };
    })''')
    assert any(item["kind"] == "fractionCalculator" for item in saved["instruments"])
    page.reload(wait_until="networkidle")
    page.locator('[data-instrument-kind="fractionCalculator"]').wait_for()
    assert not errors, errors

    # Narrow screens start with calculations collapsed, keeping the diagram clear;
    # users can still expand and collapse the controls without horizontal overflow.
    mobile = browser.new_page(viewport={"width": 390, "height": 844})
    mobile.goto(URL, wait_until="networkidle")
    mobile.wait_for_selector(".whiteboard-canvas")
    add_tool(mobile, "کسر تصویری")
    add_tool(mobile, "محاسبات کسرها")
    mobile_fraction = mobile.locator('[data-instrument-kind="fraction"]').last
    mobile_calculator_item = mobile.locator('[data-instrument-kind="fractionCalculator"]').last
    mobile_calculator = mobile_calculator_item.get_by_role("region", name="محاسبات کسرها")
    mobile.wait_for_timeout(100)
    mobile_toggle = mobile_calculator.locator(".fraction-operation__toggle")
    assert mobile_toggle.get_attribute("aria-expanded") == "false", "mobile calculator should start collapsed"
    assert mobile_calculator.locator(".fraction-operation__body").count() == 0
    mobile_figure_box = mobile_fraction.locator(".fraction-instrument__circle").bounding_box()
    mobile_calculator_box = mobile_calculator.bounding_box()
    assert mobile_figure_box["x"] + mobile_figure_box["width"] <= mobile_calculator_box["x"] or mobile_calculator_box["x"] + mobile_calculator_box["width"] <= mobile_figure_box["x"] or mobile_figure_box["y"] + mobile_figure_box["height"] <= mobile_calculator_box["y"] or mobile_calculator_box["y"] + mobile_calculator_box["height"] <= mobile_figure_box["y"], "collapsed mobile calculator overlaps the fraction figure"
    mobile_toggle.click()
    assert mobile_toggle.get_attribute("aria-expanded") == "true"
    assert mobile_calculator.locator(".fraction-operation__body").is_visible()
    mobile_toggle.click()
    assert mobile_toggle.get_attribute("aria-expanded") == "false"
    mobile_figure_box = mobile_fraction.locator(".fraction-instrument__circle").bounding_box()
    mobile_calculator_box = mobile_calculator.bounding_box()
    assert mobile_figure_box["x"] + mobile_figure_box["width"] <= mobile_calculator_box["x"] or mobile_calculator_box["x"] + mobile_calculator_box["width"] <= mobile_figure_box["x"] or mobile_figure_box["y"] + mobile_figure_box["height"] <= mobile_calculator_box["y"] or mobile_calculator_box["y"] + mobile_calculator_box["height"] <= mobile_figure_box["y"], "mobile calculator did not return to its clear position after closing"
    mobile_hint_box = mobile.locator(".whiteboard-canvas__hint").bounding_box()
    assert mobile_calculator_box["y"] + mobile_calculator_box["height"] <= mobile_hint_box["y"] or mobile_hint_box["y"] + mobile_hint_box["height"] <= mobile_calculator_box["y"], "mobile calculator overlaps the board status hint"
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "mobile page has horizontal overflow"
    mobile.screenshot(path="/tmp/fraction-mobile.png", full_page=True)

    # Tablet-width layout is also compact and does not introduce horizontal overflow.
    tablet = browser.new_page(viewport={"width": 768, "height": 1024})
    tablet.goto(URL, wait_until="networkidle")
    tablet.wait_for_selector(".whiteboard-canvas")
    add_tool(tablet, "کسر تصویری")
    add_tool(tablet, "محاسبات کسرها")
    tablet_calculator = tablet.locator('[data-instrument-kind="fractionCalculator"] .fraction-operation')
    tablet_fraction = tablet.locator('[data-instrument-kind="fraction"]')
    tablet.wait_for_timeout(100)
    assert tablet_calculator.locator(".fraction-operation__toggle").get_attribute("aria-expanded") == "false", "tablet calculator should start collapsed"
    tablet_figure_box = tablet_fraction.locator(".fraction-instrument__circle").bounding_box()
    tablet_calculator_box = tablet_calculator.bounding_box()
    assert tablet_figure_box["x"] + tablet_figure_box["width"] <= tablet_calculator_box["x"] or tablet_calculator_box["x"] + tablet_calculator_box["width"] <= tablet_figure_box["x"] or tablet_figure_box["y"] + tablet_figure_box["height"] <= tablet_calculator_box["y"] or tablet_calculator_box["y"] + tablet_calculator_box["height"] <= tablet_figure_box["y"], "collapsed tablet calculator overlaps the fraction figure"
    tablet_toggle = tablet_calculator.locator(".fraction-operation__toggle")
    tablet_toggle.click()
    assert tablet_calculator.locator(".fraction-operation__body").is_visible()
    tablet_toggle.click()
    tablet_figure_box = tablet_fraction.locator(".fraction-instrument__circle").bounding_box()
    tablet_calculator_box = tablet_calculator.bounding_box()
    assert tablet_figure_box["y"] + tablet_figure_box["height"] <= tablet_calculator_box["y"] or tablet_calculator_box["y"] + tablet_calculator_box["height"] <= tablet_figure_box["y"], "tablet calculator moved over the model after closing"
    tablet_hint_box = tablet.locator(".whiteboard-canvas__hint").bounding_box()
    assert tablet_calculator_box["y"] + tablet_calculator_box["height"] <= tablet_hint_box["y"] or tablet_hint_box["y"] + tablet_hint_box["height"] <= tablet_calculator_box["y"], "tablet calculator overlaps the board status hint"
    assert tablet.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "tablet page has horizontal overflow"
    assert not errors, errors

    browser.close()
print("PASS desktop side-by-side layout, fraction grow/shrink, calculator toggle, mobile/tablet compact layout, arithmetic, persistence, and no narrow-screen overflow.")
