"""Run with: python3 tests/test_clock_tool.py (Vite dev server on port 3000)."""
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:3000/sama-board-source/tool/clock'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1050})
    page.add_init_script('Math.random = () => 0.1')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL, wait_until='networkidle')
    page.wait_for_selector('.clock-classroom')

    page.get_by_role('button', name='شب', exact=True).click()
    assert page.locator('.clock-classroom__stage .interactive-clock__digital').inner_text() == '۰۸:۰۰'
    assert 'شب: ۰۸:۰۰' in page.locator('.clock-period-readout').inner_text()

    page.get_by_role('button', name='ساعت کامل', exact=True).click()
    assert page.locator('.clock-learning-step').count() == 4
    assert page.locator('.clock-reading').inner_text() == 'ساعت ۳ تمام است'
    page.locator('.clock-learning-step').nth(2).click()
    assert page.locator('.clock-reading').inner_text() == 'ساعت ۹ تمام است'

    page.get_by_role('button', name='ربع‌ساعت', exact=True).click()
    steps = page.locator('.clock-learning-step')
    assert steps.count() == 4
    assert '۰۴:۰۰' in steps.nth(0).inner_text()
    assert 'یک ربع از ساعت ۴ گذشته است' in steps.nth(1).inner_text()
    assert 'ساعت ۴ و نیم است' in steps.nth(2).inner_text()
    assert 'یک ربع به ساعت ۵ مانده است' in steps.nth(3).inner_text()
    steps.nth(3).click()
    assert page.locator('.clock-reading').inner_text() == 'یک ربع به ساعت ۵ مانده است'

    page.get_by_role('button', name='تمرین همین مبحث', exact=True).click()
    assert 'ربع‌ساعت' in page.locator('.clock-quiz__heading').inner_text()
    assert page.locator('.interactive-clock__digital').count() == 0
    assert page.locator('.clock-reading').count() == 0
    assert page.locator('.clock-multiple').count() == 0
    assert page.locator('.clock-control-card').count() == 0
    assert 'interactive-clock--read-only' in page.locator('.clock-classroom__stage .interactive-clock').get_attribute('class')
    assert page.locator('.clock-classroom__stage .interactive-clock__hand-hit').first.evaluate('el => getComputedStyle(el).pointerEvents') == 'none'
    assert page.locator('.clock-classroom__stage .interactive-clock__hand--second').count() == 0
    page.get_by_label('پاسخ آزمون ساعت').fill('۰۲:۱۵')
    page.get_by_role('button', name='بررسی پاسخ', exact=True).click()
    assert 'پاسخ درست است' in page.locator('.clock-quiz__feedback').inner_text()

    page.get_by_role('button', name='تنظیم عقربه‌ها', exact=True).click()
    assert 'ساعت ۰۲:۱۵ را روی صفحه نشان بده' in page.locator('.clock-quiz__heading').inner_text()
    assert page.locator('.interactive-clock__digital').count() == 0
    face = page.locator('.clock-classroom__stage .interactive-clock__face').bounding_box()
    scale = face['width'] / 300
    cx, cy = face['x'] + face['width'] / 2, face['y'] + face['height'] / 2
    page.mouse.move(cx, cy - 91 * scale)
    page.mouse.down()
    page.mouse.move(cx + 80 * scale, cy, steps=8)
    page.mouse.up()
    assert page.locator('.clock-classroom__stage .interactive-clock__hand--second').count() == 0
    import math
    start_angle = math.radians(7.5)
    end_angle = math.radians(60)
    page.mouse.move(cx + 62 * math.sin(start_angle) * scale, cy - 62 * math.cos(start_angle) * scale)
    page.mouse.down()
    page.mouse.move(cx + 62 * math.sin(end_angle) * scale, cy - 62 * math.cos(end_angle) * scale, steps=8)
    page.mouse.up()
    page.get_by_role('button', name='بررسی پاسخ', exact=True).click()
    assert 'پاسخ درست است' in page.locator('.clock-quiz__feedback').inner_text()

    page.set_viewport_size({'width': 390, 'height': 844})
    page.get_by_role('button', name='ساعت کامل', exact=True).click()
    assert page.locator('.clock-classroom').evaluate('el => el.scrollWidth <= el.clientWidth')
    assert page.locator('.clock-learning__steps').evaluate('el => el.scrollWidth <= el.clientWidth')
    assert not errors, errors
    browser.close()

print('PASS clock lesson ladder, full-hour and quarter readings, targeted quiz answer, answer concealment, quiz modes and mobile width; no browser errors.')
