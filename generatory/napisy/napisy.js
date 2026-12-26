'use strict'
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model||'topper'
for(const [id,[label]] of Object.entries(variants))fields.shape.add(new Option(label,id,id===requested,id===requested))
let flat=false,file
function defaults(){
 const id=fields.shape.value
 const [,text,font,width]=variants[id]
 fields.text.value=text
 fields.font.value=font
 fields.width.value=width
 fields.spacing.min=id==='litery'?1:-15
 fields.spacing.value=id==='litery'?12:0
 const stake=['topper','podwojny'].includes(id),stand=id==='podstawka'
 for(const [name,visible] of Object.entries({spike:stake,stick:stake,depth:stand,ply:stand,loose:stand,margin:id==='szablon',bridge:id!=='litery'})){
  const field=fields.namedItem(name)
  field.disabled=field.parentElement.hidden=!visible
 }
}
function render(){
 const p=Object.fromEntries([...form.querySelectorAll('input,select')].map(e=>[e.name,e.type==='number'?e.valueAsNumber:e.value]))
 const status=$('#status')
 try{
  const bad=form.querySelector('input:invalid')
  if(bad)throw Error(bad.name==='text'?'Wpisz tekst napisu.':'Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+'.')
  file=design(p)
  const {head,width,height,d,nominal:b,parts}=file
  const paint=flat?'fill="none" stroke="#f00" stroke-width="'+Math.max(width,height)/900+'"':'fill="url(#wood)" fill-rule="evenodd"'
  $('#scene').innerHTML=head+'<defs><linearGradient id="wood" x2="0.3" y2="1"><stop stop-color="#f4c989"/><stop offset="1" stop-color="#c58647"/></linearGradient></defs><path '+paint+' d="'+d+'"/></svg>'
  const mm=n=>n.toLocaleString('pl-PL',{maximumFractionDigits:2})
  status.innerHTML='<strong>Rozkrój bez marginesów · '+mm((b.right-b.left)/1000)+' × '+mm((b.bottom-b.top)/1000)+' mm</strong><span>Liczba części · '+parts+' ⸱ Kerf · '+mm(p.kerf)+' mm</span>'
 }catch(e){
  file=null
  status.textContent=e.message
  $('#scene').textContent='Popraw parametry projektu'
 }
 status.classList.toggle('error',!file)
 for(const button of form.querySelectorAll('.export'))button.disabled=!file
}
function view(value){
 flat=value
 $('#model').setAttribute('aria-pressed',!flat)
 $('#flat').setAttribute('aria-pressed',flat)
 render()
}
function save(blob,extension){
 const a=document.createElement('a')
 a.download=fields.shape.value+'-'+fields.width.value+'mm.'+extension
 a.href=URL.createObjectURL(blob)
 a.click();window.ffExport?.(a.download.split('.').pop())
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#flat').onclick=()=>view(true)
$('#model').onclick=()=>view(false)
form.oninput=render
form.onreset=()=>setTimeout(()=>{defaults();view(false)})
form.onsubmit=e=>{
 e.preventDefault()
 render()
 if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),'svg')
}
$('#png').onclick=()=>{
 if(!file)return
 const {width,height,d}=file
 const canvas=document.createElement('canvas'),s=2048/Math.max(width,height)
 canvas.width=Math.ceil(width*s)
 canvas.height=Math.ceil(height*s)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.scale(s,s)
 ctx.fillStyle='#ab682d'
 ctx.fill(new Path2D(d),'evenodd')
 canvas.toBlob(blob=>{if(blob)save(blob,'png')})
}
defaults()
render()
