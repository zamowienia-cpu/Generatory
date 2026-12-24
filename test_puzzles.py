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
from urllib.parse import urlsplit
from shapely import LineString, unary_union
from shapely.ops import polygonize
from svgpathtools import parse_path, Line

def check(svg, count):
    doc=ET.fromstring(svg)
    assert 'www.fajnafabryka.pl' in doc.find('{*}desc').text
    group=doc.find('{*}g')
    assert group.get('stroke')=='#ff0000' and group.get('stroke-width')=='0.01'
    assert group[-1].get('id')=='obrys'
    lines=[]
    for path in group:
        segments=parse_path(path.get('d'))
        points=[segments.start]
        for seg in segments:
            if not isinstance(seg,Line):
                points.extend(seg.point(i/16) for i in range(1,16))
            points.append(seg.end)
        lines.append(LineString([(round(p.real,5),round(p.imag,5)) for p in points]))
    network=unary_union(lines)
    assert abs(sum(line.length for line in lines)-network.length)<1e-5
    assert len(list(polygonize(network)))==count

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=810))
    page.goto(base+'?kategoria=puzzle')
    links=page.locator('.levels a:visible').evaluate_all('nodes=>nodes.map(a=>[a.href,parseInt(a.textContent,10)])')
    assert len(set(url for url,count in links))==30
    for link,count in links:
        shape=urlsplit(link).path.strip('/').split('/')[-1].split('-')[0]
        page.goto(link)
        assert page.evaluate('[current.slug,current.count]')==[shape,count]
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        for style in ('zamek','fala','proste'):
            page.select_option('[name=styleType]',style)
            check(page.evaluate('current.svg'), count)
    for button,prefix in [('.primary',b'<svg'),('#png',b'\x89PNG')]:
        with page.expect_download() as downloaded:
            page.click(button)
        assert Path(downloaded.value.path()).read_bytes().startswith(prefix)
    page.fill('[name=width]','99')
    assert page.is_disabled('#png') and page.is_disabled('.primary')
    page.goto(base+'?kategoria=puzzle')
    page.click('.free-puzzle')
    assert page.evaluate('document.documentElement.scrollWidth')<=320
    page.click('[data-size="297x210"]')
    page.click('#rotate')
    assert page.evaluate('[current.width,current.height,+f.cols.value,+f.rows.value]')==[210,297,4,6]
    for width,height,cols,rows in [(150,100,2,1),(60,110,1,7),(301.2,160.3,11,6),(420,297,17,14)]:
        for field,value in zip(('width','height','cols','rows'),(width,height,cols,rows)):
            page.fill(f'[name={field}]',str(value))
        for style in ('zamek','fala','proste'):
            page.select_option('[name=styleType]',style)
            src=page.evaluate('current.svg')
            check(src,cols*rows)
            doc=ET.fromstring(src)
            assert float(doc.get('width')[:-2])==width+4
            assert float(doc.get('height')[:-2])==height+4
            assert len(doc.find('{*}g'))==2*cols*rows-cols-rows+1
            if style!='proste':
                page.click('#mix')
                assert page.evaluate('current.svg')!=src
    page.click('button[type=reset]')
    page.wait_for_function('current.count===24')
    page.fill('[name=cols]','50')
    assert page.is_disabled('.primary')
    page.fill('[name=height]','600')
    page.fill('[name=rows]','50')
    page.fill('[name=width]','600')
    assert page.evaluate('[current.count,current.tabs]')==[2500,4900]
    page.click('#outline')
    assert page.locator('#scene path').count()==4901
    page.select_option('[name=stroke]','0.10')
    with page.expect_download() as downloaded:
        page.click('.primary')
    assert ET.parse(downloaded.value.path()).find('{*}g').get('stroke-width')=='0.10'
    page.fill('[name=cols]','1')
    page.fill('[name=rows]','1')
    assert page.is_disabled('#png')
    page.fill('[name=rows]','2')
    with page.expect_download() as downloaded:
        page.click('#png')
    assert Path(downloaded.value.path()).read_bytes().startswith(b'\x89PNG')
    browser.close()
server.shutdown()
print('30 presets and custom grid OK')
