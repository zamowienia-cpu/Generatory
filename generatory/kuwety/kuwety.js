'use strict'
const models={
 a4:['Dokumenty A4',224,310,55,14,1,1,'Tacka z wycięciem na palce przy krótszym boku kartki.',210,297],
 pozioma:['A4 poziomo',310,224,48,12,1,1,'Szeroki dostęp do papieru od dłuższego boku.',297,210],
 a5:['Dokumenty A5',160,224,45,12,1,1,'Mniejsza tacka na notatki, bloczki i dokumenty A5.',148,210],
 sruby:['Kuweta na śrubki',100,155,80,30,1,1,'Niski próg i skośne boki ułatwiają wybieranie części.'],
 kanaly:['Kuweta z przegrodami',210,160,82,32,3,1,'Osobne kanały na wkręty, nakrętki i podkładki.'],
 siatka:['Organizer na drobiazgi',240,165,44,44,5,3,'Zmień liczbę rzędów i kolumn, aby dopasować wielkość komór.']
}
function build(p){
 const {width:w,depth:d,height:h,ply:t,front,cols,rows,shape,kerf:k}=p
 const paper=models[shape][8],grid=shape==='siatka'
 const W=w+2*t,D=d+2*t
 const f=grid||paper?h:front
 const lip=paper?front:f
 const cw=(w-(cols-1)*t)/cols,cd=(d-(rows-1)*t)/rows
 if(k>=t/2)throw Error('Zmniejsz kerf do mniej niż połowy grubości sklejki.')
 if(paper&&(w<paper||d<models[shape][9]))throw Error('Na ten format potrzeba minimum '+paper+' × '+models[shape][9]+' mm wewnątrz.')
 if(!grid&&(front>=h||front<(paper?1.5:3)*t))throw Error('Próg musi być niższy od tyłu i mieć co najmniej '+(paper?1.5:3)*t+' mm.')
 if(min(w,d,h)<3*t||min(cw,cd)<max(12,3*t))throw Error('Za mało miejsca. Powiększ kuwetę lub zmniejsz liczbę komór.')
 const parts=[]
 const add=(name,pts)=>parts.push({name,body:offset(pts,k/2),holes:[],lines:[]})
 // Traverse the outline clockwise. Positive steps project out of the panel.
 function edge(x,y,u,v,step,pad=0){
   const len=hypot(u-x,v-y),a=(u-x)/len,b=(v-y)/len
   const span=len-2*pad,n=max(3,2*Math.round((span/max(3*t,6)-1)/2)+1)
   const at=(l,z)=>[x+l*a+z*b,y+l*b-z*a]
   const pts=[[x,y]]
   for(let i=1;i<n;i+=2){
     const m=pad+i*span/n,q=pad+(i+1)*span/n
     pts.push(at(m,0),at(m,step),at(q,step),at(q,0))
   }
   pts.push([u,v])
   return pts
 }
 add('Dno',[...edge(0,0,W,0,-t,t),...edge(W,0,W,D,-t,t),...edge(W,D,0,D,-t,t),...edge(0,D,0,0,-t,t)])
 // The front and rear walls own the corners. The side walls fit between them.
 const scoop=[]
 if(paper){
   const reach=min(.35*w,65)
   for(let i=0;i<=48;i++)scoop.push([W/2+reach*(2*i/48-1),(h-lip)*(1-cos(i*PI/24))/2])
 }
 function end(name,H,cut){
   add(name,[[0,0],...cut,...edge(W,0,W,H,-t),...edge(W,H,0,H,t,t),...edge(0,H,0,0,-t)])
 }
 end('Przód',f,scoop)
 end('Tył',h,[])
 const top=[[0,h-f],[d*.07,h-f],[d*.48,0],[d,0]]
 for(const name of ['Lewy bok','Prawy bok']){
   add(name,[...top,...edge(d,0,d,h,t),...edge(d,h,0,h,t),...edge(0,h,0,h-f,t)])
 }
 // Half-lap slots. Both sets are 0.3 mm shorter than the cavity, centred.
 const dh=h-2,g=.15,slot=t+.2
 function slotted(length,count,size){
   const pts=[[g,0]]
   for(let i=1;i<count;i++){
     const x=i*(size+t)-t/2,a=x-slot/2,b=x+slot/2
     pts.push([a,0],[a,dh/2],[b,dh/2],[b,0])
   }
   return pts.concat([[length-g,0],[length-g,dh],[g,dh]])
 }
 for(let i=1;i<cols;i++){
   add('Przegroda podłużna',grid?slotted(d,rows,cd):[[g,h-f+2],[d*.07,h-f+2],[d*.48,2],[d-g,2],[d-g,h],[g,h]])
 }
 for(let i=1;i<rows;i++){
   add('Przegroda poprzeczna',slotted(w,cols,cw).map(([x,y])=>[w-x,dh-y]))
 }
 return layout(parts,p,{Wout:W,Dout:D,f,cw,cd,top,scoop})
}
function illustration({p,Wout:W,Dout:D,cw,cd,top,scoop,f}){
 const {ply:t,height:h,cols,rows}=p
 const sw=max(W,D,h)/360
 const point=(x,y,z)=>[.87*x+.61*y,.33*x-.47*y-z]
 const line=(pts,fill)=>'<polygon points="'+pts.map(q=>point(...q).map(round).join(',')).join(' ')+'" fill="'+fill+'"/>'
 const light='#ffdfa8',back='#c5864a',side='#dc9e60',front='#efbc7a'
 const end=(y,H,cut)=>[[0,y,0],...[ [0,0],...cut,[W,0] ].map(([x,u])=>[x,y,H-u]),[W,y,0]]
 const wall=(x,low=0)=>[[x,t,0],...top.map(([y,u])=>[x,t+y,h-u-low]),[x,D-t,0]]
 const cover=(pts,dx,dy,color)=>{
   const far=pts.map(([x,y,z])=>[x+dx,y+dy,z])
   let out=line(far,back)+line(pts,color)
   for(let i=1;i<pts.length;i++)out+=line([pts[i-1],pts[i],far[i],far[i-1]],light)
   return out
 }
 let svg=line([[0,0,0],[W,0,0],[W,D,0],[0,D,0]],'#e5b16b')
 svg+=cover(end(D-t,h,[]),0,t,back)
 svg+=cover(wall(0),t,0,side)
 // Paint one row at a time so transverse panels only hide the row behind them.
 for(let j=rows-1;j>=0;j--){
   const y=t+j*(cd+t)
   for(let i=1;i<cols;i++){
     const x=i*(cw+t)
     const divider=rows===1?wall(x,2):[[x,y,0],[x,y,h-2],[x,y+cd,h-2],[x,y+cd,0]]
     svg+=cover(divider,t,0,side)
   }
   if(j)svg+=cover([[t,y-t,0],[t,y-t,h-2],[W-t,y-t,h-2],[W-t,y-t,0]],0,t,front)
 }
 svg+=cover(wall(W-t),t,0,back)+line(wall(W),side)
 svg+=cover(end(0,f,scoop),0,t,front)
 const pad=sw*12
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[-pad,-D*.47-h-pad,W*.87+D*.61+2*pad,D*.47+W*.33+h+2*pad].join(' ')}" role="img" aria-label="${models[p.shape][0]}" stroke="#80512c" stroke-width="${sw}" stroke-linejoin="round">${svg}</svg>`
}
// UI
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model || new URLSearchParams(location.search).get('model')
const initial=Object.hasOwn(models,requested)?requested:'a4'
for(const [id,[title]] of Object.entries(models))fields.shape.add(new Option(title,id,id===initial,id===initial))
let flat=false,file
function defaults(){
 const id=fields.shape.value
 for(const [i,name] of ['width','depth','height','front','cols','rows'].entries())fields[name].value=models[id][i+1]
 for(const [name,hide] of Object.entries({front:id==='siatka',cols:!['kanaly','siatka'].includes(id),rows:id!=='siatka'})){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
 fields.front.previousElementSibling.textContent=models[id][8]?'Próg pod wycięciem (mm)':'Wysokość przodu (mm)'
 $('#guide').textContent=models[id][7]+' '+(id==='siatka'?'Zsuń przegrody nacięciami do siebie. Wklej złożoną kratkę na dno. Szczeliny mają 0,2 mm luzu.':id==='kanaly'?'Wklej pionowe przegrody równolegle do boków, niższym końcem do przodu.':'')
}
function render(){
 const p=Object.fromEntries([...form.querySelectorAll('input,select')].map(e=>[e.name,e.type==='number'?e.valueAsNumber:e.value]))
 const status=$('#status')
 try{
   const bad=form.querySelector('input:invalid')
   if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
   file=build(p)
   const {W,H,parts,paths,Wout,Dout,cw,cd}=file
   $('#scene').innerHTML=flat?`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rozkrój"><g fill="none" stroke="#f00" stroke-width="${max(W,H)/650}">${paths}</g></svg>`:illustration(file)
   const size=(...a)=>a.map(n=>+n.toFixed(2)).join(' × ')+' mm'
   const cells=p.rows*p.cols
   status.innerHTML='<strong>'+models[p.shape][0]+'</strong><span>Na zewnątrz · '+size(Wout,Dout,p.height+p.ply)+'</span>'+(cells>1?'<span>Komory · '+cells+' szt. po '+size(cw,cd)+'</span>':'')+'<span>Rozkrój · '+parts.length+' szt. · '+size(W,H)+'</span>'
 }catch(e){
   file=null
   status.textContent=e.message
   $('#scene').textContent='Popraw parametry projektu'
 }
 status.classList.toggle('error',!file)
 for(const b of form.querySelectorAll('.export'))b.disabled=!file
}
defaults()
function show(value){
  flat=value
  $('#model').setAttribute('aria-pressed',!flat)
  $('#flat').setAttribute('aria-pressed',flat)
  render()
}
function save(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click();window.ffExport?.(a.download.split('.').pop())
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#flat').onclick=()=>show(true)
$('#model').onclick=()=>show(false)
form.oninput=e=>{if(e.target===fields.shape)defaults();render()}
form.onreset=()=>setTimeout(()=>{defaults();show(false)})
form.onsubmit=e=>{
  e.preventDefault()
  render()
  if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),'kuweta-'+file.p.shape+'.svg')
}
$('#png').onclick=()=>{
  render()
  if(!file)return
  const {W,H,svg,p}=file
  const canvas=document.createElement('canvas'),s=2048/Math.max(W,H)
  canvas.width=Math.ceil(W*s)+32
  canvas.height=Math.ceil(H*s)+32
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.translate(16,16)
  ctx.scale(s,s)
  ctx.lineWidth=2.5/s
  ctx.strokeStyle='#ff0000'
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
  for(const path of doc.querySelectorAll('path'))ctx.stroke(new Path2D(path.getAttribute('d')))
  canvas.toBlob(blob=>{if(blob)save(blob,'kuweta-'+p.shape+'-podglad.png')})
}
render()
