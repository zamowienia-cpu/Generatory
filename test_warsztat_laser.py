"""Geometry checks for workshop cutting templates. Requires Node and Shapely."""
from itertools import combinations
import json
from pathlib import Path
import subprocess
from xml.etree import ElementTree
from shapely.geometry import Polygon

scripts = ['arkusz', 'panele', 'napisy/fonty', 'grawer', 'warsztat/narzedzia']
code = '\n;\n'.join(Path('generatory', f+'.js').read_text() for f in scripts)
code += """
for(const [shape,[,params]] of Object.entries(models)){
 for(const [ply,kerf] of [[3,0],[2,.15],[6,.25],[4,.1]]){
   const p={shape,...params,ply,stroke:.01,kerf,explode:0}
   if(ply===4 && p.pitch)p.pitch+=10
   const {parts,scene,svg}=build(p)
   console.log(JSON.stringify({p,parts,scene,svg}))
 }
}
let rejected=false
try{build({shape:'wiertla',...models.wiertla[1],ply:3,kerf:0,pitch:10})}
catch(e){rejected=true}
if(!rejected)throw Error('Overlapping holes accepted')
"""
result = subprocess.run(['node'], input=code, stdout=subprocess.PIPE, text=True, check=True)
cases = result.stdout.splitlines()
assert len(cases)==100
eps = 1e-6
for line in cases:
    case = json.loads(line)
    p, scene = case['p'], case['scene']
    ElementTree.fromstring(case['svg'])
    assert 'www.fajnafabryka.pl' in case['svg']
    for part,obj in zip(case['parts'],scene,strict=True):
        plate = Polygon(part['body'],part['holes'])
        assert plate.is_valid and plate.area>0, (p,part['name'])
        assert all(plate.covers(Polygon(q)) for q in part['engrave']), (p,part['name'])
        normal = {'front':1,'side':0,'top':2}[obj['axis']]
        dims = obj['size'].copy()
        assert dims.pop(normal)==p['ply']
        for target,actual in zip(dims,[part['w'],part['h']]):
            assert abs(target+p['kerf']-actual)<eps, p
        if p['shape']=='wiertla' and part['holes']:
            a,_,b,_ = Polygon(part['holes'][0]).bounds
            assert abs(b-a-p['diameter']-p['gap']+p['kerf'])<.01
    links = [set() for obj in scene]
    for i,j in combinations(range(len(scene)),2):
        a,b = scene[i],scene[j]
        overlap = [min(x+u,y+v)-max(x,y) for x,u,y,v in
                   zip(a['origin'],a['size'],b['origin'],b['size'])]
        assert min(overlap)<eps, (p,a['name'],b['name'])
        if min(overlap)>=-eps and sorted(overlap)[1]>eps:
            links[i].add(j)
            links[j].add(i)
    reached = {0}
    for _ in scene:
        reached = reached.union(*(links[i] for i in reached))
    assert len(reached)==len(scene), p
print(len(cases),'workshop layouts OK')
