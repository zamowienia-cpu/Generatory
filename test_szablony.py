"""Check the actual exported paths, including bridges after kerf compensation."""
import json
import subprocess
from xml.etree import ElementTree
from shapely.geometry import Polygon
from shapely.validation import explain_validity

script = """
const run=require('./seo/szablony.cjs')
const samples=run(`
 Object.keys(models).flatMap(shape=>[
   {},{kerf:.15},{font:'Serif',kerf:.25,bridge:2,rows:1,cols:1},
   {width:320,size:22,rows:3,cols:3,gap:2,kerf:.1,bridge:1}
 ].map(opts=>{
   const f=build(params(shape,opts))
   describe(f,(...a)=>a.join("x"))
   return [shape,f.w,f.h,f.p.kerf,f.svg]
 }))
`)
console.log(JSON.stringify(samples))
"""
cases=json.loads(subprocess.check_output(['node','-e',script]))
assert len(cases)==80
for name,w,h,k,svg in cases:
    assert 'www.fajnafabryka.pl' in svg and 'caption' not in svg
    doc=ElementTree.fromstring(svg)
    assert doc.find('{*}g').get('stroke')=='#ff0000'
    rings=[]
    for node in doc.findall('.//{*}path'):
        d=node.get('d')
        assert d.startswith('M') and d.endswith('Z')
        rings.append([tuple(map(float,p.split(','))) for p in d[1:-1].split('L')])
    sheet=Polygon(rings[-1],rings[:-1])
    assert sheet.is_valid and sheet.area>0, (name,k,explain_validity(sheet))
    left,top,right,bottom=sheet.bounds
    assert abs(right-left-w-k)<.003 and abs(bottom-top-h-k)<.003
    cut=sheet.buffer(-k/2)
    assert cut.geom_type=='Polygon' and len(cut.interiors)==len(rings)-1, (name,k)
print(len(cases),'stencils OK')
