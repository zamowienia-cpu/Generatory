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
    nesting=browser.new_page()
    nesting.goto(base+'nesting/')
    icons=list(Path('generatory/kartony').glob('*.svg'))
    assert len(icons)==20
    for icon in icons:
        page.goto(base+'kartony/'+icon.stem+'/')
        assert page.evaluate('illustration(file)')==icon.read_text().strip()
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        data=save.value.path().read_text()
        svg=ET.fromstring(data)
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        count=2 if icon.stem in ('wieko','witryna','szuflada') else 1
        assert len(group)==count and group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        assert len(group.findall('.//{*}path[@stroke="#0000ff"]'))==count
        n,cut,fold,repack=nesting.evaluate("""svg=>{
          const f=importParts(svg,'karton.svg')
          const settings={width:2000,height:2000,margin:4,gap:3,rotate:true,stroke:'0.01'}
          const sheets=pack(f.parts,settings)
          const measure=(source,color)=>measureSVG(source).paths.filter(p=>p.stroke===color).reduce((a,p)=>a+p.length,0)
          return [f.parts.length,measure(svg,'#ff0000'),measure(svg,'#0000ff'),
            sheets.reduce((a,b)=>a+measure(drawSheet(b,settings,false),'#0000ff'),0)]
        }""",data)
        assert n==count and cut>0 and fold>0 and isclose(fold,repack,abs_tol=.02),icon
        assert isclose(fold,page.evaluate('file.crease'),abs_tol=.02),icon
    page.goto(base+'kartony/wieko/')
    page.fill('[name=clearance]','1.2')
    assert page.evaluate('file.parts.length===2')
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    page.fill('[name=flap]','80')
    assert page.is_disabled('#nest')
    browser.close()
server.shutdown()
