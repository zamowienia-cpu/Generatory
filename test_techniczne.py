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
from pathlib import Path

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=375,height=800))
    page.set_default_timeout(15000)
    counts=dict(kolo=1,para=2,listwa=1,kolnierz=1,podkladka=6,dystans=4,szesciokat=4,okrag=1,siatka=1,fasolki=1,silnik=1,grzebien=1)
    for model,count in counts.items():
        page.goto(base+'techniczne/'+model+'/')
        assert page.evaluate('illustration(file)')==Path('generatory/techniczne/'+model+'.svg').read_text().strip()
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert len(group)==count and group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        holes=dict(kolnierz=9,siatka=24,fasolki=12)
        if model in holes:
            assert page.evaluate('file.parts[0].holes.length')==holes[model], model
        if model=='grzebien':
            assert page.evaluate('file.scene[0].engrave.length > 0')
        if model=='para':
            assert page.evaluate('file.scene[1].x===60')
            with page.expect_download() as png:
                page.click('#png')
            assert png.value.path().read_bytes().startswith(b'\x89PNG')
            page.fill('[name=kerf]', '0.6')
            assert page.is_disabled('.primary')
    browser.close()
server.shutdown()
