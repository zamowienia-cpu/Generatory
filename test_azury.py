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
from shapely import STRtree
from shapely.geometry import Polygon

def check(svg,expected):
    root=ET.fromstring(svg)
    assert 'www.fajnafabryka.pl' in svg and root.get('width').endswith('mm')
    g=root.find('{*}g')
    assert g.get('stroke')=='#ff0000' and g.get('stroke-width')==expected['stroke']
    rings=[]
    for path in g.findall('.//{*}path'):
        d=path.get('d')
        assert d.startswith('M') and d.endswith('Z')
        rings.append([tuple(map(float,q.split(','))) for q in d[1:-1].split('L')])
    body=rings.pop()
    assert rings and Polygon(body,rings).is_valid,expected
    holes=list(map(Polygon,rings))
    # Centreline clearance includes the full laser kerf between two cuts.
    distances=STRtree(holes).query_nearest(holes,exclusive=True,return_distance=True)[1]
    assert min(distances,default=100)>=expected['bridge']+expected['kerf']-.03,expected
    boundary=Polygon(body).exterior
    assert min(boundary.distance(h) for h in holes)>=expected['frame']+expected['kerf']-.03,expected

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'?kategoria=azury')
    links=page.locator('.screens a').evaluate_all('a=>a.map(e=>e.href)')
    assert len(links)==20
    for link in links:
        page.goto(link)
        key=page.input_value('[name=shape]')
        print(key,flush=True)
        assert page.evaluate('document.documentElement.scrollWidth<=320')
        with page.expect_download() as save:
            page.click('.primary')
        svg=save.value.path().read_text()
        assert svg==page.evaluate('file.svg')
        check(svg,page.evaluate('file.p'))
        page.click('#flat')
        assert page.locator('#scene path').count()>1
        for border,angle in [('rect',90),('hex',27),('oval',137),('round',42)]:
            p,svg=page.evaluate('''([border,angle])=>{
              const p={...file.p,border,angle,kerf:.18,stroke:'0.10',bridge:2.5}
              return [p,build(p).svg]
            }''',[border,angle])
            check(svg,p)
    # Avoid a sub-width bridge when the frame splits a rotated motif in two.
    for patch in [dict(shape='gwiazdy',width=239,height=197,frame=26,bridge=4.8,kerf=.32,angle=41,pitch=30,border='rect'),
                  dict(shape='zygzak',width=342,height=194,frame=14,bridge=2.6,kerf=.02,angle=344,pitch=46,border='hex')]:
        p,svg=page.evaluate('opts=>{const p={...file.p,...opts};return [p,build(p).svg]}',patch)
        check(svg,p)
    page.goto(links[1])
    first=page.evaluate('file.paths')
    page.click('#shuffle')
    assert first!=page.evaluate('file.paths')
    page.fill('[name=seed]','42')
    assert first==page.evaluate('file.paths')
    page.fill('[name=radius]','17')
    page.fill('[name=height]','201')
    page.select_option('[name=shape]','mandala')
    page.wait_for_url(links[4])
    assert page.evaluate("file.p.border==='round' && file.p.radius===17 && file.p.height===201")
    page.fill('[name=frame]','120')
    assert page.is_disabled('#png') and page.is_disabled('.primary')
    page.click('[type=reset]')
    page.wait_for_function("file && file.p.border==='oval'")
    with page.expect_download() as save:
        page.click('#png')
    assert save.value.path().read_bytes().startswith(b'\x89PNG')
    assert not errors,errors
    browser.close()
server.shutdown()
