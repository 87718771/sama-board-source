"""Run with: python3 tests/test_instrument_movement.py (local Vite server on port 3000)."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/sama-board-source/samasarv"
TOOLS = [
    ("خط‌کش زیبا", "ruler"),
    ("خط‌کش سانتی‌متری دقیق (۲۰ سانتی‌متر)", "rulerCm"),
    ("خط‌کش میلی‌متری دقیق (۲۰۰ میلی‌متر)", "rulerMm"),
    ("نقاله", "protractor"),
    ("گونیا ۴۵–۴۵–۹۰", "triangle"),
    ("گونیا ۳۰–۶۰–۹۰", "triangle3060"),
    ("پرگار", "compass"),
    ("محور اعداد", "numberLine"),
    ("اشکال الگو", "pattern"),
    ("مجموعه شکل‌ها", "shapes"),
    ("مکعب سه‌بعدی", "cube"),
    ("فقط هزارگان", "cuisenaire"),
    ("یکان و دهگان", "placeValue"),
    ("متن با فونت بی‌کودک", "text"),
    ("تقسیم چکشی", "division"),
    ("ساعت آموزشی تعاملی", "clock"),
    ("کسر تصویری", "fraction"),
]


def coords(locator):
    return locator.evaluate("el => [el.style.left, el.style.top]")


def add_tool(page, label):
    picker = page.locator(".whiteboard-instrument-list")
    if not picker.is_visible():
        page.locator(".whiteboard-app-tool--instruments").click()
    page.locator(".whiteboard-instrument-list").get_by_role("button", name=label, exact=True).click()


def drag_grip(page, item, dx=30, dy=20):
    grip = item.get_by_role("button", name=f"جابه‌جایی {item.get_attribute('aria-label')}", exact=True)
    # Hover reveals controls on desktop; the grip itself remains part of the instrument.
    item.hover()
    page.wait_for_timeout(60)
    assert grip.is_visible(), f"move grip not visible for {item.get_attribute('data-instrument-kind')}"
    box = grip.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    before = coords(item)
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + dx, y + dy, steps=8)
    page.mouse.up()
    page.wait_for_timeout(100)
    after = coords(item)
    assert before != after, f"move grip did not move {item.get_attribute('data-instrument-kind')}"


def assert_grips_on_visual(item, kind):
    anchor = item.locator(".fraction-instrument__graphic" if kind == "fraction" else ".board-instrument__rotating-visual").bounding_box()
    for name in ("move-handle", "resize", "rotate-handle", "remove-handle"):
        grip = item.locator(f".board-instrument__{name}")
        box = grip.bounding_box()
        assert box, f"missing {name} for {kind}"
        assert box["x"] >= anchor["x"] - 1 and box["y"] >= anchor["y"] - 1, f"{kind} {name} starts outside its figure"
        assert box["x"] + box["width"] <= anchor["x"] + anchor["width"] + 1, f"{kind} {name} extends beyond its figure"
        assert box["y"] + box["height"] <= anchor["y"] + anchor["height"] + 1, f"{kind} {name} extends beyond its figure"


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    page.goto(URL)
    page.wait_for_selector(".whiteboard-canvas")

    for label, kind in TOOLS:
        add_tool(page, label)
        item = page.locator(f'[data-instrument-kind="{kind}"]').last
        item.wait_for()
        item.hover()
        assert_grips_on_visual(item, kind)
        drag_grip(page, item)
        if kind == "fraction":
            first_piece = item.locator(".fraction-instrument__circle [role=button]").first
            initial = first_piece.get_attribute("aria-pressed")
            first_piece.click()
            assert first_piece.get_attribute("aria-pressed") != initial, "fraction click interaction was blocked by drag handling"
            item.get_by_role("button", name="مستطیلی").click()
            rectangle_piece = item.locator(".fraction-instrument__rectangle button").first
            rectangle_piece.click()
            assert rectangle_piece.get_attribute("aria-pressed") == "true", "fraction rectangle segment interaction stopped working"
        if kind == "cuisenaire":
            blocks = item.locator(".base-ten-block")
            initial_count = blocks.count()
            blocks.first.dblclick()
            page.wait_for_timeout(80)
            assert blocks.count() > initial_count, "Cuisenaire block expansion stopped working"
        item.get_by_role("button", name=f"حذف {item.get_attribute('aria-label')}", exact=True).click()
        print(f"PASS drag grip: {kind}", flush=True)

    # On desktop, grips hide when the pointer leaves the instrument.
    page.mouse.move(8, 8)
    page.wait_for_timeout(1200)
    assert page.locator(".board-instrument__move-handle:visible").count() == 0
    browser.close()
print("All instrument movement checks passed.")
