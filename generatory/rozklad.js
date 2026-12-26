'use strict'
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model
for(const [id,[title]] of Object.entries(models))fields.shape.add(new Option(title,id,id===requested,id===requested))
let flat=false,file
function render(){
 const p=Object.fromEntries([...form.querySelectorAll('input,select,textarea')].map(e=>[e.name,e.type==='number'?e.valueAsNumber:e.value]))
 const status=$('#status')
 try{
   const bad=form.querySelector('input:invalid')
   if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
   file=build(p)
   const {W,H,parts,paths}=file
   $('#scene').innerHTML=flat?`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rozkrój"><g fill="none" stroke="#f00" stroke-width="${max(W,H)/1150}">${paths}</g></svg>`:illustration(file)
   const size=(...a)=>a.map(n=>+n.toFixed(2)).join(' × ')+' mm'
   status.innerHTML=describe(file,size)+'<span>Rozkrój · '+parts.length+' szt. · '+size(W,H)+'</span>'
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
  if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),filename(file.p)+'.svg')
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
  for(const path of doc.querySelectorAll('path')){
    const shape=new Path2D(path.getAttribute('d'))
    if(path.getAttribute('stroke')==='none'){
      ctx.fillStyle=path.getAttribute('fill')
      ctx.fill(shape)
    }else {ctx.strokeStyle=path.getAttribute("stroke")||"#ff0000";ctx.stroke(shape)}
  }
  canvas.toBlob(blob=>{if(blob)save(blob,filename(p)+'-podglad.png')})
}
render()
