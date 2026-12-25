'use strict'
// Model, inside width, depth, clear height, thickness, diameter, columns, rows, roof projection.
const models={
 budka:['Budka z okrągłym wlotem',130,140,245,20,32,0,0,70],
 polotwarta:['Budka półotwarta',150,150,185,20,0,0,0,70],
 karmnik:['Karmnik z daszkiem',260,195,170,12,0,0,0,55],
 taca:['Taca do karmienia',285,215,28,10,0,0,0,0],
 murarki:['Domek dla murarek',185,170,230,15,0,0,3,65],
 owady:['Hotel z komorami',285,165,240,15,0,3,2,70],
 rozsada:['Stojak na rozsadę',350,215,74,6,56,5,3,0],
 kratka:['Kratka do pnączy',190,105,320,6,0,3,5,0],
 nasiona:['Sorter nasion',240,166,110,6,0,2,3,0],
 narzedzia:['Wieszak na narzędzia',420,98,100,15,30,6,0,0]
}
function build(p){
 const {width:w,depth:d,height:h,ply:t,kerf:k,shape:s,diameter:a,cols:n,rows:m,eave:e}=p
 const parts=[],scene=[]
 const fail=msg=>{throw Error(msg)}
 const nest=['budka','polotwarta'].includes(s),feed=s==='karmnik',hotel=['murarki','owady'].includes(s)
 const roof=nest||feed||hotel
 if(k>=t/2)fail('Zmniejsz kerf względem grubości materiału.')
 if(nest&&(t<15||min(w,d)<110||e<50))fail('Dla budki wybierz deskę od 15 mm, wnętrze co najmniej 110 × 110 mm i okap od 50 mm.')
 if(min(w,d)<4*t||h<2*t)fail('Powiększ wymiary lub zmniejsz grubość materiału.')
 const dot=(x,y,r)=>arc(x,y,r,0,2*PI)
 const four=(W,D,inset,r)=>[inset,W-inset].flatMap(x=>[inset,D-inset].map(y=>dot(x,y,r)))
 // World axes run across, towards the back and upwards. Wall contours start at the top.
 function panel(name,axis,x,y,z,body,holes=[],slope=0){
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
   scene.push({axis,x,y,z,body,holes,slope})
 }
 const side=(name,...args)=>panel(name,'side',...args)
 const front=(name,...args)=>panel(name,'front',...args)
 const top=(name,...args)=>panel(name,'top',...args)
 let info
 const W=w+2*t
 if(roof){
   const D=d+(hotel?1:2)*t,H=h+t,grade=.2,lip=feed?min(22,h*.2):0
   const rear=H+grade*(D-t)
   if(hotel&&(d<130||e<40))fail('Na wkłady zostaw przynajmniej 130 mm głębokości i 40 mm okapu.')
   if(feed&&(h<6*t||d<7*t))fail('Powiększ wysokość lub głębokość karmnika dla bocznych okien.')
   if(s==='budka'&&(a<25||a>55||h-45-a<150||a>w-2*t))fail('Wlot 25–55 mm wymaga przynajmniej 150 mm od podłogi do dolnej krawędzi. Zwiększ wysokość lub szerokość.')
   if(s==='polotwarta'&&h<150)fail('Zostaw co najmniej 150 mm wysokości wnętrza.')
   const backHeight=feed?t+lip:rear
   front('Tył',t,D-t,backHeight,rect(w,backHeight))
   const profile=[[0,grade*D],[D,0],[D,H+grade*D],[0,H+grade*D]]
   const vents=nest?[.33,.67].map(f=>dot(f*D,grade*D*(1-f)+26,3.5)):
     feed?[rect(D-4*t,h-lip-2*t,2*t,grade*D+t)]:[]
   side('Bok lewy',0,0,H+grade*D,profile,vents)
   top('Podłoga',t,hotel?0:t,0,rect(w,d),hotel?[]:four(w,d,12,4))
   if(hotel){
     const rows=m,cols=s==='murarki'?1:n
     const cell=(h-(rows-1)*t)/rows,span=(w-(cols-1)*t)/cols
     if(min(cell,span)<35)fail('Zostaw co najmniej 35 mm na komorę. Zmniejsz liczbę podziałów.')
     for(let j=0;j<rows;j++){
       const z=t+j*(cell+t)
       if(j)top('Półka',t,0,z-t,rect(w,d))
       for(let i=1;i<cols;i++){
         const rise=j===rows-1?grade*d:0
         side('Przegroda',i*(span+t),0,z+cell+rise,[[0,rise],[d,0],[d,cell+rise],[0,cell+rise]])
       }
     }
     info=cols*rows+' komór · prześwit z przodu '+round(span)+' × '+round(cell)+' mm'
   }else{
     const fh=feed?t+lip:s==='polotwarta'?t+.48*h:H
     front('Front',t,0,fh,rect(w,fh),s==='budka'?[dot(w/2,45+a/2,a/2)]:[])
     info=feed?'Wysokość rantu · '+round(lip)+' mm':s==='budka'?'Dół wlotu nad podłogą · '+round(h-45-a)+' mm':'Prześwit nad frontem · '+round(h*.52)+' mm'
   }
   side('Bok prawy',w+t,0,H+grade*D,profile,vents)
   const extra=25
   top('Dach zdejmowany',-extra,-e,H-grade*e,rect(W+2*extra,(D+e+extra)*hypot(1,grade)),[],grade)
   info+=' · spadek 20%'
 }else if(s==='kratka'){
   const bar=max(2*t,10),u=(w-(n+1)*bar)/n,v=(h-(m+1)*bar)/m
   if(min(u,v)<bar)fail('Zmniejsz liczbę oczek lub powiększ kratkę.')
   const slots=[]
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)slots.push(rect(u,v,bar+i*(bar+u),bar+j*(bar+v)))
   const q=[[0,0],[w,0],[w,h]]
   for(const x of [.78*w,.22*w])q.push([x+bar/2,h],[x+bar/2,h+d*.82],[x+bar*.12,h+d],[x-bar*.12,h+d],[x-bar/2,h+d*.82],[x-bar/2,h])
   q.push([0,h])
   front('Kratka z nóżkami',0,0,h+d,q,slots)
   info='Oczko · '+round(u)+' × '+round(v)+' mm · wysokość z nóżkami '+round(h+d)+' mm'
 }else if(s==='narzedzia'){
   const pitch=w/n
   if(pitch<a+2*t||d<a+2*t||h<4*t||t<10)fail('Zostaw dwie grubości płyty między nacięciami, materiał od 10 mm i miejsce na mocowanie.')
   const q=[[0,0]]
   for(let i=0;i<n;i++){
     const x=pitch*(i+.5)
     q.push([x-a/2,0],...arc(x,d*.48,a/2,PI,0),[x+a/2,0])
   }
   q.push([w,0],[w,d],[0,d])
   front('Listwa ścienna',0,d,h,rect(w,h),[dot(t,h*.64,3),dot(w-t,h*.64,3)])
   for(const x of [0,w-t])side('Wspornik',x,0,h-t,[[0,0],[d,0],[d,h-t]])
   top('Grzebień',0,0,h-t,q)
   info='Rozstaw szczelin · '+round(pitch)+' mm · mocowania Ø6 mm'
 }else{
   const tray=s==='taca',rack=s==='rozsada'
   const D=d+2*t,H=h+t
   if(tray&&min(w,d)<84)fail('Na odpływy i otwory do zawieszenia potrzeba wnętrza 84 × 84 mm.')
   const mounts=tray?four(W,D,t+22,3):[]
   top('Dno',0,0,0,rect(W,D),[...mounts,...(tray||rack?four(W,D,t+9,3.5):[])])
   front('Tył',0,d+t,H,rect(W,h))
   if(s==='nasiona'){
     const span=(w-(n-1)*t)/n,step=(d-(m-1)*t)/m
     if(span<35||step<15||h<5*t)fail('Powiększ sorter lub zmniejsz liczbę przegród.')
     for(let j=m-1;j>=0;j--){
       const y=t+j*(step+t),level=h*(.45+.55*(j+1)/m)
       for(let i=0;i<=n;i++)side(i&&i<n?'Przegroda':'Bok',i*(span+t),y,t+level,rect(step,level))
       const low=h*(.45+.55*j/m)
       front('Ścianka poprzeczna',0,y-t,t+low,rect(W,low))
     }
     info='Kieszeń · '+round(span)+' × '+round(step)+' mm'
   }else{
     for(const x of [0,w+t])side('Bok',x,t,H,rect(d,h))
     front('Front',0,0,H,rect(W,h))
     info='Cztery odpływy Ø7 mm i cztery otwory Ø6 mm na linki'
     if(rack){
       const dx=w/n,dy=d/m,holes=[]
       if(min(dx,dy)<a+2*t)fail('Zmniejsz średnicę doniczek lub liczbę miejsc.')
       for(let i=0;i<n;i++)for(let j=0;j<m;j++)holes.push(dot(t+dx*(i+.5),t+dy*(j+.5),a/2))
       top('Płyta na doniczki',0,0,H,rect(W,D),holes)
       info=n*m+' miejsc · rozstaw '+round(dx)+' × '+round(dy)+' mm'
     }
   }
 }
 return layout(parts,p,{scene,info})
}
function illustration({scene,p}){
 const all=[],view=scene.some(q=>q.slope) ? .21 : .42
 let svg=''
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 for(const {axis,x,y,z,body,holes,slope} of scene){
   const point=([a,b],l)=>{
     const v=b/hypot(1,slope)
     const [X,Y,Z]=axis==='top'?[x+a,y+v,z+l+slope*v]:axis==='side'?[x+l,y+a,z-b]:[x+a,y+l,z-b]
     const q=[X+.63*Y,-Z-view*Y+.13*X]
     all.push(q)
     return q
   }
   const outer=axis==='front'?0:p.ply
   const face=(l,color)=>'<path fill="'+color+'" fill-rule="evenodd" d="'+[body,...holes].map(r=>path(r.map(v=>point(v,l)))).join('')+'"/>'
   svg+=face(p.ply-outer,'#ab713d')
   body.forEach((v,i)=>{
     const u=body[(i+1)%body.length]
     svg+='<path fill="#bb8046" d="'+path([point(v,0),point(u,0),point(u,p.ply),point(v,p.ply)])+'"/>'
   })
   svg+=face(outer,{top:'#ffe0a6',side:'#d29253',front:'#efbb77'}[axis])
 }
 const X=all.map(q=>q[0]),Y=all.map(q=>q[1]),w=max(...X)-min(...X),h=max(...Y)-min(...Y),pad=max(w,h)*.02
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[min(...X)-pad,min(...Y)-pad,w+2*pad,h+2*pad].map(round).join(' ')}" role="img" aria-label="${models[p.shape][0]}" stroke="#714322" stroke-width="${round(pad/10)}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const s=fields.shape.value,model=models[s]
 for(const [i,name] of ['width','depth','height','ply','diameter','cols','rows','eave'].entries()){
   const el=fields[name]
   el.value=model[i+1]||el.min
   el.disabled=el.parentElement.hidden=!model[i+1]
 }
 const outer=['kratka','narzedzia'].includes(s)
 fields.width.previousElementSibling.textContent=outer?'Szerokość (mm)':'Wnętrze · szer. (mm)'
 fields.depth.previousElementSibling.textContent=s==='kratka'?'Długość nóżek (mm)':outer?'Wysięg (mm)':'Wnętrze · gł. (mm)'
 fields.height.previousElementSibling.textContent=s==='kratka'?'Wysokość siatki (mm)':outer?'Wysokość (mm)':'Wnętrze · wys. (mm)'
 fields.diameter.previousElementSibling.textContent=s==='narzedzia'?'Szerokość szczeliny (mm)':s==='budka'?'Średnica wlotu (mm)':'Otwór doniczki (mm)'
 fields.cols.previousElementSibling.textContent=s==='narzedzia'?'Liczba szczelin':'Kolumny'
}
function filename(p){return 'ogrod-'+p.shape}
function describe({info,parts,p},size){
 const roof=parts.find(q=>q.name==='Dach zdejmowany')
 return '<strong>'+info+'</strong>'+(roof?'<span>Połać · '+size(roof.w-p.kerf,roof.h-p.kerf)+'</span>':'')
}
