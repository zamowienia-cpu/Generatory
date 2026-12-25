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
expected={'uchwyty':(5,2),'sznurek':(5,4),'nosidlo':(6,1),'galka':(7,2),
          'okienko':(7,2),'chusteczki':(7,2),'skarbonka':(7,2),'kredki':(6,12),
          'azur':(5,14),'organizer':(8,0)}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    cat=browser.new_page(viewport=dict(width=1280,height=900))
    cat.goto(base)
    assert cat.evaluate('Array.from(document.images).every(i=>i.naturalWidth)')
    for key,n in [('flex',14),('boxes',29),('ksztalty',6),('transport',3),('wieka',12),('porzadek',22),('regaly',12),('kuwety',6),('dom',4),('prezenty',12),('puzzle',11),('butelki',10),('napisy',6),('lampy',15),('azury',20),('all',121)]:
        cat.goto(base)
        cat.click(f'[data-filter={key}]')
        assert cat.locator('.tile:visible').count()==n,key
    links=cat.locator('.boxes a.tile').evaluate_all('links=>links.map(a=>a.getAttribute("href"))')
    assert len(links)==10
    for link in links:
        slug=link.rstrip('/').split('/')[-1]
        print(slug,flush=True)
        page=browser.new_page(viewport=dict(width=320,height=820))
        page.set_default_timeout(15000)
        page.goto(base+link)
        assert page.input_value('#variant')==slug
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        page.fill('#kerf','0.15')
        page.click('text=Rozkrój')
        with page.expect_download() as result:
            page.click('#save')
        svg=ET.parse(result.value.path())
        paths=svg.findall('.//{*}path')
        holes=svg.findall('.//{*}rect')
        assert (len(paths),len(holes))==expected[slug]
        assert all(p.get('d').endswith('Z') for p in paths)
        if slug in ['galka','okienko','chusteczki','skarbonka']:
            # The insert is narrower, so compare centres relative to each panel.
            for hole,panel in zip(holes,paths[-2:]):
                coords=list(map(float,panel.get('d')[1:-2].replace('L','').split()))
                for axis,(pos,size) in enumerate([('x','width'),('y','height')]):
                    center=float(hole.get(pos))+float(hole.get(size))/2
                    assert abs(center-(min(coords[axis::2])+max(coords[axis::2]))/2)<.001
            for key in ['width','height']:
                assert holes[0].get(key)==holes[1].get(key)
        with page.expect_download() as result:
            page.click('#png')
        assert result.value.path().read_bytes().startswith(b'\x89PNG')
        page.fill('#extra','0')
        assert page.is_disabled('#save')
        page.click('#reset')
        page.wait_for_selector('#save:enabled')
        assert page.input_value('#variant')==slug
        page.close()
    browser.close()
server.shutdown()
