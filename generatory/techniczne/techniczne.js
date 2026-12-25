'use strict'
// Each preset exposes only the dimensions relevant to that drawing.
const models={
 kolo:['Koło zębate',{module:2,teeth:28,bore:8,play:.1}],
 para:['Para kół zębatych',{module:2,teeth:20,other:40,bore:6,shaft:10,play:.12}],
 listwa:['Listwa zębata',{module:2,teeth:22,height:18,play:.1}],
 kolnierz:['Kołnierz okrągły',{width:145,bore:70,pcd:111,cols:8,drill:8.5,angle:22.5}],
 podkladka:['Podkładka okrągła',{width:30,bore:10.5,qty:6}],
 dystans:['Dystans warstwowy',{width:45,bore:12,ply:3,qty:4}],
 szesciokat:['Podkładka sześciokątna',{width:32,bore:10,qty:4}],
 okrag:['Szablon otworów na okręgu',{width:160,pcd:130,cols:12,drill:4,angle:0}],
 siatka:['Siatka otworów',{cols:6,rows:4,pitch:25,rise:20,drill:5,margin:12}],
 fasolki:['Płyta z fasolkami',{cols:3,rows:4,pitch:48,rise:24,drill:8,slot:32,margin:12}],
 silnik:['Płyta pod silnik',{width:84,height:76,bore:24,pitch:47,rise:47,drill:5.5}],
 grzebien:['Grzebień do prób pasowania',{ply:3,step:.05,cols:9,depth:16}]
}
const alpha=PI/9
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const polar=(r,a)=>[r*cos(a),r*sin(a)]
// Use a multiple of four segments to preserve the nominal diameters at the axes.
function circle(r,x=0,y=0){
 const n=4*ceil(max(12,PI*Math.sqrt(r/.04)))
 return seq(n,i=>[x+r*cos(2*PI*i/n),y+r*sin(2*PI*i/n)])
}
// Involute above the base circle, radial extension below it. No cutter fillet.
function gear(z,m,play,phase=0){
 const pitch=m*z/2,base=pitch*cos(alpha),root=pitch-1.25*m,tip=pitch+m
 const inv=r=>{
   const t=Math.sqrt(max(0,(r/base)**2-1))
   return t-Math.atan(t)
 }
 const angle=r=>PI/(2*z)-play/(4*pitch)+inv(pitch)-inv(r)
 const top=angle(tip),foot=angle(root),delta=2*PI/z
 const radii=[root,...seq(24,i=>root+m*.24+(tip-root-m*.24)*i/23)]
 const body=[]
 for(let j=0;j<z;j++){
   const a=phase+j*delta
   for(const r of radii)body.push(polar(r,a-angle(r)))
   for(let i=1;i<6;i++)body.push(polar(tip,a-top+i*top/3))
   for(let i=radii.length-1;i>=0;i--)body.push(polar(radii[i],a+angle(radii[i])))
   for(let i=1;i<3;i++)body.push(polar(root,a+foot+(delta-2*foot)*i/3))
 }
 return body
}
function build(p){
 const {shape:s,width:w,height:h,kerf:k,module:m,teeth:z,other:b,play:j,bore:o,drill:a,cols:n,rows:r,pitch:dx,rise:dy,margin:g,qty:q,ply:t}=p
 const parts=[],scene=[]
 const fail=msg=>{throw Error(msg)}
 const web=max(1,2*k)
 function add(name,body,holes=[],x=0,y=0,engrave=[]){
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   scene.push({body,holes,x,y,engrave})
 }
 const checkHole=D=>{if(D<=k+.2)fail('Otwór jest zbyt mały dla wybranego kerfu.')}
 let info='',span=w
 if(['kolo','para','listwa'].includes(s)){
   if(k>m*.25||j>m*.35)fail('Zmniejsz kerf do 25% modułu i luz do 35% modułu.')
   const pitch=PI*m
   if(s==='listwa'){
     const half=pitch/4-j/4,top=half-m*Math.tan(alpha),foot=half+1.25*m*Math.tan(alpha)
     const H=2.25*m,L=pitch*z
     if(h<H+web)fail('Zwiększ wysokość listwy, aby zostawić materiał pod zębami.')
     const body=[[0,H]]
     for(let i=0;i<z;i++){
       const x=(i+.5)*pitch
       body.push([x-foot,H],[x-top,0],[x+top,0],[x+foot,H])
     }
     add('Listwa',[...body,[L,H],[L,h],[0,h]])
     info='Długość '+round(L)+' mm · podziałka '+round(pitch)+' mm'
     span=L
   }else{
     function wheel(count,hole,x,phase){
       checkHole(hole)
       if(hole+2*web>m*(count-2.5))fail('Zmniejsz otwór osi lub zwiększ średnicę stóp zębów.')
       add('Koło · '+count+' zębów',gear(count,m,j,phase),[circle(hole/2)],x)
     }
     wheel(z,o,0,0)
     span=m*(z+2)
     info='Ø podziałowa '+round(z*m)+' mm · Ø wierzchołków '+round(span)+' mm'
     if(s==='para'){
       const distance=(z+b)*m/2
       wheel(b,p.shaft,distance,PI+PI/b)
       info='Osie · '+round(distance)+' mm · z₂/z₁ = '+round(b/z)+' · Ø podziałowe '+round(z*m)+' i '+round(b*m)+' mm'
       span+=m*(b+2)
     }
   }
 }else if(['kolnierz','okrag'].includes(s)){
   checkHole(a)
   const R=p.pcd/2,center=s==='kolnierz'?o:a
   checkHole(center)
   const chord=2*R*sin(PI/n)
   if(chord<a+web||w<p.pcd+a+2*web||p.pcd<center+a+2*web)fail('Sprawdź odstępy między otworami, środkiem i brzegiem tarczy.')
   const holes=seq(n,i=>circle(a/2,...polar(R,p.angle*PI/180+2*PI*i/n)))
   add(models[s][0],circle(w/2),[circle(center/2),...holes])
   info='Krok '+round(360/n)+'° · odległość sąsiednich osi '+round(chord)+' mm'
 }else if(['podkladka','szesciokat','dystans'].includes(s)){
   checkHole(o)
   if(w<o+2*web)fail('Zwiększ wymiar zewnętrzny względem średnicy otworu.')
   const hex=s==='szesciokat',body=hex?seq(6,i=>polar(w/Math.sqrt(3),i*PI/3)):circle(w/2)
   const columns=ceil(Math.sqrt(q))
   span=columns*w*1.25
   for(let i=0;i<q;i++)add(models[s][0],body,[circle(o/2)],i%columns*w*1.25,floor(i/columns)*w*1.1)
   info=s==='dystans'?'Stos bez kleju · '+round(t*q)+' mm':'Liczba sztuk · '+q+' · otwór Ø'+o+' mm'
 }else if(s==='silnik'){
   checkHole(o);checkHole(a)
   if(min(w-dx,h-dy)<a+2*web||min(w,h)<o+2*web||min(dx,dy)<a+web||hypot(dx,dy)<o+a+2*web)fail('Otwory montażowe są zbyt blisko siebie, osi lub krawędzi.')
   const holes=[-dx/2,dx/2].flatMap(x=>[-dy/2,dy/2].map(y=>circle(a/2,x,y)))
   add('Płyta',rect(w,h,-w/2,-h/2),[circle(o/2),...holes])
   info='Rozstaw osi · '+dx+' × '+dy+' mm · 4 × Ø'+a+' mm'
 }else if(s==='grzebien'){
   const first=t-p.step*(n-1)/2,last=2*t-first
   if(first<=k+.5)fail('Zmniejsz krok lub liczbę szczelin. Najwęższe wycięcie jest za małe.')
   const pitch=max(16,last+5),H=p.depth+11
   span=n*pitch
   const body=[[0,0]],engrave=[]
   for(let i=0;i<n;i++){
     const x=pitch*(i+.5),width=first+i*p.step
     body.push([x-width/2,0],[x-width/2,p.depth],[x+width/2,p.depth],[x+width/2,0])
     engrave.push(...inscription(width.toFixed(2),'Sans',[x,H-5.5,pitch-2,5]))
   }
   add('Próbnik',[...body,[span,0],[span,H],[0,H]],[],0,0,engrave)
   info='Szczeliny '+round(first)+'–'+round(last)+' mm · krok '+p.step+' mm'
 }else{
   checkHole(a)
   const L=s==='fasolki'?p.slot:a
   if(s==='fasolki'&&L<a+1)fail('Długość fasolki musi przekraczać jej szerokość o minimum 1 mm.')
   if((n>1&&dx<L+web)||(r>1&&dy<a+web)||g<web)fail('Zwiększ rozstaw lub margines, aby pozostawić materiał pomiędzy wycięciami.')
   span=(n-1)*dx+L+2*g
   const H=(r-1)*dy+a+2*g,holes=[]
   for(let i=0;i<n;i++)for(let l=0;l<r;l++){
     const x=g+a/2+dx*i,y=g+a/2+dy*l
     holes.push(s==='fasolki'?[...arc(x+L-a,y,a/2,-PI/2,PI/2),...arc(x,y,a/2,PI/2,PI*1.5)]:circle(a/2,x,y))
   }
   add('Szablon',rect(span,H),holes)
   info='Płyta '+round(span)+' × '+round(H)+' mm · otwory '+holes.length
 }
 return layout(parts,p,{scene,info,rowWidth:span+6+max(q,2)*(5+k)})
}
function illustration({p,scene}){
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 const svg=scene.map(({body,holes,engrave,x,y},i)=>{
   for(const [u,v] of body){
     left=min(left,x+u);right=max(right,x+u);top=min(top,y+v);bottom=max(bottom,y+v)
   }
   return `<g transform="translate(${x} ${y})"><path fill="${p.shape==='para'&&i?'#dd9c54':'#f3c98d'}" fill-rule="evenodd" d="${[body,...holes].map(path).join('')}"/>${engrave.length?'<path stroke="none" fill="#613416" d="'+engrave.map(path).join('')+'"/>':''}</g>`
 }).join('')
 const W=right-left,H=bottom-top,pad=max(W,H)*.03
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[left-pad,top-pad,W+2*pad,H+2*pad].join(' ')}" role="img" aria-label="${models[p.shape][0]}" stroke="#714322" stroke-width="${min(pad/10,1)}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const s=fields.shape.value,settings=models[s][1]
 for(const el of form.querySelectorAll('input[type=number]')){
   if(el.name==='kerf')continue
   el.disabled=el.parentElement.hidden=!Object.hasOwn(settings,el.name)
   el.value=settings[el.name]??el.min
 }
 fields.width.previousElementSibling.textContent=(s==='szesciokat'?'Między płaskimi bokami':s==='silnik'?'Szerokość':'Średnica zewnętrzna')+' (mm)'
 fields.cols.previousElementSibling.textContent=['kolnierz','okrag'].includes(s)?'Otwory na okręgu':s==='grzebien'?'Szczeliny':'Kolumny'
 fields.teeth.min=s==='listwa'?3:18
 fields.cols.min=s==='grzebien'?3:['kolnierz','okrag'].includes(s)?2:1
 fields.cols.step=s==='grzebien'?2:1
 fields.cols.max=s==='grzebien'?15:['kolnierz','okrag'].includes(s)?48:15
 fields.drill.previousElementSibling.textContent=s==='fasolki'?'Szerokość fasolki (mm)':'Średnica otworu (mm)'
}
function filename(p){return 'techniczne-'+p.shape}
function describe({info,p},size){
 return '<strong>'+info+'</strong>'+(['para','kolo','listwa'].includes(p.shape)?'<span>Kąt przyporu 20° · moduł '+p.module+' mm</span>':'')
}
