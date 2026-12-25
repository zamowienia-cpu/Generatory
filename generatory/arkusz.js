'use strict'
// Dimensions in mm. Positive offsets expand clockwise contours (screen coordinates).
const {PI,cos,sin,hypot,min,max,floor,ceil}=Math
const round=n=>+n.toFixed(5)
const rect=(w,h,x=0,y=0)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
const dist=([x,y],[u,v])=>hypot(u-x,v-y)
const close=a=>a.concat([a[0]])
const lengthOf=a=>a.slice(1).reduce((s,p,i)=>s+dist(p,a[i]),0)
function arc(x,y,r,a,b){
  const n=ceil(Math.abs(b-a)*max(16,Math.sqrt(r*8)))
  return Array.from({length:n+1},(_,i)=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n)])
}
function clean(a){
  const b=a.filter((p,i)=>!i||dist(p,a[i-1])>.0001)
  if(dist(b[0],b.at(-1))<.0001)b.pop()
  return b
}
function offset(poly,d){
  const a=clean(poly)
  const normals=a.map(([x,y],i)=>{
    const [u,v]=a[(i+1)%a.length],l=hypot(u-x,v-y)
    return [(v-y)/l,(x-u)/l]
  })
  return a.map(([x,y],i)=>{
    const [u,v]=normals.at(i-1),[s,t]=normals[i],f=d/(1+u*s+v*t)
    return [x+(u+s)*f,y+(v+t)*f]
  })
}
function layout(parts,p,extra){
 const path=a=>'M'+a.map(pt=>pt.map(round).join(',')).join('L')
 let W=0,H=0,x=3,y=3,row=0
 const span=max(...parts.map(part=>{
   const X=part.body.map(a=>a[0]),Y=part.body.map(a=>a[1])
   part.x=min(...X);part.y=min(...Y)
   part.w=max(...X)-part.x;part.h=max(...Y)-part.y
   return part.w
 }))
 const paths=parts.map(part=>{
   if(x>3&&x+part.w>max(span,extra?.rowWidth??(p.width*2+12))+4){x=3;y+=row+5;row=0}
   const move=a=>path(a.map(([u,v])=>[x+u-part.x,y+v-part.y]))
   const lines=part.lines.map(move).join('')
   const engraving=part.engrave?.length?'<path stroke="none" fill="#174d9b" fill-rule="nonzero" d="'+part.engrave.map(q=>move(q)+'Z').join('')+'"/>':''
   const folds=part.folds?.length?'<path stroke="#0000ff" d="'+part.folds.map(move).join('')+'"><title>Bigowanie</title></path>':''
   const html='<g><title>'+part.name+'</title>'+folds+engraving+(lines?'<path d="'+lines+'"/>':'')+
     [...part.holes,part.body].map(a=>'<path d="'+move(a)+'Z"/>').join('')+'</g>'
   W=max(W,x+part.w+3);H=max(H,y+part.h+3)
   x+=part.w+5;row=max(row,part.h)
   return html
 }).join('\n')
 W=round(W);H=round(H)
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<desc>Wygenerowano dzięki www.fajnafabryka.pl · ${models[p.shape][0]}</desc>
<metadata>${JSON.stringify(p)}</metadata><g stroke="#ff0000" stroke-width="${p.stroke}" fill="none">${paths}</g></svg>`
 return {...extra,W,H,svg,paths,parts,p}
}
