"""Run with: python3 tests/test_instruments.py (pip install playwright if needed)."""
import math
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:3000/sama-board-source/samasarv'

def add(page, name):
    page.locator('.whiteboard-app-tool--instruments').click()
    page.locator('.whiteboard-instrument-list').get_by_role('button', name=name, exact=True).click()

def set_range(locator, value):
    locator.evaluate('''(el, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, String(value));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }''', value)

def drag_mouse(page, handle, dx, dy):
    root = handle.locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' board-instrument ')]")
    root.hover()
    page.wait_for_timeout(200)
    box = handle.bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x+dx,y+dy,steps=12)
    page.mouse.up()

def shrink_mouse(page, item, handle, distance=30):
    item.hover()
    page.wait_for_timeout(120)
    grip = handle.bounding_box()
    visual = item.locator('.board-instrument__rotating-visual').bounding_box()
    x, y = grip['x'] + grip['width']/2, grip['y'] + grip['height']/2
    cx, cy = visual['x'] + visual['width']/2, visual['y'] + visual['height']/2
    radius = math.hypot(cx-x, cy-y) or 1
    dx, dy = (cx-x)/radius*distance, (cy-y)/radius*distance
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+dx,y+dy,steps=12); page.mouse.up()

def style_scale(item):
    return item.evaluate("el => Number(el.style.transform.match(/scale\\(([^)]+)\\)/)[1])")

def style_rotation(item):
    return item.locator('.board-instrument__rotating-visual').get_attribute('style')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(URL)
    page.wait_for_selector('.whiteboard-canvas')
    assert page.locator('.whiteboard-app-tool--tools').count() == 0
    assert page.locator('.whiteboard-tool-panel').count() == 0
    for name, kind in [('نقاله','protractor'), ('پرگار','compass'), ('گونیا ۴۵–۴۵–۹۰','triangle'), ('گونیا ۳۰–۶۰–۹۰','triangle3060')]:
        add(page, name)
        item = page.locator(f'[data-instrument-kind="{kind}"]')
        assert item.locator('svg[role="img"]').count() == 1
        if kind == 'protractor':
            assert 'نیم‌دایره‌ای ۱۸۰ درجه' in item.locator('svg[role="img"]').get_attribute('aria-label')
            assert item.get_by_label('زاویه نقاله').get_attribute('max') == '180'
        before = style_scale(item)
        drag_mouse(page, item.locator('.board-instrument__resize'), 30, 25)
        page.wait_for_timeout(100)
        assert style_scale(item) > before, f'{kind} mouse enlargement failed'
        before = style_scale(item)
        shrink_mouse(page, item, item.locator('.board-instrument__resize'))
        page.wait_for_timeout(100)
        assert style_scale(item) < before, f'{kind} mouse shrinking failed'
        assert item.locator('.board-instrument__controls').count() == 0
        assert item.locator('.board-instrument__rotation-control').count() == 0
        assert item.get_by_role('button', name='حرکت به راست', exact=True).count() == 0
        assert item.get_by_role('button', name='بزرگ‌تر', exact=True).count() == 0
        assert item.get_by_role('button', name='کوچک‌تر', exact=True).count() == 0
        stage = item.locator('.board-instrument__visual-stage').bounding_box()
        handle = item.locator('.board-instrument__rotate-handle').bounding_box()
        cx, cy = stage['x'] + stage['width']/2, stage['y'] + stage['height']/2
        hx, hy = handle['x']+handle['width']/2, handle['y']+handle['height']/2
        page.mouse.move(hx,hy); page.mouse.down()
        radius = math.hypot(hx-cx,hy-cy)
        page.mouse.move(cx+radius,cy,steps=12); page.mouse.up()
        page.wait_for_timeout(100)
        visual_rotation = style_rotation(item)
        assert 'rotate(' in visual_rotation and 'rotate(0deg)' not in visual_rotation, f'{kind} rotate handle failed: {visual_rotation}'
        if kind == 'protractor':
            for angle in [0, 90, 180]:
                set_range(item.get_by_label('زاویه نقاله'), angle)
                page.wait_for_timeout(50)
                assert item.locator('.board-instrument__angle-control output').inner_text() == str(angle).translate(str.maketrans('0123456789','۰۱۲۳۴۵۶۷۸۹'))+'°'
        item.hover()
        item.get_by_role('button',name=f'حذف {name}',exact=True).click()
        print('PASS desktop', kind, flush=True)
    page.locator('.whiteboard-app-tool--instruments').click()
    for label, model, cells in [('یکان و دهگان', 'onesTens', 2), ('تا صدگان', 'hundreds', 3), ('تا هزارگان', 'thousands', 6), ('تا میلیون', 'millions', 9), ('تا میلیارد', 'billions', 12)]:
        page.locator('.place-value-menu').get_by_role('button', name=label, exact=True).click()
        item = page.locator('[data-instrument-kind="placeValue"]').last
        table = item.locator(f'.instrument-placevalue--{model}')
        assert table.locator('.placevalue-cell').count() == cells, f'{model} column count'
        assert table.locator('.placevalue-cell').first.locator('strong').inner_text() == ('صدگان' if cells > 2 else 'دهگان')
        item.hover()
        item.get_by_role('button', name='حذف جدول ارزش مکانی', exact=True).click()
        page.locator('.whiteboard-app-tool--instruments').click()
    print('PASS place-value models from ones/tens through billions', flush=True)
    assert not errors, errors
    context = browser.new_context(viewport={'width':375,'height':812}, is_mobile=True, has_touch=True)
    mobile = context.new_page()
    mobile.goto(URL)
    add(mobile, 'گونیا ۴۵–۴۵–۹۰')
    tool = mobile.locator('[data-instrument-kind="triangle"]')
    cdp = context.new_cdp_session(mobile)
    item_box = tool.bounding_box()
    item_x, item_y = item_box['x'] + item_box['width']/2, item_box['y'] + item_box['height']/2
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':item_x,'y':item_y}]})
    cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    mobile.wait_for_timeout(100)
    box = tool.locator('.board-instrument__resize').bounding_box()
    x, y = box['x']+box['width']/2, box['y']+box['height']/2
    before = style_scale(tool)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for step in range(1,9):
        cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':x+step*2,'y':y+step*2}]})
    cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    mobile.wait_for_timeout(100)
    assert style_scale(tool) > before, 'touch enlargement failed'
    assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'mobile horizontal overflow'
    print('PASS mobile real touch resize and no horizontal overflow', flush=True)
    browser.close()
print('All interaction checks passed.')
