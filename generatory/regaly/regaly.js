'use strict'
// Width, usable depth, clear height per cell, columns and rows.
const models={
 polki:['Regał półkowy',240,140,75,1,3],
 kostki:['Regał modułowy',88,90,88,3,2],
 papier:['Półki na papier A4',224,310,38,1,4],
 farby:['Regał na farby',210,72,86,1,3],
 teczki:['Sorter na teczki',52,275,310,4,1],
 narzedzia:['Stacja na narzędzia',190,90,76,1,2],
 komoda:['Komódka z szufladami',155,135,52,1,3],
 otwory:['Szufladki z otworem',88,115,60,3,2],
 srubki:['Kasetki na śrubki',73,96,44,4,3],
 podzial:['Szuflady z przegródkami',180,132,48,1,3],
 mieszany:['Regał z otwartą półką',115,130,68,2,3],
 tacki:['Wysuwane tacki A5',164,230,38,1,3]
}
const drawers=['komoda','otwory','srubki','podzial','mieszany','tacki']
function build(p){
 const {width:w,depth:d,height:h,rows,cols,ply:t,kerf:k,shape:s,clearance:c}=p
 const hasDrawers=drawers.includes(s)
 const Wout=cols*(w+t)+t,Hout=rows*(h+t)+5*t
 const dw=w-2*c,dd=d-c,dh=h-c-t
 const fail=msg=>{throw Error(msg)}
 if(k>=t/2)fail('Kerf musi być mniejszy od połowy grubości płyty.')
 if(min(d,w)<6*t||h<4*t)fail('Powiększ komorę lub zmniejsz grubość sklejki.')
 if(s==='teczki'&&cols<2)fail('Sorter wymaga co najmniej dwóch kolumn.')
 if(s==='papier'&&(w<210||d<297))fail('Na A4 potrzeba przynajmniej 210 × 297 mm.')
 if(s==='tacki'&&(dw-2*t<148||dd-2*t<210))fail('Zostaw wewnątrz tacki co najmniej 148 × 210 mm.')
 if(s==='mieszany'&&rows<2)fail('Wybierz przynajmniej dwa poziomy.')
 if(hasDrawers&&(min(dw,dd)<6*t||dh<3*t))fail('Za mało miejsca na szufladę. Powiększ komorę.')
 if(s==='otwory'&&min(dw,dh)<22+4*t)fail('Otwór Ø22 mm wymaga większego frontu.')
 if(s==='podzial'&&(dw-(p.bins+1)*t)/p.bins<12)fail('Zmniejsz liczbę przegród lub poszerz szufladę.')
 if(s==='narzedzia'&&min(w,d)<p.diameter+4*t)fail('Zmniejsz średnicę otworów lub powiększ komorę.')
 const parts=[]
 const add=(name,body,holes=[],group='korpus')=>parts.push({name,group,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
 // The same intervals locate both shelf tenons and side-wall mortises.
 const tabs=Array.from({length:max(2,ceil(d/85))},(_,i)=>i)
 const pitch=d/tabs.length
 const intervals=tabs.map(i=>[(i+.28)*pitch,(i+.72)*pitch])
 const slots=[]
 for(let i=0;i<=rows;i++){
   for(const [a,b] of intervals)slots.push(rect(b-a,t,a,2*t+i*(h+t)))
 }
 for(let i=0;i<2;i++)add('Bok',rect(d,Hout),slots)
 add('Plecy',rect(Wout,Hout))
 const edge=[[Wout-t,0]]
 for(const [a,b] of intervals)edge.push([Wout-t,a],[Wout,a],[Wout,b],[Wout-t,b])
 edge.push([Wout-t,d])
 const shelf=edge.concat(edge.map(([x,y])=>[Wout-x,y]).reverse())
 const tools=[]
 if(s==='narzedzia'){
   const n=max(1,floor((w-2*t)/(p.diameter+2*t)))
   for(let j=0;j<cols;j++)for(let i=0;i<n;i++){
     tools.push([t+j*(w+t)+(i+.5)*w/n,d/2,p.diameter/2])
   }
 }
 for(let i=0;i<=rows;i++){
   const holes=i===0?tools.map(([x,y,r])=>arc(x,y,r,0,2*PI)):[]
   add(i===0?'Góra':i===rows?'Podstawa':'Półka',shelf,holes)
 }
 const pockets=[]
 let drawerCount=0
 const lip=min(h*.28,24)
 const scoop=s==='tacki'?min(dw*.34,46):min(dw*.28,22)
 const drop=min(dh*.45,17)
 for(let row=0;row<rows;row++){
   const open=s==='mieszany'&&row===0
   if(!open)for(let j=1;j<cols;j++){
     const divider=s==='teczki'?[[0,h*.6],[d*.55,0],[d,0],[d,h],[0,h]]:rect(d,h)
     add('Przegroda pionowa',divider)
   }
   for(let col=0;col<(open?1:cols);col++){
     const drawer=hasDrawers&&!open
     const width=open?Wout-2*t:w
     pockets.push({x:t+col*(w+t),y:3*t+row*(h+t),width,drawer})
     if(s==='farby')add('Listwa zabezpieczająca',rect(w,lip))
     if(!drawer)continue
     drawerCount++
     const piece=(name,body,holes=[])=>add(name,body,holes,'szuflady')
     piece('Dno szuflady',rect(dw,dd))
     for(let i=0;i<2;i++)piece('Bok szuflady',rect(dd-2*t,dh))
     piece('Tył szuflady',rect(dw,dh))
     if(s==='otwory')piece('Front z otworem',rect(dw,dh),[arc(dw/2,dh/2,11,0,2*PI)])
     else if(s==='srubki'){
       piece('Niski front',rect(dw,dh*.6))
     }else{
       const top=Array.from({length:33},(_,i)=>[dw/2+scoop*(i/16-1),drop*(1-cos(i*PI/16))/2])
       piece('Front z wycięciem',[[0,0],...top,[dw,0],[dw,dh],[0,dh]])
     }
     if(s==='podzial')for(let j=1;j<p.bins;j++)piece('Wkład do szuflady',rect(dd-2*t,dh-drop))
   }
 }
 const subset=p.scope==='jedna'?parts.filter(q=>q.group==='szuflady').slice(0,5+(s==='podzial'?p.bins-1:0)):
   p.scope==='korpus'?parts.filter(q=>q.group==='korpus'):parts
 return layout(subset,p,{Wout,Hout,dw,dd,dh,tools,pockets,drawerCount,lip,scoop,drop})
}
function illustration({p,Wout:W,Hout:H,dw,dh,tools,pockets,lip,scoop,drop}){
 const {depth:d,ply:t,shape:s,height:h,clearance:c}=p
 const dark='#704020',wood='#f1c182',light='#ffe0aa',side='#c5874e'
 const dx=d*.55,dy=d*.33,sw=max(W,H,d)/420
 let svg=''
 function poly(points,fill){
   svg+='<polygon points="'+points.map(q=>q.map(round)).join(' ')+'" fill="'+fill+'"/>'
 }
 poly([[0,dy],[dx,0],[W+dx,0],[W,dy]],light)
 poly([[W,dy],[W+dx,0],[W+dx,H],[W,H+dy]],side)
 for(const [x,y,r] of tools)svg+='<ellipse cx="'+(x+.55*y)+'" cy="'+(dy-y*.33)+'" rx="'+r+'" ry="'+r*.38+'" fill="'+dark+'"/>'
 svg+='<g transform="translate(0 '+dy+')">'
 poly(rect(W,H),wood)
 for(const {x,y,width:w,drawer} of pockets){
   const z=min(dx,w*.42,h*.7),v=z*.6
   poly(rect(w,h,x,y),'#87512d')
   poly([[x,y],[x+z,y],[x+z,y+h-v],[x,y+h]],side)
   poly([[x,y+h],[x+z,y+h-v],[x+w,y+h-v],[x+w,y+h]],'#dea467')
   if(s==='farby')poly(rect(w,lip,x,y+h-lip),light)
   if(drawer){
     const u=x+c,b=y+c
     if(s==='otwory'){
       poly(rect(dw,dh+t,u,b),light)
       svg+='<circle cx="'+(u+dw/2)+'" cy="'+(b+dh/2)+'" r="11" fill="'+dark+'"/>'
     }else if(s==='srubki'){
       poly(rect(dw,dh*.6+t,u,b+dh*.4),light)
     }else{
       const top=Array.from({length:33},(_,i)=>[u+dw/2+scoop*(i/16-1),b+drop*(1-cos(i*PI/16))/2])
       poly([[u,b],...top,[u+dw,b],[u+dw,b+dh+t],[u,b+dh+t]],light)
     }
     poly(rect(dw,t,u,b+dh),wood)
   }
 }
 const pad=sw*5
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[-pad,-pad,W+dx+2*pad,H+dy+2*pad].join(' ')}" role="img" aria-label="${models[s][0]}" stroke="${dark}" stroke-width="${sw}" stroke-linejoin="round">${svg}</g></svg>`
}
// UI
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model
for(const [id,[title]] of Object.entries(models))fields.shape.add(new Option(title,id,id===requested,id===requested))
let flat=false,file
function defaults(){
 const id=fields.shape.value,has=drawers.includes(id)
 for(const [i,name] of ['width','depth','height','cols','rows'].entries())fields[name].value=models[id][i+1]
 fields.scope.value='calosc'
 for(const [name,hide] of Object.entries({clearance:!has,scope:!has,bins:id!=='podzial',diameter:id!=='narzedzia',rows:id==='teczki'})){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
}
function render(){
 const p=Object.fromEntries([...form.querySelectorAll('input,select')].map(e=>[e.name,e.type==='number'?e.valueAsNumber:e.value]))
 const status=$('#status')
 try{
   const bad=form.querySelector('input:invalid')
   if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
   file=build(p)
   const {W,H,parts,paths,Wout,Hout,dw,dd,dh,drawerCount}=file
   $('#scene').innerHTML=flat?`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rozkrój"><g fill="none" stroke="#f00" stroke-width="${max(W,H)/1150}">${paths}</g></svg>`:illustration(file)
   const size=(...a)=>a.map(n=>+n.toFixed(2)).join(' × ')+' mm'
   const drawer=drawerCount?'<span>Szuflady · '+drawerCount+' szt. po '+size(dw,dd,dh+p.ply)+'</span>':''
   status.innerHTML='<strong>Korpus · '+size(Wout,p.depth+p.ply,Hout)+'</strong>'+drawer+'<span>Rozkrój · '+parts.length+' szt. · '+size(W,H)+'</span>'
   const list=new Map()
   for(const a of parts){
     const name=a.name+' · '+size(a.w-p.kerf,a.h-p.kerf)
     list.set(name,(list.get(name)||0)+1)
   }
   $('#list').innerHTML=[...list].map(([name,n])=>'<li>'+n+' × '+name+'</li>').join('')
 }catch(e){
   file=null
   status.textContent=e.message
   $('#scene').textContent='Popraw parametry projektu'
   $('#list').textContent=''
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
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#flat').onclick=()=>show(true)
$('#model').onclick=()=>show(false)
form.oninput=e=>{if(e.target===fields.shape)defaults();render()}
form.onreset=()=>setTimeout(()=>{defaults();show(false)})
form.onsubmit=e=>{
  e.preventDefault()
  render()
  if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),'regal-'+file.p.shape+'-'+file.p.scope+'.svg')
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
  canvas.toBlob(blob=>{if(blob)save(blob,'regal-'+p.shape+'-'+p.scope+'-podglad.png')})
}
render()
