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
from math import isclose

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=375,height=800))
    page.set_default_timeout(15000)
    files=set()
    for icon in Path('generatory/stojaki').glob('*.svg'):
        page.goto(base+'stojaki/'+icon.stem+'/')
        assert page.evaluate('illustration(file)')==icon.read_text().strip()
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        parts=page.evaluate('file.parts')
        bars=page.evaluate('file.bars')
        assert len(parts)==len(group)==2+len(bars)+page.evaluate('file.caps.length')
        for side in parts[-2:]:
            assert len(side['holes'])==len(bars)
            for rail,slot in zip(bars,side['holes']):
                assert isclose(slot[1][0]-slot[0][0]+.18,rail['b']/2+.1)
                assert isclose(slot[2][1]-slot[1][1]+.18,3.1)
        files.add(page.evaluate('file.paths'))
        page.fill('[name=ply]','1')
        page.fill('[name=kerf]','0.5')
        assert page.is_disabled('#nest') and page.is_disabled('.primary')
    assert len(files)==12
    page.click('[type=reset]')
    page.wait_for_selector('#scene svg')
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    browser.close()
server.shutdown()
