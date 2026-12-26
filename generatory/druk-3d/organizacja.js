'use strict'
// Orthogonal solids share one coordinate grid. Emit only faces next to empty cells.
function storage(p){
 const {kind,wall:t,mount,drill}=p
 const boxes=[],triangles=[]
 const add=(x,y,z,X,Y,Z)=>boxes.push([[x,y,z],[X,Y,Z]])
 const quad=(a,b,c,d)=>triangles.push([a,b,c],[a,c,d])
 const check=(bad,message)=>{if(bad)throw Error(message)}
 const size=(...a)=>a.map(n=>+n.toFixed(2)).join(' × ')+' mm'
 let w,d,h,info
 if(kind==='klucze'){
   const {hooks,pitch,reach,stop}=p
   w=hooks*pitch;d=reach+2*t;h=t+stop
   for(let i=0;i<hooks;i++){
     const x=(i+.5)*pitch
     add(x-t,t,0,x+t,d,t)
     add(x-t,d-t,t,x+t,d,h)
   }
   info='Haczyki · '+hooks+' szt. co '+pitch+' mm'
 }else if(kind==='pilot'||kind==='telefon'){
   const {width,depth,front}=p,slot=kind==='telefon'?p.slot:0
   check(slot>width-12,'Zwęż wycięcie, aby po obu stronach zostało minimum 6 mm podparcia.')
   w=width+2*t;d=depth+2*t;h=front+t
   for(const [x,X] of [[0,(w-slot)/2],[(w+slot)/2,w]]){
     add(x,t,0,X,d,t)
     add(x,d-t,t,X,d,h)
   }
   add(0,t,t,t,d-t,h)
   add(w-t,t,t,w,d-t,h)
   info='Kieszeń · '+size(width,depth,front)
 }else{
   const {width,depth,height}=p
   const rows=p.rows,cols=kind==='dokumenty'?1:p.cols
   const step=kind==='przybornik'?p.rise:0
   w=width;d=depth;h=height+step*(rows-1)
   const dx=(w-t)/cols,dy=(d-t)/rows
   check(Math.min(dx,dy)-t<6,'Zmniejsz liczbę przegród lub grubość ścianki. Komora musi mieć co najmniej 6 mm w obu kierunkach.')
   add(0,0,0,w,d,t)
   for(let i=0;i<=rows;i++){
     const y=i*dy,z=h-Math.max(0,i-1)*step
     add(0,y,t,w,y+t,z)
   }
   if(kind==='dokumenty'){
     // A short rail on each end stops papers sliding sideways.
     for(const x of [0,w-t])add(x,0,t,x+t,d,t+(h-t)*.3)
   }else{
     for(let i=0;i<rows;i++)for(let j=0;j<=cols;j++){
       const x=j*dx
       add(x,i*dy+t,t,x+t,(i+1)*dy,h-i*step)
     }
   }
   info=kind==='dokumenty'?'Szczeliny · '+rows+' × '+size(dy-t):
     'Komory · '+rows*cols+' szt. · '+size(dx-t,dy-t)
 }
 const mounted=['telefon','pilot','klucze'].includes(kind)
 if(mounted){
   check(mount<drill+10||mount>w-drill-10,'Rozstaw śrub musi wynosić od '+(drill+10)+' do '+ +(w-drill-10).toFixed(2)+' mm. Zmień rozstaw lub szerokość uchwytu.')
   add(0,0,0,w,t,h)
 }
 const coord=n=>+n.toFixed(6)
 const axes=[0,1,2].map(axis=>{
   const values=boxes.flatMap(pair=>pair.map(q=>coord(q[axis])))
   if(mounted&&axis===0)values.push(coord(w/2))
   return [...new Set(values)].sort((a,b)=>a-b)
 })
 const occupied=new Set()
 for(const pair of boxes){
   const [lo,hi]=pair.map(q=>q.map((v,i)=>axes[i].indexOf(coord(v))))
   for(let i=lo[0];i<hi[0];i++)for(let j=lo[1];j<hi[1];j++)for(let k=lo[2];k<hi[2];k++)occupied.add([i,j,k].join())
 }
 for(const cell of occupied){
   const a=cell.split(',').map(Number)
   for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
     const b=a.slice()
     b[axis]+=sign
     if(occupied.has(b.join()))continue
     if(mounted&&axis===2&&sign===1&&a[1]===0&&b[2]===axes[2].length-1)continue
     const vertex=(u,v)=>{
       const q=a.slice()
       if(sign===1)q[axis]++
       q[(axis+1)%3]+=u
       q[(axis+2)%3]+=v
       return q.map((idx,i)=>axes[i][idx])
     }
     quad(vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1)) // reversed below for negative normals
     if(sign<0){triangles.at(-1).reverse();triangles.at(-2).reverse()}
   }
 }
 if(mounted){
   // Join the plate along its subdivided lower edge. Each quadrant fans to one corner.
   const top=h+22,r=drill/2
   for(const side of [-1,1]){
     const x0=side<0?0:w/2,x1=x0+w/2,cx=(w+side*mount)/2
     const xs=axes[0].filter(x=>x>=x0&&x<=x1)
     const ring=y=>Array.from({length:64},(_,i)=>{
       const angle=i*Math.PI/32
       return [cx+r*Math.cos(angle),y,h+11+r*Math.sin(angle)]
     })
     const back=ring(0),front=ring(t)
     for(const [y,circle] of [[0,back],[t,front]]){
       const corners=[[x1,y,top],[x0,y,top],[x0,y,h],[x1,y,h]]
       function face(a,b,c){triangles.push(y===0?[a,b,c]:[a,c,b])}
       for(let i=0;i<64;i++)face(corners[Math.floor(i/16)],circle[(i+1)%64],circle[i])
       for(const i of [0,1,2])face(corners[(i+3)%4],corners[i],circle[i*16])
       for(let i=1;i<xs.length;i++)face([xs[i-1],y,h],[xs[i],y,h],circle[48])
     }
     for(let i=0;i<64;i++){
       const j=(i+1)%64
       quad(back[i],back[j],front[j],front[i])
     }
     quad([x0,0,top],[x1,0,top],[x1,t,top],[x0,t,top])
   }
   quad([0,0,h],[0,0,top],[0,t,top],[0,t,h])
   quad([w,0,h],[w,t,h],[w,t,top],[w,0,top])
   h=top
   info+=' · otwory Ø '+drill+' mm co '+mount+' mm'
 }
 return {body:triangles,w,d,h,info,mounted}
}
