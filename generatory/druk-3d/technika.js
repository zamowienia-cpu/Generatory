'use strict'
// Join positive, counterclockwise sections around a through bore.
// Horizontal steps in the profile form flanges and shoulders.
function hollowPart(rings){
 const faces=[]
 for(let j=0;j<rings.length;j++){
   const a=rings[j],b=rings[(j+1)%rings.length]
   for(let i=0;i<a.length;i++){
     const next=(i+1)%a.length
     faces.push([a[i],a[next],b[next]],[a[i],b[next],b[i]])
   }
 }
 return faces
}
function hexSection(flat,z){
 return circle(u=>flat/(2*Math.cos((u*6%1-.5)*Math.PI/3)),z)
}
function spur(p){
 const {teeth:z,module:m,play,bore,height:h}=p
 const {PI,cos,sin,atan,sqrt,max}=Math
 const pitch=m*z/2,base=pitch*cos(PI/9),root=pitch-1.25*m,tip=pitch+m
 if(root-bore/2<1.5)throw Error('Zmniejsz otwór. Pod stopą zęba musi pozostać co najmniej 1,5 mm materiału.')
 if(play>m*.35)throw Error('Zmniejsz luz pary do 35% modułu lub zwiększ moduł.')
 const involute=t=>t-atan(t)
 const half=PI/(2*z)-play/(4*pitch)+involute(Math.tan(PI/9))
 const start=sqrt(max(0,(root/base)**2-1)),end=sqrt((tip/base)**2-1)
 const flank=[]
 // Parameterize the involute by unwinding angle. Below the base use a radial foot.
 if(root<base)flank.push([root,half])
 for(let i=0;i<=16;i++){
   const t=start+(end-start)*i/16
   flank.push([base*sqrt(1+t*t),half-involute(t)])
 }
 const profile=[],period=2*PI/z
 const polar=(r,a)=>[r*cos(a),r*sin(a)]
 for(let i=0;i<z;i++){
   const a=i*period
   for(const [r,b] of flank)profile.push(polar(r,a-b))
   for(let j=1;j<6;j++)profile.push(polar(tip,a+flank.at(-1)[1]*(j/3-1)))
   for(let j=flank.length-1;j>=0;j--)profile.push(polar(flank[j][0],a+flank[j][1]))
   for(let j=1;j<4;j++)profile.push(polar(root,a+flank[0][1]+(period-2*flank[0][1])*j/4))
 }
 const hole=circle(bore/2,0).map(([x,y])=>[x,y]).reverse()
 const bottom=profile.concat(hole).map(([x,y])=>[x,y,0])
 const top=bottom.map(([x,y])=>[x,y,h]),faces=[]
 // Rotate the triangulation frame away from symmetry axes.
 const indices=earcut.default(bottom.flatMap(([x,y])=>[x+.163*y,y-.163*x]),[profile.length])
 if(indices.length!==bottom.length*3)throw Error('Nie udało się podzielić powierzchni koła. Zmień wymiary.')
 for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   faces.push([top[a],top[b],top[c]],[bottom[c],bottom[b],bottom[a]])
 }
 for(const [lo,hi] of [[0,profile.length],[profile.length,bottom.length]]){
   for(let i=lo;i<hi;i++){
     const j=i+1===hi?lo:i+1
     faces.push([bottom[i],bottom[j],top[j]],[bottom[i],top[j],top[i]])
   }
 }
 return faces
}
function technicalPart(p){
 const {kind,wall:t,lower,upper,transition,first,second,gap,height:h,bore,diameter}=p
 const mm=n=>+n.toFixed(3)+' mm'
 const check=(bad,message)=>{if(bad)throw Error(message)}
 let body,info
 if(kind==='redukcja'||kind==='odkurzacz'){
   const vacuum=kind==='odkurzacz'
   const r1=lower/2+gap,r2=vacuum?upper/2-gap-t:upper/2+gap
   const taper=vacuum?p.taper/2:0
   check(r2-taper<2,'Zwiększ średnicę górną lub zmniejsz ściankę, luz albo zwężenie.')
   check(Math.abs(r1-r2)>transition,'Wydłuż przejście stożkowe, aby nachylenie ścianki nie przekroczyło 45°.')
   const profile=[[r1,0],[r1,first],[r2,first+transition],[r2-taper,first+transition+second]]
   body=hollowPart([...profile.map(([r,z])=>circle(r+t,z)),...profile.reverse().map(([r,z])=>circle(r,z))])
   info='Gniazdo dolne Ø '+mm(2*r1)+(vacuum?' · króciec zewn. Ø '+mm(2*(r2+t))+' → '+mm(2*(r2+t-taper)):' · gniazdo górne Ø '+mm(2*r2))
 }else if(kind==='tulejka'){
   check(diameter-bore<2.4,'Zostaw co najmniej 1,2 mm ścianki tulejki.')
   check(p.flange<diameter+2,'Kołnierz musi mieć średnicę o co najmniej 2 mm większą od tulejki.')
   check(p.lip>=h,'Zwiększ długość całkowitą ponad grubość kołnierza.')
   body=hollowPart([circle(p.flange/2,0),circle(p.flange/2,p.lip),circle(diameter/2,p.lip),
     circle(diameter/2,h),circle(bore/2,h),circle(bore/2,0)])
   info='Część robocza · '+mm(h-p.lip)+' · ścianka · '+mm((diameter-bore)/2)
 }else if(kind==='dystans'){
   check(p.flat-bore<2.4,'Zwiększ wymiar pod klucz lub zmniejsz otwór. Minimalna ścianka to 1,2 mm.')
   body=hollowPart([hexSection(p.flat,0),hexSection(p.flat,h),circle(bore/2,h),circle(bore/2,0)])
   info='Pod klucz · '+mm(p.flat)+' · otwór Ø '+mm(bore)
 }else if(kind==='pokretlo'){
   const flat=p.flat+2*gap
   check(flat-bore<2,'Otwór pod śrubę musi być przynajmniej o 2 mm mniejszy od szerokości gniazda.')
   check(h-p.seat<2,'Zostaw co najmniej 2 mm materiału pod nakrętką.')
   check(diameter/2-p.relief<flat/Math.sqrt(3)+2,'Zwiększ średnicę pokrętła lub zmniejsz głębokość wyżłobień.')
   const grip=u=>diameter/2-p.relief*(1-Math.cos(2*Math.PI*p.lobes*u))/2
   body=hollowPart([circle(grip,0),circle(grip,h),hexSection(flat,h),hexSection(flat,h-p.seat),
     circle(bore/2,h-p.seat),circle(bore/2,0)])
   info='Gniazdo nakrętki · '+mm(flat)+' między płaskimi bokami'
 }else if(kind==='kolo-zebate'){
   body=spur(p)
   info='Kąt przyporu 20° · Ø podziałowa '+mm(p.teeth*p.module)+' · Ø wierzchołków '+mm((p.teeth+2)*p.module)
 }
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const face of body)for(const v of face)for(let i=0;i<3;i++){
   lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i])
 }
 return {body,info,w:hi[0]-lo[0],d:hi[1]-lo[1],h:hi[2]-lo[2]}
}
