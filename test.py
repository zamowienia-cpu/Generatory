from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
from pathlib import Path
from collections import Counter
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
server_url=f'http://127.0.0.1:{server.server_port}/generatory/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=1320,height=920))
    page.set_default_timeout(3000)
    catalog = (Path(__file__).parent/"generatory/index.html").read_text()
    page.set_content(catalog)
    assert page.locator(".grid .tile").evaluate_all("links => links.map(a=>a.getAttribute('href'))") == ["pudelka/?tryb=laser"]
    page.set_content((Path(__file__).parent/'generatory/pudelka/index.html').read_text())
    def download():
        with page.expect_download() as result:
            page.click('#save')
        return result.value.path().read_text()
    page.click('text=Rozkrój')
    def outline(path):
        coords = list(map(float,path.get('d')[1:-2].replace('L','').split()))
        return list(zip(coords[::2],coords[1::2]))

    def lengths(points,axis,pos):
        # Intersections with a scanline through the joint.
        cuts = sorted(a[axis] for a,b in zip(points,points[1:]+points[:1])
                      if min(a[1-axis],b[1-axis]) < pos < max(a[1-axis],b[1-axis]))
        return cuts

    def complementary(sockets,tabs,kerf):
        assert len(tabs)>=2 and len(sockets)==len(tabs)+2
        for i,(a,b) in enumerate(zip(sockets[1:-1],tabs)):
            assert abs(a-b-kerf*(-1)**i)<0.002

    for lid,count in [('open',5),('fixed',6),('lift',7),('hole',7)]:
        page.select_option('#lid',lid)
        for k in [0,0.15]:
            page.fill('#kerf',str(k))
            source=download()
            assert 'www.fajnafabryka.pl' in source
            svg=ET.fromstring(source)
            group=svg.find('{*}g')
            assert group.get('stroke')=='#ff0000' and group.get('fill')=='none'
            paths=group.findall('{*}path')
            assert len(paths)==count and all(p.get('d').endswith('Z') for p in paths)
            base,front,side,*rest=map(outline,paths)
            assert abs(max(x for x,y in base)-min(x for x,y in base)-160-k)<1e-6
            bottom=182 if lid in ('open','fixed') else 179
            complementary(lengths(base,0,3.5),lengths(front,0,bottom-1.5),k)
            complementary(lengths(base,1,3.5),[x-165 for x in lengths(side,0,bottom-106.5)],k)
            complementary(lengths(front,1,3.5),[y+105 for y in lengths(side,1,168.5)],k)
            if lid=='fixed':
                complementary([x-165 for x in lengths(rest[-1],0,163.5)],lengths(front,0,108.5),k)
            holes=group.findall('{*}circle')
            assert len(holes)==(2 if lid=='hole' else 0)
            for hole in holes:
                assert abs(float(hole.get('r'))*2+k-20)<1e-6
    page.fill('#kerf','-0.1')
    assert page.is_disabled('#save')
    page.goto(server_url+'pudelka/?tryb=druk-3d')
    vertices = [tuple(map(float,l.split()[1:])) for l in download().splitlines() if l.startswith('vertex')]
    assert len(vertices)==84
    edges = Counter()
    volume6 = 0
    for i in range(0,len(vertices),3):
        a,b,c = vertices[i:i+3]
        edges.update([(a,b),(b,c),(c,a)])
        volume6 += sum(a[j]*(b[(j+1)%3]*c[(j+2)%3]-b[(j+2)%3]*c[(j+1)%3]) for j in range(3))
    assert all(n==edges[v,u]==1 for (u,v),n in edges.items())
    assert volume6/6==160*100*75-154*94*72
    page.locator('input').first.fill('5')
    assert page.is_disabled('#save')
    page.click('#reset')
    page.wait_for_selector('#scene svg')
    for width in [1320,375,320]:
        page.set_viewport_size(dict(width=width,height=920))
        assert page.evaluate('document.documentElement.scrollWidth')<=width

    preview = browser.new_page(viewport=dict(width=320,height=820))
    preview.set_content((Path(__file__).parent/'generatory/pudelka/index.html').read_text())
    preview.select_option('#lid','hole')
    assert preview.input_value('#stroke')=='0.01'
    assert preview.evaluate('document.documentElement.scrollWidth')<=320
    for thickness in ['0.01','0.05','0.10','0.20']:
        preview.select_option('#stroke',thickness)
        with preview.expect_download() as result:
            preview.click('#save')
        svg = ET.parse(result.value.path())
        group = svg.find('{*}g')
        assert group.get('stroke-width')==thickness
        group.attrib.pop('stroke-width')
        if thickness=='0.01':
            original=ET.tostring(group)
        assert ET.tostring(group)==original
    with preview.expect_download() as result:
        preview.click('#png')
    png=result.value.path().read_bytes()
    assert png.startswith(b'\x89PNG\r\n\x1a\n') and result.value.suggested_filename.endswith('.png')
    assert int.from_bytes(png[20:24],'big')==2080
    preview.click('#reset')
    assert preview.input_value('#stroke')=='0.01'
    preview.fill('#kerf','-1')
    assert preview.is_disabled('#png')
    preview.goto(server_url+'pudelka/?tryb=druk-3d')
    assert preview.is_hidden('#png') and preview.is_hidden('#stroke')
    browser.close()
    print('OK')
server.shutdown()
