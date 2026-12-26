"""Gift box fit, tool paths and text privacy. Requires Node.js and Shapely."""
from pathlib import Path
import json
import subprocess
from xml.etree import ElementTree as ET
from shapely.geometry import Polygon

code='\n;\n'.join((Path('generatory')/(name+'.js')).read_text() for name in ['arkusz','panele','napisy/fonty','grawer','prezenty/prezenty'])
code+="""
for(const [shape,[,width,depth,height,caption,,qty,lo,hi]] of Object.entries(models)){
 const p={shape,width,depth,height,qty:qty||1,stroke:.01,kerf:0,clearance:.35,ply:3,diameter:shape==='kolczyki'?2:20,rows:2,caption,open:0}
 for(const test of [p,{...p,ply:1,kerf:.15,caption:'Łódź & <3',qty:lo||1},
   {...p,ply:6,kerf:.2,clearance:.6,width:300,depth:220,height:85,qty:hi||1,caption:'',rows:4},
   {...p,ply:2,kerf:.1,clearance:.5,width:width+10,depth:depth+5,caption:'Dziękuję!'}]){
   const f=build(test)
   console.log(JSON.stringify({test,parts:f.parts,svg:f.svg,poses:seq(21,i=>positionedPanels({...f,open:5*i}).map(({origin,size})=>[origin,size])),dims:f.dims}))
 }
}
"""
rows=subprocess.run(['node'],input=code,capture_output=True,text=True,check=True).stdout.splitlines()
assert len(rows)==80
for line in rows:
    record=json.loads(line)
    test,parts,svg=record['test'],record['parts'],record['svg']
    shape=test['shape']
    ET.fromstring(svg)
    assert 'www.fajnafabryka.pl' in svg and '#ff0000' in svg and 'NaN' not in svg
    assert 'caption' not in svg and '<text' not in svg and 'Łódź' not in svg
    if test['caption']:assert '#174d9b' in svg
    for part in parts:
        solid=Polygon(part['body'],part['holes'])
        assert solid.is_valid and solid.area>0,(test,part['name'])
        for mark in part['engrave']:
            assert solid.covers(Polygon(mark)),(test,part['name'],Polygon(mark).bounds)
    t=test['ply']
    w,d,h=test['width'],test['depth'],test['height']
    if shape not in ['voucher','folio','koperta','karta']:
        gap=test['clearance']
        dims=[w+4*t+2*gap,d+4*t+2*gap,h+2*t]
        if shape in ['gotowka','pioro','praliny']:
            dims=[w+4*t+2*gap,d+2*t,h+3*t+2*gap]
        assert max(abs(a-b) for a,b in zip(dims,record['dims']))<1e-6
    for step,pose in enumerate(record['poses']):
        boxes=[]
        for index,(first,size) in enumerate(pose):
            last=[x+y for x,y in zip(first,size)]
            for lo,hi in boxes:
                assert any(a<=b+1e-6 or c<=d0+1e-6 for a,b,c,d0 in zip(hi,first,last,lo)),(shape,step,index)
            boxes.append((first,last))
print(len(rows),'gift layouts and',21*len(rows),'poses OK')
