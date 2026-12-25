"""Browser acceptance checks for the fraction operation calculator on the whiteboard."""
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

    calculator = page.get_by_role("region", name="ماشین حساب چهار عمل کسر")
    assert calculator.evaluate("el => el.open") is False
    calculator.locator("summary").click()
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
    assert not errors, errors
    browser.close()
print("PASS Persian-digit addition, subtraction, multiplication and division; reduced results; division-by-zero feedback.")
