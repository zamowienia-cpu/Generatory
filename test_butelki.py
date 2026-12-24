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
from shapely.geometry import Polygon
from math import isclose

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page()
    page.goto(base+'?kategoria=butelki')
    links=page.locator('.bottles a').evaluate_all('a=>a.map(e=>e.href)')
    assert len(links)==10
    for link in links:
        page.goto(link)
        for t,k in [(6,0),(3.2,.16),(12,.35)]:
            page.fill('[name=ply]',str(t))
            page.fill('[name=kerf]',str(k))
            f=page.evaluate('file')
            assert f,link
            cols,rows=f['cols'],f['rows']
            assert isclose(f['outer'][0],cols*f['w']+(cols+1)*t)
            assert isclose(f['outer'][1],rows*f['d']+(rows+1)*t)
            assert len(f['parts'])==4+cols*rows+(cols+1 if 'Wieko' in f['svg'] else 0)
            for part in f['parts']:
                assert Polygon(part['body'],part['holes']).is_valid,(link,part['name'])
                if part['name']=='Wkładka wieka':
                    assert isclose(part['w']-k,f['w']-1) and isclose(part['h']-k,f['d']-1)
        page.click('#flat')
        with page.expect_download() as download:
            page.click('.primary')
        svg=download.value.path().read_text()
        assert 'www.fajnafabryka.pl' in svg and svg==f['svg']
        assert ET.fromstring(svg).find('{*}g').get('stroke')=='#ff0000'
        with page.expect_download() as download:
            page.click('#png')
        assert download.value.path().read_bytes().startswith(b'\x89PNG')
    browser.close()
    print('OK',len(links))
