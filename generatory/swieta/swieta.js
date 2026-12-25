'use strict'
// Name, construction, outside width, height (where independent), hole diameter.
const models={
 jodla:['Jodła 3D','cross',140,190,0],
 sosna:['Sosna 3D','cross',115,215,0],
 swierk:['Świerk 3D','cross',160,200,0],
 renifer:['Renifer na podstawce','stand',135,0,0],
 balwan:['Bałwan w kapeluszu','stand',108,0,0],
 domek:['Domek zimowy','stand',150,0,0],
 aniol:['Anioł ze skrzydłami','stand',125,0,0],
 gwiazdki:['Bombka w gwiazdy','hang',90,0,4],
 las:['Bombka z choinką','hang',90,0,4],
 snieg:['Bombka w śnieżki','hang',85,0,4],
 dzwonek:['Dzwoneczek','hang',78,0,4],
 rekawica:['Rękawiczka','hang',75,0,4],
 gwiazda:['Gwiazda betlejemska','hang',110,0,3],
 serce:['Serce z gwiazdką','hang',85,0,4],
 prezent:['Paczka z kokardą','hang',85,0,4],
 platek:['Śnieżynka','hang',100,0,3],
 piernik:['Piernikowy ludzik','hang',85,0,4],
 skarpeta:['Skarpeta na prezenty','hang',82,0,4],
 drzewko:['Choinka na wstążce','hang',95,0,3],
 niebo:['Świecznik LED w gwiazdy','led',83,100,0],
 bory:['Świecznik LED z lasem','led',95,112,0],
 okna:['Lampion LED z okienkami','led',90,125,0],
 zamiec:['Lampion LED w śniegu','led',84,88,0],
 adwent:['Kalendarz z daszkiem','calendar',360,0,6],
 grudzien:['Kalendarz w kształcie świerka','calendar',420,0,6]
}
const circle=(x,y,r)=>arc(x,y,r,0,2*PI)
const star=(x,y,r,n=5,q=.47)=>Array.from({length:2*n},(_,i)=>{
 const a=PI*i/n,R=i%2?q*r:r
 return [x+R*sin(a),y-R*cos(a)]
})
const pine=(x,y,r)=>[[0,-1],[.55,-.35],[.32,-.35],[.78,.24],[.48,.24],[1,.81],[.14,.81],[.14,1],[-.14,1],[-.14,.81],[-1,.81],[-.48,.24],[-.78,.24],[-.32,-.35],[-.55,-.35]].map(([u,v])=>[x+u*r,y+v*r])
const scale=(a,w,h=w)=>a.map(([x,y])=>[x*w/100,y*h/100])
const mirror=a=>a.concat([...a].reverse().map(([x,y])=>[100-x,y]))
function motif(s){
 let body,holes=[],eye=[50,9]
 const dots=(n,x,y,r,b)=>Array.from({length:n},(_,i)=>circle(x+r*sin(i*2*PI/n),y-r*cos(i*2*PI/n),b))
 switch(s){
 case 'renifer':
   body=mirror([[55,36],[64,39],[71,30],[64,18],[68,14],[76,25],[81,19],[78,3],[84,0],[87,14],[96,8],[100,13],[89,23],[74,42],[95,36],[87,50],[73,54],[70,76],[61,87],[65,100]])
   holes=[circle(39,59,3),circle(61,59,3),circle(50,74,6)]
   break
 case 'balwan':
   body=mirror([[71,0],[71,17],[83,17],[83,24],[74,24],[79,38],[75,51],[66,57],[85,65],[97,82],[100,102],[93,119],[81,130]])
   holes=[circle(40,36,3),circle(60,36,3),[[45,43],[64,48],[45,51]],... [74,93,112].map(y=>circle(50,y,5))]
   break
 case 'domek':
   body=[[0,42],[50,0],[65,13],[65,4],[79,4],[79,25],[100,42],[91,42],[91,100],[9,100],[9,42]]
   holes=[star(50,28,12),rect(16,24,16,52),rect(16,24,68,52),rect(18,39,41,53)]
   break
 case 'aniol':
   body=mirror([[56,0],[65,8],[66,19],[60,29],[69,32],[86,19],[100,22],[96,45],[86,58],[71,62],[92,105]])
   holes=[star(50,72,16),circle(50,42,4)]
   break
 case 'gwiazdki':case 'las':case 'snieg':
   body=[[38,0],[62,0],[62,17],...arc(50,66,50,-Math.acos(.24),PI+Math.acos(.24)),[38,17]]
   holes=s==='las'?[pine(50,65,31)]:s==='gwiazdki'?[star(50,65,19),star(24,46,10),star(78,55,11),star(33,92,9),star(66,94,8)]:[...dots(12,50,66,38,5),...dots(6,50,66,21,5),circle(50,66,8)]
   break
 case 'dzwonek':
   body=mirror([[60,0],[64,16],[79,24],[86,38],[90,68],[100,81],[100,88],[62,88],[56,98]])
   holes=[star(50,51,22),rect(62,5,19,75)]
   break
 case 'rekawica':
   body=[[23,0],[88,0],[88,18],[83,18],[100,77],[96,95],[80,109],[54,112],[34,100],[22,76],[5,65],[0,48],[7,40],[25,47],[29,18],[23,18]]
   holes=[star(60,69,24,6)]
   break
 case 'gwiazda':case 'platek':{
   const n=s==='gwiazda'?8:12
   body=star(50,50,50,n,s==='gwiazda'?.56:.69)
   eye=[50,16]
   holes=s==='gwiazda'?[star(50,50,23,8)]:[star(50,50,18,6),...dots(6,50,50,25,4)]
   break
 }
 case 'serce':
   body=mirror([[50,16],[65,3],[81,0],[96,12],[100,32],[95,52],[50,99]])
   eye=[50,26]
   holes=[star(50,53,21)]
   break
 case 'prezent':
   body=mirror([[55,8],[71,0],[88,5],[89,18],[80,25],[100,25],[100,43],[95,43],[95,103]])
   eye=[50,19]
   holes=[[[61,19],[74,8],[81,13],[76,19]],[[39,19],[26,8],[19,13],[24,19]],... [14,56].flatMap(x=>[rect(30,18,x,33),rect(30,35,x,60)])]
   break
 case 'piernik':
   body=mirror([[60,0],[71,10],[74,24],[65,39],[91,36],[100,46],[96,59],[70,63],[89,103],[77,117],[65,115],[50,90]])
   holes=[circle(41,21,3),circle(59,21,3),circle(50,52,5),circle(50,70,5)]
   break
 case 'skarpeta':
   body=[[38,0],[100,0],[100,20],[94,20],[94,92],[82,108],[26,124],[8,118],[0,103],[6,88],[44,71],[44,20],[38,20]]
   eye=[68,10]
   holes=[star(69,50,18),star(33,98,13)]
   break
 case 'drzewko':
   body=pine(50,50,50);eye=[50,17]
   holes=[circle(50,36,5),circle(35,51,5),circle(65,51,5),star(50,73,11)]
   break
 case 'niebo':case 'bory':case 'okna':case 'zamiec':
   body=rect(100,100)
   holes=s==='niebo'?[star(50,51,26),...[20,80].flatMap(x=>[star(x,20,12),star(x,80,12)])]:
     s==='bory'?[pine(50,33,23),pine(25,75,18),pine(75,75,18)]:
     s==='okna'?[star(50,20,13),...[15,55].flatMap(x=>[rect(30,22,x,39),rect(30,22,x,66)])]:
     [...dots(12,50,50,39,4),...dots(8,50,50,24,5),star(50,50,14,6)]
   break
 case 'adwent':case 'grudzien':{
   const tree=s==='grudzien'
   body=tree?mirror([[50,0],[77,39],[69,39],[88,69],[80,69],[100,110],[59,110],[59,120]]):[[0,24],[50,0],[100,24],[100,92],[0,92]]
   holes=[star(50,tree?16:21,7)]
   const counts=tree?[2,4,4,6,8]:[6,6,6,6]
   const ties=counts.flatMap((n,j)=>Array.from({length:n},(_,i)=>[50+(i-(n-1)/2)*(tree?11:15),(tree?31:34)+j*(tree?17:16)]))
   return {body,holes,ties:[...ties,[tree?40:23,tree?24:21],[tree?60:77,tree?24:21]]}
 }
 }
 return {body,holes,eye}
}
function build(p){
 const {width:w,height:h,shape:s,ply:t,kerf:k,diameter:a,clearance:c}=p
 const type=models[s][1],parts=[],scene=[]
 function fail(msg){throw Error(msg)}
 if(k>=t/2||k>w*.008)fail('Zmniejsz kerf lub powiększ dekorację.')
 function add(name,body,holes=[]){
   scene.push({body:clean(body),holes:holes.map(clean)})
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
 }
 let info
 if(type==='cross'){
   const slot=t+c,L=(w-slot)/2,R=w-L
   if(slot>w*.1||h<8*t)fail('Powiększ choinkę lub zmniejsz szerokość szczeliny.')
   const n={jodla:3,sosna:5,swierk:4}[s],edge=[[w*.57,0]]
   for(let j=1;j<=n;j++){
     const x=w*(.65+.35*j/n),y=.83*h*j/n
     edge.push([x,y],[j===n?.67*w:x-w*(s==='swierk'?.2:.13),y])
   }
   edge.push([w*.67,h])
   const left=edge.map(([x,y])=>[w-x,y]).reverse()
   add('Szczelina od góry',[[L,0],[L,h/2],[R,h/2],[R,0],...edge,...left])
   add('Szczelina od dołu',[...edge,[R,h],[R,h/2],[L,h/2],[L,h],...left])
   info='Szczelina · '+round(slot)+' mm · '+n+' pięter'
 }else{
   const {body,holes,eye,ties}=motif(s)
   const figure=(name,width,height)=>{
     const cut=holes.map(q=>scale(q,width,height))
     if(type==='hang'||ties){
       if(a>width*(ties ? .045 : .06)||a<=k+1)fail('Dopasuj średnicę otworu do wielkości dekoracji.')
       for(const [x,y] of ties||[eye])cut.push(circle(width*x/100,height*y/100,a/2))
     }
     add(name,scale(body,width,height),cut)
   }
   if(type==='led'){
     if(w<10*t||h<8*t)fail('Powiększ lampion względem grubości płyty.')
     // Keep the inward offset below the tightest ellipse radius of curvature.
     const short=min(w-2*t,h-t),long=max(w,h-t)
     if(s==='zamiec'&&k/2>=.035*short*short/long)fail('Zbliż proporcje lampionu do kwadratu lub zmniejsz kerf. Otwory są zbyt wąskie na ten rzaz.')
     add('Dno',rect(w,w))
     for(let i=0;i<4;i++)figure(i<2?'Front i tył':'Bok',i<2?w:w-2*t,h-t)
     info='Wnętrze · '+round(w-2*t)+' × '+round(w-2*t)+' mm · tylko LED'
   }else{
     figure(models[s][0],w,w)
     if(type==='stand')add('Stopa do przyklejenia',rect(w,w*.4))
     info={hang:'Otwór · Ø'+a+' mm',stand:'Stopa · '+w+' × '+round(w*.4)+' mm',calendar:'24 miejsca i 2 otwory do zawieszenia'}[type]
   }
 }
 return layout(parts,p,{scene,type,info})
}
function illustration({p,scene,type}){
 const {width:w,height:h,ply:t,shape:s}=p
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 const draw=(i,transform='',fill='#efbd78')=>{
   const {body,holes}=scene[i]
   return '<path transform="'+transform+'" fill="'+fill+'" fill-rule="evenodd" d="'+[body,...holes].map(path).join('')+'"/>'
 }
 let svg='',box
 if(type==='cross'){
   box=[0,-w*.16,w*1.52,h+.32*w]
   // Draw the two rear wings first, then the two nearer the viewer.
   const edge=scene[0].body.slice(4,4+(scene[0].body.length-4)/2)
   const wing=[[w/2,0],...edge,[w/2,h]]
   const half=(dx,dy,color)=>'<path fill="'+color+'" d="'+path(wing.map(([x,y])=>[.76*w+dx*(x-w/2),y+dy*(x-w/2)]))+'"/>'
   svg=half(-1.25,-.30,'#f1bc73')+half(.82,-.32,'#d9954d')+half(1.25,.30,'#efb36c')+half(-.82,.32,'#bf763b')
 }else if(type==='led'){
   box=[0,-.38*w,1.52*w,h+.62*w]
   svg=draw(0,'matrix(1 .24 .52 -.38 0 '+(h-t)+')','#af6936')+
     draw(2,'matrix(.52 -.38 0 1 '+w+' '+(.24*w)+')','#cb8c50')+draw(1,'matrix(1 .24 0 1 0 0)')
 }else{
   const H=max(...scene[0].body.map(q=>q[1]))
   box=[0,0,w,H]
   if(type==='stand'){
     box=[-.1*w,0,w*1.2,H+.12*w]
     svg=draw(1,'matrix(1 0 .5 -.5 '+(-.1*w)+' '+(H+.1*w)+')','#c9894f')
   }
   svg+=draw(0)
 }
 const margin=w*.025
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.map((n,i)=>n+(i<2?-margin:2*margin)).join(' ')}" role="img" aria-label="${models[s][0]}" stroke="#714322" stroke-width="${w/250}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const [,type,w,h,d]=models[fields.shape.value]
 fields.width.value=w
 fields.height.value=h||100
 fields.diameter.value=d||3
 for(const [name,hide] of Object.entries({height:!h,diameter:!d,clearance:type!=='cross'})){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
}
function filename(p){return 'swieta-'+p.shape}
function describe({scene,info,type,p},size){
 const H=type==='led'?p.height:max(...scene[0].body.map(q=>q[1]))+(type==='stand'?p.ply:0)
 return '<strong>Dekoracja · '+size(p.width,H)+'</strong><span>'+info+'</span>'
}
