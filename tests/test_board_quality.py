"""Real UI regression checks. Start the app on port 3000, then run this file."""
import json
import os
import struct
import tempfile
import zlib
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('BOARD_TEST_URL', 'http://127.0.0.1:3000/sama-board-source/samasarv')

def ready(page):
    page.goto(URL)
    expect(page.locator('.whiteboard-main')).not_to_have_attribute('inert', '')

def settle(page):
    page.wait_for_timeout(750)

def add(page, name):
    page.locator('.whiteboard-app-tool--instruments').click()
    page.locator('.whiteboard-instrument-list').get_by_role('button', name=name, exact=True).click()
    settle(page)

def drag(page, locator, dx, dy):
    box = locator.bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+dx,y+dy,steps=10); page.mouse.up()
    settle(page)

def ink(page):
    return page.locator('canvas').evaluate("el => el.toDataURL()")

def png_bytes(width=400, height=200):
    def chunk(kind,data):
        return struct.pack('!I',len(data)) + kind + data + struct.pack('!I',zlib.crc32(kind+data))
    raw = b''.join(b'\x00'+b'\x18\x8b\xc5'*width for _ in range(height))
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',width,height,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')

def pdf_bytes():
    objects = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        b'<< /Length 42 >>\nstream\nBT /F1 18 Tf 50 100 Td (Sama PDF) Tj ET\nendstream',
    ]
    out = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); offsets = [0]
    for number, obj in enumerate(objects, 1):
        offsets.append(len(out)); out.extend(f'{number} 0 obj\n'.encode()); out.extend(obj); out.extend(b'\nendobj\n')
    xref = len(out); out.extend(f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode())
    for offset in offsets[1:]: out.extend(f'{offset:010d} 00000 n \n'.encode())
    out.extend(f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF'.encode())
    return bytes(out)

def upload(page):
    page.locator('input[accept="image/*"]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':png_bytes()})
    expect(page.locator('.crop-modal')).to_be_visible()
    page.get_by_role('button', name='برش و افزودن به تخته', exact=True).click()
    expect(page.locator('.whiteboard-image-item')).to_have_count(1)
    settle(page)

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))
    ready(page)
    blank = ink(page)
    canvas = page.locator('canvas').bounding_box()
    page.mouse.move(canvas['x']+80,canvas['y']+70); page.mouse.down()
    page.mouse.move(canvas['x']+220,canvas['y']+130,steps=12); page.mouse.up()
    settle(page)
    assert ink(page) != blank, 'drawing must create real canvas ink'
    upload(page)
    image = page.locator('.whiteboard-image-item')
    box = image.bounding_box()
    # Borders contribute 4px to each side; the actual img must retain 2:1.
    actual = image.locator('img').bounding_box()
    assert abs(actual['width']/actual['height']-2) < .02
    drag(page,image.locator('.whiteboard-image-resize'),60,30)
    assert image.bounding_box()['width'] > box['width'], 'mouse image enlargement'
    box = image.bounding_box()
    drag(page,image.locator('.whiteboard-image-resize'),-60,-30)
    assert image.bounding_box()['width'] < box['width'], 'mouse image shrink'
    actual = image.locator('img').bounding_box()
    assert abs(actual['width']/actual['height']-2) < .02
    drag(page,image,90,40)
    assert image.bounding_box()['x'] > box['x']+40, 'image drag'
    page.locator('.whiteboard-tools').get_by_role('button',name='قلم',exact=True).click()
    target = image.locator('img').bounding_box()
    x,y = target['x']+target['width']/2,target['y']+target['height']/2
    page.mouse.click(x,y)
    alpha = page.locator('canvas').evaluate('''(el,point) => {
        const r=el.getBoundingClientRect();
        return el.getContext('2d').getImageData(Math.floor((point.x-r.x)*el.width/r.width),Math.floor((point.y-r.y)*el.height/r.height),1,1).data[3];
    }''',{'x':x,'y':y})
    assert alpha > 0, 'pen must draw on top of uploaded image'
    settle(page)
    page.locator('.whiteboard-tools').get_by_role('button',name='انتخاب',exact=True).click()
    add(page,'نقاله')
    tool = page.locator('[data-instrument-kind="protractor"]')
    # Move by dragging the card itself; directional buttons are intentionally absent.
    drag(page, tool, 40, 20)
    previous_session_ink = ink(page)
    page.reload(); expect(page.locator('.whiteboard-main')).not_to_have_attribute('inert','')
    expect(image).to_have_count(1); expect(tool).to_have_count(1)
    assert ink(page) == previous_session_ink, 'reload must restore the saved board'
    preserved_ink = ink(page)
    page.locator('.whiteboard-tools').get_by_role('button',name='انتخاب',exact=True).click()
    image.get_by_role('button',name='حذف تصویر',exact=True).click(); settle(page)
    expect(image).to_have_count(0)
    page.locator('.whiteboard-app-tool--undo').click(); settle(page); expect(image).to_have_count(1)
    page.locator('.whiteboard-app-tool--redo').click(); settle(page); expect(image).to_have_count(0)
    page.locator('.whiteboard-app-tool--undo').click(); settle(page)
    tool.click()
    tool.get_by_role('button',name='حذف نقاله',exact=True).click(); settle(page); expect(tool).to_have_count(0)
    page.keyboard.press('Control+z'); settle(page); expect(tool).to_have_count(1)
    page.keyboard.press('Control+Shift+z'); settle(page); expect(tool).to_have_count(0)
    page.keyboard.press('Control+z'); settle(page)
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='پاک‌کردن نوشته‌ها',exact=True).click(); settle(page)
    assert ink(page) == blank, 'clear removes only drawing'
    expect(image).to_have_count(1); expect(tool).to_have_count(1)
    page.locator('.whiteboard-app-tool--undo').click(); settle(page)
    assert ink(page) == preserved_ink, 'clear must be undoable'
    print('PASS image mouse resize/drag/aspect, pen over image, whole-scene history and autosave',flush=True)
    with page.expect_download(timeout=30000) as download:
        page.locator('.whiteboard-app-tool--save').click()
    backup_path = os.path.join(tmp,'board.json'); download.value.save_as(backup_path)
    with open(backup_path) as handle: scene = json.load(handle)
    assert len(scene['images']) == 1 and len(scene['instruments']) == 1 and scene['instruments'][0]['kind'] == 'protractor' and scene['drawing'] == preserved_ink
    image.get_by_role('button',name='حذف تصویر',exact=True).click(); settle(page)
    page.once('dialog',lambda dialog:dialog.accept())
    page.locator('input[accept="application/json,.json"]').set_input_files(backup_path)
    expect(image).to_have_count(1); settle(page)
    assert ink(page) == preserved_ink
    page.locator('input[accept="application/json,.json"]').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
    expect(page.locator('.whiteboard-canvas__hint')).to_contain_text('معتبر نیست')
    with page.expect_download(timeout=30000) as download:
        page.locator('.whiteboard-app-tool--export').click()
    export_path = os.path.join(tmp,'board.png'); download.value.save_as(export_path)
    with open(export_path,'rb') as handle: exported = handle.read()
    assert exported.startswith(b'\x89PNG\r\n\x1a\n') and len(exported)>10000
    width,height = struct.unpack('!2I',exported[16:24]); assert width>500 and height>200
    print('PASS real PNG download, complete backup download/restore and invalid file handling',flush=True)
    add(page,'فقط هزارگان')
    blocks = page.locator('[data-instrument-kind="cuisenaire"]')
    blocks.locator('[data-base-ten-value="1000"]').dblclick(); settle(page)
    expect(blocks.locator('[data-base-ten-value="100"]')).to_have_count(10)
    blocks.locator('[data-base-ten-value="100"]').first.dblclick(); settle(page)
    expect(blocks.locator('[data-base-ten-value="100"]')).to_have_count(9)
    expect(blocks.locator('[data-base-ten-value="10"]')).to_have_count(10)
    assert not errors, errors
    print('PASS independent base-ten double-click splits preserve 1000',flush=True)
    page.locator('input[accept="application/pdf,.pdf"]').set_input_files({'name':'lesson.pdf','mimeType':'application/pdf','buffer':pdf_bytes()})
    expect(page.locator('.pdf-modal')).to_be_visible()
    expect(page.locator('.pdf-viewer-controls strong')).to_contain_text('صفحهٔ 1 از 1')
    expect(page.get_by_role('button', name='صفحهٔ بعد')).to_be_disabled()
    expect(page.locator('.pdf-viewer-zoom output')).to_have_text('100٪')
    page.get_by_role('button', name='بزرگ‌نمایی PDF').click()
    expect(page.locator('.pdf-viewer-zoom output')).to_have_text('115٪')
    page.get_by_role('button', name='انتخاب صفحه و افزودن به تخته', exact=True).click()
    expect(page.locator('.whiteboard-image-item')).to_have_count(2)
    page.locator('.whiteboard-image-item').last.get_by_role('button', name='حذف تصویر', exact=True).click()
    expect(page.locator('.whiteboard-image-item')).to_have_count(1)
    print('PASS local PDF import, internal viewer and page controls',flush=True)
    mobile_context = browser.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
    mobile = mobile_context.new_page(); ready(mobile); upload(mobile)
    mobile_image = mobile.locator('.whiteboard-image-item')
    handle = mobile_image.locator('.whiteboard-image-resize').bounding_box()
    x,y = handle['x']+handle['width']/2,handle['y']+handle['height']/2
    before = mobile_image.bounding_box()['width']
    cdp = mobile_context.new_cdp_session(mobile)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for step in range(1,9):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+step*2,'y':y+step}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); settle(mobile)
    assert mobile_image.bounding_box()['width'] > before, 'real touch image resize'
    actual = mobile_image.locator('img').bounding_box(); assert abs(actual['width']/actual['height']-2) < .02
    add(mobile,'فقط هزارگان')
    mobile.locator('[data-base-ten-value="1000"]').dblclick(); settle(mobile)
    expect(mobile.locator('[data-base-ten-value="100"]')).to_have_count(10)
    mobile.locator('[data-base-ten-value="100"]').first.dblclick(); settle(mobile)
    expect(mobile.locator('[data-base-ten-value="10"]')).to_have_count(10)
    mobile.locator('[data-base-ten-value="10"]').first.tap(); settle(mobile)
    expect(mobile.locator('[data-base-ten-value="1"]')).to_have_count(10)
    for width in [375,768,1024,1440]:
        mobile.set_viewport_size({'width':width,'height':900}); settle(mobile)
        assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'overflow at {width}'
    print('PASS real touch image resize and base-ten split, no overflow at 375/768/1024/1440',flush=True)
    browser.close()
print('All board quality regressions passed.')
