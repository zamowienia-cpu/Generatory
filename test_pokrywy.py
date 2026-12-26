from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/generatory/'
import struct
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    for slug in ('nasuwana','zatrzask','gwint'):
        page.goto(base+'druk-3d/'+slug+'/')
        page.wait_for_function('frame===0 && model')
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        initial=page.evaluate('canvas.toDataURL()')
        page.click('#closed')
        page.wait_for_function('frame===0')
        assert initial!=page.evaluate('canvas.toDataURL()')
        page.locator('canvas').press('ArrowRight')
        page.wait_for_function('frame===0')
        assert page.evaluate('angle!==.58')
        page.fill('[name=height]','64')
        for part in ('body','lid'):
            with page.expect_download() as save:
                page.click('[data-part='+part+']')
            data=save.value.path().read_bytes()
            count=struct.unpack_from('<I',data,80)[0]
            assert b'www.fajnafabryka.pl' in data[:80] and len(data)==84+50*count
            top=max(max(f[5],f[8],f[11]) for f in struct.iter_unpack('<12fH',data[84:]))
            assert top==(64 if part=='body' else 14 if slug=='gwint' else 12)
        page.fill('[name=height]','0')
        assert page.is_disabled('.primary')
        page.click('[type=reset]')
        page.wait_for_function('model?.h===50')
        assert not errors,errors
    browser.close()
server.shutdown()
