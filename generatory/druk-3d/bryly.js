'use strict'
// Rings run counterclockwise, up the outside and down the cavity in print orientation.
function vessel(outer,inner){
 const faces=[],rings=outer.concat(inner.slice().reverse()),n=outer[0].length
 const bottom=[0,0,0],floor=[0,0,inner[0][0][2]]
 for(let i=0;i<n;i++){
   const j=(i+1)%n
   faces.push([bottom,outer[0][j],outer[0][i]],[floor,inner[0][i],inner[0][j]])
   for(let k=1;k<rings.length;k++){
     const a=rings[k-1],b=rings[k]
     faces.push([a[i],a[j],b[j]],[a[i],b[j],b[i]])
   }
 }
 return faces
}
function circle(radius,z){
 return Array.from({length:240},(_,i)=>{
   const a=2*Math.PI*i/240,r=typeof radius==='function'?radius(i/240):radius
   return [r*Math.cos(a),r*Math.sin(a),z]
 })
}
function rounded(w,d,r,z){
 const ring=[]
 for(let i=0;i<4;i++){
   const x=(i===0||i===3?1:-1)*(w/2-r),y=i<2?d/2-r:r-d/2
   for(let j=0;j<=12;j++){
     const a=Math.PI*(i+j/12)/2
     ring.push([x+r*Math.cos(a),y+r*Math.sin(a),z])
   }
 }
 return ring
}
function shells(p){
 const {width:w,depth:d,height:h,wall:t,gap:g,lip,pitch,catchMm}=p
 const check=(bad,message)=>{if(bad)throw Error(message)}
 if(p.kind==='nasuwana'){
   const r=t+2
   check(lip+t>=h,'Zmniejsz głębokość nasunięcia lub zwiększ wysokość.')
   const ring=(delta,z)=>rounded(w+2*delta,d+2*delta,r+delta,z)
   const body=vessel([ring(0,0),ring(0,h)],[ring(-t,t),ring(-t,h)])
   const lid=vessel([ring(g+t,0),ring(g+t,lip+t)],[ring(g,t),ring(g,lip+t)])
   return {body,lid,w,d,h,lidW:w+2*(t+g),lidD:d+2*(t+g),lidH:t+lip}
 }
 const R=p.diameter/2
 const threaded=p.kind==='gwint',L=threaded?pitch*3:lip
 check(L+t>=h,'Zwiększ wysokość pojemnika lub skróć zamknięcie.')
 const bodyRings=[circle(R,0)],lidRings=[]
 let amplitude
 if(threaded){
   // Matching right-handed helical profiles. Cap is flipped around X to assemble.
   amplitude=Math.min(1.5,pitch*.32)
   check(g>=amplitude*.7,'Zmniejsz luz lub zwiększ skok, aby gwint mógł się zazębić.')
   const profile=phase=>Math.max(0,1-2*Math.abs(phase-Math.round(phase)))
   for(let i=0;i<=72;i++){
     const u=i/24
     const fade=Math.min(1,2*u,2*(3-u))
     bodyRings.push(circle(a=>R+amplitude*fade*profile(u-a),h-L+u*pitch))
     // Ease the lead-in of the female thread over the last half turn.
     const flare=Math.max(0,2*u-5)
     lidRings.push(circle(a=>R+g+amplitude*(flare+(1-flare)*profile(a-u)),t+u*pitch))
   }
 }else{
   amplitude=g+catchMm
   const middle=lip/2
   check(2*amplitude+2>=lip,'Zwiększ głębokość zatrzasku.')
   const rib=[[0,0],[middle-amplitude-.3,0],[middle-.3,amplitude],
              [middle+.3,amplitude],[middle+amplitude+.3,0],[lip,0]]
   for(const [z,dr] of rib){
     bodyRings.push(circle(R+dr,h-lip+z))
     lidRings.push(circle(R+g+dr,t+z))
   }
 }
 const radius=R+amplitude+g+t
 const body=vessel(bodyRings,[circle(R-t,t),circle(R-t,h)])
 const lid=vessel([circle(radius,0),circle(radius,L+t)],lidRings)
 return {body,lid,w:2*(R+amplitude),d:2*(R+amplitude),h,lidW:2*radius,lidD:2*radius,lidH:L+t}
}
function normal([a,b,c]){
 const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
 const vec=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...vec)
 if(!len)throw Error('Nieprawidłowa powierzchnia.')
 return vec.map(q=>q/len)
}
function binarySTL(faces){
 const buffer=new ArrayBuffer(84+50*faces.length),view=new DataView(buffer)
 new Uint8Array(buffer).set(new TextEncoder().encode('Wygenerowano dzieki www.fajnafabryka.pl | mm'))
 view.setUint32(80,faces.length,true)
 let pos=84
 for(const face of faces){
   for(const point of [normal(face),...face])for(const x of point){
     view.setFloat32(pos,x,true)
     pos+=4
   }
   pos+=2
 }
 return buffer
}
