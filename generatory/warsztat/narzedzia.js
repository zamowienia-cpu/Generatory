'use strict'
// Only the parameters used by the selected design are shown.
const controls={
 qty:['Liczba miejsc',2,20,1],rows:['Rzędy',1,12,1],layers:['Warstwy',1,8,1],
 pitch:['Rozstaw osi',10,150],diameter:['Średnica',1,95,.05],step:['Przyrost',0,40,.05],
 gap:['Luz łączny',0,2,.05],width:['Szerokość',10,480],depth:['Głębokość',10,360],
 height:['Wysokość',12,320],slot:['Szerokość szczeliny',1,40],length:['Długość szczeliny',4,120],
 mount:['Otwór montażowy Ø',3,8],shaft:['Średnica pręta',4,22]
}
const models={
 wiertla:['Wiertła',{qty:10,diameter:2,step:1,pitch:19,height:40,gap:.4}],
 bity:['Bity',{qty:8,rows:3,diameter:6.35,pitch:16,layers:3,gap:.3}],
 nasadki:['Nasadki',{qty:8,diameter:12,step:2,pitch:34,layers:3,gap:.6}],
 imbusy:['Klucze imbusowe',{qty:8,diameter:2,step:1,pitch:22,height:32,gap:.4}],
 frezy:['Frezy',{qty:7,rows:3,diameter:3.2,pitch:18,height:22,gap:.25}],
 wkretaki:['Wkrętaki',{qty:7,diameter:10,pitch:36,gap:.5,mount:5}],
 szczypce:['Szczypce',{qty:4,slot:14,length:22,width:34,pitch:66,gap:1,mount:5}],
 pilniki:['Pilniki',{qty:6,slot:6,length:24,pitch:23,height:75,gap:.6}],
 pedzle:['Pędzle i kubek',{qty:6,diameter:12,pitch:22,width:74,height:62,gap:1}],
 farby:['Farby modelarskie',{qty:5,diameter:32,pitch:42,height:44,gap:.8}],
 tasmy:['Rolki taśmy',{width:185,depth:110,shaft:12,gap:.5}],
 szpulki:['Szpulki przewodów',{width:170,depth:85,shaft:10,gap:.5,qty:6,diameter:7}],
 krazki:['Krążki ścierne',{qty:5,depth:125,width:30}],
 arkusze:['Arkusze ścierne',{rows:5,width:235,depth:265,height:22}],
 nosidlo:['Nosidło',{qty:3,width:300,depth:170,height:75}],
 sruby:['Śruby według długości',{qty:6,width:38,length:20,step:10,height:22}],
 nakretki:['Śruby i nakrętki',{qty:6,width:42,depth:110,height:25,diameter:3}],
 sloiki:['Słoiczki',{qty:4,diameter:50,pitch:65,height:44,gap:1,mount:5}],
 pcb:['Płytki PCB',{qty:8,slot:1.6,length:80,pitch:18,height:35,gap:.5}],
 opaski:['Opaski zaciskowe',{qty:4,width:44,depth:65,height:70,step:35}],
 kable:['Przewody na rzepach',{qty:3,rows:2,pitch:105,length:22,slot:4,mount:5}],
 pegboard:['Tablica perforowana',{qty:10,rows:6,pitch:25,diameter:6,mount:5}],
 szczeliny:['Tablica szczelinowa',{qty:9,rows:5,pitch:36,slot:6,length:20,mount:5}],
 panel:['Tablica stołowa',{qty:8,rows:5,pitch:30,diameter:8,depth:150}],
 markery:['Markery poziomo',{rows:5,qty:3,width:110,diameter:16,pitch:26,gap:1}]
}
const labels={
 qty:{szpulki:'Otwory prowadnika',nosidlo:'Kieszenie na stronę',krazki:'Komory',opaski:'Kieszenie'},
 width:{szczypce:'Rozstaw ramion',tasmy:'Miejsce na rolki',szpulki:'Miejsce na szpulki',krazki:'Szerokość komory',sruby:'Szerokość komory',nakretki:'Szerokość komory',opaski:'Szerokość kieszeni',pedzle:'Średnica kubka',markery:'Odstęp płyt w świetle'},
 height:{arkusze:'Prześwit półki',opaski:'Pierwsza kieszeń',farby:'Wysokość stopnia'},
 diameter:{wiertla:'Pierwsze wiertło Ø',imbusy:'Pierwszy klucz',bity:'Między płaszczyznami',nasadki:'Pierwsza nasadka Ø',nakretki:'Pierwszy gwint M',szpulki:'Otwór na przewód Ø'},
 depth:{tasmy:'Maks. Ø rolki',szpulki:'Maks. Ø szpulki',krazki:'Średnica krążka'},
 step:{opaski:'Przyrost wysokości',sruby:'Krok długości'},
 length:{sruby:'Pierwsza długość',kable:'Długość otworu'},slot:{pcb:'Grubość płytki'}
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const circle=(x,y,r)=>seq(32,i=>[x+r*cos(2*PI*i/32),y+r*sin(2*PI*i/32)])
const hex=(x,y,f)=>seq(6,i=>[x+f/Math.sqrt(3)*cos(i*PI/3),y+f/Math.sqrt(3)*sin(i*PI/3)])
const slotV=(x,y,w,h)=>[...arc(x,y-(h-w)/2,w/2,PI,2*PI),...arc(x,y+(h-w)/2,w/2,0,PI)]
const mm=x=>+x.toFixed(2)+' mm'
const check=(ok,message='Zwiększ odstęp między otworami lub zmniejsz ich rozmiar.')=>{if(!ok)throw Error(message)}
function build(p){
 const {shape:s,ply:t,kerf:k}=p
 const values=Object.fromEntries(Object.keys(models[s][1]).map(key=>[key,p[key]]))
 const {qty:n,rows:r,pitch:P,diameter:f,height:H,width:W,depth:D,length:L,slot:S,step:j,layers:N,gap:g=0,mount:m,shaft}=values
 const parts=[],scene=[]
 let info=''
 const web=max(2,t*.7)
 check(k<=min(.5,t/3),'Ustaw kerf do ⅓ grubości sklejki i maksymalnie 0,5 mm.')
 function panel(name,axis,x,y,z,a,b,color=0,holes=[],marks=[]){
   check(min(a,b)>=2,'Za mało miejsca na części. Zwiększ wymiary lub zmniejsz grubość sklejki.')
   const bounds=[]
   for(const ring of holes){
     const u=ring.map(v=>v[0]),v=ring.map(v=>v[1])
     const left=min(...u),right=max(...u),low=min(...v),high=max(...v)
     check(min(left,low,a-right,b-high)>=web-1e-6,'Otwór za blisko krawędzi. Zwiększ rozstaw lub rozmiar płyty.')
     for(const q of bounds)check(max(left-q.right,q.left-right,low-q.high,q.low-high)>=web-1e-6)
     bounds.push({left,right,low,high})
   }
   const size=axis==='top'?[a,b,t]:axis==='front'?[a,t,b]:[t,a,b]
   parts.push({name,body:offset(rect(a,b),k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave:marks})
   const view=list=>axis==='top'?list.map(q=>q.map(([u,v])=>[u,b-v])):list
   scene.push({name,axis,origin:[x,y,z],size,color,holes:view(holes),engrave:view(marks)})
 }
 const top=(name,...v)=>panel(name,'top',...v)
 const side=(name,...v)=>panel(name,'side',...v)
 const front=(name,...v)=>panel(name,'front',...v)
 const pair=(w,fn)=>[0,w-t].forEach(fn)
 const tag=(value,x,y,a,b)=>inscription(String(value).replace('.',','),'Sans',[x,y,a,b])
 const mount=(w,h)=>[circle(12,12,m/2),circle(w-12,12,m/2),circle(12,h-12,m/2),circle(w-12,h-12,m/2)]
 function stand(w,d,h,holes,marks=[],double=true){
   check(h>=3*t+3,'Zwiększ wysokość stojaka w stosunku do grubości płyt.')
   top('Podstawa',0,0,0,w+2*t,d)
   pair(w+2*t,x=>side('Bok',x,0,t,d,h,1))
   if(double)top('Prowadnica dolna',t,0,t+(h-t)/2,w,d,2,holes)
   top('Prowadnica górna',t,0,h,w,d,4,holes,marks)
   info='Gniazda: '+holes.length+' · prowadnica na wysokości '+mm(h+t)
 }
 if(['wiertla','imbusy','nasadki','bity','frezy','pilniki'].includes(s)){
   const bits=s==='bity',files=s==='pilniki',burs=s==='frezy',sockets=s==='nasadki'
   const marked=!files&&!burs
   const rows=r||1,largest=files?L+g:f+g+(j||0)*(n-1)
   const w=P*(n+(burs?.5:0))+(bits?18:10),stepY=max(P,largest+2*web+3)
   const d=rows*stepY+(marked?12:0),holes=[],marks=[]
   for(let row=0;row<rows;row++)for(let i=0;i<n;i++){
     const x=(bits?13:5)+P*(i+.5+(burs&&row%2?.5:0)),y=(row+.5)*stepY
     const value=f+(j||0)*i
     if(files)holes.push(rect(S+g,L+g,x-(S+g)/2,y-(L+g)/2))
     else holes.push(bits||s==='imbusy'?hex(x,y,value+g):circle(x,y,(value+g)/2))
     if(marked&&!bits)marks.push(...tag(round(value),x,d-6,P*.8,6))
     if(bits&&i===0)marks.push(...tag(row+1,7,y,6,5))
   }
   if(bits||sockets){
     top('Pełny spód',0,0,0,w,d)
     for(let i=1;i<=N;i++)top('Płyta gniazd',0,0,i*t,w,d,i===N?1:2,holes,i===N?marks:[])
     info=holes.length+' gniazd · zagłębienie '+mm(N*t)
   }else stand(w,d,H,holes,marks)
 }else if(['wkretaki','szczypce','sloiki'].includes(s)){
   const jars=s==='sloiki',pliers=s==='szczypce'
   if(pliers)check(W>=S+g+web&&P>=W+S+g+web,'Sprawdź rozstaw ramion i zwiększ odstęp między szczypcami.')
   const w=n*P+20,d=(pliers?L:f)+g+28,h=jars?H:45
   const holes=[]
   for(let i=0;i<n;i++){
     const x=10+(i+.5)*P
     if(pliers)for(const u of [x-W/2,x+W/2])holes.push(rect(S+g,L+g,u-(S+g)/2,14))
     else holes.push(circle(x,d/2,(f+g)/2))
   }
   check(h>=24,'Wysokość podpory musi wynosić przynajmniej 24 mm.')
   front('Płyta ścienna',0,d,0,w,h+t+48,0,mount(w,h+t+48))
   pair(w,x=>side('Wspornik',x,0,0,d,h,3))
   if(jars)top('Dno półki',t,0,0,w-2*t,d,2)
   top('Półka',0,0,h,w,d,1,holes)
   info='Rozstaw mocowań '+mm(w-24)+' × '+mm(h+t+24)
 }else if(s==='pedzle'){
   const d=W+g+22,w=n*P+d+6,holes=[circle(w-d/2,d/2,(W+g)/2)]
   for(let i=0;i<n;i++)holes.push(circle(6+(i+.5)*P,d/2,(f+g)/2))
   stand(w,d,H,holes,[],false)
 }else if(s==='farby'){
   const w=P*n+10,d=f+g+18
   top('Spód',0,0,0,w,2*d)
   for(let i=0;i<2;i++){
     const h=14+i*H
     pair(w,x=>side('Podpora poziomu '+(i+1),x,i*d,t,d,h,1))
     top('Pomost',0,i*d,t+h,w,d)
     top('Pierścienie',0,i*d,2*t+h,w,d,i?3:2,seq(n,j=>circle(5+(j+.5)*P,d/2,(f+g)/2)))
   }
   info=2*n+' miejsc · wysokość stopnia '+mm(H)
 }else if(s==='tasmy'||s==='szpulki'){
   const count=s==='tasmy'?1:2,d=D+42,h=count*(D+12)+10
   check(shaft+g<D,'Średnica osi musi być mniejsza od średnicy rolki.')
   top('Podstawa',0,0,0,W+2*t,d)
   const holes=seq(count,i=>circle(d/2,h-12-D/2-i*(D+12),(shaft+g)/2))
   pair(W+2*t,x=>side('Policzek',x,0,t,d,h,1,holes))
   if(count===2)front('Prowadnik',t,0,t,W,34,3,seq(n,i=>circle((i+.5)*W/n,17,f/2)))
   info=count+' × pręt Ø '+shaft+' mm · długość przez boki '+mm(W+2*t)+' plus zapas na zabezpieczenia'
 }else if(s==='krazki'){
   const w=n*W+(n+1)*t,d=D+6,h=D*.65
   top('Dno',0,0,0,w,d+2*t)
   front('Próg',0,0,t,w,h*.4,2)
   front('Tył',0,d+t,t,w,h,1)
   for(let i=0;i<=n;i++)side('Przegroda',i*(W+t),t,t,d,h,4)
   info=n+' komór po '+mm(W)
 }else if(s==='arkusze'){
   const h=r*H+(r+1)*t
   pair(W+2*t,x=>side('Bok',x,0,0,D,h,1))
   front('Plecy',0,D,0,W+2*t,h)
   for(let i=0;i<=r;i++)top('Półka',t,0,i*(H+t),W,D,2)
   info=r+' półek · prześwit '+mm(H)
 }else if(s==='nosidlo'){
   const d=(D-3*t)/2,w=(W-(n+1)*t)/n
   check(W>=140&&min(w,d)>=20,'Ustaw minimum 140 mm szerokości i 20 mm na każdą kieszeń.')
   top('Dno',0,0,0,W,D)
   front('Uchwyt',0,t+d,t,W,H+80,1,[ovalHandle(W/2,35)])
   for(const y of [0,D-t])front('Listwa',0,y,t,W,H,2)
   for(const y of [t,2*t+d])for(let i=0;i<=n;i++)side('Ścianka kieszeni',i*(w+t),y,t,d,H)
   info=2*n+' kieszeni · '+mm(w)+' × '+mm(d)
 }else if(s==='sruby'||s==='nakretki'){
   const screws=s==='sruby',w=n*W+(n+1)*t,d=screws?L+j*(n-1)+12+2*t:D
   check(d>3*t+14&&H>=14,'Zwiększ głębokość lub wysokość tacki.')
   const marks=[]
   top('Dno',0,0,0,w,d)
   for(let i=0;i<n;i++){
     const length=screws?L+i*j:0
     marks.push(...tag(screws?round(length):'M'+(f+i),t+i*(W+t)+W/2,H/2,W*.8,H*.48))
     if(screws)front('Ogranicznik',t+i*(W+t),t+length+12,t,W,H,1)
   }
   front('Listwa z opisami',0,0,t,w,H,2,[],marks)
   if(screws){
     for(let i=0;i<=n;i++)side('Przegroda',i*(W+t),t,t,L+j*min(i,n-1)+12+t,H,4)
   }else{
     for(const y of [(d-t)/2,d-t])front('Listwa',0,y,t,w,H,1)
     const depth=(d-3*t)/2
     for(const y of [t,depth+2*t])for(let i=0;i<=n;i++)side('Przegroda',i*(W+t),y,t,depth,H)
   }
   info=screws?'Dodatkowe 12 mm na łeb śruby':'Dwa rzędy · od M'+f+' do M'+(f+n-1)
 }else if(s==='pcb'){
   const d=L+20,w=n*P+12
   const holes=seq(n,i=>rect(S+g,L,6+(i+.5)*P-(S+g)/2,10))
   stand(w,d,H,holes)
 }else if(s==='opaski'){
   const a=W+2*t
   check(D>2*t+8,'Zwiększ głębokość kieszeni.')
   top('Dno',0,0,0,n*a,D)
   for(let i=0;i<n;i++){
     const x=i*a,h=H+i*j
     for(const y of [0,D-t])front('Płyta '+(i+1),x,y,t,a,h,i%2?1:2)
     for(const u of [x,x+a-t])side('Bok '+(i+1),u,t,t,D-2*t,h)
   }
   info='Najwyższa kieszeń '+mm(H+j*(n-1))
 }else if(s==='markery'){
   const d=n*P+14,h=r*P+14
   const holes=grid(n,r,(i,j)=>circle(7+(i+.5)*P,7+(j+.5)*P,(f+g)/2))
   top('Dno',0,0,0,W+2*t,d)
   pair(W+2*t,x=>side('Płyta z gniazdami',x,0,t,d,h,1,holes))
   info=n*r+' markerów · odstęp w świetle '+mm(W)
 }else{
   const desk=s==='panel',cables=s==='kable',slots=s==='szczeliny'
   const w=P*(n-1)+64,h=P*(r-1)+64
   check(w<=1000&&h<=1000,'Zmniejsz liczbę otworów lub rozstaw do pola 1000 × 1000 mm.')
   if(slots)check(L>S,'Szczelina powinna być dłuższa od swojej szerokości.')
   const holes=desk?[]:mount(w,h)
   for(let i=0;i<n;i++)for(let j=0;j<r;j++){
     const x=32+i*P,y=32+j*P
     if(cables)for(const u of [x-15,x+15])holes.push(rect(S,L,u-S/2,y-L/2))
     else holes.push(slots?slotV(x,y,S,L):circle(x,y,f/2))
   }
   if(desk){
     check(D>=max(80,h*.45)&&f<=24,'Powiększ stopę do co najmniej 45% wysokości i 80 mm. Otwory maksymalnie 24 mm.')
     top('Stopa',0,0,0,w,D)
     for(const y of [(D-3*t)/2,(D+t)/2])front('Listwa stopy',0,y,t,w,16,2)
   }
   front('Panel',0,desk?(D-t)/2:0,desk?t:0,w,h,desk?1:slots?4:2,holes)
   info=n*r+' pozycji · '+(desk?'stopa '+mm(D):'mocowania '+mm(w-24)+' × '+mm(h-24))
 }
 const dims=[0,1,2].map(i=>max(...scene.map(o=>o.origin[i]+o.size[i])))
 return layout(parts,p,{scene,dims,info,rowWidth:max(360,dims[0]+10)})
}
function ovalHandle(x,y){
 return [...arc(x+33,y,15,-PI/2,PI/2),...arc(x-33,y,15,PI/2,PI*1.5)]
}
function grid(cols,rows,fn){return seq(cols,i=>seq(rows,j=>fn(i,j))).flat()}
function illustration(file){return panelView({...file,light:file.scene.some(part=>part.holes.length>48)})}
function filename(p){return 'warsztat-'+p.shape}
function describe({dims,info},size){return '<strong>Model · '+size(...dims)+'</strong><span>'+info+'</span>'}
function defaults(){
 const s=fields.shape.value,params=models[s][1]
 for(const [key,[title,lo,hi,step=.1]] of Object.entries(controls)){
   const input=fields.namedItem(key)
   input.parentElement.hidden=input.disabled=!(key in params)
   const metric=s==='nakretki'&&key==='diameter'
   const label=labels[key]?.[s]||title
   input.previousElementSibling.textContent=label+(step===1||metric?'':' (mm)')
   Object.assign(input,{min:lo,max:metric?24:hi,step:metric?1:step,value:params[key]??lo})
 }
 fields.explode.parentElement.hidden=['pegboard','szczeliny','kable'].includes(s)
 fields.explode.value=0
}
