'use strict'
// Diameters include the ribs. A polygon is specified by its circumcircle.
function planter(p){
 const {kind,diameter,base,height:h,wall:t,drain,gap,rim}=p
 const {PI,cos,sin,ceil,abs,min,max}=Math
 const sides=kind==='wielokatna'?p.sides:0
 const ribs=['spiralna','ryflowana'].includes(kind)?p.ribs:0
 const relief=ribs?p.relief:0
 const twist=kind==='spiralna'?p.twist*PI/180:0
 const baseR=base/2,topR=diameter/2,slope=(topR-baseR)/h
 const apothem=sides?cos(PI/sides):1
 const thickness=t/apothem
 const smallest=(baseR-relief)*apothem
 const fail=msg=>{throw Error(msg)}
 if(baseR>topR)fail('Średnica dna nie może przekraczać górnej średnicy.')
 if(smallest-t<drain/2+3||smallest*.38<drain/2+1)fail('Zwiększ dno albo zmniejsz odpływ lub grubość ścianki.')
 if(slope+abs(twist)*ribs*relief/(2*h)>.95)fail('Zbyt duży nawis. Zwiększ wysokość lub zmniejsz skręt, liczbę żeber albo ich wypukłość.')
 if(ribs&&2*PI*(baseR-relief)/ribs<3)fail('Zmniejsz liczbę żeber lub zwiększ średnicę dna.')
 if(t+rim>=h)fail('Zmniejsz wysokość rantu podstawki.')
 const n=sides?sides*ceil(120/sides):ribs?ribs*max(10,2*ceil(60/ribs)):144
 const ring=(radius,z)=>Array.from({length:n},(_,i)=>{
   const a=2*PI*i/n
   const r=typeof radius==='function'?radius(a):radius
   return [r*cos(a),r*sin(a),typeof z==='function'?z(a):z]
 })
 const shape=r=>a=>sides?r*apothem/cos(a%(2*PI/sides)-PI/sides):r
 const radius=z=>baseR+z*slope
 const layers=max(1,ceil(abs(twist)*ribs*10/(2*PI)))
 const outer=Array.from({length:layers+1},(_,i)=>{
   const z=h*i/layers
   return ring(ribs?a=>radius(z)-relief*(1-cos(ribs*(a-twist*i/layers)))/2:shape(radius(z)),z)
 })
 const inner=[t,h].map(z=>ring(shape(radius(z)-relief-thickness),z))
 // With drainage the section closes through the wall of the bore instead of the axis.
 let body
 if(!drain)body=vessel(outer,inner)
 else{
   body=[]
   const rings=[...outer,inner[1],inner[0],ring(drain/2,t),ring(drain/2,0),outer[0]]
   for(let j=1;j<rings.length;j++){
     const a=rings[j-1],b=rings[j]
     for(let i=0;i<n;i++){
       const next=(i+1)%n
       body.push([a[i],a[next],b[next]],[a[i],b[next],b[i]])
     }
   }
 }
 // Three raised lands leave a free path from the centre to the reservoir.
 const lift=2,seat=t+lift,lipHeight=t+rim
 const pocket=radius(rim-lift)+gap/apothem,edge=pocket+thickness
 const pad=a=>t+lift*max(0,min(1,(cos(3*a)-.5)*4))
 const trayOuter=[0,lipHeight].map(z=>ring(shape(edge),z))
 const trayInner=[ring(smallest*.38,t),ring(smallest*.49,pad),ring(smallest*.75,pad),
   ring(smallest*.86,t),ring(shape(pocket),t),ring(shape(pocket),lipHeight)]
 const lid=vessel(trayOuter,trayInner)
 return {body,lid,h,w:diameter,d:diameter,lidW:2*edge,lidD:2*edge,lidH:lipHeight,seat,
   opening:2*((topR-relief)*apothem-t),total:h+seat}
}
