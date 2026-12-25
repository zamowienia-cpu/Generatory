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
from math import isclose,pi

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=1280,height=1000))
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base)
    page.set_default_timeout(15000)
    page.click('a[href="kalkulator/"]')
    assert page.url==base+'kalkulator/'
    def fill(name,value):
        page.fill('[name='+name+']',str(value))
    def cents(key):
        return int(''.join(i for i in page.inner_text('#'+key) if i.isdigit()))
    def upload(data):
        page.set_input_files('#upload',dict(name='test.svg',mimeType='image/svg+xml',buffer=data.encode()))
        page.wait_for_function("!document.getElementById('alert').innerText.includes('Trwa')")
    def length():
        return float(page.input_value('[name=lengthMm]'))
    assert cents('gross')==9815
    page.select_option("[name=speedUnit]","min")
    assert page.input_value("[name=speed]")=="1200" and cents("gross")==9815
    page.select_option("[name=speedUnit]","s")
    for name,value in dict(lengthMm=1000,qty=3,speed=10,passes=2,extra=10,machine=36,setup=5,handling=2,labor=60,other=1,margin=0,vat=0,width=1000,height=500,sqm=10,waste=0).items():
        fill(name,value)
    assert cents('gross')==3531 # 35.30 total cost, rounded up per piece
    page.select_option('[name=method]','sheet')
    fill('yieldCount',2)
    fill('sheetPrice',5)
    assert cents('gross')==3030
    page.select_option('[name=method]','fixed')
    fill('unitPrice',1)
    assert cents('gross')==2331
    fill('margin',100)
    assert page.is_hidden('#result')
    page.click('[type=reset]')
    page.wait_for_selector('#result')
    upload('<svg xmlns="http://www.w3.org/2000/svg" width="10cm" height="50mm" viewBox="0 0 200 100"><g stroke="#ff0000" transform="translate(2 2) scale(2 1)"><path d="M0 0h10v40"/><line y2="20"/></g><path fill="black" d="M0 0h20"/><circle stroke="blue" r="10" cx="70" cy="20"/></svg>')
    assert length()==40
    assert page.input_value('[name=width]')=='100'
    page.select_option('#mode','outline')
    assert isclose(length(),40+10*pi,abs_tol=.02)
    page.select_option('#mode','all')
    assert isclose(length(),50+10*pi,abs_tol=.02)
    fill('scale',200)
    assert isclose(length(),100+20*pi,abs_tol=.03)
    assert page.input_value('[name=height]')=='100'
    for width in [320,375,780,850,1280]:
        page.set_viewport_size(dict(width=width,height=820))
        assert page.evaluate('document.documentElement.scrollWidth')<=width,width
    upload('<svg width="96" height="96"><rect width="96" height="96"/></svg>')
    assert isclose(length(),101.6,abs_tol=.01)
    upload('<svg xmlns="http://www.w3.org/2000/svg" width="1in" height="1in"><style>.cut{stroke:red}</style><polygon class="cut" points="0,0 30,0 30,40"/><path d="M0 0H50"/></svg>')
    assert isclose(length(),31.75,abs_tol=.01)
    upload('<svg width="50mm" height="50mm" viewBox="0 0 50 50"><g transform="rotate(35)"><rect width="40" height="30" rx="5"/><path stroke="none" d="M0 0h20" display="none"/></g></svg>')
    assert isclose(length(),100+10*pi,abs_tol=.02)
    for data in ['<svg/>','<svg><','<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>']:
        upload(data)
        assert page.is_hidden('#result')
    page.click('#example')
    page.wait_for_selector('#result')
    with page.expect_download() as save:
        page.click('#csv')
    data=save.value.path().read_text(encoding='utf-8-sig')
    assert 'Razem brutto' in data and 'Cena netto za sztukę' in data
    page.click('#manual')
    assert page.is_editable('[name=lengthMm]')
    for slug in ['pudelka/na-zabki','brelok','lampy/kula','azury/voronoi','puzzle/prostokatne','napisy/topper-na-tort','flex/duo','kuwety/na-dokumenty-a5','regaly/komoda','butelki/wino','ksztalty/owal']:
        page.goto(base+slug+'/')
        print(slug,flush=True)
        with page.expect_popup() as popup:
            page.click('#wycen')
        quote=popup.value
        quote.wait_for_selector('#drawing',timeout=8000)
        assert quote.is_visible('#result') and quote.input_value('#mode')=='red'
        assert float(quote.input_value('[name=lengthMm]'))>0
        quote.close()
    assert not errors,errors
    browser.close()
server.shutdown()
