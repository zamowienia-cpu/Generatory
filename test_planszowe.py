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
    counts=dict(domino=28,pary=16,warcaby=25,kolko=10,mlyn=19,samotnik=33,trojkat=15,nim=16,
                tangram=7,pietnastka=17,suma=10,sudoku=17,piatka=122,zaby=7,pentomino=12)
    for game,count in counts.items():
        page.goto(base+'planszowe/'+game+'/')
        assert page.evaluate('illustration(file)')==Path('generatory/planszowe/'+game+'.svg').read_text().strip()
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert len(group)==count and group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        if game=='domino':
            assert {a.find('{*}title').text for a in group}=={f'Domino {i}–{j}' for j in range(7) for i in range(j+1)}
        if game=='pary':
            page.fill('[name=qty]','12')
            assert page.evaluate('new Set(file.parts.map(p=>JSON.stringify(p.engrave))).size===12 && file.parts.length===24')
        if game=='warcaby':
            page.fill('[name=qty]','10')
            assert page.evaluate('file.parts.length===41')
            page.fill('[name=qty]','9')
            assert page.is_disabled('#nest')
        if game=='pietnastka':
            for n in range(3,6):
                page.fill('[name=qty]',str(n))
                assert page.evaluate('file.parts.length')==n*n+1
                gap=page.evaluate('file.parts[1].holes[0][1][0]-file.parts[1].holes[0][0][0]+file.p.kerf-file.p.width*file.p.qty')
                assert isclose(gap,1)
        if game in ('tangram','pentomino'):
            area=page.evaluate('file.scene.reduce((sum,p)=>sum+p.body.reduce((s,[x,y],i,a)=>s+(x*a[(i+1)%a.length][1]-y*a[(i+1)%a.length][0])/2,0),0)')
            assert area==(16 if game=='tangram' else 60)
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    browser.close()
server.shutdown()
