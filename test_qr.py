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
from io import BytesIO
from PIL import Image,ImageDraw
from pathlib import Path
import zxingcpp

def decode(content):
    result=zxingcpp.read_barcode(Image.open(BytesIO(content)).convert('RGB'))
    assert result
    return result.bytes.decode('utf-8')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=375,height=800))
    page.set_default_timeout(5000)
    preview=browser.new_page(viewport=dict(width=1200,height=1200))
    def export(selector):
        with page.expect_download() as save:
            page.click(selector)
        return save.value.path().read_bytes()
    def verify(expected):
        svg=export('.primary')
        root=ET.fromstring(svg)
        assert 'www.fajnafabryka.pl' in root.find('{*}desc').text
        preview.set_content('<style>svg{width:1100px;height:auto}</style>'+svg.decode())
        assert decode(preview.locator('svg').screenshot())==expected
        assert decode(export('#png'))==expected
        return root
    url='https://fajnafabryka.pl/'
    contact='BEGIN:VCARD\r\nVERSION:3.0\r\nN:Kowalska;Anna;;;\r\nFN:Anna Kowalska\r\nTEL;TYPE=CELL:+12025550142\r\nEMAIL:anna@example.org\r\nEND:VCARD\r\n'
    expected=dict(link=url,telefon='tel:+12025550142',kontakt=contact,wifi='WIFI:T:WPA;S:Pracownia;P:Przyklad123;;',tabliczka=url,logo=url)
    for slug,value in expected.items():
        page.goto(base+'qr/'+slug+'/')
        root=verify(value)
        print(slug,flush=True)
        if slug=='wifi':
            page.fill('[name=ssid]','Łódź')
            page.fill('[name=password]','Test;1234')
            assert 'Test' not in page.evaluate('file.svg')
            verify('WIFI:T:WPA;S:Łódź;P:Test\\;1234;;')
            page.select_option('[name=security]','nopass')
            verify('WIFI:T:nopass;S:Łódź;;')
        if slug=='kontakt':
            page.fill('[name=last]','Żółć')
            verify(contact.replace('Kowalska','Żółć'))
        if slug=='link':
            page.fill('[name=url]','javascript:alert(1)')
            assert page.is_disabled('.primary')
        if slug in ('tabliczka','logo'):
            assert root.find('{*}rect').get('stroke-width')=='0.01'
            page.fill('[name=kerf]','0.15')
            page.fill('[name=caption]','Zażółć gęślą')
            assert float(verify(url).find('{*}rect').get('width'))==float(root.find('{*}rect').get('width'))+.15
            page.uncheck('[name=cut]')
            assert verify(url).find('{*}rect') is None
        if slug=='logo':
            image=Image.new('RGB',(90,90),'white')
            ImageDraw.Draw(image).ellipse((10,10,80,80),fill='black')
            buf=BytesIO()
            image.save(buf,format='PNG')
            page.set_input_files('[name=picture]',dict(name='znak.png',mimeType='image/png',buffer=buf.getvalue()))
            page.wait_for_function('logo !== null')
            assert verify(url).find('{*}image') is None
            page.click('[type=reset]')
            page.wait_for_function('logo===null && file.kind==="logo"')
    browser.close()
server.shutdown()
