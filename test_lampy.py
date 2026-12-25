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

def validate(parts):
    for part in parts:
        polygon=Polygon(part['body'],part['holes'])
        assert polygon.is_valid and polygon.area>0,(link,part['name'])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=800))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'?kategoria=lampy')
    links=page.locator('.lamps a').evaluate_all('a=>a.map(e=>e.href)')
    assert len(links)==15
    for link in links:
        page.goto(link)
        assert page.evaluate('document.documentElement.scrollWidth<=320')
        for t,k in [(3,0),(3.2,.18),(6,.5)]:
            page.fill('[name=ply]',str(t))
            page.fill('[name=kerf]',str(k))
            f=page.evaluate('file && ({parts:file.parts,p:file.p,radial:file.radial,tab:file.tabWidth})')
            assert f,(link,page.inner_text('#status'))
            parts,p=f['parts'],f['p']
            validate(parts)
            n=p['ribs'] if f['radial'] else 4
            assert len(parts)==n+2 and len(parts[-2]['holes'])==(n if f['radial'] else 8)
            assert parts[-2]['holes']==parts[-1]['holes'][:-1]
            slot=parts[-2]['holes'][-1]
            from math import dist
            assert isclose(dist(*slot[:2])+k,f['tab']+p['clearance'])
            assert isclose(dist(*slot[1:3])+k,t+p['clearance'])
            assert isclose(parts[n-1]['body'][3][0]-parts[n-1]['body'][2][0]-k,f['tab'])
        with page.expect_download() as save:
            page.click('.primary')
        svg=save.value.path().read_text()
        assert 'www.fajnafabryka.pl' in svg and svg==page.evaluate('file.svg')
        g=ET.fromstring(svg).find('{*}g')
        assert g.get('stroke')=='#ff0000' and g.get('stroke-width')=='0.01'
        with page.expect_download() as save:
            page.click('#png')
        assert save.value.path().read_bytes().startswith(b'\x89PNG')
        page.select_option('[name=scope]','sample')
        sample=page.evaluate('file.parts')
        assert len(sample)==2 and page.locator('#scene path').count()==3
        validate(sample)
        assert isclose(sample[0]['body'][3][0]-sample[0]['body'][2][0]-k,f['tab'])
        assert isclose(dist(*sample[1]['holes'][0][:2])+k,f['tab']+p['clearance'])
        page.fill('[name=opening]','300')
        assert page.locator('.primary').is_disabled()
        print(p['shape'],flush=True)
    assert not errors,errors
    browser.close()
server.shutdown()
