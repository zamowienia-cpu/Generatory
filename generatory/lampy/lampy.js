'use strict'
// Label, overall width, height, LED access diameter, rib count (0 for panel lanterns), motif columns.
const models={
 gwiazdy:['Gwiaździsty lampion',112,158,62,0,3],
 romby:['Lampion w romby',120,192,60,0,4],
 plaster:['Lampion plaster miodu',140,170,75,0,4],
 krople:['Lampion krople deszczu',108,182,56,0,3],
 okna:['Lampion z arkadami',132,172,78,0,3],
 kwiat:['Lampion w kwiaty',148,148,80,0,2],
 zen:['Lampion w pasy',126,206,64,0,5],
 kula:['Abażur Kula',210,194,66,18],
 dzwon:['Abażur Dzwon',224,180,72,16],
 fala:['Abażur Fala',200,244,66,20],
 diament:['Klosz Diament',210,158,66,14],
 talia:['Lampa Klepsydra',180,238,60,16],
 walec:['Lampa Kolumna',160,215,52,16],
 gruszka:['Lampa Gruszka',190,242,62,18],
 pagoda:['Klosz Pagoda',240,162,80,20]
}
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const circle=(x,y,r)=>series(128,i=>[x+r*cos(i*PI/64),y+r*sin(i*PI/64)])
const rotate=(points,a)=>points.map(([x,y])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)])
const polar=(x,y,n,r)=>series(n,i=>[x+r(i)*sin(i*2*PI/n),y-r(i)*cos(i*2*PI/n)])
function motifs(id,w,h,n,t){
 const holes=[],edge=max(5,t*1.5),pitch=(w-2*edge)/n
 const rows=id==='okna'?1:id==='zen'?2:max(1,Math.round((h-2*edge)/pitch))
 const step=(h-2*edge)/rows
 const r=min(pitch,step)*.405
 if(r<5||step<12||id==='kwiat'&&r<12)throw Error('Zmniejsz liczbę kolumn lub powiększ ściankę.')
 for(let i=0;i<rows;i++){
  const stagger=id==='plaster'&&i%2
  for(let j=0;j<n-Number(stagger);j++){
   const x=edge+(j+(stagger?1:.5))*pitch,y=edge+(i+.5)*step
   if(id==='gwiazdy')holes.push(polar(x,y,10,k=>k%2?r*.48:r))
   if(id==='romby')holes.push(polar(x,y,4,()=>r))
   if(id==='plaster')holes.push(polar(x,y,6,()=>r))
   if(id==='krople')holes.push([[x,y-r],...arc(x,y+.28*r,.67*r,-PI/6,7*PI/6)])
   if(id==='kwiat'){
    holes.push(circle(x,y,.2*r))
    for(const [u,v] of polar(x,y,8,()=>r*.68))holes.push(circle(u,v,.19*r))
   }
   if(id==='okna'){
    const a=step*.39
    holes.push([...arc(x,y-a+r,r,PI,2*PI),[x+r,y+a],[x-r,y+a]])
   }
   if(id==='zen'){
    const a=step*(j%2?.28:.4),b=min(r*.47,a*.7)
    holes.push([...arc(x,y-a+b,b,PI,2*PI),...arc(x,y+a-b,b,0,PI)])
   }
  }
 }
 return holes
}
// [height fraction, outer radius fraction], from top to bottom.
function profile(id){
 const smooth=f=>series(81,i=>[i/80,f(i/80)])
 switch(id){
  case 'kula':return smooth(u=>Math.sqrt(1-.48*(2*u-1)**2))
  case 'dzwon':return smooth(u=>.72+.28*u*u)
  case 'fala':return smooth(u=>.86-.14*cos(4*PI*u))
  case 'diament':return [[0,.72],[.45,1],[1,.72]]
  case 'talia':return smooth(u=>.72+.28*(2*u-1)**2)
  case 'walec':return [[0,1],[1,1]]
  case 'gruszka':return smooth(u=>.72+.28*sin(PI*u*u))
  case 'pagoda':return [[0,.72],[.28,.9],[.36,.74],[.7,1],[.79,.78],[1,.93]]
 }
}
function build(p){
 const {width:w,height:H,ply:t,kerf:k,shape:id,clearance:c,opening:o}=p
 const parts=[],panels=[],slots=[],radial=!!models[id][4]
 const n=radial?p.ribs:4,h=H-2*t,R=w/2
 let tabWidth
 const add=(name,body,holes=[])=>parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
 // Each horizontal tenon interval also defines one through mortise in both plates.
 function panel(name,x0,x1,edge,intervals,holes,angle,depth){
  const upper=[[x0,0]],lower=[[x0,h]]
  for(const [a,b] of intervals){
   tabWidth=b-a
   upper.push([a,0],[a,-t],[b,-t],[b,0])
   lower.push([a,h],[a,h+t],[b,h+t],[b,h])
   slots.push(rotate(rect(b-a+c,t+c,a-c/2,depth-(t+c)/2),angle))
  }
  const body=[...upper,...edge,...lower.reverse()]
  add(name,body,holes)
  panels.push({x0,x1,edge,holes,angle,depth})
 }
 let plate,baseRadius
 if(radial){
  const inner=.44*R,points=profile(id).map(([v,r])=>[r*R,h*v])
  if(2*inner*Math.tan(PI/n)<t+2+c)throw Error('Żebra są zbyt blisko siebie. Zmniejsz ich liczbę lub zwiększ średnicę.')
  if(o/2+2>inner)throw Error('Zmniejsz otwór LED do '+floor(2*inner-4)+' mm lub powiększ klosz.')
  baseRadius=.74*R
  plate=circle(0,0,baseRadius)
  for(let i=0;i<n;i++)panel('Żebro',inner,points[0][0],points,[[R*.5,R*.63]],[],i*2*PI/n,0)
 }else{
  const side=w-2*max(5,t),depth=(side-t)/2
  if(o>side-2*t-4)throw Error('Otwór koliduje ze ściankami. Zmniejsz średnicę do '+floor(side-2*t-4)+' mm.')
  plate=rect(w,w,-R,-R)
  for(let i=0;i<4;i++){
   const a=side-(i%2?2*t:0)
   panel(i%2?'Bok':'Przód i tył',-a/2,a/2,[[a/2,0],[a/2,h]],[[-.36*a,-.17*a],[.17*a,.36*a]],
     motifs(id,a,h,p.cols,t).map(q=>q.map(([x,y])=>[x-a/2,y])),i*PI/2,depth)
  }
 }
 const opening=circle(0,0,o/2)
 add('Podstawa',plate,slots)
 add('Góra z otworem LED',plate,[...slots,opening])
 if(p.scope==='sample'){
  // Use the narrow side tab for panel models and the actual radial tab for ribs.
  parts.length=0
  add('Próbka czopa',[[0,0],[8,0],[8,-t],[8+tabWidth,-t],[8+tabWidth,0],[16+tabWidth,0],[16+tabWidth,20],[0,20]])
  add('Próbka gniazda',rect(16+tabWidth,20),[rect(tabWidth+c,t+c,8-c/2,10-(t+c)/2)])
 }
 return layout(parts,p,{panels,plate,opening,radial,baseRadius,tabWidth})
}
function illustration({p,panels,plate,opening,radial}){
 const {width:w,height:H,ply:t,shape:id}=p
 const sw=max(w,H)/410,angle=.51
 const project=([x,z],y)=>[x*cos(angle)-z*sin(angle),y+.32*(z*cos(angle)+x*sin(angle))]
 const path=points=>'M'+points.map(q=>q.map(round)).join('L')+'Z'
 const face=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
 const deck=y=>path(plate.map(q=>project(q,y)))
 let body=face(deck(H),'#a86836')+face(deck(H-t),'#f4cb89')
 const depth=panel=>cos(angle+panel.angle)*panel.depth+sin(angle+panel.angle)*(panel.x0+panel.x1)/2
 let light=radial
 for(const a of panels.slice().sort((a,b)=>depth(a)-depth(b))){
  if(!radial&&depth(a)<0)continue
  if(light&&depth(a)>0){
   body+='<ellipse cx="0" cy="'+H*.57+'" rx="'+w*.185+'" ry="'+H*.35+'" fill="url(#glow)" stroke="none"/>'
   light=false
  }
  const map=([x,y],z)=>project(rotate([[x,z]],a.angle)[0],y+t)
  const shape=[[a.x0,0],...a.edge,[a.x0,H-2*t]]
  const side=cos(a.angle+angle)>0?1:-1
  const transform=q=>map(q,a.depth+side*t/2)
  const d=path(shape.map(transform))
  body+=face(d,depth(a)<0?'#ab6739':side>0?'url(#wood)':'#cd8744')
  if(radial){
   const rim=a.edge.map(transform).concat(a.edge.map(q=>map(q,-side*t/2)).reverse())
   body+=face(path(rim),'#f3c079')
  }else body+=face(a.holes.map(r=>path(r.map(transform))).join(''),'#fff1a7')
 }
 body+=face(deck(t),'#aa6633')+face(deck(0),'#ffdfaa')+face(path(opening.map(q=>project(q,0))),'#995327')
 const W=w*(radial?1.06:1.42),pad=W*.18
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${models[id][0]}" viewBox="${-W/2} ${-pad} ${W} ${H+2*pad}" stroke="#81451f" stroke-linejoin="round" stroke-width="${sw}"><defs><linearGradient id="wood" x2="0.8" y2="1"><stop stop-color="#ffe2a4"/><stop offset="1" stop-color="#d9944b"/></linearGradient><radialGradient id="glow"><stop stop-color="white"/><stop offset="1" stop-color="#ffce55"/></radialGradient></defs>${body}</svg>`
}
function defaults(){
 fields.scope.onchange=()=>show(fields.scope.value==="sample")
 const [, , , ,ribs]=models[fields.shape.value]
 for(const [i,name] of ['width','height','opening','ribs','cols'].entries()){
  const field=fields[name]
  field.value=models[fields.shape.value][i+1]||field.defaultValue
  field.disabled=field.parentElement.hidden=name==='ribs'?!ribs:name==='cols'&&!!ribs
 }
}
function describe({p,radial,baseRadius,tabWidth},size){
 if(p.scope==='sample')return '<strong>Próbka · czop '+size(tabWidth,p.ply)+'</strong><span>Gniazdo · '+size(tabWidth+p.clearance,p.ply+p.clearance)+'</span>'
 return '<strong>'+models[p.shape][0]+' · '+size(p.width,p.height)+'</strong><span>'+(radial?'Podstawa Ø'+round(baseRadius*2)+' mm':'4 ścianki')+' · Otwór LED Ø'+p.opening+' mm</span>'
}
function filename(p){return 'lampa-'+p.shape+'-'+p.width+'x'+p.height+(p.scope==='sample'?'-probka':'')}
