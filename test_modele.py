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
    icons=list(Path('generatory/modele').glob('*.svg'))
    assert len(icons)==25
    for icon in icons:
        page.goto(base+'modele/'+icon.stem+'/')
        assert page.evaluate('illustration(file)')==icon.read_text().strip()
        page.fill('[name=ply]','3.2')
        page.fill('[name=clearance]','0.1')
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        count=4 if icon.stem in ('auto','bus','tir','pickup','woz','kamper','lokomotywa') else 3
        assert len(group)==count and group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        # Slots in both orientations meet at the same plane and include the kerf.
        for part in page.evaluate('file.parts'):
            points=part['body']
            edges=list(zip(points,points[1:]+points[:1]))
            slots=[(x+u)/2 for (x,y),(u,v) in edges
                   if abs(y-v)<1e-6 and abs(abs(x-u)-3.12)<1e-6 and abs(y-77.5)<.1]
            expected=[137.5,62.5] if part['holes'] else ([-25,25] if count==4 else [0])
            assert len(slots)==len(expected) and all(abs(x-u)<1e-6 for x,u in zip(slots,expected)),icon
    page.fill('[name=width]','120')
    page.fill('[name=ply]','8')
    assert page.is_disabled('.primary')
    browser.close()
server.shutdown()
