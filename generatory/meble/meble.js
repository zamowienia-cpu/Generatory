'use strict'
// Full-size envelope in mm. Optional count applies only to the named feature.
const models={
 lozko:['Łóżko z zagłówkiem',950,2000,950],
 pietrowe:['Łóżko piętrowe',1000,2050,1750],
 lozeczko:['Łóżeczko',750,1350,950,'Prześwity w boku',9,3,14],
 szafa:['Szafa dwudrzwiowa',1150,600,2000],
 nocna:['Szafka nocna',500,420,550],
 sofa:['Sofa',1850,810,870],
 fotel:['Fotel',820,750,900],
 kawowy:['Stolik kawowy',1080,620,450],
 rtv:['Szafka RTV',1600,450,520,'Przegrody',2,1,5],
 regal:['Regał biblioteczny',920,360,1900,'Półki wewnętrzne',4,1,8],
 stol:['Stół jadalniany',1450,820,760],
 krzeslo:['Krzesło',460,480,900,'Wycięcia oparcia',3,1,5],
 taboret:['Taboret',390,370,450],
 lawka:['Ławka',1420,500,900,'Listwy oparcia',3,2,5],
 biurko:['Biurko',1250,600,750],
 kostki:['Regał kostkowy',1200,380,820,'Kolumny',3,2,6],
 kuchenka:['Kuchenka',600,600,900],
 zlew:['Szafka ze zlewem',850,600,900],
 lodowka:['Lodówka',680,660,1850],
 toaletka:['Toaletka',1000,500,1550]
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const mm=x=>+x.toFixed(2)+' mm'
const dot=(x,y,r)=>arc(x,y,r,0,2*PI)
const frame=(x,y,w,h,l)=>[rect(w,l,x,y),rect(w,l,x,y+h-l),rect(l,h-2*l,x,y+l),rect(l,h-2*l,x+w-l,y+l)]
function build(p){
 const {shape:s,ply:t,qty:n,kerf:k}=p
 const [w,d,h]=[p.width,p.depth,p.height].map(v=>v/p.scale)
 const parts=[],scene=[]
 let info=''
 const invalid='Za mało miejsca na części. Zwiększ wymiary modelu lub wybierz cieńszą sklejkę.'
 if(min(w,d,h)<max(12,5*t))throw Error(invalid)
 if(k>min(.5,t/3))throw Error('Zmniejsz kerf do ⅓ grubości materiału, maksymalnie 0,5 mm.')
 // Coordinates start at front left on the floor. Local vertical drawings start at the top.
 function panel(name,axis,x,y,z,a,b,color=0,holes=[],engrave=[]){
   if(min(a,b)<max(1.6,t*.75))throw Error(invalid)
   const size=axis==='top'?[a,b,t]:axis==='front'?[a,t,b]:[t,a,b]
   const origin=[x,y,z]
   if(origin.some((v,i)=>v<-.00001||v+size[i]>[w,d,h][i]+.00001))throw Error(invalid)
   const body=rect(a,b)
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   scene.push({name,axis,origin,size,color,holes,engrave})
 }
 const top=(name,...args)=>panel(name,'top',...args)
 const front=(name,...args)=>panel(name,'front',...args)
 const side=(name,...args)=>panel(name,'side',...args)
 const pair=(end,fn)=>[0,end-t].forEach(fn)
 const opening=(a,b,count)=>{
   const step=a/(2*count+1)
   if(step<max(1.6,t*.7))throw Error('Za wąskie szczebelki. Zmniejsz liczbę wycięć lub powiększ model.')
   return seq(count,i=>rect(step,b*.72,(2*i+1)*step,b*.14))
 }
 const inner=w-2*t
 const gap=min(.6,w*.012,h*.012)
 const handle=(x,y)=>dot(x,y,min(1.3,w*.035,h*.035))
 if(['lozko','pietrowe','lozeczko'].includes(s)){
   const crib=s==='lozeczko',double=s==='pietrowe'
   const L=d-2*t,z=double?.2*h:.38*h
   front('Wezgłowie',0,d-t,0,w,h,1)
   front('Zanóżek',0,0,0,w,s==='lozko'?.55*h:h,1)
   top('Dno',0,t,z-t,w,L)
   if(double){
     top('Górne dno',0,t,.75*h-t,w,L)
     pair(w,x=>side('Barierka',x,t,.75*h,L,.18*h,2))
     info='Prześwit między piętrami '+mm(.55*h-t)
   }else if(crib){
     const height=h-z
     pair(w,x=>side('Bok ażurowy',x,t,z,L,height,2,opening(L,height,n)))
     info='Szczebelek '+mm(L/(2*n+1))+' · poziom dna '+mm(z)
   }else{
     pair(w,x=>side('Listwa pod dnem',x,t,z-t-.16*h,L,.16*h,2))
     info='Poziom dna '+mm(z)+' · długość materaca '+mm(L)
   }
 }else if(['sofa','fotel'].includes(s)){
   const seat=.46*h,arm=.72*h,L=d-t
   front('Oparcie',0,d-t,0,w,h,1)
   const holes=s==='fotel'?[rect(.66*L,.12*h,.17*L,.06*h)]:[]
   pair(w,x=>side('Podłokietnik',x,0,0,L,arm,1,holes))
   top('Siedzisko',t,0,seat-t,inner,L,2)
   front('Listwa przednia',t,0,seat-t-.18*h,inner,.18*h,0)
   info='Siedzisko na wysokości '+mm(seat)+' · szerokość '+mm(inner)
 }else if(['kawowy','taboret','biurko','toaletka'].includes(s)){
   const mirror=s==='toaletka',L=mirror?d-t:d,H=mirror?.48*h:h
   top('Blat',0,0,H-t,w,L,2)
   pair(w,x=>side('Podpora',x,0,0,L,H-t,1))
   if(mirror){
     const B=h-H+t,l=min(w,B)*.021
     front('Panel lustra',0,L,H-t,w,B,0,[],frame(.09*w,.09*B,w*.82,(B-t)*.8,l))
   }else if(s==='biurko'){
     const a=inner*.3
     side('Ścianka kontenerka',w-2*t-a,0,0,d,H-t,1)
     for(const z of [0,(h-t)/2])top(z?'Półka':'Dno',w-t-a,0,z,a,d)
     info='Miejsce na krzesło '+mm(inner-a-t)
   }else if(s==='taboret'){
     front('Rozpórka',t,(L-t)/2,.23*h,inner,.27*h)
     info='Dolna krawędź rozpórki '+mm(.23*h)
   }else{
     top('Dolna półka',t,0,.24*h,inner,L)
     info='Spód półki na wysokości '+mm(.24*h)
   }
   if(mirror)info='Wysokość blatu '+mm(H)
 }else if(['krzeslo','stol','lawka'].includes(s)){
   const table=s==='stol',chair=s==='krzeslo',H=table?h:.5*h,L=table?d:d-t
   const leg=max(1.3*t,min(w*.15,h*.12))
   top(table?'Blat':'Siedzisko',0,0,H-t,w,L,2)
   if(table||chair){
     for(const y of table?[0,d-t]:[0]){
       for(const x of [0,w-leg])front('Noga',x,y,0,leg,H-t,1)
       if(table)front('Oskrzynia',leg,y,H-t-.12*h,w-2*leg,.12*h)
     }
   }
   if(chair){
     front('Oparcie',0,L,0,w,h,1,opening(w,h-H,n))
   }else if(!table){
     pair(w,x=>side('Podpora',x,0,0,L,H-t,1))
     for(const x of [0,w-leg])front('Słupek',x,L,0,leg,h,1)
     const step=(h-H)/n
     for(let i=0;i<n;i++)front('Listwa oparcia',leg,L,h-(i+.68)*step,w-2*leg,step*.68,2)
   }
   info=table?'Między nogami '+mm(w-2*leg):'Poziom siedziska '+mm(H)
 }else if(['szafa','lodowka','kuchenka','zlew'].includes(s)){
   const kitchen=['kuchenka','zlew'].includes(s),H=kitchen?h-t:h,L=d-2*t
   pair(w,x=>side('Bok',x,t,0,L,H,1))
   front('Plecy',0,d-t,0,w,H)
   top('Dno',t,t,0,inner,L)
   if(!kitchen)top('Wieniec',t,t,h-t,inner,L)
   if(s==='kuchenka'){
     const burners=[]
     for(const x of [.27*w,.73*w])for(const y of [.26*d,.74*d]){
       const r=min(w,d)*(x>w/2?.145:.17)
       burners.push(dot(x,y,r),dot(x,y,.75*r).reverse(),dot(x,y,.36*r))
     }
     top('Płyta grzejna',0,0,H,w,d,2,[],burners)
     const marks=seq(4,i=>handle((i+.5)*w/4,.12*H))
     front('Piekarnik',0,0,0,w,H,0,[],marks.concat(frame(.1*w,.3*H,.8*w,.57*H,min(w,H)*.035),[rect(.66*w,.034*H,.17*w,.22*H)]))
   }else if(s==='lodowka'){
     const split=.33*h
     for(const [z,B] of [[h-split,split],[0,h-split-gap]])
       front(z?'Zamrażarka':'Chłodziarka',0,0,z,w,B,z?2:0,[],[rect(.04*w,.32*B,.1*w,.14*B)])
   }else{
     if(s==='zlew'){
       const marks=seq(4,i=>rect(w*.023,d*.58,w*(.66+i*.065),d*.21))
       top('Blat z ociekaczem',0,0,H,w,d,2,[rect(inner*.5,(d-2*t)*.72,t+.04*inner,t+.14*L)],marks)
       top('Dno komory',t,t,H-.24*h-t,inner,L,1)
     }
     const a=(w-gap)/2
     for(const x of [0,w-a])front('Front',x,0,0,a,H,0,[],[handle(x?.14*a:.86*a,H*.42)])
   }
   info='Stałe fronty · głębokość korpusu bez frontu i pleców '+mm(L)
 }else{
   const L=d-t
   front('Plecy',0,L,0,w,h)
   pair(w,x=>side('Bok',x,0,0,L,h,1))
   for(const z of [0,h-t])top(z?'Góra':'Dno',t,0,z,inner,L,2)
   if(s==='nocna'){
     top('Półka',t,0,.6*h-t,inner,L)
     const B=.4*h-t
     front('Atrapa szuflady',t,0,.6*h,inner,B,0,[],[handle(inner/2,B/2)])
     info='Wolna wysokość wnęki '+mm(.6*h-2*t)
   }else{
     const rows=s==='regal'?n+1:s==='kostki'?2:1,cols=s==='rtv'?n+1:s==='kostki'?n:1
     const A=(inner-(cols-1)*t)/cols,B=(h-(rows+1)*t)/rows
     if(min(A,B)<max(3,t))throw Error('Zbyt ciasne wnęki. Zmniejsz liczbę podziałów.')
     for(let i=1;i<rows;i++)top('Półka',t,0,i*(B+t),inner,L)
     for(let j=1;j<cols;j++)for(let i=0;i<rows;i++)side('Przegroda',j*(A+t),0,t+i*(B+t),L,B,1)
     info='Wnęka '+mm(A)+' × '+mm(B)+' · głębokość '+mm(L)
   }
 }
 return layout(parts,p,{scene,dims:[w,d,h],info,rowWidth:max(310,2*w+18)})
}
function defaults(){
 const [,width,depth,height,label,n,lo,hi]=models[fields.shape.value]
 Object.assign(fields.qty,{min:lo||1,max:hi||1,value:n||1,disabled:!n})
 fields.qty.parentElement.hidden=!n
 fields.qty.previousElementSibling.textContent=label||'Liczba'
 fields.width.value=width;fields.depth.value=depth;fields.height.value=height
}
function filename(p){return 'mebel-'+p.shape+'-1-'+p.scale}
function describe({dims,p,info},size){
 return '<strong>Model 1:'+p.scale+' · '+size(...dims)+'</strong><span>'+info+'</span>'
}
// Orthographic projection. Draw panels behind each other before drawing their visible faces.
function illustration({p,dims,scene}){
 const factor=1+Number(p.explode)/100
 const blocks=scene.map(o=>({...o,lo:o.origin.map((v,i)=>(v+o.size[i]/2)*factor-o.size[i]/2)}))
 const corners=blocks.flatMap(o=>seq(8,i=>o.lo.map((v,j)=>v+((i>>j)&1)*o.size[j])))
 const project=([x,y,z])=>[.88*x+.57*y,.32*x-.49*y-z]
 const xy=corners.map(project),xs=xy.map(v=>v[0]),ys=xy.map(v=>v[1])
 const margin=max(...dims)*.05
 const view=[min(...xs)-margin,min(...ys)-margin,max(...xs)-min(...xs)+2*margin,max(...ys)-min(...ys)+2*margin]
 function behind(a,b){
   let separated=false
   for(let i=0;i<3;i++){
     const [first,last]=i===1?[b,a]:[a,b]
     if(last.lo[i]+last.size[i]<=first.lo[i]+1e-6)return false
     if(first.lo[i]+first.size[i]<=last.lo[i]+1e-6)separated=true
   }
   return separated
 }
 const colors=[['#e7ac6e','#bf7a43','#ffda9d'],['#80baa9','#519885','#afe1c8'],['#f5c27e','#d28b52','#ffe1a8']]
 const path=q=>'M'+q.map(pt=>project(pt).map(v=>+v.toFixed(3)).join(',')).join('L')+'Z'
 const face=(q,fill,holes=[])=>'<path fill="'+fill+'" fill-rule="evenodd" d="'+[q,...holes].map(path).join('')+'"/>'
 let content=''
 while(blocks.length){
   const index=blocks.findIndex(b=>!blocks.some(a=>a!==b&&behind(a,b)))
   const panel=blocks.splice(max(0,index),1)[0]
   const {lo:[x,y,z],size:[a,b,h],axis,color,holes,engrave}=panel
   const shades=colors[color]
   const faces=[
     ['front',a,h,([u,v])=>[x+u,y,z+h-v],[0,b,0]],
     ['side',b,h,([u,v])=>[x+a,y+u,z+h-v],[-a,0,0]],
     ['top',a,b,([u,v])=>[x+u,y+v,z+h],[0,0,-h]]
   ]
   for(const [i,[name,width,height,map,delta]] of faces.entries()){
     const openings=name===axis?holes.map(q=>q.map(map)):[]
     for(const q of openings){
       const rear=q.map(pt=>pt.map((v,j)=>v+delta[j]))
       for(let j=0;j<q.length;j++)content+=face([q.at(j-1),q[j],rear[j],rear.at(j-1)],shades[1])
     }
     content+=face(rect(width,height).map(map),shades[i],openings)
     if(name===axis&&engrave.length)content+='<path stroke="none" fill="#6c3e24" d="'+engrave.map(q=>path(q.map(map))).join('')+'"/>'
   }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view.join(' ')+'" role="img" aria-label="'+models[p.shape][0]+'" stroke="#643e27" stroke-width="'+max(...dims)*.0035+'" stroke-linejoin="round">'+content+'</svg>'
}
