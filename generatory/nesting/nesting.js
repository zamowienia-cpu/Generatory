'use strict'
const $=id=>document.getElementById(id)
const form=document.querySelector('form'),fields=form.elements
const fmt=n=>n.toLocaleString('pl-PL',{maximumFractionDigits:2})
const jobs=[]
let plan=null,busy=false
const fileName=i=>'arkusz-'+String(i+1).padStart(2,'0')+'.svg'
const sheetSVG=i=>drawSheet(plan.sheets[i],plan.settings,false)
const active=()=>Number($('sheet').value)
const usage=(area,count=1)=>fmt(100*area/(plan.settings.width*plan.settings.height*count))+'%'
function displaySheet(){
 const i=active(),sheet=plan.sheets[i]
 $('prev').disabled=i===0
 $('next').disabled=i===plan.sheets.length-1
 $('scene').innerHTML=drawSheet(sheet,plan.settings,true)
 $('info').textContent=sheet.placed.length+' el. · '+usage(sheet.area)+' arkusza · Obszar ułożenia '+fmt(sheet.usedW/1000)+' × '+fmt(sheet.usedH/1000)+' mm'
}
function calculate(){
 plan=null
 $('result').hidden=true
 $('empty').hidden=false
 $('empty').textContent=busy?'Wczytywanie plików…':'Dodaj SVG lub wybierz przykładowy zestaw.'
 $('demo').textContent=jobs.some(j=>j.example)?'Przykład · dodanie własnego pliku zastąpi przykład.':''
 $('clear').hidden=busy||!jobs.length
 $('upload').disabled=busy
 $('example').hidden=busy||jobs.length>0
 if(busy||!jobs.length)return
 try{
  const bad=document.querySelector('input:invalid')
  if(bad)fail('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+'.')
  const settings={width:+fields.width.value,height:+fields.height.value,margin:+fields.margin.value,gap:+fields.gap.value,rotate:fields.rotate.checked,stroke:fields.stroke.value}
  const items=[]
  let bytes=0
  jobs.forEach((job,index)=>{
   if(job.error)fail('Usuń lub popraw plik „'+job.name+'” przed eksportem.')
   const pieces=job.whole?[job.data.whole]:job.data.parts
   bytes+=job.data.size*job.qty
   if(bytes>24000000||items.length+pieces.length*job.qty>400)fail('Podziel zamówienie na mniejsze partie. Limit to 400 elementów i 24 MB danych ścieżek.')
   for(let copy=0;copy<job.qty;copy++)pieces.forEach((part,id)=>items.push({...part,index,id:id+1,copy:copy+1}))
  })
  plan={settings,sheets:pack(items,settings)}
  $('sheet').replaceChildren(...plan.sheets.map((s,i)=>new Option('Arkusz '+(i+1)+' z '+plan.sheets.length,i)))
  $('count').textContent=plan.sheets.length
  $('pieces').textContent=items.length
  $('usage').textContent=usage(plan.sheets.reduce((sum,s)=>sum+s.area,0),plan.sheets.length)
  $('empty').hidden=true
  $('result').hidden=false
  displaySheet()
 }catch(e){
  $('empty').textContent=e.message
 }
}
function drawJobs(){
 $('files').replaceChildren()
 for(const job of jobs){
  const card=document.createElement('div')
  card.className='job'
  card.innerHTML='<div class="heading"><strong></strong><button class="link">Usuń</button></div><p></p>'
  const el=sel=>card.querySelector(sel)
  el('strong').textContent=job.name
  el('button').onclick=()=>{jobs.splice(jobs.indexOf(job),1);drawJobs()}
  if(job.error){
   el('p').textContent=job.error
   el('p').className='error'
  }else{
   card.insertAdjacentHTML('beforeend','<div class="fileOptions"><label>Komplety<input type="number" required min="1" max="400"></label><label>Podział<select><option value="auto">Automatyczny</option><option value="whole">Cały plik razem</option></select></label></div>')
   el('input').value=job.qty
   el('select').value=job.whole?'whole':'auto'
   const detail=()=>{
    const parts=job.whole?[job.data.whole]:job.data.parts
    const largest=parts.reduce((a,b)=>a.w*a.h>=b.w*b.h?a:b)
    el('p').textContent=parts.length+' el. w komplecie · '+(parts.length>1?'Największy ':'')+fmt(largest.w)+' × '+fmt(largest.h)+' mm. '+
      (job.data.all?'Wszystkie linie jako cięcie. ':job.data.hasOther?'Zachowano również oznaczenia poza czerwienią. ':'')+job.data.warnings.join(' ')
   }
   detail()
   el('select').onchange=e=>{job.whole=e.target.value==='whole';detail();calculate()}
   el('input').oninput=e=>{job.qty=e.target.valueAsNumber;calculate()}
  }
  $('files').append(card)
 }
 calculate()
}
async function add(files,example=false){
 if(busy||!files.length)return
 busy=true
 $('errors').textContent=''
 if(jobs.some(j=>j.example))jobs.length=0
 calculate()
 for(const file of files){
  if(jobs.length>=20){
   jobs.push({name:'Limit plików',error:'Nie wczytano wszystkich projektów. Możesz połączyć do 20 plików. Usuń ten komunikat, aby zaakceptować widoczną listę.'})
   break
  }
  const job={name:file.name,qty:example?2:1,whole:false,example}
  try{
   if(!file.name.toLowerCase().endsWith('.svg')||file.size>5000000)fail('Wybierz SVG do 5 MB.')
   job.data=importParts(await file.text(),job.name)
  }catch(e){job.error=e.message}
  jobs.push(job)
 }
 busy=false
 drawJobs()
}
function save(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=name
 link.click();window.ffExport?.(link.download.split('.').pop())
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('save').onclick=()=>save(new Blob([sheetSVG(active())],{type:'image/svg+xml'}),fileName(active()))
$('zip').onclick=()=>{
 const files={},rows=[['Arkusz','Plik','Komplet','Element','X (mm)','Y (mm)','Szerokość (mm)','Wysokość (mm)','Obrót (°)']]
 plan.sheets.forEach((sheet,i)=>{
  files[fileName(i)]=fflate.strToU8(sheetSVG(i))
  for(const a of sheet.placed)rows.push([i+1,a.part.name,a.part.copy,a.part.id,a.x,a.y,a.w,a.h,a.turn?90:0])
 })
 function field(v){
  const value=typeof v==='number'?String(v).replace('.',','):v
  return '"'+(/^\s*[=+@-]/.test(value)?"'":'')+value.replaceAll('"','""')+'"'
 }
 files['rozklad.csv']=fflate.strToU8('\ufeff'+rows.map(row=>row.map(field).join(';')).join('\r\n'))
 save(new Blob([fflate.zipSync(files,{level:3})],{type:'application/zip'}),'nesting-'+plan.sheets.length+'-ark.zip')
}
$('price').onclick=()=>openProject('kalkulator',sheetSVG(active()),fileName(active()))
$('sheet').onchange=displaySheet
$('prev').onclick=()=>{$('sheet').selectedIndex--;displaySheet()}
$('next').onclick=()=>{$('sheet').selectedIndex++;displaySheet()}
$('upload').onchange=e=>{add([...e.target.files]);e.target.value=''}
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
$('drop').ondragleave=()=>$('drop').classList.remove('over')
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');add([...e.dataTransfer.files])}
$('clear').onclick=()=>{jobs.length=0;$('errors').textContent='';drawJobs()}
$('reset').onclick=()=>{form.reset();calculate()}
form.onsubmit=e=>e.preventDefault()
form.oninput=e=>{
 if(e.target===fields.preset&&fields.preset.value!=='custom'){
  const [w,h]=fields.preset.value.split('x')
  fields.width.value=w
  fields.height.value=h
 }else if([fields.width,fields.height].includes(e.target))fields.preset.value='custom'
 calculate()
}
$('example').onclick=()=>{
 const body='<rect width="180" height="120" x="5" y="5" rx="8"/><circle cx="95" cy="65" r="36"/><rect x="195" y="5" width="180" height="80"/><rect x="240" y="30" width="90" height="20" rx="10"/><rect x="5" y="140" width="120" height="80"/><rect x="135" y="140" width="120" height="80"/><circle cx="318" cy="157" r="55"/><circle cx="318" cy="157" r="10"/>'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="380mm" height="230mm" viewBox="0 0 380 230"><g stroke="red" fill="none">'+body+'</g></svg>'
 add([new File([svg],'Przykład – obudowa.svg')],true)
}
if(location.hash==='#projekt'&&window.opener){
 const receive=e=>{
  if(e.origin!==location.origin||e.source!==window.opener||e.data?.type!=='ff-project')return
  window.removeEventListener('message',receive)
  add([new File([e.data.svg],e.data.name,{type:'image/svg+xml'})])
 }
 window.addEventListener('message',receive)
 window.opener.postMessage('ff-quote-ready',location.origin)
}else $('example').click()
