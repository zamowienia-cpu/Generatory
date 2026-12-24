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
from shapely import Polygon, MultiLineString
from pathlib import Path

def check(parts):
    for part in parts:
        polygon=Polygon(part['body'],part['holes'])
        assert polygon.is_valid and polygon.area>0,part['name']
        if part['lines']:
            cuts=MultiLineString(part['lines'])
            assert cuts.is_simple and polygon.contains(cuts) and polygon.boundary.disjoint(cuts),part['name']

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(12000)
    page.goto(base+'?kategoria=flex')
    links=page.locator('.tile:visible').evaluate_all('nodes=>nodes.map(a=>a.href)')
    assert len(set(links))==14
    for link in links:
        slug=link.rstrip('/').split('/')[-1]
        print(slug,flush=True)
        page.goto(link)
        assert page.input_value('[name=shape]')==slug
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        assert page.is_enabled('.primary'),page.inner_text('#status')
        check(page.evaluate('file.parts'))
        page.click('#flat')
        page.fill('[name=kerf]','0.15')
        check(page.evaluate('file.parts'))
        assert page.locator('#scene path').count()>1
        with page.expect_download() as download:
            page.click('.primary')
        svg=ET.parse(download.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        assert svg.find('{*}g').attrib['stroke-width']=='0.01'
        assert svg.find('{*}g').attrib['stroke']=='#ff0000'
        assert len(svg.find('{*}g'))==page.evaluate('file.parts.length')
        if slug=='chlebak':
            with page.expect_download() as sample:
                page.click('#sample')
            assert len(ET.parse(sample.value.path()).find('{*}g'))==1
        if slug not in ('roleta','koszyk','probka'): continue
        with page.expect_download() as png:
            page.click('#png')
        assert Path(png.value.path()).read_bytes().startswith(b'\x89PNG')
        page.fill('[name=pitch]','0')
        assert page.is_disabled('.primary')
        page.click('button[type=reset]')
        page.wait_for_selector('.primary:enabled')
    browser.close()
server.shutdown()
