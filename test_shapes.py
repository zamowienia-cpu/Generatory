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
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    cat=browser.new_page()
    cat.goto(base+'?kategoria=ksztalty')
    links=cat.locator('.tile:visible').evaluate_all('nodes=>nodes.map(a=>a.getAttribute("href"))')
    assert len(links)==6
    for link in links:
        slug=link.rstrip('/').split('/')[-1]
        print(slug,flush=True)
        page=browser.new_page(viewport=dict(width=320,height=820))
        page.set_default_timeout(12000)
        page.goto(base+link)
        assert page.input_value('[name=shape]')==slug
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        page.click('#flat')
        for lid,count in [('lift',15),('open',13),('hole',17)]:
            page.select_option('[name=lid]',lid)
            page.fill('[name=kerf]','0.15')
            assert page.is_enabled('.primary'),page.inner_text('#status')
            src=page.evaluate('file.svg')
            svg=ET.fromstring(src)
            assert 'www.fajnafabryka.pl' in src
            paths=svg.findall('.//{*}path')
            assert len(paths)==count and all(x.get('d').endswith('Z') for x in paths)
            assert svg.find('{*}g').attrib==dict(fill='none',stroke='#ff0000',**{'stroke-width':'0.01'})
            bounds=page.evaluate('''() => [...document.querySelectorAll('#scene path')].map(e=>{const {x,y,width,height}=e.getBBox();return {x,y,width,height}})''')
            assert all(b['x']>=0 and b['y']>=0 and b['x']+b['width']<=float(svg.get('width')[:-2]) and b['y']+b['height']<=float(svg.get('height')[:-2]) for b in bounds)
            assert bounds[0]['width']>120 and bounds[1]['width']<120
            if lid=='hole':
                assert abs(bounds[-2]['width']-19.85)<0.01
                assert bounds[-1]['width']<bounds[1]['width']
        for button,ext in [('.primary','.svg'),('#png','.png')]:
            with page.expect_download() as result:
                page.click(button)
            assert result.value.suggested_filename.endswith(ext)
            assert result.value.path().stat().st_size>500
        page.fill('[name=width]','40')
        page.fill('[name=wall]','40')
        assert page.is_disabled('#png') and page.is_disabled('.primary')
        page.click('[type=reset]')
        page.wait_for_selector('.primary:enabled')
        page.close()
    browser.close()
server.shutdown()
