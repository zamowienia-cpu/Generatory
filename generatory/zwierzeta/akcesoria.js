'use strict'
const controls={
 width:['Szerokość wewnętrzna',80,1100],depth:['Głębokość wewnętrzna',40,850],
 height:['Wysokość ścian',12,650],lip:['Próg',8,160],diameter:['Korpus pod rantem Ø',25,350],
 insert:['Od spodu rantu do dna',5,350],rim:['Rant zewnętrzny Ø',35,380],gap:['Luz na średnicy',0,8],spacing:['Odstęp',10,240],
 qty:['Liczba miejsc',2,10,1],hole:['Otwór Ø',2,12],slot:['Szczelina',4,60]
}
const models={
 miska:['Stojak pojedynczy',{diameter:138,rim:156,insert:72,gap:2,height:95}],
 duet:['Stojak podwójny',{diameter:128,rim:150,insert:65,gap:2,height:85,spacing:34}],
 taca:['Taca pod miski',{width:400,depth:220,height:22}],
 legowisko:['Legowisko otwarte',{width:560,depth:400,height:125}],
 kanapa:['Legowisko z progiem',{width:640,depth:460,height:155,lip:42}],
 domek:['Domek dla kota',{width:420,depth:420,height:390,diameter:260,lip:40}],
 tunel:['Tunel z dwoma wyjściami',{width:340,depth:520,height:320}],
 smycze:['Wieszak na smycze',{qty:4,spacing:70,hole:5}],
 spacer:['Półka spacerowa',{qty:3,spacing:85,hole:5,depth:100}],
 szczotki:['Przybornik do pielęgnacji',{qty:4,width:75,depth:95,height:100}],
 kosz:['Kosz na zabawki',{width:420,depth:300,height:240,slot:32}],
 medal:['Adresówka okrągła',{diameter:44,hole:4}],
 identyfikator:['Adresówka owalna',{diameter:36,spacing:26,hole:4}],
 wech:['Stacja węchowa',{qty:4,diameter:58,rim:70,insert:44,gap:2,spacing:38,height:55}],
 teatr:['Teatrzyk dla kota',{qty:3,diameter:160,spacing:42,depth:230}]
}
const labels={
 height:{miska:'Prześwit pod blatem',duet:'Prześwit pod blatem',wech:'Prześwit pod blatem',tunel:'Wysokość przejścia'},
 diameter:{domek:'Wejście Ø',teatr:'Okno Ø',medal:'Krążek Ø',identyfikator:'Wysokość owalu',wech:'Pojemnik pod rantem Ø'},
 spacing:{duet:'Między otworami',wech:'Między otworami',teatr:'Między oknami',smycze:'Rozstaw haczyków',spacer:'Rozstaw haczyków',identyfikator:'Wydłużenie owalu'},
 width:{szczotki:'Szerokość kieszeni'},depth:{teatr:'Głębokość stopy',spacer:'Głębokość półki'},
 hole:{smycze:'Otwory pod wkręty Ø',spacer:'Otwory pod wkręty Ø'},slot:{kosz:'Wysokość uchwytu'}
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const circle=(x,y,r)=>seq(128,i=>[x+r*cos(2*PI*i/128),y+r*sin(2*PI*i/128)])
const pill=(x,y,l,r)=>[1,-1].flatMap(sign=>seq(65,i=>[x+sign*(l/2+r*sin(i*PI/64)),y-sign*r*cos(i*PI/64)]))
const tagModel=s=>s==='medal'||s==='identyfikator'
const check=(ok,message)=>{if(!ok)throw Error(message)}
const mm=v=>round(v)+' mm'
function build(p){
 const {shape:s,ply:t,kerf:k,caption='',phone='',...other}=p
 const {width:W,depth:D,height:H,lip:L,diameter:d,rim:R,gap:g,spacing:P=0,qty:n,hole:m,slot:S}=
   Object.fromEntries(Object.keys(models[s][1]).map(key=>[key,p[key]]))
 const parts=[],scene=[]
 let info=''
 function plate(name,axis,x,y,z,a,b,color,holes=[],engrave=[],body=rect(a,b)){
   check(min(a,b)>2,'Zwiększ wymiary części.')
   const size=axis==='top'?[a,b,t]:axis==='front'?[a,t,b]:[t,a,b]
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   const view=q=>axis==='top'?q.map(r=>r.map(([u,v])=>[u,b-v])):q
   scene.push({name,axis,origin:[x,y,z],size,color,holes:view(holes),engrave:view(engrave),body})
 }
 const top=(name,...args)=>plate(name,'top',...args)
 const side=(name,...args)=>plate(name,'side',...args)
 const front=(name,...args)=>plate(name,'front',...args)
 const pair=(w,fn)=>[0,w-t].forEach(fn)
 if(['miska','duet','wech'].includes(s)){
   const count=s==='miska'?1:s==='duet'?2:n,a=d+g,over=(R-a)/2
   const clearance=H+t-p.insert
   check(clearance>=5,'Zostaw 5 mm pod dnem. Zwiększ prześwit pod blatem do co najmniej '+mm(p.insert+5-t)+'.')
   check(over>=4,'Zostaw minimum 4 mm oparcia rantu z każdej strony. Sprawdź średnice i luz.')
   check(count===1||P>=2*over+4,'Zwiększ odstęp między otworami do minimum '+mm(2*over+4)+'.')
   const edge=max(24,t+12,over+8),w=2*edge+count*a+(count-1)*P,b=a+2*edge
   const holes=seq(count,i=>circle(edge+a/2+i*(P+a),b/2,a/2))
   const marks=s==='wech'?holes.flatMap((_,i)=>inscription(String(i+1),'Sans',[edge+a/2+i*(P+a),b-edge/2,16,10])):[]
   top('Blat',0,0,H,w,b,2,holes,marks)
   pair(w,x=>side('Bok',x,0,0,b,H,1))
   pair(b,y=>front('Poprzeczka',t,y,0,w-2*t,H,y?0:4))
   info=count+' × otwór Ø '+mm(a)+' · oparcie '+mm(over)+' na stronę · pod dnem '+mm(clearance)
 }else if(['taca','legowisko','kanapa','szczotki','kosz'].includes(s)){
   const cells=s==='szczotki'?n:1,w=cells*W+(cells+1)*t,b=D+(s==='legowisko'?t:2*t)
   const entry=s==='kanapa'?L:s==='legowisko'?0:H
   check(entry<=H,'Próg nie może być wyższy od boków.')
   top('Spód',0,0,0,w,b,2)
   front('Tył',0,b-t,t,w,H,1)
   if(entry)front('Przód',0,0,t,w,entry,3)
   const start=entry?t:0,len=b-t-start
   const handles=[]
   if(s==='kosz'){
     check(D>=100+S&&H>=S+50&&S>=20,'Na uchwyt potrzeba większego boku i szczeliny o wysokości minimum 20 mm.')
     handles.push(pill(D/2,25+S/2,64,S/2))
   }
   for(let i=0;i<=cells;i++)side(i===0||i===cells?'Bok':'Przegroda',i*(W+t),start,t,len,H,0,handles)
   info=cells>1?cells+' kieszeni po '+mm(W):'Wnętrze · '+mm(W)+' × '+mm(len)
 }else if(s==='domek'||s==='tunel'){
   const house=s==='domek',w=W+2*t,b=D+(house?t:0)
   top('Podłoga',0,0,0,w,b,2)
   top('Góra',0,0,H+t,w,b,1)
   pair(w,x=>side('Ściana',x,house?t:0,t,D,H,0))
   if(house){
     check(d>=160&&W>=d+50&&H>=d+L+25,'Wejście wymaga średnicy od 160 mm, po 25 mm z boków i nad otworem.')
     front('Front z wejściem',0,0,t,w,H,4,[circle(w/2,H-L-d/2,d/2)])
   }
   info=house?'Wejście Ø '+mm(d)+' · otwarty tył':'Dwa otwarte końce · prześwit '+mm(W)+' × '+mm(H)
 }else if(s==='smycze'||s==='spacer'){
   check(P>=40&&m<=8,'Ustaw rozstaw od 40 mm i średnicę pod wkręty do 8 mm.')
   const shelf=s==='spacer',w=n*P+30,h=shelf?175:90,b=shelf?D:0
   const holes=[circle(15,15,m/2),circle(w-15,15,m/2),...seq(n,i=>circle(15+P*(i+.5),h-26,m/2))]
   const paws=seq(n,i=>{
     const x=15+P*(i+.5),y=shelf?38:34
     return [circle(x,y,7),...seq(4,j=>circle(x+6*j-9,y-(j===0||j===3?6:11),2.3))]
   }).flat()
   front('Listwa pod haczyki',0,b,0,w,h,2,holes,paws)
   if(shelf){
     top('Półka',0,0,75,w,b,1)
     pair(w,x=>side('Podpora',x,0,48,b,27,0))
     front('Ogranicznik',0,0,75+t,w,22,3)
   }
   info='Mocowania co '+mm(w-30)+' · '+n+' osobnych haczyków na wkręt'
 }else if(tagModel(s)){
   const w=d+P,r=d/2
   check(d<=95&&m<=d*.18,'Ustaw wysokość do 95 mm i średnicę otworu do 18% wysokości.')
   const body=P?pill(w/2,r,P,r):circle(r,r,r)
   const holes=[circle(w/2,d*.18,m/2)],marks=[]
   const text=caption.trim(),contact=phone.trim()
   if(text)marks.push(...inscription(text,'Sans',[w/2,d*(contact?.45:.54),w*.76,d*.22]))
   if(contact)marks.push(...inscription(contact,'Sans',[w/2,d*.694,w*.69,d*.105]))
   front('Adresówka',0,0,0,w,d,2,holes,marks,body)
   info='Otwór Ø '+mm(m)+' · niebieskie pola to grawer'
 }else if(s==='teatr'){
   check(d>=120&&P>=25&&D>=d,'Ustaw okna od 120 mm, odstęp od 25 mm i stopę co najmniej tak głęboką jak średnica okna.')
   const w=n*d+(n+1)*P,h=d+90,b=(D-t)/2
   top('Stopa',0,0,0,w,D,2)
   front('Parawan',0,b,t,w,h,1,seq(n,i=>circle(P+d/2+i*(d+P),40+d/2,d/2)))
   for(const y of [b-t,b+t])front('Listwa stopy',0,y,t,w,30,0)
   info=n+' okna · używaj pod nadzorem, przytrzymując parawan'
 }
 const dims=[0,1,2].map(i=>max(...scene.map(o=>o.origin[i]+o.size[i])))
 return layout(parts,{shape:s,ply:t,kerf:k,...other},{scene,dims,info,rowWidth:max(360,dims[0]+10)})
}
function illustration(file){
 if(!tagModel(file.p.shape))return panelView({...file,light:true})
 const {body,holes,engrave}=file.scene[0],[w,,h]=file.dims
 const path=q=>'M'+q.map(pt=>pt.map(round).join(',')).join('L')+'Z'
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 '+(w+2)+' '+(h+2)+'" aria-label="Adresówka" role="img"><path fill-rule="evenodd" fill="#ffda9d" stroke="#875024" stroke-width=".28" d="'+[body,...holes].map(path).join('')+'"/><path fill="#603520" d="'+engrave.map(path).join('')+'"/></svg>'
}
function filename(p){return 'zwierzak-'+p.shape}
function describe({dims,info},size){return '<strong>Model · '+size(...dims)+'</strong><span>'+info+'</span>'}
function defaults(){
 const s=fields.shape.value,params=models[s][1]
 fields.ply.value=tagModel(s)?3:6
 fields.caption.value='Figa'
 fields.phone.value='000 000 000'
 for(const [key,[title,lo,hi]] of Object.entries(controls)){
   const input=fields.namedItem(key)
   input.parentElement.hidden=input.disabled=!(key in params)
   input.previousElementSibling.textContent=(labels[key]?.[s]||title)+(key==='qty'?'':' (mm)')
   Object.assign(input,{min:s==='szczotki'&&key==='width'?30:lo,max:hi,step:key==='qty'?1:.1,value:params[key]??lo})
 }
 for(const key of ['caption','phone']){
   fields[key].parentElement.hidden=fields[key].disabled=!tagModel(s)
 }
 fields.explode.parentElement.hidden=tagModel(s)||s==='smycze'
 fields.explode.value=0
}
