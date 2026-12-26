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
    import os
    from pathlib import Path
    def download(part,drain):
        with page.expect_download() as save:
            page.click('[data-part='+part+']')
        data=save.value.path().read_bytes()
        assert b'www.fajnafabryka.pl' in data[:80]
        assert len(data)==84+50*struct.unpack_from('<I',data,80)[0]
        if not patch and os.getenv('STL_TEST_DIR'):
            save.value.save_as(Path(os.environ['STL_TEST_DIR'])/save.value.suggested_filename)
        mesh=trimesh.load(save.value.path(),file_type='stl')
        assert mesh.is_volume and mesh.euler_number==(0 if drain else 2)
        assert abs(mesh.bounds[0][2])<1e-6
        if drain:
            radius=min((x*x+y*y)**.5 for x,y,z in mesh.vertices)
            assert abs(radius-drain/2)<.0001
        solid=m.Manifold(m.Mesh(mesh.vertices.astype('f'),mesh.faces.astype('I')))
        assert solid.status()==m.Error.NoError and not solid.is_empty()
        return solid

    for slug in ('okragla','wielokatna','ryflowana','spiralna'):
        page.goto(base+'druk-3d/'+slug+'/')
        page.wait_for_function('frame===0 && model')
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        initial=page.evaluate('canvas.toDataURL()')
        page.click('#closed')
        page.wait_for_function('frame===0')
        assert initial!=page.evaluate('canvas.toDataURL()')
        variants=[{},dict(drain=0,gap=.5,wall=1.2,diameter=60,base=60),
                  dict(drain=12,gap=.5,wall=4,base=85,diameter=150,height=190)]
        if slug=='spiralna':
            variants[2].update(twist=-135)
        if slug=='wielokatna':
            variants.extend([dict(sides=n,gap=.5) for n in (4,5,7,16)])
        for patch in variants:
            page.click('[type=reset]')
            page.wait_for_function('!closed && model && model.total===109.4')
            for name,value in patch.items():
                page.fill('[name='+name+']',str(value))
            assert page.is_enabled('.primary'),page.inner_text('#status')
            seat=page.evaluate('model.seat')
            pot=download('body',patch.get('drain',8))
            tray=download('lid',0)
            assert abs((pot.translate((0,0,seat))^tray).volume())<.001
            assert (pot.translate((0,0,seat-.15))^tray).volume()>.01
        page.fill('[name=base]','290')
        assert page.is_disabled('.primary')
        assert not errors,errors
        print(slug,len(variants),'sets OK',flush=True)
    browser.close()
server.shutdown()
