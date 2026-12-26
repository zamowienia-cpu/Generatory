'use strict'
// Interior dimensions, initial engraving, optional model-specific setting.
const models={
 koperta:['Koperta na banknoty',165,85,0,'Na marzenia'],
 karta:['Etui na kartę',89,57,0,'Dla Ciebie'],
 voucher:['Voucher ze wstążką',180,85,0,'Zaproszenie'],
 folio:['Okładka na bilety',160,70,0,'Wspólna podróż'],
 gotowka:['Szufladka na pieniądze',175,90,20,'Sto lat!'],
 pioro:['Etui na pióro',170,48,32,'Powodzenia','Gniazdo Ø (mm)',16,8,24],
 praliny:['Praliny',168,84,38,'Słodkie chwile','Kolumny',4,2,8],
 herbata:['Herbaciarka',210,145,78,'Czas na herbatę','Kolumny',3,2,6],
 flakony:['Miniatury perfum',150,110,45,'Dla Ciebie','Komory',3,2,6],
 zegarki:['Zegarek i paski',155,105,66,'Nasz czas','Lewa komora (%)',65,40,75],
 duet:['Prezent i dodatki',210,150,62,'Niespodzianka','Lewa komora (%)',65,40,75],
 kolczyki:['Kolczyki',110,80,40,'Dla Zosi','Pary',3,1,6],
 naszyjnik:['Naszyjnik',118,155,36,'Z miłością'],
 bransoletka:['Bransoletka',205,72,35,'Dziękuję'],
 spinki:['Spinki do mankietów',105,75,46,'Dla Taty','Szczelina (mm)',18,10,26],
 rolki:['Rulony banknotów',155,60,90,'Na dobry start','Rulony',5,1,8],
 mydlo:['Mydło z oknem',105,78,40,'Lawenda','Rozmiar okna (%)',80,35,90],
 zdjecia:['Pudełko na odbitki',154,104,38,'Wspomnienia','Rozmiar okna (%)',85,35,90],
 gwiazda:['Piernik z gwiazdką',125,125,32,'Wesołych Świąt','Rozmiar okna (%)',85,35,90],
 serce:['Serce na liściki',120,105,60,'Kocham Cię','Rozmiar okna (%)',85,35,90]
}
const pockets=['koperta','karta','voucher','folio']
const drawers=['gotowka','pioro','praliny']
const inserts=['kolczyki','naszyjnik','bransoletka','spinki','rolki']
const windows=['mydlo','zdjecia','gwiazda','serce']
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const oval=(x,y,a,b=a)=>seq(64,i=>[x+a*cos(i*PI/32),y+b*sin(i*PI/32)])
const mm=x=>+x.toFixed(2)+' mm'
const check=(valid,message)=>{if(!valid)throw Error(message)}
function build(p){
 const {shape:s,width:w,depth:d,height:h,ply:t,kerf:k,clearance:c,qty:n}=p
 const parts=[],scene=[]
 const drawer=drawers.includes(s),flat=pockets.includes(s)
 if(inserts.includes(s))check(c<=t*.6,'Zmniejsz luz, aby wkładka opierała się na listwach.')
 const lidColor=1+Object.keys(models).indexOf(s)%5
 let group='base',info='',travel=[0,0,0]
 check(k<=min(.5,t/3),'Zmniejsz kerf do ⅓ grubości materiału, maksymalnie 0,5 mm.')
 function panel(name,axis,x,y,z,a,b,color=0,holes=[],marks=[]){
   check(min(a,b)>=1.5,'Zwiększ wymiary części lub zmniejsz luz.')
   const size=axis==='top'?[a,b,t]:axis==='front'?[a,t,b]:[t,a,b]
   parts.push({name,body:offset(rect(a,b),k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave:marks})
   // The observer is at y=0. Flip the artwork on horizontal panels for a readable preview.
   const view=list=>axis==='top'?list.map(q=>q.map(([u,v])=>[u,b-v])):list
   scene.push({name,axis,origin:[x,y,z],size,color,holes:view(holes),engrave:view(marks),group})
 }
 const top=(name,...args)=>panel(name,'top',...args)
 const front=(name,...args)=>panel(name,'front',...args)
 const side=(name,...args)=>panel(name,'side',...args)
 const label=(x,y,a,b)=>p.caption.trim()?inscription(p.caption.trim(),'Sans',[x,y,a,b]):[]
 const slots=(x,y,a,b)=>[x,x+a].flatMap(u=>[y,y+b].map(v=>rect(12,3,u-6,v-1.5)))
 const ribbon=(x,y)=>[oval(x,y,2),oval(x+14,y,2)]
 if(s==='koperta'||s==='karta'){
   const envelope=s==='koperta',m=7,A=w+2*m,B=d+2*m
   top('Tył',0,0,0,A,B)
   if(envelope){
     for(const x of [0,A-m])top('Dystans boczny',x,0,t,m,B,2)
     top('Dystans dolny',m,0,t,w,m,2)
   }else{
     for(const y of [0,B-m])top('Dystans poziomy',0,y,t,A,m,2)
     top('Ogranicznik',0,m,t,m,d,2)
   }
   const holes=envelope?[oval(A/2,.15*B,.14*w,.07*B)]:[rect(w*.78,d*.62,m+.11*w,m+.1*d)]
   const marks=envelope?[[[4,4],[A/2,.54*B],[A-4,4],[A-4,5],[A/2,.54*B+1],[4,5]]]:[]
   group='cover'
   top('Front',0,0,2*t,A,B,lidColor,holes,marks.concat(label(A/2,B*.79,A*.76,B*.14)))
   travel=[0,0,B*.38]
   info='Kieszeń '+mm(w)+' × '+mm(d)+' · grubość do '+mm(t)
 }else if(s==='voucher'||s==='folio'){
   const book=s==='folio',A=w+36,B=d+(book?24:46)
   const holes=book?[oval(8,B*.25,2.4),oval(8,B*.75,2.4)]:[]
   const binding=slots(book?34:28,book?6:28,w-20,d+12)
   top('Podkład',0,0,0,A,B,book?0:lidColor,holes.concat(binding),book?[]:label(A/2,13,A*.8,14))
   if(book){
     group='cover'
     top('Okładka',0,0,t,A,B,lidColor,holes,label(A*.55,B/2,A*.71,B*.26))
     travel=[0,0,B*.45]
   }
   info='Pole na papier '+mm(w)+' × '+mm(d)+' · tasiemka do 10 mm'
 }else{
   const W=w+2*t,D=d+2*t,H=h+t
   top('Dno',0,0,0,W,D)
   front('Przód',0,0,t,W,h,0,drawer?ribbon(W/2-7,h/2):[])
   front('Tył',0,D-t,t,W,h)
   for(const x of [0,W-t])side('Bok',x,t,t,d,h)
   info='Wnętrze '+mm(w)+' × '+mm(d)+' × '+mm(h)
   const dividerH=h-2
   if(['praliny','herbata','flakony'].includes(s)){
     const rows=s==='herbata'?p.rows:s==='praliny'?2:1
     const A=(w-(n-1)*t)/n,B=(d-(rows-1)*t)/rows
     check(min(A,B)>=12,'Powiększ wnętrze lub ogranicz liczbę komór.')
     for(let j=1;j<rows;j++)front('Przegroda długa',t,j*(B+t),t,w,dividerH,1)
     for(let i=1;i<n;i++)for(let j=0;j<rows;j++)side('Przegroda krótka',i*(A+t),t+j*(B+t),t,B,dividerH,1)
     info=n*rows+' komór · każda '+mm(A)+' × '+mm(B)
   }
   if(s==='duet'||s==='zegarki'){
     const left=(w-t)*n/100,right=w-t-left
     side('Przegroda główna',t+left,t,t,d,dividerH,1)
     info='Lewa komora '+mm(left)+' · prawa '+mm(right)
     if(s==='duet'){
       const cell=(d-2*t)/3
       check(cell>=10,'Zwiększ głębokość na trzy dodatki.')
       for(const y of [cell+t,2*(cell+t)])front('Poprzeczka',left+2*t,y,t,right,dividerH,1)
       info+=' × '+mm(cell)
     }
   }
   if(s==='pioro'){
     const a=d-2*c,b=h-2*c
     check(min(a,b)>=n+7,'Powiększ głębokość i wysokość lub zmniejsz otwór pod pióro.')
     for(const x of [w/4,3*w/4])side('Wyjmowana podpora',x+t/2,t+c,t,a,b,1,[oval(a/2,b/2,n/2)])
     info='Gniazdo Ø '+n+' mm · odległość podpór '+mm(w/2)
   }
   if(inserts.includes(s)){
     const A=w-2*c,B=d-2*c,L=(h-t)*.48
     check(L>=5,'Zwiększ wysokość pod wkładką.')
     for(const x of [t,w])side('Podpora wkładki',x,t,t,d,L,1)
     const holes=[]
     if(s==='kolczyki'||s==='rolki'){
       const studs=s==='kolczyki',step=A/n,diam=p.diameter
       if(studs)check(.29*step-diam/2>t-c+1,'Zwiększ szerokość lub zmniejsz liczbę par, aby podpory nie zasłoniły otworów.')
       check(step>=(studs?diam*2+10:diam+2*t+4)&&B>=diam+8,'Zmniejsz średnicę lub liczbę gniazd albo zwiększ wymiary.')
       for(let i=0;i<n;i++){
         const x=step*(i+.5)
         for(const delta of studs?[-step*.21,step*.21]:[0])holes.push(oval(x+delta,B/2,diam/2))
       }
     }
     if(s==='spinki'){
       check(A/2>=n+2*t+4,'Zwiększ szerokość pudełka lub skróć szczeliny.')
       for(const x of [A/4,3*A/4])holes.push(rect(n,5,x-n/2,B/2-2.5))
     }
     if(s==='naszyjnik'){
       for(const x of [.3*A,.7*A])holes.push(rect(12,4,x-6,.2*B-2))
       holes.push(...ribbon(A/2-7,.68*B))
     }
     if(s==='bransoletka')holes.push(...slots(.25*A,.3*B,.5*A,.4*B))
     if(s!=='rolki')holes.push(oval(A/2,B-7,8,3))
     top('Wkładka',t+c,t+c,t+L,A,B,2,holes)
     info='Pod wkładem '+mm(L)+' · nad nim '+mm(h-L-t)
   }
   group='cover'
   const a=W+2*c+2*t,b=D+2*c+2*t,x=-t-c
   if(drawer){
     const y=0
     for(const u of [x,W+c])side('Bok tunelu',u,y,-c,D,H+2*c,lidColor)
     top('Spód tunelu',x,y,-t-c,a,D,lidColor)
     top('Góra tunelu',x,y,H+c,a,D,lidColor,[],label(a/2,D/2,a*.8,D*.32))
     travel=[0,D*.92,0]
   }else{
     const y=-t-c,rim=min(.5*h,22)
     for(const u of [x,W+c])side('Bok pokrywy',u,-c,H-rim,D+2*c,rim,lidColor)
     for(const v of [y,D+c])front('Krawędź pokrywy',x,v,H-rim,a,rim,lidColor)
     const holes=[]
     if(windows.includes(s)){
       const A=w*n/100,B=.72*d*n/100,X=a/2,Y=b*.41,R=min(A,B)/2
       if(s==='mydlo')holes.push(oval(X,Y,A/2,B/2))
       if(s==='zdjecia')holes.push(rect(A,B,X-A/2,Y-B/2))
       if(s==='gwiazda')holes.push(seq(10,i=>[X+R*(i%2?.5:1)*sin(i*PI/5),Y-R*(i%2?.5:1)*cos(i*PI/5)]))
       if(s==='serce')holes.push([[0,.94],[-.92,.03],[-.96,-.38],[-.77,-.73],[-.46,-.84],[-.2,-.77],[0,-.55],[.2,-.77],[.46,-.84],[.77,-.73],[.96,-.38],[.92,.03]].map(([u,v])=>[X+u*R,Y+v*R]))
     }
     const marks=holes.length?label(a/2,b*.84,a*.75,b*.12):label(a/2,b/2,a*.75,b*.25)
     top('Wieko',x,y,H,a,b,lidColor,holes,marks)
     travel=[a*1.17,b*.36,rim+max(8,h*.25)]
   }
 }
 const dims=[0,1,2].map(i=>max(...scene.map(o=>o.origin[i]+o.size[i]))-min(...scene.map(o=>o.origin[i])))
 // Only vector paths, never the original inscription, are needed in the SVG.
 const {caption,open,...parameters}=p
 return layout(parts,parameters,{scene,dims,info,travel,open,rowWidth:max(320,2*w+50)})
}
function positionedPanels(file){
 const f=file.open/100
 const scene=file.scene.map(o=>{
   if(o.group!=='cover')return o
   const lift=!drawers.includes(file.p.shape)&&!pockets.includes(file.p.shape)
   const origin=o.origin.map((v,i)=>v+file.travel[i]*(lift?(i===2?min(1,f*4):max(0,(f-.25)/.75)):f))
   return {...o,origin}
 })
 return scene
}
function illustration(file){
 return panelView({...file,scene:positionedPanels(file)})
}
function defaults(){
 const s=fields.shape.value
 const [,width,depth,height,caption,title,count,lo,hi]=models[s]
 fields.width.value=width;fields.depth.value=depth;fields.caption.value=caption
 function toggle(field,visible){field.disabled=field.parentElement.hidden=!visible}
 fields.height.value=height||30
 toggle(fields.height,!!height)
 toggle(fields.clearance,!!height)
 Object.assign(fields.qty,{min:lo||1,max:hi||1,value:count||1})
 fields.qty.previousElementSibling.textContent=title||'Liczba'
 toggle(fields.qty,!!count)
 toggle(fields.rows,s==='herbata')
 const studs=s==='kolczyki'
 Object.assign(fields.diameter,{min:studs?1:8,max:studs?5:40,value:studs?2:20})
 toggle(fields.diameter,studs||s==='rolki')
 fields.open.value=windows.includes(s)||pockets.includes(s)?0:80
 toggle(fields.open,s!=='voucher')
}
function filename(p){return 'prezent-'+p.shape}
function describe({dims,info},size){return '<strong>Po zamknięciu · '+size(...dims)+'</strong><span>'+info+'</span>'}
