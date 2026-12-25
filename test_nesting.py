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
from zipfile import ZipFile
from itertools import combinations
from math import isclose
import csv,io

def verify(sheets,settings,count):
    gap=settings['gap']-1e-6
    m=settings['margin']-1e-6
    assert sum(map(len,sheets))==count
    for sheet in sheets:
        for x,y,w,h,turn in sheet:
            assert settings['rotate'] or not turn
            assert x>=m and y>=m
            assert x+w<=settings['width']-m and y+h<=settings['height']-m
        for (x,y,w,h,_),(u,v,a,b,_) in combinations(sheet,2):
            assert x+w+gap<=u or u+a+gap<=x or y+h+gap<=v or v+b+gap<=y

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=1280,height=900))
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base)
    page.click('a[href="nesting/"]')
    page.wait_for_selector('#scene svg')
    assert page.inner_text('#pieces')=='10'
    for width in [320,375,780,850,1024]:
        page.set_viewport_size(dict(width=width,height=820))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    for i in range(12):
        settings=dict(width=300+i*11,height=200+i*7,margin=i,gap=i*.5,rotate=i%2==0)
        sheets=page.evaluate('''p=>pack(Array.from({length:65},(_,i)=>({w:10.3+(53*i)%106,h:15.1+(97*i)%109})),p)
               .map(s=>s.placed.map(a=>[a.x,a.y,a.w,a.h,a.turn]))''',settings)
        verify(sheets,settings,65)
    def upload(*files):
        page.set_input_files('#upload',[dict(name=name,mimeType='image/svg+xml',buffer=data.encode()) for name,data in files])
        page.wait_for_function('!busy')
    def svg(content):
        return '<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="120mm" viewBox="0 0 320 240">'+content+'</svg>'
    upload(('test.svg',svg('<g transform="translate(6 6)"><path fill="black" d="M30 30h15v10h-15Z"/><path stroke="red" fill="none" d="M0 0h180v100H0Z M10 10h10v10H10Z M210 0h100v100H210Z"/></g>')),
           ('koło.svg',svg('<circle r="50" cx="60" cy="60" stroke="red" fill="none"/>')))
    assert page.inner_text('#pieces')=='3'
    page.locator('.job select').first.select_option('whole')
    assert page.inner_text('#pieces')=='2'
    page.locator('.job select').first.select_option('auto')
    page.locator('.job input').first.fill('2')
    assert page.inner_text('#pieces')=='5'
    page.fill('[name=width]','60')
    page.fill('[name=height]','100')
    page.uncheck('[name=rotate]')
    assert page.is_hidden('#result')
    page.check('[name=rotate]')
    assert page.inner_text('#count')=='5'
    page.click('#next')
    assert page.input_value('#sheet')=='1'
    page.click('#prev')
    with page.expect_download() as save:
        page.click('#zip')
    with ZipFile(save.value.path()) as z:
        assert len(z.namelist())==6
        table=list(csv.reader(io.StringIO(z.read('rozklad.csv').decode('utf-8-sig')),delimiter=';'))
        assert len(table)==6
        assert sum(row[-1]=='90' for row in table)==2
        paths=[]
        for i in range(1,6):
            source=z.read(f'arkusz-{i:02}.svg').decode()
            assert 'www.fajnafabryka.pl' in source and 'stroke-dasharray' not in source
            root=ET.fromstring(source)
            assert root.get('width')=='60mm' and root.get('height')=='100mm'
            paths+=root.findall('.//{*}path')
        assert len(paths)==9
        assert sum(q.get('fill')=='#000000' for q in paths)==2
        assert all(q.get('stroke-width')=='0.01' for q in paths)
        assert sum(q.get('stroke')=='#ff0000' for q in paths)==7
        with page.expect_download() as saved:
            page.click('#save')
        assert saved.value.path().read_bytes()==z.read('arkusz-01.svg')
    with page.expect_popup() as popup:
        page.click('#price')
    quote=popup.value
    quote.wait_for_selector('#drawing')
    assert isclose(float(quote.input_value('[name=lengthMm]')),300,abs_tol=.01)
    quote.close()
    upload(('bad.svg',svg('<script>alert(1)</script>')))
    assert page.is_hidden('#result')
    page.goto(base+'pudelka/na-zabki/')
    with page.expect_popup() as popup:
        page.click('#nest')
    nested=popup.value
    nested.wait_for_selector('#scene svg')
    assert nested.inner_text('#pieces')=='5'
    assert nested.locator('.job input').input_value()=='1'
    assert not errors,errors
    browser.close()
server.shutdown()
