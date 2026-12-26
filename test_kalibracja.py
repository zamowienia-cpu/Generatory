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

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=375,height=800))
    page.set_default_timeout(15000)
    for slug in ['kerf','zabki','otwory','giecie','grawer']:
        page.goto(base+'kalibracja/'+slug+'/')
        assert page.evaluate('illustration(file)')==Path('generatory/kalibracja/'+slug+'.svg').read_text().strip()
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        root=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in root.find('{*}desc').text
        with page.expect_download() as png:
            page.click('#png')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if slug=='grawer':
            ids=[p.get('id') for p in root.findall('{*}path') if p.get('id')]
            assert len(set(ids))==25 and ids[0]=='p10-v100' and ids[-1]=='p30-v300'
            page.fill('[name=power]','95')
            assert page.is_disabled('.primary')
            page.fill('[name=power]','10')
            page.fill('[name=cols]','10')
            page.fill('[name=rows]','10')
            assert page.locator('#scene path[id]').count()==100
            continue
        group=root.find('{*}g')
        assert group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        parts=page.evaluate('file.parts')
        if slug=='kerf':
            assert parts[0]['holes']==[[[10,10],[40,10],[40,40],[10,40]]]
            inputs=page.locator('#measure input')
            inputs.first.fill('30.16')
            inputs.last.fill('29.84')
            assert '0.16 mm' in page.inner_text('#measure output')
            inputs.last.fill('31')
            assert 'Sprawdź' in page.inner_text('#measure output')
        if slug=='zabki':
            assert len(parts)==10
            for i in range(5):
                a,b=[part['body'] for part in parts[2*i:2*i+2]]
                tooth=a[3][0]-a[2][0]-.15
                recess=b[3][0]-b[2][0]+.15
                assert abs(tooth-7)<1e-6 and abs(recess-tooth-(-.1+.05*i))<1e-6
        if slug=='otwory':
            assert len(parts[0]['holes'])==7
            for i,hole in enumerate(parts[0]['holes']):
                assert abs(2*(hole[0][0]-20*(i+.5))+.15-(5.7+i*.1))<1e-6
            page.fill('[name=count]','4')
            assert page.is_disabled('.primary')
        if slug=='giecie':
            assert len(parts)==4
            for i,part in enumerate(parts):
                x=sorted(set(a[0] for a,b in part['lines']))
                assert all(abs(v-u-(1.6+i*.4))<1e-6 for u,v in zip(x,x[1:]))
                assert all(3<=a[1]<b[1]<=55 for a,b in part['lines'])
    browser.close()
server.shutdown()
