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
from shapely import Polygon
from pathlib import Path

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(12000)
    page.goto(base+'?kategoria=kuwety')
    links=page.locator('.tile:visible').evaluate_all('nodes=>nodes.map(a=>a.href)')
    assert len(set(links))==6
    for link in links:
        slug={'na-dokumenty-a4':'a4','na-dokumenty-a5':'a5','a4-poziomo':'pozioma','na-srubki':'sruby','na-wkrety-z-przegrodami':'kanaly','organizer-na-drobiazgi':'siatka'}[link.rstrip('/').split('/')[-1]]
        print(slug,flush=True)
        page.goto(link)
        assert page.input_value('[name=shape]')==slug
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        assert page.is_enabled('.primary'),page.inner_text('#status')
        page.click('#flat')
        for thickness in [2,3,5]:
            page.fill('[name=ply]',str(thickness))
            for kerf in ['0','0.15','0.3']:
                page.fill('[name=kerf]',kerf)
                parts=page.evaluate('file.parts')
                assert len(parts)=={'siatka':11,'kanaly':7}.get(slug,5)
                for part in parts:
                    poly=Polygon(part['body'])
                    assert poly.is_valid and poly.area>0,part['name']
        if slug=='siatka':
            page.fill('[name=rows]','4')
            page.fill('[name=cols]','6')
            assert page.evaluate('file.parts.length')==13
            assert '24 szt.' in page.inner_text('#status')
        with page.expect_download() as dl:
            page.click('.primary')
        svg=ET.parse(dl.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert group.get('stroke-width')=='0.01' and group.get('stroke')=='#ff0000'
        assert len(group)==page.evaluate('file.parts.length')
        assert all(p.get('d').endswith('Z') for p in svg.findall('.//{*}path'))
        if slug=='a4':
            with page.expect_download() as png:
                page.click('#png')
            assert Path(png.value.path()).read_bytes().startswith(b'\x89PNG')
            page.fill('[name=width]','209')
        elif slug=='siatka':
            page.fill('[name=rows]','13')
        else:
            page.fill('[name=front]','230')
        assert page.is_disabled('.primary')
        page.click('button[type=reset]')
        page.wait_for_selector('.primary:enabled')
    browser.close()
server.shutdown()
