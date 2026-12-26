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
from PIL import Image, ImageDraw
from io import BytesIO
import trimesh

def export(page,button='#save'):
    with page.expect_download() as job:
        page.click(button)
    return job.value.path().read_bytes()

for pagefile in Path('generatory').rglob('index.html'):
    assert pagefile.read_text().count('id="project-notice"')==1,pagefile

photo=Image.new('RGB',(320,240),'white')
draw=ImageDraw.Draw(photo)
draw.rectangle((50,40,269,199),fill='black')
draw.ellipse((100,60,220,180),fill='white')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    for i,line in enumerate(Path('seo/grafika.txt').read_text().splitlines()):
        key=line.split('|')[0]
        page.goto(base+('druk-3d/' if key=='litofan' else 'grafika/')+key+'/')
        assert page.evaluate('document.documentElement.scrollWidth')<=320,key
        assert page.is_enabled('#save'),key
        kind='jpeg' if i%2 else 'png'
        data=BytesIO()
        photo.save(data,format=kind)
        page.set_input_files('#photo',dict(name='test.'+kind,mimeType='image/'+kind,buffer=data.getvalue()))
        page.wait_for_function("document.querySelector('#save').disabled===false")
        page.fill('[name=width]','160')
        out=export(page)
        if key=='litofan':
            mesh=trimesh.load(BytesIO(out),file_type='stl')
            assert mesh.is_volume and mesh.euler_number==2
            assert all(abs(a-b)<.001 for a,b in zip(mesh.extents,[160,120,3.2]))
            page.fill('[name=thin]','4')
            assert not page.is_enabled('#save')
        elif key=='grawer':
            img=Image.open(BytesIO(out))
            assert img.size==(1200,900) and len(img.getcolors())==2
        else:
            svg=ET.fromstring(out)
            assert b'www.fajnafabryka.pl' in out and b'#ff0000' in out
            assert b'NaN' not in out and b'undefined' not in out
            paths=svg.findall('.//{*}path')
            if key=='portret': assert len(paths)==1 and paths[0].get('d').count('M')==1
            if key=='wektor': assert paths[0].get('d').count('Z')==2
            if key=='warstwy': assert len(paths)==4
            if key=='poltony': assert svg.findall('.//{*}circle')
            if key=='kontur':
                assert paths[0].get('d').count('Z')==1 and svg.get('width')=='166mm'
            if key=='foto-puzzle':
                assert paths[0].get('d').count('M')==9 and svg.get('width')=='160mm'
            if key in ['foto-puzzle','kontur']:
                w,h=Image.open(BytesIO(export(page,'#extra'))).size
                assert abs(w/h-float(svg.get('width')[:-2])/float(svg.get('height')[:-2]))<.001
        print(key,len(out),flush=True)
        assert not errors,errors
    browser.close()
server.shutdown()
