"""Simulate laser kerf on the actual SVG paths and compare against assembled artwork."""
import json
import subprocess
from xml.etree import ElementTree
from shapely.geometry import Polygon
from shapely.affinity import translate
from shapely.validation import explain_validity

script = """
const run=require('./seo/scienne.cjs')
const samples=run(`
 Object.keys(models).flatMap(shape=>[
   {},{kerf:.15},{kerf:.25,base:'no',web:4,width:240,count:8,peaks:4},
   {width:420,height:240,frame:13,count:10,peaks:7,sky:70,web:6,kerf:.1}
 ].map(opts=>{
   const f=build(params(shape,opts))
   describe(f,(...a)=>a.join('x'))
   return [shape,f.p,f.height,f.svg,illustration(f)]
 }))
`)
console.log(JSON.stringify(samples))
"""
cases=json.loads(subprocess.check_output(['node','-e',script]))
assert len(cases)==80
def coords(d):
    return [tuple(map(float,p.split(','))) for p in d.split('L')]
def local(q):
    x,y,*_=q.bounds
    return translate(q,-x,-y)
for name,p,h,svg,view in cases:
    k=p['kerf']
    assert 'www.fajnafabryka.pl' in svg
    doc=ElementTree.fromstring(svg)
    assert doc.find('{*}g').get('stroke')=='#ff0000'
    parts=[]
    for group,path in zip(doc.findall('.//{*}g/{*}g'),ElementTree.fromstring(view).findall('{*}path'),strict=True):
        rings=[coords(node.get('d')[1:-1]) for node in group.findall('{*}path')]
        sheet=Polygon(rings[-1],rings[:-1])
        assert sheet.is_valid, (name,k,explain_validity(sheet))
        assert not any(sheet.intersects(other) for other in parts)
        parts.append(sheet)
        left,top,right,bottom=sheet.bounds
        assert abs(right-left-p['width']-k)<.025 and abs(bottom-top-h-k)<.025,(name,k,sheet.bounds)
        cut=sheet.buffer(-k/2)
        assert cut.geom_type=='Polygon' and len(cut.interiors)==len(rings)-1, (name,k)
        shapes=[Polygon(coords(q)) for q in path.get('d')[1:-1].split('ZM')]
        outer=max(shapes,key=lambda q:q.area)
        art=Polygon(outer.exterior,[q.exterior for q in shapes if q is not outer])
        assert art.is_valid and local(cut).symmetric_difference(art).area<art.area*.001,(name,k)
    assert parts
print(len(cases),'wall art assemblies OK')
