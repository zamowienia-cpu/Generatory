'use strict'
// Clipper uses integer micrometres. Font coordinates initially use 1/1000 em.
const C=ClipperLib
const variants={
 topper:['Topper na tort','Sto lat!', 'pisany',155],
 podwojny:['Topper na dwóch szpikulcach','Ola i Jan','pisany',190],
 sciana:['Napis na ścianę lub drzwi','Zosia','pisany',240],
 podstawka:['Napis z podstawką','Miłość','Serif',180],
 szablon:['Szablon do malowania','PRÓBA','Sans',180],
 litery:['Osobne litery','ABC','Serif',150]
}
const point=(x,y)=>({X:Math.round(x),Y:Math.round(y)})
const box=(x,y,w,h)=>[point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)]
const bounds=a=>C.Clipper.GetBounds(a)
const outside=a=>C.Clipper.Orientation(a)
function combine(subject,subtract=[]){
 const c=new C.Clipper(C.Clipper.ioStrictlySimple),result=[]
 c.AddPaths(subject,C.PolyType.ptSubject,true)
 c.AddPaths(subtract,C.PolyType.ptClip,true)
 const fill=C.PolyFillType.pftNonZero
 c.Execute(subtract.length?C.ClipType.ctDifference:C.ClipType.ctUnion,result,fill,fill)
 return result
}
function expand(paths,d,open=false){
 const result=[],offset=new C.ClipperOffset(2,8)
 offset.AddPaths(paths,C.JoinType.jtRound,open?C.EndType.etOpenRound:C.EndType.etClosedPolygon)
 offset.Execute(result,d)
 return result
}
// Closest vertex/segment pair in either direction, including the middle of long stems.
function closest(a,b){
 let dist=Infinity,pair
 function scan(vertices,ring){
  let start=ring.at(-1)
  for(const end of ring){
   const dx=end.X-start.X,dy=end.Y-start.Y,len=dx*dx+dy*dy
   for(const v of vertices){
    const x=v.X-start.X,y=v.Y-start.Y
    const t=Math.max(0,Math.min(1,(x*dx+y*dy)/len))
    const d=(x-t*dx)**2+(y-t*dy)**2
    if(d<dist){
     dist=d
     pair=[v,point(start.X+t*dx,start.Y+t*dy)]
    }
   }
   start=end
  }
 }
 scan(a,b)
 scan(b,a)
 return {dist,pair}
}
function connect(paths,width,stencil){
 // Construct a minimum spanning tree, joining each island to retained material.
 const groups=paths.filter(outside).sort((a,b)=>C.Clipper.Area(b)-C.Clipper.Area(a)).map(r=>[r])
 if(stencil)groups[0].push(...paths.filter(a=>!outside(a)))
 const pending=groups.slice(1).map(([ring])=>({ring,b:bounds([ring]),dist:Infinity}))
 let active=groups[0]
 const links=[]
 while(pending.length){
  for(const r of active){
   const a=bounds([r])
   for(const item of pending){
    const b=item.b
    const lower=Math.max(0,b.left-a.right,a.left-b.right)**2+Math.max(0,b.top-a.bottom,a.top-b.bottom)**2
    if(lower>=item.dist)continue
    const edge=closest(r,item.ring)
    if(edge.dist<item.dist)Object.assign(item,edge)
   }
  }
  pending.sort((a,b)=>b.dist-a.dist)
  const {pair,ring}=pending.pop()
  active=[ring]
  links.push(pair)
 }
 return links.length?combine(paths.concat(expand(links,width/2,true))):paths
}
function lettering(p){
 let x=0
 const outlines=[]
 for(const ch of p.text.trim().normalize('NFC')){
  const glyph=fonts[p.font][ch] || (ch==='♥'&&fonts.Sans[ch])
  if(!glyph)throw Error('Brak znaku „'+ch+'” w wybranym kroju.')
  const [advance,rings]=glyph
  if(p.shape==='litery'&&rings.length){
   const xs=rings.flat().map(q=>q[0])
   x-=Math.min(...xs)
   for(const ring of rings)outlines.push(ring.map(([u,v])=>point(x+u,v)))
   x+=Math.max(...xs)+p.spacing*10
   continue
  }
  for(const ring of rings)outlines.push(ring.map(([u,v])=>point(x+u,v)))
  x+=advance+p.spacing*10
 }
 if(!outlines.length)throw Error('Wpisz tekst napisu.')
 const b=bounds(outlines),scale=p.width*1000/(b.right-b.left)
 if(p.shape==='litery'&&p.spacing*10*scale<1000*(p.kerf+.2))throw Error('Zwiększ odstęp między osobnymi literami.')
 if(scale<6)throw Error('Powiększ szerokość napisu lub skróć tekst.')
 const paths=combine(outlines.map(a=>a.map(v=>point((v.X-b.left)*scale,(v.Y-b.top)*scale))))
 if(!paths.length)throw Error('Nie udało się utworzyć obrysu.')
 return paths
}
function design(p){
 let paths=lettering(p)
 const w=p.width*1000,h=bounds(paths).bottom,m=p.bridge*1000
 const stencil=p.shape==='szablon',stand=p.shape==='podstawka',double=p.shape==='podwojny'
 const topper=double||p.shape==='topper'
 if(stencil){
  const r=p.margin*1000
  paths=combine([box(-r,-r,w+2*r,h+2*r)],paths)
 }
 let foot=null
 if(stand||topper){
  const y=h+2*m
  const rail=[box(0,y-m,w,2*m)]
  // Keep the rail clear of curved letter bottoms and anchor each low stem.
  const anchors=[]
  for(const ring of paths.filter(outside)){
   let bottom=ring.reduce((a,b)=>a.Y>b.Y?a:b)
   if(h-bottom.Y>m*2)continue
   // Centre the support on a flat serif instead of using its outer corner.
   const i=ring.indexOf(bottom)
   const end=[ring.at(i-1),ring[(i+1)%ring.length]].find(v=>v.Y===bottom.Y)
   if(end)bottom=point((bottom.X+end.X)/2,bottom.Y)
   const x=Math.max(m/2,Math.min(w-m/2,bottom.X))
   anchors.push([bottom,point(x,y)])
  }
  if(anchors.length)rail.push(...expand(anchors,m/2,true))
  if(stand){
   const t=p.ply*1000,l=p.loose*1000,slot=t+l,depth=p.depth*1000
   if(depth<slot+8000)throw Error('Powiększ głębokość podstawki.')
   rail.push(box(w*.25,y,w*.5,t+m))
   const top=y+m+t+6000
   foot=combine([box(0,top,w,depth)],[box(w*.25-l/2,top+(depth-slot)/2,w*.5+l,slot)])
  }else{
   const half=p.stick*500,bottom=y+m+p.spike*1000
   if(half*2>w*(double ? .4 : .8))throw Error('Zmniejsz szerokość szpikulca.')
   for(const x of double?[w*.25,w*.75]:[w/2]){
    const tip=bottom-Math.min(half*3,p.spike*500)
    rail.push([point(x-half,y),point(x+half,y),point(x+half,tip),point(x,bottom),point(x-half,tip)])
   }
  }
  paths=combine(paths.concat(rail))
 }
 if(p.shape!=='litery'){
  paths=connect(paths,m,stencil)
  if(paths.filter(outside).length!==1)throw Error('Zmień szerokość mostka lub odstępy. Pozostały rozłączne części.')
  if(stencil&&paths.length===1)throw Error('Zmniejsz szerokość mostków.')
 }
 // Trim rounded bridge caps protruding past the requested lettering width.
 const ext=bounds(paths)
 if(!stencil&&(ext.left<0||ext.right>w)){
  const top=ext.top-1000,span=ext.bottom-ext.top+2000
  paths=combine(paths,[box(ext.left-1000,top,1000-ext.left,span),box(w,top,ext.right-w+1000,span)])
 }
 if(foot)paths.push(...foot)
 const nominal=bounds(paths)
 if(p.kerf){
  const cut=expand(paths,p.kerf*500)
  if(cut.length!==paths.length||cut.filter(outside).length!==paths.filter(outside).length)
   throw Error('Kerf zmienia liczbę konturów. Powiększ napis lub sprawdź ustawienia rzazu.')
  paths=cut
 }
 const b=bounds(paths),width=(b.right-b.left+6000)/1000,height=(b.bottom-b.top+6000)/1000
 const d=paths.sort((a,b)=>Number(outside(a))-Number(outside(b))).map(r=>'M'+r.map(v=>
   [(v.X-b.left+3000)/1000,(v.Y-b.top+3000)/1000]).join('L')+'Z').join('')
 const head='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'mm" height="'+height+'mm" viewBox="0 0 '+width+' '+height+'">'
 const svg=head+'<desc>Wygenerowano dzięki www.fajnafabryka.pl · '+variants[p.shape][0]+'</desc><path stroke="#ff0000" stroke-width="'+p.stroke+'" fill="none" d="'+d+'"/></svg>'
 return {svg,head,width,height,d,nominal,parts:paths.filter(outside).length}
}
