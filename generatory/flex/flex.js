'use strict'
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model || new URLSearchParams(location.search).get('model')
const initial=[...fields.shape.options].find(o=>o.value===requested)||fields.shape.options[0]
initial.defaultSelected=true
let flat=false,file
function defaults(){
 const [,w,d,h,r]=models[fields.shape.value]
 fields.width.value=w;fields.depth.value=d;fields.height.value=h;fields.radius.value=r
}
function render(){
 const s=fields.shape.value
 const is=(...a)=>a.includes(s)
 const hidden={
  height:is('probka'),depth:s==='serce',
  radius:is('duo','kapsula','piornik','luk','serce','okladka'),
  tooth:!is('flex','duo','kapsula','piornik','luk','zawias','u')
 }
 for(const [name,hide] of Object.entries(hidden)){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
 fields.height.previousElementSibling.textContent=(s==='okladka'?'Grubość bloku':'Wysokość')+' (mm)'
 fields.width.previousElementSibling.textContent=(s==='probka'?'Długość ramienia':s==='okladka'?'Szerokość okładki':is('chlebak','roleta')?'Długość boku':'Szerokość')+' (mm)'
 fields.depth.previousElementSibling.textContent=(is('chlebak','roleta','probka')?'Szerokość':s==='okladka'?'Wysokość':'Głębokość')+' (mm)'
 $('#sample').hidden=s==='probka'
 const p=Object.fromEntries([...form.querySelectorAll('input,select')].map(e=>[e.name,e.type==='number'?e.valueAsNumber:e.value]))
 $('#name').textContent=models[s][0]+' · montaż'
 const status=$('#status')
 try{
   const bad=form.querySelector('input:invalid')
   if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
   file=build(p)
   const {W,H,parts,paths,note,R}=file
   $('#scene').innerHTML=flat?`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rozkrój"><g fill="none" stroke="#f00" stroke-width="${max(W,H)/1300}">${paths}</g></svg>`:illustration(file)
   status.innerHTML='<strong>'+models[s][0]+' · '+parts.length+' szt.</strong><span>Rozkrój '+round(+W.toFixed(1))+' × '+round(+H.toFixed(1))+' mm</span><span>'+(s==='serce'?'Zmienny promień gięcia':'Promień '+R+' mm')+' · '+parts.reduce((n,a)=>n+a.lines.length,0)+' nacięć</span>'+note.join(' ')
   $('#list').innerHTML=parts.map(a=>'<li>'+a.name+' · '+(+a.w.toFixed(2))+' × '+(+a.h.toFixed(2))+' mm</li>').join('')
   $('#guide').textContent=file.guide
 }catch(e){
   file=null
   status.textContent=e.message
   $('#scene').textContent='Popraw parametry projektu'
   $('#guide').textContent=$('#list').textContent=''
 }
 status.classList.toggle('error',!file)
 for(const b of form.querySelectorAll('.export'))b.disabled=!file
}
$('#sample').onclick=()=>{
 if(!file)return
 const p={...file.p,shape:'probka',width:45,depth:80,radius:file.p.shape==='serce'?max(3*file.p.ply,20):file.R}
 const sample=build(p)
 save(new Blob([sample.svg],{type:'image/svg+xml'}),'probka-flex-R'+p.radius+'.svg')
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
  if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),'flex-'+file.p.shape+'.svg')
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
  canvas.toBlob(blob=>{if(blob)save(blob,'flex-'+p.shape+'-podglad.png')})
}
render()
