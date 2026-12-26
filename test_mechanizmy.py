"""Validate exported profiles and sampled poses with Node.js and Shapely."""
from pathlib import Path
import json
import subprocess
from math import hypot, sin, cos, pi
from shapely.geometry import Polygon
from shapely.affinity import affine_transform

code='\n;\n'.join((Path('generatory')/(name+'.js')).read_text() for name in ['arkusz','mechanizmy/mechanizmy'])
code+="""
for(const [shape,[,,width,minWidth,maxWidth,,qty,lo,hi]] of Object.entries(models)){
 const p={shape,width,qty:qty||1,stroke:.01,kerf:.15,clearance:.25,bore:5,ply:3}
 for(const test of [p,{...p,width:minWidth,qty:hi||1,bore:8,kerf:.3,clearance:.1},
  {...p,width:maxWidth,qty:lo||1,bore:3,kerf:0,clearance:.5}]){
   const f=build(test)
   const poses=seq(37,i=>{
     const angle=shape==='rownolegle'?(25+i*130/36)*PI/180:i*2*PI/36+0.009*i
     return [angle,f.scene.map(part=>part.pose(angle))]
   })
   console.log(JSON.stringify({test,parts:f.parts,scene:f.scene,poses,bounds:f.bounds}))
 }
}
"""
rows=subprocess.run(['node'],input=code,capture_output=True,text=True,check=True).stdout.splitlines()
assert len(rows)==45
for row in rows:
    record=json.loads(row)
    p=record['test']
    shape=p['shape']
    u=p['width']
    for part in record['parts']:
        solid=Polygon(part['body'],part['holes'])
        assert solid.is_valid and solid.area>0,(p,part['name'])
        for mark in part['engrave']:
            assert solid.covers(Polygon(mark)),(p,part['name'])
    bodies=[Polygon(obj['body'],obj['holes']) for obj in record['scene']]
    x,y,w,h=record['bounds']
    for angle,poses in record['poses']:
        def placed(i):
            a,b,t=poses[i]
            return affine_transform(bodies[i],[cos(t),-sin(t),sin(t),cos(t),a,b])
        parts=[placed(i) for i in range(len(poses))]
        for i,obj in enumerate(parts):
            l,t,r,b=obj.bounds
            assert l>=x-.01 and t>=y-.01 and r<=x+w+.01 and b<=y+h+.01,(p,i,obj.bounds,record['bounds'])
        for i,j in {'para':[(1,2)],'posrednie':[(1,2),(2,3)],'reduktor':[(1,2),(3,4)],'planety':[(1,2),(1,3),(1,4)]}.get(shape,[]):
            assert parts[i].disjoint(parts[j]),(p,angle,i,j)
        if shape in ('wahacz','rownolegle','suwak'):
            a,b,t=poses[-1]
            L={'wahacz':3.5,'rownolegle':2,'suwak':p['qty']}[shape]*u
            d,e,v=poses[-2]
            B={'wahacz':2.5,'rownolegle':1,'suwak':0}[shape]*u
            assert hypot(a+L*cos(t)-d-B*cos(v),b+L*sin(t)-e-B*sin(v))<1e-5
        if shape in ('mimosrod','elipsa'):
            assert parts[-1].distance(parts[-2])<.05
            assert parts[-1].disjoint(parts[1]) and parts[-1].disjoint(parts[2])
        if shape=='jarzmo':
            a,b,t=poses[3]
            assert parts[4].interiors[0].length>4*u
            assert abs(poses[4][0]-u*cos(t))<1e-6
print(len(rows),'layouts and',len(rows)*37,'positions verified')
