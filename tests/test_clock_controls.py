"""Browser checks for the clock's compact controls, visibility toggles and face sizing."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/samasarv"


def add_clock(page):
    page.locator(".whiteboard-app-tool--instruments").click()
    page.locator(".whiteboard-instrument-list").get_by_role("button", name="ساعت آموزشی تعاملی", exact=True).click()
    return page.locator('[data-instrument-kind="clock"]').last


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    errors = []
    for width, height in [(1280, 900), (768, 1024), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector(".whiteboard-canvas")
        clock = add_clock(page)
        face = clock.locator(".interactive-clock__face")
        size_group = clock.get_by_role("group", name="اندازهٔ ساعت")
        initial_width = face.bounding_box()["width"]
        size_group.get_by_role("button", name="بزرگ‌کردن ساعت").click()
        larger_width = face.bounding_box()["width"]
        assert larger_width > initial_width + 20, f"clock did not grow at {width}px: {initial_width} -> {larger_width}"
        size_group.get_by_role("button", name="کوچک‌کردن ساعت").click()
        smaller_width = face.bounding_box()["width"]
        assert smaller_width < larger_width - 20, f"clock did not shrink at {width}px: {larger_width} -> {smaller_width}"

        panel_toggle = clock.get_by_role("button", name="نمایش تنظیمات ساعت")
        assert panel_toggle.get_attribute("aria-expanded") == "false"
        assert clock.locator(".instrument-clock-board__controls").count() == 0, "clock details should start collapsed"
        clock.get_by_role("button", name="پنهان‌کردن عقربه‌ها").click()
        assert face.locator(".interactive-clock__hand").count() == 0, "clock hands were not hidden"
        clock.get_by_role("button", name="نمایش عقربه‌ها").click()
        assert face.locator(".interactive-clock__hand").count() == 3, "clock hands did not return"

        handles_toggle = clock.get_by_role("button", name="نمایش دستگیره‌ها")
        assert clock.locator(".board-instrument__resize").count() == 0, "clock grips should start hidden"
        handles_toggle.click()
        assert clock.locator(".board-instrument__resize").count() == 1, "clock grips did not appear"
        clock.get_by_role("button", name="پنهان‌کردن دستگیره‌ها").click()
        assert clock.locator(".board-instrument__resize").count() == 0, "clock grips did not hide"

        clock.get_by_role("button", name="نمایش تنظیمات ساعت").click()
        assert clock.locator(".instrument-clock-board__controls").is_visible(), "clock settings did not expand"
        assert clock.get_by_role("button", name="دقیقه‌شمار روی ۳؛ یک ربع گذشته").is_visible()
        clock.get_by_role("button", name="پنهان‌کردن تنظیمات").click()
        assert clock.locator(".instrument-clock-board__controls").count() == 0, "clock settings did not collapse"
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), f"horizontal overflow at {width}px"
        assert clock.get_by_role("button", name="حذف ساعت آموزشی").is_visible(), "clock should remain removable with grips hidden"
        page.screenshot(path=f"/tmp/sama-clock-{width}.png", full_page=False)
        page.close()

    assert not errors, errors
    browser.close()
print("PASS clock face grows/shrinks, hand visibility toggles, grips can be hidden, settings collapse, delete remains accessible, and desktop/tablet/mobile layouts fit.")
