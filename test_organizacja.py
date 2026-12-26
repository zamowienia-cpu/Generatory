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
    for slug in ('pilot','telefon','klucze','szuflada','przybornik','dokumenty'):
        page.goto(base+'druk-3d/'+slug+'/')
        page.wait_for_function('frame===0 && model')
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        initial=page.evaluate('canvas.toDataURL()')
        page.click('#closed')
        page.wait_for_function('frame===0')
        assert initial!=page.evaluate('canvas.toDataURL()')
        if slug=='szuflada':
            page.fill('[name=width]','170')
            page.fill('[name=depth]','116')
            assert '40 × 36 mm' in page.inner_text('#status')
        if slug=='telefon':
            page.fill('[name=slot]','32')
        with page.expect_download() as save:
            page.click('.primary')
        data=save.value.path().read_bytes()
        assert len(data)==84+50*struct.unpack_from('<I',data,80)[0]
        assert save.value.suggested_filename==slug+'.stl'
        page.fill('[name=wall]','0')
        assert page.is_disabled('.primary')
        page.click('[type=reset]')
        page.wait_for_function('model && !closed')
        assert not errors,errors
    browser.close()
server.shutdown()
