'use strict'
// Axonometric illustration. Extrude the same section used by the cutter.
function illustration({p,profile,upright,roll,R}){
 const {width:w,depth:d,height:h,shape:s,ply:t}=p
 const dark='#663d24',light='#ffe7bc',wood='#edbf80',shade='#c78a52'
 let items=[],X=[],Y=[]
 const sw=max(w,d,h)/210
 const project=([x,y],z)=>upright?[x*.88-y*.54,x*.32+y*.45-z]:[x*.88+z*.55,y+x*.30-z*.43]
 function draw(a,color,stroke=dark,weight=1){
   for(const [x,y] of a){X.push(x);Y.push(y)}
   const pts=a.map(([x,y])=>[+x.toFixed(2),+y.toFixed(2)]).join(' ')
   const tag=color?'polygon':'polyline'
   items.push(`<${tag} points="${pts}" fill="${color||'none'}" stroke="${stroke}" stroke-width="${sw*weight}"/>`)
 }
 const depth=upright?h:d
 const face=(z,poly=profile)=>poly.map(q=>project(q,z))
 draw(face(depth),upright?shade:wood)
 if(upright)draw(face(0),shade)
 // Visible surfaces and transverse slits on curved stretches.
 const loop=close(profile)
 const sides=[]
 for(let i=0;i<profile.length;i++){
   const a=loop[i],b=loop[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)
   if(upright?dy*.55-dx*.88<=0:dx*.43+dy*.55<=0)continue
   const color=upright?(dx<0?wood:shade):(dx>0?light:shade)
   sides.push({a,b,l,color,order:upright?a[1]+a[0]*.6:0})
 }
 sides.sort((a,b)=>a.order-b.order)
 let carry=0
 for(const {a,b,l,color} of sides){
   const pa=z=>project(a,z),pb=z=>project(b,z)
   const curved=l<max(w,h,d)*.05||s==='serce'
   draw([pa(0),pb(0),pb(depth),pa(depth)],color,color,.7)
   for(const z of [0,depth])draw([pa(z),pb(z)],null)
   if(!curved)draw([pa(0),pa(depth)],null,dark,.7)
   if(curved||roll&&a[1]<h/2&&b[1]<h/2){
     const step=max(p.pitch,sw*3.2)
     for(;carry<l;carry+=step){
       const point=a.map((n,i)=>n+(b[i]-n)*carry/l)
       for(const [u,v] of [[.035,.45],[.49,.965]])draw([project(point,depth*u),project(point,depth*v)],null,'#905329',.9)
     }
     carry-=l
   }
 }
 if(!upright){
   draw(face(0),wood)
   if(s!=='probka')draw(face(0,offset(profile,-t)),null,'#ac6e39',.75)
   if(s==='chlebak'){
     const x=w/2
     draw([project([x,0],0),project([x,0],d),project([w-R-2*t-t/2-.325,0],d),project([w-R-2*t-t/2-.325,0],0)],light)
   }
   if(s==='duo')draw([project([w/2,0],0),project([w/2,0],d)],null,dark,2)
   if(s==='okladka')draw(face(0,offset(profile,-t)),'#fff9e8')
   if(roll)draw(face(0,offset(profile,-3*t)),null,'#ac6e39',.8)
   if(s==='u')draw([project([0,h-t],0),project([w,h-t],0),project([w,h-t],d)],null)
 }else if(s==='koszyk'){
   draw(face(h),shade)
   draw(face(h,offset(profile,-t)),'#88512b')
   const panel=(x,z)=>project([x,d/2],z)
   const board=rounded(w,78,[16,16,0,0]).map(([x,y])=>panel(x,h+56-y))
   draw(board,light)
   const grip=min(w-30,95)
   draw(rounded(grip,28,[12,12,12,12]).map(([x,y])=>panel((w-grip)/2+x,h+42-y)),'#f8f2e7')
   draw([project([w/2,d/2],h),project([w/2,d],h)],null,wood,3)
 }else{
   draw(face(h),wood)
   draw(face(h+t,offset(profile,t)),light)
   draw(face(h+t,offset(profile,-2*t)),null,'#dcab71',.65)
 }
 const margin=sw*9
 const vb=[min(...X)-margin,min(...Y)-margin,max(...X)-min(...X)+2*margin,max(...Y)-min(...Y)+2*margin]
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" role="img" aria-label="${models[s][0]}" stroke-linejoin="round" stroke-linecap="round">${items.join('')}</svg>`
}
