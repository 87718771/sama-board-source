"""Browser acceptance checks for the separate fraction-operations instrument."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/samasarv"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 1280, "height": 900})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector(".whiteboard-canvas")

    page.locator(".whiteboard-app-tool--instruments").click()
    page.locator(".whiteboard-instrument-list").get_by_role("button", name="کسر تصویری", exact=True).click()
    fraction = page.locator('[data-instrument-kind="fraction"]').last
    assert fraction.locator(".fraction-operation").count() == 0, "calculation controls should not be inside the pictorial fraction"
    diagram = fraction.locator(".fraction-instrument__circle").bounding_box()
    settings = fraction.locator(".fraction-instrument__settings").bounding_box()
    assert settings["x"] + settings["width"] < diagram["x"], "numerator and denominator settings should stay left of the figure"

    page.locator(".whiteboard-app-tool--instruments").click()
    page.locator(".whiteboard-instrument-list").get_by_role("button", name="محاسبات کسرها", exact=True).click()
    calculator_item = page.locator('[data-instrument-kind="fractionCalculator"]').last
    calculator = calculator_item.get_by_role("region", name="محاسبات کسرها")
    result = calculator.locator(".fraction-operation__answer output")
    assert result.inner_text() == "۵ / ۶", result.inner_text()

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
    browser.close()
print("PASS separate manual addition of fraction calculator, left-side fraction controls, all four operations, reduced answers, division-by-zero feedback, save and restore.")
