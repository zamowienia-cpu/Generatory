'use strict'
const {min,max}=Math
const $=s=>document.querySelector(s)
const form=$('form'),f=form.elements
const bytes=text=>Array.from(new TextEncoder().encode(text))
qrcode.stringToBytes=bytes
const n=x=>+x.toFixed(5)
const fail=message=>{throw Error(message)}
let logo=null,pending='',revision=0,file=null

function payload(kind){
 if(kind==='wifi'){
   const escape=value=>value.replace(/[\\;,:"]/g,'\\$&')
   if(bytes(f.ssid.value).length>32)fail('Nazwa sieci może mieć do 32 bajtów UTF-8.')
   const secured=f.security.value==='WPA'
   if(secured&&(bytes(f.password.value).length<8||bytes(f.password.value).length>63))fail('Hasło WPA musi mieć od 8 do 63 bajtów.')
   return 'WIFI:T:'+f.security.value+';S:'+escape(f.ssid.value)+';'+
     (secured?'P:'+escape(f.password.value)+';':'')+(f.hiddenNetwork.checked?'H:true;':'')+';'
 }
 if(kind==='telefon'||kind==='kontakt'){
   const phone=f.phone.value.replace(/[\s()-]/g,'')
   if(!/^\+[1-9]\d{5,14}$/.test(phone))fail('Wpisz numer z prefiksem kraju, np. +48 i 9 cyfr.')
   if(kind==='telefon')return 'tel:'+phone
   const escape=value=>value.trim().replace(/[\\;,]/g,'\\$&')
   const first=escape(f.first.value),last=escape(f.last.value)
   if(!first||!last)fail('Wpisz imię i nazwisko.')
   const lines=['BEGIN:VCARD','VERSION:3.0','N:'+last+';'+first+';;;','FN:'+first+' '+last]
   if(f.company.value.trim())lines.push('ORG:'+escape(f.company.value))
   lines.push('TEL;TYPE=CELL:'+phone)
   if(f.mail.value)lines.push('EMAIL:'+f.mail.value)
   return [...lines,'END:VCARD',''].join('\r\n')
 }
 const value=f.url.value.trim()
 if(!/^https?:\/\//i.test(value)||!URL.canParse(value))fail('Podaj pełny adres z https:// lub http://.')
 const url=new URL(value)
 if(url.username||url.password)fail('Usuń dane logowania z adresu.')
 return url.href
}

// Merge neighbouring black modules on each row. SVG contains only filled paths.
function runs(w,h,dark,x,y,unit){
 let d=''
 for(let row=0;row<h;row++){
   let col=0
   while(col<w){
     if(!dark(row,col)){col++;continue}
     const start=col++
     while(col<w&&dark(row,col))col++
     const a=n(x+start*unit),b=n(x+col*unit)
     d+='M'+a+' '+n(y+row*unit)+'H'+b+'V'+n(y+(row+1)*unit)+'H'+a+'Z'
   }
 }
 return d
}
function lettering(text,...box){
 return inscription(text,'Sans',box).map(ring=>'M'+ring.map(point=>point.map(n).join(',')).join('L')+'Z').join('')
}
function brand(size){
 if(pending)fail(pending)
 if(!logo)return lettering('FF',size*.46,size*.4,size*.6,size*.42)
 const {width:w,height:h,data}=logo,unit=size*.56/max(w,h)
 const result=runs(w,h,(row,col)=>{
   const i=(row*w+col)*4
   return .299*data[i]+.587*data[i+1]+.114*data[i+2]<f.threshold.valueAsNumber
 },size*.46-w*unit/2,size*.4-h*unit/2,unit)
 if(!result)fail('Logo jest zbyt jasne. Zwiększ próg czerni lub wybierz ciemniejszy znak.')
 return result
}
function build(kind){
 const text=payload(kind),qr=qrcode(0,f.ecc.value)
 if(bytes(text).length>1000)fail('Skróć treść kodu do 1000 bajtów.')
 qr.addData(text,'Byte')
 qr.make()
 const count=qr.getModuleCount(),size=f.sizeMm.valueAsNumber,unit=size/(count+8)
 const branded=kind==='logo',plate=branded||kind==='tabliczka',cut=plate&&f.cut.checked
 const w=branded?size*1.9:size,h=kind==='tabliczka'?size*1.22:size
 const k=cut?f.kerf.valueAsNumber:0,pad=cut?(k+Number(f.stroke.value))/2:0
 const code=runs(count,count,qr.isDark,w-size+4*unit,4*unit,unit)
 const caption=plate?lettering(f.caption.value,branded?size*.46:w/2,branded?size*.81:size*1.07,size*.8,size*.115):''
 const extra=caption+(branded?brand(size):'')
 const border=cut?'<rect x="'+n(-k/2)+'" y="'+n(-k/2)+'" width="'+n(w+k)+'" height="'+n(h+k)+'" rx="'+n(size*.06+k/2)+'" fill="none" stroke="#ff0000" stroke-width="'+f.stroke.value+'"/>':''
 const W=n(w+2*pad),H=n(h+2*pad)
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="${-pad} ${-pad} ${W} ${H}" role="img" aria-label="Kod QR">
<desc>Wygenerowano dzięki www.fajnafabryka.pl</desc>
<path fill="#000000" shape-rendering="crispEdges" d="${code}"/>
${extra?'<path fill="#000000" d="'+extra+'"/>':''}${border}</svg>`
 return {svg,W,H,w,h,count,unit,kind,cut}
}
function toggle(group,on){
 group.hidden=!on
 for(const field of group.querySelectorAll('input,select'))field.disabled=!on
}
function render(){
 const kind=f.shape.value
 for(const group of form.querySelectorAll('[data-for]'))toggle(group,group.dataset.for.split(' ').includes(kind))
 toggle(f.password.parentElement,kind==='wifi'&&f.security.value==='WPA')
 toggle($('#cutOptions'),!f.cut.disabled&&f.cut.checked)
 const status=$('#status'),scene=$('#scene')
 try{
   const invalid=form.querySelector(':invalid')
   if(invalid)fail('Sprawdź pole „'+invalid.parentElement.firstChild.textContent.trim()+'”. '+invalid.validationMessage)
   file=build(kind)
   const {w,h,unit,count,cut}=file
   scene.innerHTML=file.svg
   status.textContent=n(w)+' × '+n(h)+' mm · '+count+' × '+count+' pól · moduł '+unit.toFixed(2)+' mm'
   const hint=document.createElement('span')
   hint.textContent=unit<.4?'Drobne pola. Powiększ kod lub skróć treść.':cut?'Czarny · grawer / czerwony · cięcie':'Czarny · grawer'
   status.append(hint)
 }catch(error){
   file=null
   scene.textContent='Popraw parametry kodu'
   status.textContent=error.message||'Skróć treść kodu.'
 }
 status.classList.toggle('error',!file)
 for(const button of form.querySelectorAll('.export'))button.disabled=!file
}
async function loadLogo(){
 const id=++revision,source=f.picture.files[0]
 logo=null
 pending=''
 if(!source)return render()
 pending='Przygotowuję logo…'
 render()
 try{
   if(!['image/png','image/jpeg'].includes(source.type)||source.size>5000000)fail('Wybierz PNG lub JPG do 5 MB.')
   const img=await createImageBitmap(source)
   try{
     if(revision!==id)return
     const canvas=document.createElement('canvas'),scale=192/max(img.width,img.height)
     canvas.width=max(1,Math.round(img.width*scale))
     canvas.height=max(1,Math.round(img.height*scale))
     const ctx=canvas.getContext('2d')
     ctx.fillStyle='white'
     ctx.fillRect(0,0,canvas.width,canvas.height)
     ctx.drawImage(img,0,0,canvas.width,canvas.height)
     logo=ctx.getImageData(0,0,canvas.width,canvas.height)
     pending=''
   }finally{img.close()}
 }catch(e){if(id===revision)pending='Wybierz poprawny obraz PNG lub JPG do 5 MB.'}
 render()
}
function save(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=name
 link.click();window.ffExport?.(link.download.split('.').pop())
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function exportQR(png){
 render()
 if(!file)return
 const {svg,W,H,kind}=file,name='qr-'+kind
 const blob=new Blob([svg],{type:'image/svg+xml'})
 if(!png)return save(blob,name+'.svg')
 const img=new Image()
 img.onload=()=>{
   URL.revokeObjectURL(img.src)
   const canvas=document.createElement('canvas'),scale=2400/max(W,H)
   canvas.width=Math.round(W*scale)
   canvas.height=Math.round(H*scale)
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white'
   ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   canvas.toBlob(data=>save(data,name+'.png'))
 }
 img.src=URL.createObjectURL(blob)
}
const selected=document.documentElement.dataset.model
if(selected)f.shape.querySelector('option[value="'+selected+'"]').defaultSelected=true
form.oninput=event=>event.target===f.picture?loadLogo():render()
form.onsubmit=event=>event.preventDefault()
form.onreset=()=>{revision++;logo=null;pending='';setTimeout(render)}
$('.primary').onclick=()=>exportQR(false)
$('#png').onclick=()=>exportQR(true)
render()
