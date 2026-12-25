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
    counts=dict(budka=6,polotwarta=6,karmnik=6,taca=5,murarki=7,owady=10,rozsada=6,kratka=1,nasiona=14,narzedzia=4)
    for model,count in counts.items():
        page.goto(base+'ogrod/'+model+'/')
        assert page.evaluate('illustration(file)')==Path('generatory/ogrod/'+model+'.svg').read_text().strip()
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert len(group)==count and group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        p,parts=page.evaluate('[file.p,file.parts]')
        if model in ('budka','polotwarta','karmnik','murarki','owady'):
            D=p['depth']+p['ply']*(1 if model in ('murarki','owady') else 2)
            assert isclose(parts[-1]['h']-.18,(D+p['eave']+25)*1.04**.5)
            assert isclose(parts[-1]['w']-.18,p['width']+2*p['ply']+50)
        if model in ('budka','polotwarta'):
            assert [len(q['holes']) for q in parts]==[0,2,4,int(model=='budka'),2,0]
            page.fill('[name=ply]','6')
            assert page.is_disabled('#nest')
        if model=='taca': assert len(parts[0]['holes'])==8
        if model=='kratka':assert len(parts[0]['holes'])==15
        if model=='rozsada':assert len(parts[-1]['holes'])==15
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    browser.close()
server.shutdown()
