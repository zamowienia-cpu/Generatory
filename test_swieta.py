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
    for icon in Path('generatory/swieta').glob('*.svg'):
        if icon.stem=='numery':continue
        page.goto(base+'swieta/'+icon.stem+'/')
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
        kind=page.evaluate('file.type')
        assert len(parts)==len(group)==dict(cross=2,stand=2,led=5,calendar=1,hang=1)[kind]
        if kind=='cross':
            points=parts[0]['body']
            assert isclose(points[2][0]-points[1][0]+.18,3.1)
            assert isclose(points[1][1]-points[0][1],page.evaluate('file.p.height')/2)
        if kind=='calendar':
            assert len(group[0].findall('{*}path'))==28
            assert len(page.evaluate('motif(file.p.shape).ties'))==26
        files.add(page.evaluate('file.paths'))
        page.fill('[name=ply]','1')
        page.fill('[name=kerf]','0.5')
        assert page.is_disabled('#nest') and page.is_disabled('.primary')
    assert len(files)==25
    page.goto(base+'swieta/zamiec/')
    page.fill('[name=width]','600')
    page.fill('[name=height]','40')
    page.fill('[name=kerf]','0.99')
    assert page.is_disabled('#png')
    page.goto(base+'swieta/las/')
    page.fill('[name=diameter]','25')
    assert page.is_disabled('#png')
    page.click('[type=reset]')
    page.wait_for_selector('#scene svg')
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    page.goto(base+'swieta/numery.svg')
    assert page.locator('g text').all_text_contents()==list(map(str,range(1,25)))
    browser.close()
server.shutdown()
