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
    def part(key,example):
        with page.expect_download() as save:
            page.click('[data-part='+key+']')
        data=save.value.path().read_bytes()
        assert b'www.fajnafabryka.pl' in data[:80]
        assert len(data)==84+50*struct.unpack_from('<I',data,80)[0]
        if example and os.getenv('STL_TEST_DIR'):
            save.value.save_as(Path(os.environ['STL_TEST_DIR'])/save.value.suggested_filename)
        mesh=trimesh.load(save.value.path(),file_type='stl')
        assert mesh.is_volume,(slug,key)
        if key=='body':
            dimensions=page.evaluate('[model.w,model.d,model.h]')
            assert max(abs(mesh.extents-dimensions))<.0001
            if slug=='brelok':
                assert mesh.euler_number==0
        solid=m.Manifold(m.Mesh(mesh.vertices.astype('f'),mesh.faces.astype('I')))
        assert solid.status()==m.Error.NoError and not solid.is_empty()
        return solid

    for slug in ('brelok','tabliczka','obrys','litery'):
        page.goto(base+'druk-3d/'+slug+'/')
        page.wait_for_function('frame===0 && model')
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        initial=page.evaluate('canvas.toDataURL()')
        page.click('#closed')
        page.wait_for_function('frame===0')
        assert initial!=page.evaluate('canvas.toDataURL()')
        for example in (True,False):
            if not example:
                page.fill('[name=caption]','Łódź 88')
                page.select_option('[name=font]','Serif')
                if slug!='litery':
                    page.select_option('[name=mode]','minus')
            assert page.is_enabled('.primary'),page.inner_text('#status')
            main,lower,upper=[part(key,example) for key in ('body','lower','upper')]
            assert abs((lower^upper).volume())<.001
            if example or slug=='litery':
                assert abs(main.volume()-lower.volume()-upper.volume())<.001
                assert abs((main-(lower+upper)).volume())<.001
            else:
                assert abs(main.volume()-lower.volume())<.001
                assert abs((upper.bounding_box()[5])-3)<.001
        page.fill('[name=caption]','')
        assert page.is_disabled('.primary')
        page.fill('[name=caption]','😀')
        assert page.is_disabled('.primary')
        page.click('[type=reset]')
        page.wait_for_function('model && !closed')
        assert not errors,errors
        print(slug,'OK',flush=True)
    browser.close()
server.shutdown()
