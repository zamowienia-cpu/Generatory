"""Geometry checks for pet cutting templates. Requires Node and Shapely."""
from itertools import combinations
import json
from pathlib import Path
import subprocess
from xml.etree import ElementTree
from shapely.geometry import Polygon

scripts = ['arkusz', 'panele', 'napisy/fonty', 'grawer', 'zwierzeta/akcesoria']
code = '\n;\n'.join(Path('generatory', f+'.js').read_text() for f in scripts)
code += """
for(const [shape,[,params]] of Object.entries(models)){
 for(const [ply,kerf] of [[3,0],[6,0],[9,.25],[4,.15]]){
   const p={shape,...params,ply,stroke:.01,kerf,explode:0}
   if(ply===4 && p.width)p.width+=10
   p.caption='Łatka'
   p.phone='123 456 789'
   const {parts,scene,svg}=build(p)
   console.log(JSON.stringify({p,parts,scene,svg}))
 }
}
for(const invalid of [{spacing:10},{insert:92},{rim:132}]){
 let rejected=false
 try{build({shape:'duet',...models.duet[1],ply:6,kerf:0,...invalid})}
 catch(e){rejected=true}
 if(!rejected)throw Error('Invalid bowl dimensions accepted')
}
"""
result = subprocess.run(['node'], input=code, stdout=subprocess.PIPE, text=True, check=True)
cases = result.stdout.splitlines()
assert len(cases)==60
eps = .015
for line in cases:
    case = json.loads(line)
    p, scene = case['p'], case['scene']
    ElementTree.fromstring(case['svg'])
    assert 'Łatka' not in case['svg'] and '123 456 789' not in case['svg']
    if p['shape'] in ('medal','identyfikator'):
        assert case['parts'][0]['engrave']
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
        if p['shape'] in ('miska','duet','wech') and part['holes']:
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
print(len(cases),'pet layouts OK')
