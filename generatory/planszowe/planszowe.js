'use strict'
// Name, module in mm, optional quantity and range.
const models={
 domino:['Domino',26,6,3,6,'Maksimum oczek'],
 pary:['Gra w pary',40,8,4,12,'Liczba par'],
 warcaby:['Warcaby',32,8,8,10,'Pola na boku',2],
 kolko:['Kółko i krzyżyk',44],
 mlyn:['Młynek',36],
 samotnik:['Samotnik krzyżowy',30],
 trojkat:['Samotnik trójkątny',36],
 nim:['Nim',25,4,3,7,'Liczba rzędów'],
 tangram:['Tangram',40],
 pietnastka:['Przesuwanka',32,4,3,5,'Pola na boku'],
 suma:['Kwadrat magiczny',42],
 sudoku:['Sudoku 4 × 4',38],
 piatka:['Pięć w rzędzie',22,11,9,13,'Pola na boku',2],
 zaby:['Skaczące żabki',36,3,2,6,'Pionki na stronę'],
 pentomino:['Pentomino',26]
}
const tiles=['WWTTTXZZPP','IWWTXXXZPP','IVWTYXNZZP','IVYYYYNFUU','IVVVLNNFFU','ILLLLNFFUU']
// Cancel interior edges, then trace one closed boundary per tile.
function pentomino(id){
 const edges=new Map()
 for(let y=0;y<6;y++)for(let x=0;x<10;x++)if(tiles[y][x]===id){
   const q=close(rect(1,1,x,y))
   for(let i=0;i<4;i++){
     const a=q[i],b=q[i+1]
     if(!edges.delete(b+'-'+a))edges.set(a+'-'+b,[a,b])
   }
 }
 const next=new Map([...edges.values()].map(([a,b])=>[String(a),b]))
 let p=edges.values().next().value[0]
 const path=[]
 for(let i=0;i<next.size;i++){path.push(p);p=next.get(String(p))}
 return path.filter(([x,y],i)=>{const a=path.at(i-1),b=path[(i+1)%path.length];return a[0]!==b[0]&&a[1]!==b[1]})
}
function build(p){
 const {shape:s,width:u,qty:n,kerf:k,ply:t,clearance:c}=p
 if(k>=min(t/2,u*.035))throw Error('Zmniejsz kerf względem modułu i grubości materiału.')
 const parts=[],scene=[]
 const scale=q=>q.map(([x,y])=>[x*u,y*u])
 const dot=(x,y,r)=>arc(x,y,r,0,2*PI)
 const label=(v,x=.5,y=.5,size=.58)=>inscription(String(v),'Sans',[x,y,size,size].map(a=>a*10)).map(q=>q.map(([a,b])=>[a/10,b/10]))
 const sequence=(count,fn)=>Array.from({length:count},(_,i)=>fn(i))
 const wood='#f5cb90',dark='#b97039',light='#ffe7bc'
 let W,H,info=''
 function add(name,body,marks=[],x=0,y=0,fill=wood,show=true,holes=[]){
   const signed=body.reduce((sum,[a,b],i)=>sum+a*body[(i+1)%body.length][1]-b*body[(i+1)%body.length][0],0)
   if(signed<0)body=body.slice().reverse()
   parts.push({name,body:offset(scale(body),k/2),holes:holes.map(q=>offset(scale(q),-k/2)),lines:[],engrave:marks.map(scale)})
   if(show)scene.push({body,marks,x,y,fill,holes})
 }
 function board(w,h,marks,shape=rect(w,h)){
   W=w;H=h
   add('Plansza',shape,marks)
 }
 function disc(x,y,team=0,show=true){
   const marks=team===1?[dot(0,0,.19)]:[]
   add(team===1?'Pionek z kropką':'Pionek',dot(0,0,.36),marks,x,y,team===1?dark:light,show)
 }
 function grid(w,h,thick=false){
   const list=[]
   for(let i=0;i<=w;i++){
     const a=thick&&i%2===0?.046:.018
     list.push(rect(a,h+.02,i+.25-a/2,.24))
   }
   for(let j=0;j<=h;j++){
     const a=thick&&j%2===0?.046:.018
     list.push(rect(w+.02,a,.24,j+.25-a/2))
   }
   return list
 }
 if(s==='domino'){
   const spots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
   const pips=(v,x)=>spots[v].map(i=>dot(x+.24+i%3*.26,.24+floor(i/3)*.26,.084))
   const cols=ceil(Math.sqrt((n+1)*(n+2)/4))
   let j=0
   for(let b=n;b>=0;b--)for(let a=b;a>=0;a--){
     add('Domino '+a+'–'+b,rect(2,1),[rect(.025,.82,.9875,.09),...pips(a,0),...pips(b,1)],j%cols*2.08,floor(j/cols)*1.08)
     j++
   }
   W=cols*2.08;H=ceil(j/cols)*1.08;info=j+' kamieni · '+u*2+' × '+u+' mm'
 }else if(s==='pary'){
   const radial=(v,r=.33,q=1)=>sequence(v,i=>[.5+r*(i%2?q:1)*sin(2*PI*i/v),.5-r*(i%2?q:1)*cos(2*PI*i/v)])
   const icons=[radial(10,.36,.46),[[.5,.82],[.14,.46],[.14,.3],[.25,.19],[.38,.19],[.5,.29],[.62,.19],[.75,.19],[.86,.3],[.86,.46]],
     radial(3,.37),radial(4),dot(.5,.5,.28),[[.4,.15],[.6,.15],[.6,.4],[.85,.4],[.85,.6],[.6,.6],[.6,.85],[.4,.85],[.4,.6],[.15,.6],[.15,.4],[.4,.4]],
     radial(24,.37,.69),[[.15,.3],[.58,.3],[.58,.12],[.92,.5],[.58,.88],[.58,.7],[.15,.7]],radial(6),radial(8,.38,.38),radial(5),rect(.68,.27,.16,.365)]
   const cols=ceil(Math.sqrt(n*2))
   for(let j=0;j<2*n;j++){
     const i=j%n
     add('Para '+(i+1),rect(1,1),[icons[i]],j%cols*1.08,floor(j/cols)*1.08)
   }
   W=cols*1.08;H=ceil(n*2/cols)*1.08;info=n+' par · kwadraty '+u+' mm'
 }else if(s==='warcaby'){
   const marks=[]
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if((x+y)%2)marks.push(rect(.98,.98,x+.26,y+.26))
   board(n+.5,n+.5,[...grid(n,n),...marks])
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if((x+y)%2&&Math.abs(y-(n-1)/2)>1)disc(x+.75,y+.75,+(y<n/2))
   info='Dwa zestawy po '+n*(n-2)/4+' pionków'
 }else if(s==='kolko'||s==='piatka'){
   const m=s==='kolko'?3:n
   board(m+.5,m+.5,grid(m,m))
   const start=s==='kolko'?[[0,0],[1,0],[2,2],[0,2],[1,1]]:[[2,3],[3,4],[3,3],[4,3],[4,4],[5,4],[4,5],[2,2],[5,5]]
   for(let i=0;i<m*m;i++){
     const [x,y]=start[i]||[0,0]
     if(s==='kolko')add(i%2?'Kółko':'Krzyżyk',dot(0,0,.4),label(i%2?'O':'X',0,0,.48),x+.75,y+.75,light,i<start.length)
     else disc(x+.75,y+.75,i%2,i<start.length)
   }
   info=m+' × '+m+' pól · '+m*m+' pionków'
 }else if(s==='mlyn'){
   const marks=[rect(.045,2,3.4775,.5),rect(.045,2,3.4775,4.5),rect(2,.045,.5,3.4775),rect(2,.045,4.5,3.4775)]
   for(let r=1;r<=3;r++){
     for(const a of [-r,r])marks.push(rect(.045,2*r,3.4775+a,3.5-r),rect(2*r,.045,3.5-r,3.4775+a))
     for(const x of [-r,0,r])for(const y of [-r,0,r])if(x||y)marks.push(dot(3.5+x,3.5+y,.14))
   }
   board(7,7,marks)
   for(let i=0;i<18;i++)disc(i%2?5.5:1.5,1.5+2*floor(i/2),i%2,i<4)
   info='24 punkty · po 9 pionków'
 }else if(s==='samotnik'||s==='trojkat'){
   const marks=[],positions=[],tri=s==='trojkat'
   for(let y=0;y<(tri?5:7);y++)for(let x=0;x<(tri?y+1:7);x++){
     if(!tri&&Math.abs(x-3)>1&&Math.abs(y-3)>1)continue
     const a=tri?2.9+x-y*.5:x+.6,b=tri?1+y*.866:y+.6
     marks.push(dot(a,b,.21))
     if(tri?y:x!==3||y!==3)positions.push([a,b])
   }
   if(tri)board(5.8,5.1,marks,[[2.9,0],[5.8,5.1],[0,5.1]])
   else board(7.2,7.2,marks)
   for(const [a,b] of positions)disc(a,b)
   info=marks.length+' pól · '+positions.length+' pionków'
 }else if(s==='nim'){
   W=2*n-1;H=n
   for(let y=0;y<n;y++)for(let j=-y;j<=y;j++)disc(n-.5+j,y+.5)
   info=n+' rzędów · '+n*n+' żetonów'
 }else if(s==='zaby'){
   board(2*n+1.5,1.5,grid(2*n+1,1))
   for(let i=0;i<n;i++){disc(.75+i,.75);disc(n+1.75+i,.75,1)}
   info='Dwie grupy po '+n+' · jedno wolne pole'
 }else if(s==='tangram'){
   const shapes=[[[0,0],[4,0],[2,2]],[[0,0],[2,2],[0,4]],[[4,4],[2,4],[4,2]],[[4,0],[4,2],[3,1]],[[2,2],[3,1],[4,2],[3,3]],[[2,2],[3,3],[1,3]],[[1,3],[3,3],[2,4],[0,4]]]
   shapes.forEach((q,i)=>add('Tan '+(i+1),q,[],0,0,[wood,dark,light][i%3]))
   W=H=4;info='7 figur · kwadrat '+4*u+' × '+4*u+' mm'
 }else if(s==='pentomino'){
   ;[...'FILPNTUVWXYZ'].forEach((id,i)=>add('Pentomino '+id,pentomino(id),[],0,0,[wood,dark,light,'#d49555'][i%4]))
   W=10;H=6;info='12 figur · prostokąt '+10*u+' × '+6*u+' mm'
 }else if(s==='pietnastka'){
   const gap=c/u,L=n+gap*2,b=.36
   board(L+2*b,L+2*b,[])
   add('Ramka',rect(W,H),[],0,0,dark,true,[rect(L,L,b,b)])
   for(let i=0;i<n*n-1;i++)add('Kafelek '+(i+1),rect(1,1),label(i+1),b+gap+i%n,b+gap+floor(i/n),light)
   info=(n*n-1)+' kafelków · luz całkowity '+round(2*c)+' mm na oś'
 }else{
   const magic=s==='suma',m=magic?3:4
   board(m+.5,m+.5,grid(m,m,!magic))
   const values=magic?[8,1,6,3,5,7,4,9,2]:[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1]
   values.forEach((v,i)=>add('Liczba '+v,rect(.88,.88),label(v,.44,.44),.31+i%m,.31+floor(i/m),light))
   info=magic?'9 liczb · suma 15':'16 kafelków · po 4 z każdą cyfrą'
 }
 return layout(parts,p,{Wboard:W,Hboard:H,scene,info,rowWidth:max(6,W)*(u+5)+6})
}
function illustration({scene,p,Wboard:w,Hboard:h}){
 const path=q=>'M'+q.map(pt=>pt.map(n=>+n.toFixed(4))).join('L')+'Z'
 const content=scene.map(({body,marks,holes,x,y,fill})=>
   '<g transform="translate('+x+' '+y+')"><path fill="'+fill+'" fill-rule="evenodd" d="'+[body,...holes].map(path).join('')+'"/>'+
   (marks.length?'<path stroke="none" fill="#744124" d="'+marks.map(path).join('')+'"/>':'')+'</g>').join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-.08 -.08 ${w+.16} ${h+.16}" role="img" aria-label="${models[p.shape][0]}" stroke="#60391f" stroke-width=".023" stroke-linejoin="round">${content}</svg>`
}
function defaults(){
 const [name,width,count,lo,hi,label,step]=models[fields.shape.value]
 fields.width.value=width
 const q=fields.qty
 q.min=lo||1;q.max=hi||1;q.step=step||1;q.value=count||1
 q.previousElementSibling.textContent=label||'Liczba'
 q.disabled=q.parentElement.hidden=!count
 fields.clearance.disabled=fields.clearance.parentElement.hidden=fields.shape.value!=='pietnastka'
 fields.width.previousElementSibling.textContent=({domino:'Krótszy bok',pary:'Bok kafelka',tangram:'Ćwierć boku',pentomino:'Bok modułu',nim:'Rozstaw żetonów',mlyn:'Rozstaw punktów',trojkat:'Rozstaw punktów',samotnik:'Rozstaw punktów',pietnastka:'Bok kafelka'}[fields.shape.value]||'Bok pola')+' (mm)'
}
function filename(p){return 'gra-'+p.shape+'-'+p.width+'mm'}
function describe({info,p,Wboard,Hboard,parts},size){
 const board=parts[0].name==='Plansza'?'<span>Plansza · '+size(Wboard*p.width,Hboard*p.width)+'</span>':''
 return '<strong>'+info+'</strong>'+board
}
