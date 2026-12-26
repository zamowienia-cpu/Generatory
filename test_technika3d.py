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
import struct
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    import trimesh
    import manifold3d as m
    from pathlib import Path
    import os
    def download(example=False):
        with page.expect_download() as save:
            page.click('.primary')
        data=save.value.path().read_bytes()
        assert b'www.fajnafabryka.pl' in data[:80]
        assert len(data)==84+50*struct.unpack_from('<I',data,80)[0]
        if example and os.getenv('STL_TEST_DIR'):
            save.value.save_as(Path(os.environ['STL_TEST_DIR'])/save.value.suggested_filename)
        mesh=trimesh.load(save.value.path(),file_type='stl')
        assert mesh.is_volume and mesh.euler_number==0
        assert abs(mesh.bounds[0][2])<1e-6
        dims=page.evaluate('[model.w,model.d,model.h]')
        assert max(abs(mesh.extents-dims))<.0001
        solid=m.Manifold(m.Mesh(mesh.vertices.astype('f'),mesh.faces.astype('I')))
        assert solid.status()==m.Error.NoError and not solid.is_empty()
        return mesh,solid

    for slug,bad in [('redukcja','transition'),('odkurzacz','upper'),('tulejka','flange'),
                     ('dystans','bore'),('pokretlo','seat'),('kolo-zebate','play')]:
        page.goto(base+'druk-3d/'+slug+'/')
        page.wait_for_function('frame===0 && model')
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        initial=page.evaluate('canvas.toDataURL()')
        page.click('#closed')
        page.wait_for_function('frame===0')
        assert initial!=page.evaluate('canvas.toDataURL()')
        mesh,_=download(True)
        def diameters(z):
            return sorted({round(2*(x*x+y*y)**.5,3) for x,y,h in mesh.vertices if abs(h-z)<1e-5})
        if slug=='redukcja':
            assert diameters(0)==[75.6,80.4] and diameters(75)==[50.6,55.4]
        if slug=='odkurzacz':
            assert diameters(0)==[38.4,42.4] and diameters(75)==[26.8,30.8]
        if slug=='tulejka':
            assert diameters(0)==[10.2,25] and diameters(24)==[10.2,16]
        if slug=='dystans':
            assert abs(mesh.extents[1]-10)<.0001 and diameters(0)[0]==4.3
        if slug=='pokretlo':
            assert diameters(8.8)[:2]==[6.4,10.4]
        if slug=='kolo-zebate':
            assert diameters(0)[0]==8 and diameters(0)[-1]==52
            gears=[]
            for teeth in (20,40):
                page.fill('[name=teeth]',str(teeth))
                gears.append(download()[1])
            for i in range(25):
                a=gears[0].rotate((0,0,i*18/25))
                b=gears[1].rotate((0,0,184.5-i*9/25)).translate((60,0,0))
                assert abs((a^b).volume())<.00001
        invalid=dict(transition=5,upper=10,flange=12,bore=10,seat=14,play=1)
        if slug=='odkurzacz':
            page.fill('[name=wall]','6')
        page.fill('[name='+bad+']',str(invalid[bad]))
        assert page.is_disabled('.primary'),slug
        page.click('[type=reset]')
        page.wait_for_function('model && !closed')
        assert not errors,errors
        print(slug,'OK',flush=True)
    browser.close()
server.shutdown()
