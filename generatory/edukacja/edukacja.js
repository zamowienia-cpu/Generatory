'use strict'
// Name, dimension label, default and minimum in mm, optional integer control.
const models={
 sorter:['Sorter figur','Bok pola',75,55],
 gradacja:['Rosnące koła','Rozstaw',65,55,'Liczba kół',5,3,7],
 zegar:['Zegar','Średnica',200,150],
 liczydlo:['Liczydło stołowe','Rozstaw',35,30,'Rzędy',3,2,10],
 dziesiatka:['Ramka dziesiątkowa','Rozstaw',48,35],
 belki:['Belki liczbowe','Jednostka',25,20,'Najdłuższa belka',10,3,10],
 ulamki:['Paski ułamkowe','Długość całości',240,180,'Największy mianownik',5,3,8],
 pary:['Liczby i kropki','Bok płytki',45,35,'Liczba par',10,3,10],
 dzialania:['Cyfry i działania','Bok płytki',42,35,'Zestawy cyfr',2,1,3],
 mnozenie:['Tabliczka mnożenia','Wysokość karty',38,30,'Mnożnik',7,2,10],
 alfabet:['Polski alfabet','Bok płytki',42,35,'Komplety',1,1,3],
 male:['Małe i wielkie litery','Bok płytki',40,35,'Liczba par',12,4,32],
 sylaby:['Sylaby otwarte','Wysokość karty',42,35,'Rzędy',4,2,6],
 tydzien:['Dni tygodnia','Wysokość karty',35,30],
 miesiace:['Koło miesięcy','Średnica',280,220],
 kierunki:['Róża wiatrów','Średnica',180,140,'Kierunki',8,4,8,4],
 geoplan:['Geoplan','Rozstaw',30,20,'Kołki na boku',6,3,10],
 sznurek:['Przewlekanka','Średnica',180,140,'Liczba otworów',15,6,24],
 mozaika:['Mozaika','Bok pola',55,45,'Pola na boku',4,2,8,2],
 linijka:['Linijka','Wysokość',38,30,'Długość skali (cm)',20,10,40]
}
const pivot=['zegar','miesiace','kierunki']
const inset=['sorter','gradacja']
const palette=['#f3c27b','#92c6b7','#eda283','#ffe0a6','#a8c8dd','#d6b3cd']
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const circle=(x,y,r)=>arc(x,y,r,0,2*PI)
const box=(w,h,r=3)=>[[w-r,r],[w-r,h-r],[r,h-r],[r,r]].flatMap(([x,y],i)=>arc(x,y,r,(i-1)*PI/2,i*PI/2))
const turn=(q,x,y,a)=>q.map(([u,v])=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)])
const text=(v,x,y,w,h)=>inscription(String(v),'Sans',[x,y,w,h])
function build(p){
 const {shape:s,width:u,qty:n,kerf:k,ply:t,clearance:c,bore:b}=p
 if(k>=min(t/2,1))throw Error('Zmniejsz kerf względem grubości materiału.')
 const scene=[],parts=[]
 let W=0,H=0,info=models[s][0]
 function add(name,body,marks=[],x=0,y=0,color=0,holes=[]){
   const cut=offset(body,k/2)
   parts.push({name,body:cut,holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave:marks})
   scene.push({body,marks,x,y,fill:palette[color%palette.length],holes})
   W=max(W,x+max(...body.map(v=>v[0])))
   H=max(H,y+max(...body.map(v=>v[1])))
 }
 function tile(name,w,h,x,y,color,marks){
   add(name,box(w,h),marks,x,y,color)
 }
 const alphabet=[...'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ']
 if(inset.includes(s)){
   const size=s==='sorter'?6:n, cols=s==='sorter'?3:n
   const w=u*cols+12,h=(s==='sorter'?2:1)*u+12
   const shapes=seq(size,i=>{
     const x=6+(i%cols+.5)*u,y=6+(floor(i/cols)+.5)*u
     if(s==='gradacja')return circle(x,y,u*(.25+.16*i/(n-1)))
     if(!i)return circle(x,y,.37*u)
     if(i===5)return rect(u*.78,u*.47,x-.39*u,y-.235*u)
     const sides=[0,3,4,5,6][i]
     return seq(sides,j=>{
       const a=2*PI*j/sides+(sides===4?PI/4:0)
       return [x+.42*u*sin(a),y-.42*u*cos(a)]
     })
   })
   add('Podkład',box(w,h),[],0,0,3)
   add('Ramka',box(w,h),[],0,0,0,shapes.map(q=>offset(q,c)))
   shapes.forEach((q,i)=>add('Wkładka '+(i+1),q,[],0,0,1+i%5))
   info='Luz na stronę '+c+' mm · 2 warstwy po '+t+' mm'
 }else if(pivot.includes(s)){
   const r=u/2, marks=[]
   const dial=(v,a,d,w,h,rotate=false)=>{
     const x=r+d*sin(a),y=r-d*cos(a)
     const angle=rotate?a-PI/2+(sin(a)<0?PI:0):0
     marks.push(...text(v,0,0,w,h).map(q=>turn(q,x,y,angle)))
   }
   if(s==='zegar'){
     for(let i=0;i<60;i++){
       const major=i%5===0,a=i*PI/30,width=major?2:.8
       marks.push(turn(rect(width,r*(major?.09:.045),-width/2,-.96*r),r,r,a))
       if(major)dial(i/5||12,a,r*.73,.25*r,.15*r)
     }
   }else if(s==='miesiace'){
     const months='GRUDZIEŃ STYCZEŃ LUTY MARZEC KWIECIEŃ MAJ CZERWIEC LIPIEC SIERPIEŃ WRZESIEŃ PAŹDZIERNIK LISTOPAD'.split(' ')
     months.forEach((v,i)=>{
       const a=(i-1)*PI/6
       dial(v,a,.715*r,.39*r,.098*r,true)
       marks.push(turn(rect(.8,(i%3?.48:.73)*r,-.4,-.96*r),r,r,a-PI/12))
     })
     ;['ZIMA','WIOSNA','LATO','JESIEŃ'].forEach((v,i)=>dial(v,i*PI/2,.345*r,.21*r,.07*r,true))
   }else{
     const names=n===8?'N NE E SE S SW W NW':'N E S W'
     names.split(' ').forEach((v,i)=>{
       const a=i*2*PI/n
       dial(v,a,.8*r,.3*r,.14*r)
       marks.push(turn([[-.07*r,-.28*r],[0,-.62*r],[.07*r,-.28*r],[0,-.36*r]],r,r,a))
     })
   }
   add('Tarcza',circle(r,r,r),marks,0,0,3,[circle(r,r,b/2)])
   function pointer(name,len,angle,color){
     const a=b/2+4
     const q=[[-a,-len+10],[-a-3,-len+10],[0,-len],[a+3,-len+10],[a,-len+10],...arc(0,0,a,0,PI)]
     add(name,turn(q,0,0,angle),[],r,r,color,[circle(0,0,b/2)])
   }
   if(s==='miesiace'){
     // The aperture frames the season and month without covering their lettering.
     const edge=[[-.215*r,-.94*r],[0,-.995*r],[.215*r,-.94*r],...arc(0,0,.108*r,0,PI)]
     const window=[[-.17*r,-.93*r],[.17*r,-.93*r],[.075*r,-.19*r],[-.075*r,-.19*r]]
     add('Wskaźnik z okienkiem',edge,[],r,r,1,[circle(0,0,b/2),window])
   }else if(s==='zegar'){
     pointer('Wskazówka minutowa',r*.86,PI*4/15,1)
   }else pointer('Strzałka',r*.65,0,1)
   if(s==='zegar')pointer('Wskazówka godzinowa',r*.56,-PI*14/45,2)
   info='Otwór Ø '+b+' mm · oś montażowa osobno'
 }else if(s==='liczydlo'||s==='dziesiatka'){
   const cols=s==='dziesiatka'?5:10,rows=cols===5?2:n,marks=[]
   const w=cols*u+10,h=rows*u+10
   for(let i=1;i<cols;i++)marks.push(rect(i===5?2:.7,h-8,5+i*u-.35,4))
   for(let i=1;i<rows;i++)marks.push(rect(w-8,.7,4,5+i*u-.35))
   add('Plansza',box(w,h),marks,0,0,3)
   for(let i=0;i<rows*cols;i++){
     const x=5+(i%cols+.5)*u,y=5+(floor(i/cols)+.5)*u
     add('Żeton',circle(0,0,.4*u),[],x,y,1+floor(i/5)%2)
   }
   info=rows*cols+' żetonów · średnica '+round(.8*u)+' mm'
 }else if(s==='belki'){
   for(let i=1;i<=n;i++){
     const lines=seq(i-1,j=>rect(.7,u-4,(j+1)*u-.35,2))
     tile('Belka '+i,i*u,u,0,(i-1)*(u+3),i,[...lines,...text(i,u/2,u/2,.7*u,.55*u)])
   }
 }else if(s==='ulamki'){
   for(let i=1;i<=n;i++)for(let j=0;j<i;j++){
     const w=u/i
     tile('Pasek 1/'+i,w,30,j*w,(i-1)*33,i,text(i===1?'1':'1/'+i,w/2,15,w*.78,15))
   }
   info='Całość '+u+' mm · '+n+' rzędów'
 }else if(s==='geoplan'){
   const w=n*u,holes=seq(n*n,i=>circle((i%n+.5)*u,(floor(i/n)+.5)*u,b/2))
   add('Geoplan',box(w,w),[],0,0,0,holes)
   info=n*n+' otworów Ø '+b+' mm · kołki osobno'
 }else if(s==='sznurek'){
   const r=u/2,holes=[],marks=[]
   for(let i=0;i<n;i++){
     const a=i*2*PI/n
     holes.push(circle(r+.82*r*sin(a),r-.82*r*cos(a),b/2))
     marks.push(...text(i+1,r+.58*r*sin(a),r-.58*r*cos(a),.12*r,.1*r))
   }
   add('Tarcza do przewlekania',circle(r,r,r),marks,0,0,1,holes)
   info=n+' otworów Ø '+b+' mm'
 }else if(s==='mozaika'){
   for(let i=0;i<n*n;i++){
     const x=i%n,y=floor(i/n),mirror=(x<n/2)!==(y<n/2)
     for(let j=0;j<2;j++){
       const tri=mirror?[[0,0],[u,0],[0,u]]:[[0,0],[u,0],[u,u]]
       add('Trójkąt',j?tri.map(([a,b])=>[u-a,u-b]):tri,[],x*u,y*u,1+((x+y+j)%2))
     }
   }
   info=2*n*n+' trójkątów · kwadrat '+n*u+' mm'
 }else if(s==='linijka'){
   const marks=[]
   for(let i=0;i<=n*10;i++){
     const major=i%10===0
     marks.push(rect(major?.35:.18,major?12:i%5===0?8:5,10+i-(major?.175:.09),.2))
     if(major)marks.push(...text(i/10,10+i,u*.67,8,7))
   }
   tile('Linijka',10*n+20,u,0,0,0,marks)
   info='Skala 0–'+n+' cm · sprawdź względem wzorca'
 }else{
   const cards=[]
   let cols=5,w=u
   function card(value,color=0,marks=null){
     cards.push({value,color,marks:marks||text(value,w/2,u/2,w*.78,u*.55)})
   }
   if(s==='pary'){
     for(let i=1;i<=n;i++){
       card(i,3)
       const dots=seq(i,j=>circle(u*(.25+j%3*.25),u*(.155+floor(j/3)*.23),.078*u))
       card(i+' kropek',1,dots)
     }
     cols=2*ceil(n/4)
   }else if(s==='mnozenie'){
     w=u*1.8;cols=4
     for(let i=1;i<=10;i++){card(n+' x '+i,1);card(n*i,3)}
   }else if(s==='dzialania'){
     cols=5
     for(let i=0;i<10*n;i++)card(i%10,3)
     for(const op of ['+','–','='])card(op,2)
   }else if(s==='alfabet'||s==='male'){
     cols=8
     const letters=s==='alfabet'?Array(n).fill(alphabet).flat():alphabet.slice(0,n).flatMap(v=>[v,v.toLowerCase()])
     for(const v of letters)card(v,'AĄEĘIOÓUY'.includes(v.toUpperCase())?2:4,
       [...text(v,u/2,.46*u,.68*u,.55*u),rect(.32*u,.026*u,.34*u,.83*u)])
   }else if(s==='sylaby'){
     w=u*1.35
     for(const first of 'MPLTKS'.slice(0,n))for(const last of 'AEIOU')card(first+last,'AEIOU'.indexOf(last))
   }else if(s==='tydzien'){
     cols=2;w=u*3.4
     'PONIEDZIAŁEK WTOREK ŚRODA CZWARTEK PIĄTEK SOBOTA NIEDZIELA WCZORAJ DZIŚ JUTRO'.split(' ').forEach((v,i)=>card(v,i>=7?1:i>=5?2:3))
   }else throw Error('Nieznany projekt.')
   cards.forEach(({value,color,marks},i)=>tile('Karta '+value,w,u,i%cols*(w+3),floor(i/cols)*(u+3),color,marks))
   info=cards.length+' kart · '+round(w)+' × '+u+' mm'
 }
 return layout(parts,p,{Wboard:W,Hboard:H,scene,info,rowWidth:max(320,W+15)})
}
function defaults(){
 const s=fields.shape.value
 const [,label,width,minWidth,title,count,lo,hi,step]=models[s]
 const configure=(field,value,min,max,step,label,visible=true)=>{
   Object.assign(field,{value,min,max,step,disabled:!visible})
   field.parentElement.hidden=!visible
   field.previousElementSibling.textContent=label
 }
 configure(fields.width,width,minWidth,minWidth>=100?450:90,.1,label+' (mm)')
 configure(fields.qty,count||1,lo||1,hi||1,step||1,title||'Liczba',!!count)
 configure(fields.bore,pivot.includes(s)?4:6,2,8,.1,'Otwór Ø (mm)',pivot.includes(s)||['geoplan','sznurek'].includes(s))
 fields.clearance.disabled=fields.clearance.parentElement.hidden=!inset.includes(s)
}
function filename(p){return 'edukacja-'+p.shape+'-'+p.width+'mm'}
function describe({info},size){return '<strong>'+info+'</strong>'}
function illustration({scene,p,Wboard:w,Hboard:h}){
 const path=q=>'M'+q.map(pt=>pt.map(n=>+n.toFixed(4))).join('L')+'Z'
 const content=scene.map(({body,marks,holes,x,y,fill})=>
   '<g transform="translate('+x+' '+y+')"><path fill="'+fill+'" fill-rule="evenodd" d="'+[body,...holes].map(path).join('')+'"/>'+
   (marks.length?'<path stroke="none" fill="#744124" d="'+marks.map(path).join('')+'"/>':'')+'</g>').join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${w+4} ${h+4}" role="img" aria-label="${models[p.shape][0]}" stroke="#60391f" stroke-width=".8" stroke-linejoin="round">${content}</svg>`
}
