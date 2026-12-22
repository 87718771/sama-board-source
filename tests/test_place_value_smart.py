"""Run with: python3 tests/test_place_value_smart.py (Vite dev server on port 3000)."""
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3000/sama-board-source"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    page.goto(f"{BASE}/samasarv", wait_until="networkidle")
    page.get_by_role("link", name="باز کردن جدول ارزش مکانی هوشمند").click()
    page.wait_for_url("**/tool/place-value-smart")
    page.wait_for_selector(".place-value-smart__group")
    assert page.locator(".place-value-smart__group").count() == 1
    assert page.get_by_label("رقم یکان", exact=True).count() == 1

    page.get_by_role("button", name="افزودن طبقه جدید به سمت چپ جدول").click()
    page.get_by_label("رقم دهگان هزار", exact=True).fill("5")
    number_output = page.locator(".place-value-smart__result-main strong")
    assert number_output.inner_text() == "۵۰٬۰۰۰", number_output.inner_text()
    assert page.get_by_label("رقم دهگان هزار", exact=True).input_value() == "۵"

    page.get_by_role("button", name="نمایش ارزش هر رقم").click()
    assert page.locator(".place-value-smart__digit-value").filter(has_text="۵۰٬۰۰۰").count() == 1
    page.get_by_role("button", name="نمایش عدد به حروف").click()
    assert page.locator(".place-value-smart__result-card strong").filter(has_text="پنجاه هزار").count() == 1
    page.get_by_role("button", name="تجزیه عدد به ارزش مکانی").click()
    assert page.locator(".place-value-smart__result-card--expanded strong").inner_text() == "۵۰٬۰۰۰"

    page.get_by_role("button", name="پاک کردن جدول").click()
    assert page.locator(".place-value-smart__group").count() == 1
    assert number_output.inner_text() == "۰"

    page.get_by_label("عدد تمرین معلم").fill("۵۰٬۱۲۳٬۴۵۶")
    page.get_by_role("button", name="قرار دادن عدد در جدول").click()
    assert page.locator(".place-value-smart__group").count() == 3
    group_boxes = [group.bounding_box() for group in page.locator(".place-value-smart__group").all()]
    assert group_boxes[0]["x"] > group_boxes[1]["x"] > group_boxes[2]["x"], "ones, thousands, and millions must flow from right to left"
    assert number_output.inner_text() == "۵۰٬۱۲۳٬۴۵۶"
    page.get_by_role("button", name="پنهان کردن پاسخ").click()
    assert number_output.inner_text() == "پاسخ معلم پنهان است"

    expected_digits = {
        "دهگان میلیون": "5",
        "صدگان هزار": "1",
        "دهگان هزار": "2",
        "یکان هزار": "3",
        "صدگان": "4",
        "دهگان": "5",
        "یکان": "6",
    }
    for place, digit in expected_digits.items():
        page.get_by_label(f"رقم {place}", exact=True).fill(digit)
    page.get_by_role("button", name="بررسی پاسخ دانش‌آموز").click()
    assert page.get_by_role("status").filter(has_text="آفرین").count() == 1
    page.get_by_role("button", name="نمایش پاسخ", exact=True).click()
    assert number_output.inner_text() == "۵۰٬۱۲۳٬۴۵۶"

    page.get_by_role("button", name="افزودن طبقه جدید به سمت چپ جدول").click()
    assert page.locator(".place-value-smart__group").count() == 4
    assert page.get_by_role("button", name="افزودن طبقه جدید به سمت چپ جدول").is_disabled()
    page.get_by_role("button", name="حذف آخرین طبقه از سمت چپ جدول").click()
    assert page.locator(".place-value-smart__group").count() == 3

    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.on("pageerror", lambda error: errors.append(str(error)))
    mobile.goto(f"{BASE}/tool/place-value-smart", wait_until="networkidle")
    mobile.wait_for_selector(".place-value-smart__group")
    for _ in range(3):
        mobile.get_by_role("button", name="افزودن طبقه جدید به سمت چپ جدول").click()
    scroll_box = mobile.locator(".place-value-smart__scroll")
    assert scroll_box.evaluate("el => el.scrollWidth > el.clientWidth"), "four place-value classes should scroll horizontally on mobile"
    mobile.get_by_label("میزان بزرگ‌نمایی جدول").fill("1.5")
    assert mobile.locator(".place-value-smart__table").evaluate("el => getComputedStyle(el).getPropertyValue('--place-value-scale').trim()") == "1.5"

    assert not errors, errors
    browser.close()

print("PASS standalone route, Persian digit display, grouping, digit value, word reading, decomposition, teacher hide/check/reveal, tier add/remove/limit, mobile horizontal scroll and zoom.")
