"""Check actual cut contours, openings and engravings for each educational kit."""
import json
from pathlib import Path
import subprocess
from xml.etree import ElementTree as ET
from shapely.geometry import Polygon

code='\n;\n'.join((Path('generatory')/(name+'.js')).read_text() for name in ['arkusz','napisy/fonty','grawer','edukacja/edukacja'])
code+="""
for(const [shape,[,,width,minWidth,,qty,lo,hi]] of Object.entries(models)){
 const p={shape,width,qty:qty||1,stroke:.01,kerf:0,clearance:.5,bore:pivot.includes(shape)?4:6,ply:3}
 for(const test of [p,{...p,width:minWidth,qty:hi||1,bore:8,kerf:.2,clearance:2},
  {...p,width:minWidth>=100?450:90,qty:lo||1,bore:2,kerf:.15,clearance:.1}]){
   const f=build(test)
   console.log(JSON.stringify({test,parts:f.parts,svg:f.svg}))
 }
}
"""
rows=subprocess.run(['node'],input=code,capture_output=True,text=True,check=True).stdout.splitlines()
assert len(rows)==60
for row in rows:
    record=json.loads(row)
    p=record['test']
    svg=ET.fromstring(record['svg'])
    assert 'www.fajnafabryka.pl' in record['svg'] and '#ff0000' in record['svg']
    assert 'NaN' not in record['svg']
    for part in record['parts']:
        solid=Polygon(part['body'],part['holes'])
        assert solid.is_valid and solid.area>0,(p,part['name'])
        for mark in part['engrave']:
            assert solid.covers(Polygon(mark)),(p,part['name'],Polygon(mark).bounds)
    if p['shape'] in ['sorter','gradacja']:
        parts=record['parts']
        for opening,piece in zip(parts[1]['holes'],parts[2:],strict=True):
            # Tool paths are offset on opposite sides by half the kerf.
            distance=Polygon(opening).boundary.distance(Polygon(piece['body']).boundary)
            assert abs(distance-abs(p['clearance']-p['kerf']))<.01,(p,distance)
    if p['shape']=='alfabet': assert len(record['parts'])==32*p['qty']
    if p['shape']=='geoplan': assert len(record['parts'][0]['holes'])==p['qty']**2
    if p['shape']=='zegar': assert len(record['parts'])==3
print(len(rows),'educational layouts verified')
