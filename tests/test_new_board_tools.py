"""Run with: python3 tests/test_new_board_tools.py (Vite dev server on port 3000)."""
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:3000/sama-board-source/samasarv'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL, wait_until='networkidle')
    page.wait_for_selector('.whiteboard-canvas')

    page.locator('.whiteboard-app-tool--instruments').click()
    page.get_by_role('button', name='کسر تصویری', exact=True).click()
    fraction = page.locator('[data-instrument-kind="fraction"]').last
    assert fraction.locator('.fraction-instrument__circle path').count() == 4
    circle = fraction.locator('.fraction-instrument__circle')
    circle_before = circle.bounding_box()
    assert circle_before['width'] >= 250, 'fraction diagram should be prominent before any manual resizing'
    settings_before = fraction.locator('.fraction-instrument__settings').bounding_box()
    assert settings_before['x'] + settings_before['width'] < circle_before['x'], 'fraction controls should stay to the left of the figure'
    fraction.hover()
    grip = fraction.locator('.board-instrument__resize').bounding_box()
    assert grip['width'] <= 16 and grip['height'] <= 16, 'fraction resize grip should be visually compact'
    assert abs(grip['x'] + grip['width'] - (circle_before['x'] + circle_before['width'])) < 70, 'fraction grip should sit beside its visible diagram'
    x, y = grip['x'] + grip['width']/2, grip['y'] + grip['height']/2
    page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x+45, y+45, steps=8); page.mouse.up()
    page.wait_for_timeout(100)
    circle_after = circle.bounding_box()
    assert circle_after['width'] > circle_before['width'] * 1.1, 'fraction circle should enlarge from its own grip'
    fraction.locator('.fraction-instrument__circle path').nth(1).click()
    assert fraction.locator('.fraction-instrument__heading output').inner_text() == '۲ / ۴'
    fraction.get_by_role('button', name='مستطیلی', exact=True).click()
    fraction.get_by_role('slider', name='مخرج کسر').evaluate('''el => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, '8');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }''')
    page.wait_for_timeout(100)
    assert fraction.locator('.fraction-instrument__rectangle button').count() == 8
    fraction.get_by_role('button', name='عمودی', exact=True).click()
    assert 'vertical' in fraction.locator('.fraction-instrument__rectangle').get_attribute('class')
    rectangle = fraction.locator('.fraction-instrument__rectangle')
    rectangle_before = rectangle.bounding_box()
    fraction.hover()
    grip = fraction.locator('.board-instrument__resize').bounding_box()
    x, y = grip['x'] + grip['width']/2, grip['y'] + grip['height']/2
    page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x+35, y+35, steps=8); page.mouse.up()
    page.wait_for_timeout(100)
    assert rectangle.bounding_box()['width'] > rectangle_before['width'] * 1.05, 'fraction rectangle should enlarge from its own grip'
    page.get_by_role('button', name='تکثیر وسیله انتخاب‌شده', exact=True).click()
    assert page.locator('[data-instrument-kind="fraction"]').count() == 2
    assert page.locator('.board-instrument__duplicate-button').count() == 0
    page.mouse.move(20, 20)
    page.wait_for_timeout(1200)
    assert page.locator('.board-instrument__remove-handle').nth(0).evaluate("el => getComputedStyle(el).visibility") == 'hidden'
    assert page.locator('.board-instrument__remove-handle').nth(1).evaluate("el => getComputedStyle(el).visibility") == 'hidden'
    page.locator('[data-instrument-kind="fraction"]').nth(1).hover()
    page.wait_for_timeout(200)
    assert page.locator('.board-instrument__remove-handle').nth(1).evaluate("el => getComputedStyle(el).visibility") == 'visible'

    page.locator('.whiteboard-app-tool--instruments').click()
    page.get_by_role('button', name='ساعت آموزشی تعاملی', exact=True).click()
    clock = page.locator('[data-instrument-kind="clock"]').last
    clock.get_by_label('ساعت', exact=True).fill('3')
    clock.get_by_label('دقیقه', exact=True).fill('45')
    presets = clock.locator('.instrument-clock-board__presets button')
    assert presets.count() == 4
    assert presets.nth(3).get_attribute('aria-pressed') == 'true'
    assert 'یک ربع به ساعت ۴ مانده است' in clock.locator('.instrument-clock-board__reading').inner_text()
    presets.nth(1).click()
    assert 'یک ربع از ساعت ۳ گذشته است' in clock.locator('.instrument-clock-board__reading').inner_text()
    presets.nth(3).click()
    clock.get_by_label('ثانیه', exact=True).fill('7')
    assert '۰۳:۴۵:۰۷' in clock.locator('.interactive-clock__digital').inner_text()
    assert clock.locator('.interactive-clock__hand--second').count() == 1
    clock.get_by_role('button', name='شروع', exact=True).click()
    page.wait_for_timeout(2300)
    assert clock.locator('.interactive-clock__digital').inner_text() != '۰۳:۴۵:۰۷'
    clock.get_by_role('button', name='توقف', exact=True).click()
    page.get_by_role('button', name='تکثیر وسیله انتخاب‌شده', exact=True).click()
    assert page.locator('[data-instrument-kind="clock"]').count() == 2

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
    assert saved['version'] == 1
    saved_fraction = next(item for item in saved['instruments'] if item['kind'] == 'fraction')
    saved_clock = next(item for item in saved['instruments'] if item['kind'] == 'clock')
    assert saved_fraction['fractionModel'] == 'rectangle'
    assert saved_fraction['fractionDenominator'] == 8
    assert saved_fraction['fractionOrientation'] == 'vertical'
    assert saved_clock['clockRunning'] is False

    page.reload(wait_until='networkidle')
    page.wait_for_function("document.querySelectorAll('[data-instrument-kind=\"fraction\"]').length === 2 && document.querySelectorAll('[data-instrument-kind=\"clock\"]').length === 2")
    restored_fraction = page.locator('[data-instrument-kind="fraction"]').first
    assert restored_fraction.locator('.fraction-instrument__rectangle button').count() == 8
    assert 'vertical' in restored_fraction.locator('.fraction-instrument__rectangle').get_attribute('class')

    assert not errors, errors
    browser.close()
print('PASS fraction circle/rectangle enlargement, coloring/count, denominator, orientation and duplication; clock time/seconds, ticking, stop and duplication; no page errors.')
