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
import re

def check(svg,expected):
    root=ET.fromstring(svg)
    assert 'www.fajnafabryka.pl' in svg and root.get('width').endswith('mm')
    path=root.find('{*}path')
    assert path.get('stroke')=='#ff0000' and path.get('stroke-width')=='0.01'
    rings=[]
    for d in re.findall('M([^Z]+)Z',path.get('d')):
        q=Polygon([tuple(map(float,p.split(','))) for p in d.split('L')])
        assert q.is_valid and q.area>0, (case,q.bounds)
        rings.append(q)
    material=Polygon()
    for ring in rings:
        material=material.symmetric_difference(ring)
    assert material.is_valid
    count=1 if material.geom_type=='Polygon' else len(material.geoms)
    assert count==expected,(case,count,expected)
    return material

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
    page.goto(base+'?kategoria=napisy')
    links=page.locator('.lettering a').evaluate_all('a=>a.map(e=>e.href)')
    assert len(links)==6
    for link in links:
        page.goto(link)
        key=page.input_value('[name=shape]')
        case=key;print(key,flush=True)
        count=2 if key=='podstawka' else 3 if key=='litery' else 1
        assert page.evaluate('document.documentElement.scrollWidth<=320')
        with page.expect_download() as save:
            page.click('.primary')
        material=check(save.value.path().read_text(),count)
        if key=='podstawka':
            baseplate=max(material.geoms,key=lambda q:q.bounds[3])
            x,y,u,v=baseplate.interiors[0].bounds
            assert abs(v-y-3.15)<.001 and abs(u-x-90.15)<.001
        with page.expect_download() as save:
            page.click('#png')
        assert save.value.path().read_bytes().startswith(b'\x89PNG')
        page.click('#flat')
        if key=='topper':
            page.fill('[name=text]','Anna')
            page.select_option('[name=font]','Sans')
            page.fill('[name=width]','180')
            page.fill('[name=kerf]','0.15')
            check(page.evaluate('file.svg'),1)
        for font in ['Sans','Serif','pisany']:
            for kerf in [0,.15]:
                case=(key,font,kerf)
                page.select_option('[name=font]',font)
                page.fill('[name=text]','AWO' if key=='litery' else 'Żółć i Jaś')
                page.fill('[name=kerf]',str(kerf))
                assert page.is_enabled('.primary'),(case,page.inner_text('#status'))
                check(page.evaluate('file.svg'),count)
        page.fill('[name=text]','')
        assert page.is_disabled('.primary')
        page.fill('[name=text]','🚲')
        assert page.is_disabled('#png')
        page.click('button[type=reset]')
        page.wait_for_function('file!==null')
    page.fill('[name=text]','Ola ♥')
    page.select_option('[name=shape]','topper')
    page.wait_for_url(links[0])
    assert page.input_value('[name=text]')=='Ola ♥'
    assert not errors,errors
    browser.close()
server.shutdown()
print('OK')
