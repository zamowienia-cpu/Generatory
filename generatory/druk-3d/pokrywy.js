'use strict'
const $=s=>document.querySelector(s)
const form=$('form'),canvas=$('canvas'),kind=document.documentElement.dataset.model
const pots=typeof planter==='function'
const personalized=typeof textSolid==='function'
const mechanical=typeof technicalPart==='function'
const single=mechanical||personalized||typeof storage==='function'
const startAngle=personalized?Math.PI+.19:.58,startElevation=personalized?1.06:.54
let model,angle=startAngle,elevation=startElevation,closed=false,frame=0
for(const group of form.querySelectorAll('[data-kinds]')){
 group.hidden=!group.dataset.kinds.split(' ').includes(kind)
 for(const input of group.querySelectorAll('input'))input.disabled=group.hidden
}
// Project the actual STL triangles with a depth buffer, without a GPU dependency.
function draw(){
 frame=0
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 ctx.clearRect(0,0,W,H)
 if(!model)return
 const pixels=ctx.createImageData(W,H),depth=new Float32Array(W*H).fill(-Infinity)
 const c=Math.cos(angle),s=Math.sin(angle),u=Math.cos(elevation),v=Math.sin(elevation)
 const {body,lid,h,lidW,lidD,wall}=model
 const project=([x,y,z])=>[-c*x+s*y,v*(s*x+c*y)-u*z,u*(s*x+c*y)+v*z]
 // Camera looks along the positive depth axis, with screen y pointing down.
 const meshes=(personalized?model.preview:single?[body]:[body,lid]).map((faces,i)=>{
   const points=new Map()
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
   for(const face of faces)for(const p of face)if(!points.has(p)){
     let position=p
     if(closed&&pots&&!i)position=[p[0],p[1],p[2]+model.seat]
     if(closed&&!single&&!pots&&i)position=[p[0],-p[1],h+wall-p[2]]
     const q=project(position)
     left=Math.min(left,q[0]);right=Math.max(right,q[0])
     top=Math.min(top,q[1]);bottom=Math.max(bottom,q[1])
     points.set(p,q)
   }
   return {faces,points,left,top,right,bottom}
 })
 if(!single&&!closed){
   const shift=meshes[0].right-meshes[1].left+Math.max(lidW,lidD)*.09
   for(const q of meshes[1].points.values())q[0]+=shift
   meshes[1].left+=shift;meshes[1].right+=shift
 }
 const left=Math.min(...meshes.map(m=>m.left)),right=Math.max(...meshes.map(m=>m.right))
 const top=Math.min(...meshes.map(m=>m.top)),bottom=Math.max(...meshes.map(m=>m.bottom))
 const scale=.9*Math.min(W/(right-left),H/(bottom-top))
 meshes.forEach(({points,faces},index)=>{
   const color=mechanical?[102,172,198]:personalized?(index?[255,192,103]:[42,139,145]):pots?(index?[91,160,156]:[246,154,107]):(index||model.mounted?[89,181,173]:[255,191,99])
   for(const p of points.values()){
     p[0]=(p[0]-(right+left)/2)*scale+W/2
     p[1]=(p[1]-(top+bottom)/2)*scale+H/2
     p[2]*=scale
   }
   for(const face of faces){
     const a=points.get(face[0]),b=points.get(face[1]),d=points.get(face[2])
     const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-a[0],ey=d[1]-a[1],det=dx*ey-dy*ex
     if(det>=-1e-8)continue
     const [nx,ny,nz]=normal([a,d,b])
     const light=.62+.46*(-.45*nx-.65*ny+.55*nz)
     const x1=Math.ceil(Math.min(a[0],b[0],d[0])),x2=Math.max(a[0],b[0],d[0])
     const y1=Math.ceil(Math.min(a[1],b[1],d[1])),y2=Math.max(a[1],b[1],d[1])
     for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
       const i=((x-a[0])*ey-(y-a[1])*ex)/det,j=((y-a[1])*dx-(x-a[0])*dy)/det
       if(i< -1e-8||j< -1e-8||i+j>1.00000001)continue
       const z=a[2]+i*(b[2]-a[2])+j*(d[2]-a[2]),at=y*W+x
       if(z<=depth[at])continue
       depth[at]=z
       for(let channel=0;channel<3;channel++)pixels.data[4*at+channel]=color[channel]*light
       pixels.data[4*at+3]=255
     }
   }
 })
 ctx.putImageData(pixels,0,0)
}
function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
function render(){
 const status=$('#status')
 try{
   const invalid=form.querySelector('input:invalid')
   if(invalid)throw Error('Sprawdź zakres pola „'+invalid.parentElement.firstChild.textContent.trim()+'” od '+invalid.min+' do '+invalid.max+'.')
   const p={kind}
   for(const el of form.querySelectorAll('input:enabled'))p[el.name]=el.valueAsNumber
   if(personalized){
     p.text=form.elements.caption.value
     p.font=form.elements.font.value
     p.mode=form.elements.mode?.value
   }
   model=mechanical?technicalPart(p):personalized?textSolid(p):pots?planter(p):single?storage(p):{...shells(p),wall:p.wall}
   const size=(...a)=>a.map(n=>+n.toFixed(2)).join(' × ')+' mm'
   const {w,d,h,lidW,lidD,lidH}=model
   if(personalized){
     const label=model.carved?'Wklęsły napis · drugi kolor wypełnia zagłębienie':'Drugi kolor od wysokości '+ +model.join.toFixed(2)+' mm'
     status.innerHTML='<strong>'+size(w,d,h)+'</strong><span>'+label+'</span>'
     $('#upper').textContent=model.carved?'Wypełnienie STL':model.bare?'Wierzch STL':'Napis STL'
   }else if(pots){
     const mm=n=>+n.toFixed(2)+' mm'
     status.innerHTML='<strong>Wysokość zestawu · '+mm(model.total)+'</strong><span>Otwór u góry · Ø '+mm(model.opening)+'</span><span>Podstawka · Ø '+mm(lidW)+' · wysokość '+mm(lidH)+'</span><span>'+(p.drain?'Odpływ · Ø '+mm(p.drain):'Dno bez odpływu')+'</span>'
   }else if(single){
     status.innerHTML='<strong>Wymiary · '+size(w,d,h)+'</strong><span>'+model.info+'</span>'
   }else{
     const inner=kind==='nasuwana'?size(w-2*p.wall,d-2*p.wall,h-p.wall):'Ø '+size(p.diameter-2*p.wall,h-p.wall)
     status.innerHTML='<strong>Wnętrze · '+inner+'</strong><span>Korpus · '+size(w,d,h)+'</span><span>Pokrywka · '+size(lidW,lidD,lidH)+'</span><span>Po zamknięciu · '+size(lidW,lidD,h+p.wall)+'</span>'
   }
 }catch(e){model=null;status.textContent=e.message}
 status.classList.toggle('error',!model)
 for(const b of document.querySelectorAll('.export'))b.disabled=!model
 redraw()
}
for(const button of document.querySelectorAll('[data-part]'))button.onclick=()=>{
 const key=button.dataset.part
 if(!model)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([binarySTL(model[key])],{type:'model/stl'}))
 a.download=single?kind+'.stl':kind+'-'+(key==='lid'?'pokrywka':'korpus')+'.stl'
 if(personalized)a.download=kind+'-'+({body:'model',lower:'baza',upper:'tekst'})[key]+'.stl'
 if(pots)a.download='doniczka-'+kind+(key==='lid'?'-podstawka':'')+'.stl'
 a.click();window.ffExport?.(a.download.split('.').pop())
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function view(value){
 closed=value
 if(single){
   angle=value?(personalized?Math.PI:0):startAngle
   elevation=value?(form.elements.mount?0:Math.PI/2):startElevation
 }
 $('#open').setAttribute('aria-pressed',!closed)
 $('#closed').setAttribute('aria-pressed',closed)
 redraw()
}
$('#open').onclick=()=>view(false)
$('#closed').onclick=()=>view(true)
function freeView(){
 if(single)for(const button of document.querySelectorAll('.views button'))button.setAttribute('aria-pressed',false)
}
let last
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{
 if(!canvas.hasPointerCapture(e.pointerId))return
 freeView()
 angle-=(e.clientX-last[0])*.012
 elevation=Math.min(1.55,Math.max(-1.55,elevation+(e.clientY-last[1])*.012))
 last=[e.clientX,e.clientY]
 redraw()
}
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 freeView()
 angle-=(e.key==='ArrowRight')*.15-(e.key==='ArrowLeft')*.15
 elevation=Math.min(1.55,Math.max(-1.55,elevation+(e.key==='ArrowUp')*.15-(e.key==='ArrowDown')*.15))
 redraw()
}
form.oninput=render
form.onsubmit=e=>e.preventDefault()
form.onreset=()=>setTimeout(()=>{angle=startAngle;elevation=startElevation;view(false);render()})
render()
