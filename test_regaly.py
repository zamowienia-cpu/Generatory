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
    page=browser.new_page(viewport=dict(width=320,height=720))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'?kategoria=regaly')
    links=page.locator('.racks a').evaluate_all('a=>a.map(e=>e.href)')
    assert len(links)==12
    for link in links:
        page.goto(link)
        assert page.evaluate('document.documentElement.scrollWidth<=320'),link
        assert page.evaluate('file.p.shape===document.documentElement.dataset.model')
        for k in (0,.18):
            page.fill('[name=kerf]',str(k))
            f=page.evaluate('file')
            assert f,link
            p=f['p']
            assert 'www.fajnafabryka.pl' in f['svg']
            assert ET.fromstring(f['svg']).find('{*}g').get('stroke-width')=='0.01'
            for q in f['parts']:
                assert Polygon(q['body'],q['holes']).is_valid,(link,q['name'])
            side,other,back,shelf=f['parts'][:4]
            assert side['holes']==other['holes']
            tabs=[y for x,y in shelf['body'] if isclose(x,f['Wout']+k/2)]
            assert len(tabs)*(p['rows']+1)==2*len(side['holes'])
            for i,(a,b) in enumerate(zip(tabs[::2],tabs[1::2])):
                x,y,u,v=Polygon(side['holes'][i]).bounds
                assert isclose(a+k,x) and isclose(b-k,u) and isclose(v-y+k,p['ply'])
        if f['drawerCount']:
            page.select_option('[name=scope]','jedna')
            n=page.evaluate('file.parts.length')
            assert n==(4+p['bins'] if p['shape']=='podzial' else 5)
            page.select_option('[name=scope]','korpus')
            assert page.evaluate('file.parts.length')+n*f['drawerCount']==len(f['parts'])
        page.click('#flat')
        assert page.locator('#scene path').count()
        page.fill('[name=ply]','1')
        page.fill('[name=kerf]','0.5')
        assert page.locator('.primary').is_disabled()
    assert not errors,errors
    browser.close()
    print('OK',len(links))
