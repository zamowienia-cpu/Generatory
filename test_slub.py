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
    files=set()
    nesting=browser.new_page()
    nesting.goto(base+'nesting/')
    for icon in Path('generatory/slub').glob('*.svg'):
        page.goto(base+'slub/'+icon.stem+'/')
        assert page.evaluate('illustration(file)')==icon.read_text().strip()
        page.fill('textarea','Łucja & Michał\nAnna\nZofia')
        page.fill('[name=kerf]','0.18')
        page.click('#flat')
        with page.expect_download() as save:
            page.click('.primary')
        svg=ET.parse(save.value.path()).getroot()
        assert 'www.fajnafabryka.pl' in svg.find('{*}desc').text
        group=svg.find('{*}g')
        assert group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
        assert len(group.findall('.//{*}path[@fill="#174d9b"]'))==3
        assert 'Łucja' not in page.evaluate('file.svg')
        assert nesting.evaluate("""svg=>{
          const f=importParts(svg,'slub.svg')
          return f.hasOther&&!f.all&&f.parts.filter(p=>p.lines.some(l=>l.fill==='#174d9b')).length===3
            &&f.parts.every(p=>p.lines.some(l=>l.cut))
        }""",page.evaluate('file.svg'))
        files.add(page.evaluate('file.paths'))
        page.select_option('[name=font]','none')
        assert page.evaluate("file.count===1&&!file.svg.includes('#174d9b')")
    assert len(files)==15
    page.goto(base+'slub/stol/')
    page.fill('textarea','\n'.join(map(str,range(1,32))))
    assert page.is_disabled('#png')
    page.fill('textarea','\n'.join(map(str,range(1,31))))
    assert page.evaluate('file.parts.length===60')
    with page.expect_download() as png:
        page.click('#png')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    browser.close()
server.shutdown()
