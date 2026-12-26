'use strict'
// All polygon operations use the same integer micrometres as the laser lettering engine.
function textSolid(p){
 const bare=p.kind==='litery',carved=!bare&&p.mode==='minus'
 const t=p.thickness,r=p.relief
 const fail=msg=>{throw Error(msg)}
 if((carved||bare)&&t-r<.8-1e-8)fail('Zostaw co najmniej 0,8 mm pod tekstem. Zwiększ grubość lub zmniejsz warstwę liter.')
 const raw=lettering({...p,shape:bare?'litery':'tekst',kerf:0})
 // Reverse the SVG Y axis for a readable print viewed from above.
 const ink=combine(C.Clipper.CleanPolygons(raw,3).map(a=>a.map(v=>point(v.X,-v.Y))))
 const b=bounds(ink),m=p.margin*1000
 if(!ink.length||b.bottom-b.top<3000)fail('Powiększ napis lub skróć tekst. Minimalna wysokość to 3 mm.')
 let base
 if(bare)base=ink
 else if(p.kind==='obrys'){
   const padded=expand(ink,m)
   base=combine(C.Clipper.CleanPolygons(connect(padded,Math.max(1800,m),false).filter(outside),15))
 }else{
   const radius=p.kind==='brelok'?p.hole*500:0
   const extra=radius?2*radius+m:0
   const border=expand([box(b.left-extra,b.top,b.right-b.left+extra,b.bottom-b.top)],m)
   if(radius){
     const x=b.left-m-radius,y=(b.top+b.bottom)/2
     if(2*radius+3000>b.bottom-b.top+2*m)fail('Zwiększ margines lub zmniejsz otwór na kółko.')
     const hole=Array.from({length:64},(_,i)=>point(x+radius*Math.cos(i*Math.PI/32),y+radius*Math.sin(i*Math.PI/32)))
     base=combine(border,[hole])
   }else base=border
 }
 const ext=bounds(base),w=(ext.right-ext.left)/1000,d=(ext.bottom-ext.top)/1000
 if(d>400||w>450)fail('Zmniejsz szerokość napisu. Model przekracza zakres 450 × 400 mm.')
 const issue='Nie udało się połączyć obrysów. Zmień odstęp, szerokość lub krój pisma.'
 const xyz=(v,z)=>[v.X/1000,v.Y/1000,z]
 function walls(paths,z0,z1){
   const triangles=[]
   for(const ring of paths)for(let i=0;i<ring.length;i++){
     const a=ring[i],b=ring[(i+1)%ring.length]
     triangles.push([xyz(a,z0),xyz(b,z0),xyz(b,z1)],[xyz(a,z0),xyz(b,z1),xyz(a,z1)])
   }
   return triangles
 }
 // Assign counters to their immediate parent, including nested islands.
 function cap(paths,z,up=true){
   const tree=new C.PolyTree(),clip=new C.Clipper(C.Clipper.ioStrictlySimple)
   clip.AddPaths(paths,C.PolyType.ptSubject,true)
   clip.Execute(C.ClipType.ctUnion,tree,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
   const result=[]
   for(const {outer,holes} of C.JS.PolyTreeToExPolygons(tree)){
     const pts=outer.slice(),starts=[]
     for(const hole of holes){starts.push(pts.length);pts.push(...hole)}
     // Rotate only the triangulation frame so aligned glyphs don't share a hole bridge.
     const coords=pts.flatMap(({X,Y})=>[17*X+3*Y,17*Y-3*X])
     const ids=earcut.default(coords,starts)
     for(let i=0;i<ids.length;i+=3){
       const a=pts[ids[i]],b=pts[ids[i+1]],c=pts[ids[i+2]]
       const cross=(b.X-a.X)*(c.Y-a.Y)-(b.Y-a.Y)*(c.X-a.X)
       if(!cross)fail(issue)
       const tri=[xyz(a,z),xyz(b,z),xyz(c,z)]
       result.push((cross>0)===up?tri:tri.reverse())
     }
   }
   return result
 }
 const solid=(a,lo,hi)=>[...cap(a,lo,false),...walls(a,lo,hi),...cap(a,hi)]
 const join=bare||carved?t-r:t,top=carved||bare?t:t+r
 let body,floor,letters
 if(bare){
   floor=solid(ink,0,join)
   letters=solid(ink,join,t)
   body=[...cap(ink,0,false),...walls(ink,0,t),...cap(ink,t)]
 }else{
   floor=[...cap(base,0,false),...walls(base,0,t),...cap(combine(base,ink),t)]
   const end=carved?t-r:t+r
   letters=[...walls(ink,t,end),...cap(ink,end)]
   body=[...floor,...letters]
 }
 // Reject open seams or coincident edges instead of exporting broken meshes.
 function verify(mesh){
   const ids=new Map(),edges=new Set()
   const id=v=>{
     const key=v.map(Math.fround).join()
     if(!ids.has(key))ids.set(key,ids.size)
     return ids.get(key)
   }
   for(const face of mesh){
     const a=face.map(id)
     for(let i=0;i<3;i++){
       const edge=a[i]*1000000+a[(i+1)%3]
       if(edges.has(edge))fail(issue)
       edges.add(edge)
     }
   }
   for(const e of edges)if(!edges.has(e%1000000*1000000+Math.floor(e/1000000)))fail(issue)
 }
 const lower=bare?floor:carved?body:solid(base,0,t)
 const upper=bare?letters:solid(ink,join,join+r)
 for(const mesh of new Set([body,lower,upper]))verify(mesh)
 return {body,lower,upper,w,d,h:top,join,carved,bare,preview:[floor,letters]}
}
