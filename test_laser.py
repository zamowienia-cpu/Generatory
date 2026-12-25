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
links=[node.text for node in ET.parse('generatory/sitemap.xml').findall('.//{*}loc')]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    catalog=browser.new_page(viewport=dict(width=1280,height=900))
    catalog.goto(base)
    tiles=catalog.locator('.projects:not(.boxes):not(.shapes):not(.flex):not(.trays):not(.racks):not(.bottles):not(.lettering):not(.lamps):not(.screens) a.tile')
    assert tiles.count()==10
    assert catalog.evaluate('Array.from(document.images).every(i=>i.naturalWidth)')
    for link in tiles.evaluate_all('links=>links.map(a=>a.getAttribute("href"))'):
        print(link,flush=True)
        page=browser.new_page(viewport=dict(width=320,height=820))
        page.set_default_timeout(12000)
        page.on('pageerror',lambda e: print(e))
        page.goto(base+link)
        assert page.locator('[rel=canonical]').get_attribute('href') in links
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        assert page.is_enabled('.primary'),page.inner_text('#status')
        if page.locator('[name=text]').count():
            page.fill('[name=text]','Łódź')
        page.select_option('select[name=stroke]','0.10')
        with page.expect_download() as result:
            page.click('.primary')
        svg=ET.parse(result.value.path())
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        cut=svg.find('./{*}g[@id="ciecie"]')
        assert len(cut)>0 and cut.get('stroke-width')=='0.10' and cut.get('stroke')=='#ff0000'
        assert not svg.findall('.//{*}text')
        with page.expect_download() as result:
            page.click('#png')
        assert result.value.path().read_bytes().startswith(b'\x89PNG')
        page.fill('input[name=w]','0')
        assert page.is_disabled('.primary')
        page.click('button[type=reset]')
        page.wait_for_selector('.primary:enabled')
        page.close()
    browser.close()
server.shutdown()
