'use strict'
const $=id=>document.getElementById(id)
const form=document.querySelector('form'),fields=form.elements
const number=(n,d=2)=>n.toLocaleString('pl-PL',{maximumFractionDigits:d})
const money=cents=>(cents/100).toLocaleString('pl-PL',{style:'currency',currency:'PLN'})
const rounded=n=>Math.round(n*100+1e-8)
function duration(seconds){
 const t=Math.round(seconds)
 return [t>=3600?Math.floor(t/3600)+' h':'',t>=60?Math.floor(t/60)%60+' min':'',t%60+' s'].filter(Boolean).join(' ')
}
// Raw expenses are kept unrounded until the unit price is determined.
function estimate(p){
 const n=p.qty
 const sheets=Math.ceil(n/p.yieldCount)
 const area=p.width*p.height/1e6*n*(1+p.waste/100)
 const material=p.method==='fixed'?n*p.unitPrice:p.method==='sheet'?sheets*p.sheetPrice:area*p.sqm
 const mmPerSecond=p.speed/(p.speedUnit==='min'?60:1)
 const seconds=n*(p.lengthMm/mmPerSecond*p.passes+p.extra)
 const laborMinutes=p.setup+p.handling*n
 const costs=[material,seconds*p.machine/3600,laborMinutes*p.labor/60,p.other*n]
 const total=costs.reduce((a,b)=>a+b,0)
 const unit=Math.ceil(total*100/n/(1-p.margin/100)-1e-8)
 const net=unit*n,vat=Math.round(net*p.vat/100+1e-8),gross=net+vat
 if(!Number.isSafeInteger(gross))fail('Kwota jest zbyt duża. Sprawdź wartości.')
 const cents=costs.map(rounded)
 // Assign rounding residues to the largest line so displayed amounts reconcile.
 cents[costs.indexOf(Math.max(...costs))]+=rounded(total)-cents.reduce((a,b)=>a+b,0)
 return {sheets,area,seconds,laborMinutes,cents,total:rounded(total),unit,net,vat,gross,profit:net-rounded(total)}
}
let drawing=null,selected=[],error='',revision=0,report=[]
function preview(){
 selected=drawing.paths.filter(q=>$('mode').value==='all'||q[$('mode').value])
 const {w,h}=drawing
 const svg=document.createElementNS(NS,'svg')
 svg.setAttribute('viewBox',[-w*.02,-h*.02,w*1.04,h*1.04].join(' '))
 svg.setAttribute('aria-label','Wybrane linie cięcia')
 const path=document.createElementNS(NS,'path')
 path.setAttribute('fill','none')
 path.setAttribute('stroke','#c22719')
 path.setAttribute('vector-effect','non-scaling-stroke')
 path.setAttribute('stroke-width','1.15')
 path.setAttribute('d',selected.map(q=>q.d).join(' '))
 svg.append(path)
 $('scene').replaceChildren(svg)
}
function scaleDrawing(resize){
 const s=fields.scale.valueAsNumber/100
 if(!(s>0&&Number.isFinite(s)))return
 const fixed=v=>Number((v*s).toFixed(4))
 if(resize){
  fields.width.value=fixed(drawing.w)
  fields.height.value=fixed(drawing.h)
 }
 fields.lengthMm.value=fixed(selected.reduce((sum,p)=>sum+p.length,0))
 $('summary').textContent='Strona '+number(drawing.w*s)+' × '+number(drawing.h*s)+' mm · Wybrano '+selected.length+' z '+drawing.paths.length+' elementów. '+drawing.warnings.join(' ')
}
function list(id,rows){
 const dl=$(id)
 dl.replaceChildren()
 for(const [label,value] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd')
  dt.textContent=label
  dd.textContent=money(value)
  dl.append(dt,dd)
  report.push([label,money(value)])
 }
}
function refresh(){
 const method=fields.method.value
 for(const id of ['area','fixed','sheet']){
  $(id).hidden=method!==id
  for(const field of $(id).querySelectorAll('input'))field.disabled=method!==id
 }
 $('drawing').hidden=!drawing
 $('manual').hidden=!drawing&&!error
 fields.scale.disabled=!drawing
 fields.lengthMm.readOnly=!!drawing
 $('alert').textContent=error
 const bad=form.querySelector('input:invalid')
 const problem=error|| (drawing&&selected.length===0?'Brak linii w tym zakresie. Zmień zakres pomiaru.':
   bad?'Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres od '+bad.min+' do '+bad.max+'.':
   !fields.lengthMm.validity.valid||+fields.lengthMm.value<.01?'Sprawdź długość cięcia i skalę.':'')
 $('materialHint').textContent=''
 try{
  if(problem)fail(problem)
  const p={method,speedUnit:fields.speedUnit.value}
  for(const input of form.querySelectorAll('input[type=number]'))p[input.name]=input.valueAsNumber
  const q=estimate(p)
  $('result').hidden=false
  $('invalid').hidden=true
  $('materialHint').textContent=method==='area'?'Łącznie z zapasem · '+number(q.area,5)+' m². Wymiary formatki możesz zmienić niezależnie od długości cięcia.':
   method==='sheet'?'Arkusze do kupienia · '+q.sheets+'. Niewykorzystane miejsca · '+(q.sheets*p.yieldCount-p.qty)+'.':'Koszt materiału naliczamy dla każdej sztuki.'
  $('gross').textContent=money(q.gross)
  document.querySelector('.shortcut span').textContent=money(q.gross)
  $('unit').textContent=money(q.unit)+' netto / szt. · '+money(Math.round(q.gross/p.qty))+' brutto / szt.'
  $('distance').textContent=number(p.lengthMm/1000,4)+' m'
  $('time').textContent=duration(q.seconds)
  $('series').textContent='Zamówienie · '+p.qty+' szt.'
  report=[['Fajna Fabryka','Kalkulator kosztów cięcia laserem'],['Projekt',$('filename').textContent]]
  for(const field of form.querySelectorAll('select,input[type=number]')){
   if(field.disabled||field.id==='mode'&&!drawing)continue
   report.push([field.parentElement.firstChild.textContent.trim(),field.tagName==='SELECT'?field.selectedOptions[0].text:field.value.replace('.',',')])
  }
  report.push(['Czas lasera na serię (s)',number(q.seconds)],['Czas pracy (min)',number(q.laborMinutes)])
  const bar=document.querySelector('.bar')
  bar.replaceChildren()
  q.cents.forEach(v=>{
   const span=document.createElement('span')
   span.style.flex=String(v)
   bar.append(span)
  })
  list('costs',[['Materiał',q.cents[0]],['Laser',q.cents[1]],['Praca · '+number(q.laborMinutes)+' min',q.cents[2]],['Pozostałe',q.cents[3]]])
  list('sales',[['Koszt na sztukę',Math.round(q.total/p.qty)],['Koszt serii',q.total],['Zysk przed podatkiem',q.profit],['Cena netto',q.net],['VAT · '+number(p.vat)+'%',q.vat],['Razem brutto',q.gross]])
  report.push(['Cena netto za sztukę',money(q.unit)],['Cena brutto za sztukę',money(Math.round(q.gross/p.qty))])
 }catch(e){
  report=[]
  document.querySelector('.shortcut span').textContent='—'
  $('result').hidden=true
  $('invalid').hidden=false
  $('invalid').textContent=e.message
 }
}
function manual(){
 revision++
 error=''
 drawing=null
 selected=[]
 $('upload').value=''
 $('filename').textContent='Wymiary ręczne'
 $('scene').replaceChildren()
 refresh()
}
async function load(file){
 const id=++revision
 drawing=null
 error='Trwa odczyt SVG…'
 $('filename').textContent=file.name
 $('scene').replaceChildren()
 refresh()
 try{
  if(!file.name.toLowerCase().endsWith('.svg')||file.size>5000000)fail('Wybierz plik SVG do 5 MB.')
  const source=await file.text()
  if(id!==revision)return
  drawing=measureSVG(source)
  $('mode').value=drawing.mode
  fields.scale.value=100
  preview()
  scaleDrawing(true)
  error=''
 }catch(e){
  if(id!==revision)return
  drawing=null
  error=e.message
 }
 refresh()
}
$('upload').onchange=e=>{
 const file=e.target.files[0]
 if(file)load(file)
 e.target.value=''
}
$('manual').onclick=manual
$('example').onclick=()=>load(new File(['<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="120mm" viewBox="0 0 200 120"><g fill="none" stroke="#f00"><rect x="5" y="5" width="190" height="110" rx="8"/><circle cx="30" cy="30" r="5"/><circle cx="170" cy="30" r="5"/><circle cx="30" cy="90" r="5"/><circle cx="170" cy="90" r="5"/><path d="M60 60L100 25L140 60L100 95Z"/></g></svg>'],'Przykład – tabliczka.svg'))
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
$('drop').ondragleave=()=>$('drop').classList.remove('over')
$('drop').ondrop=e=>{
 e.preventDefault()
 $('drop').classList.remove('over')
 if(e.dataTransfer.files.length)load(e.dataTransfer.files[0])
}
const shortcut=document.querySelector('.shortcut')
const watchQuote=new IntersectionObserver(([entry])=>{shortcut.hidden=entry.isIntersecting||entry.boundingClientRect.top<0})
watchQuote.observe($('wycena'))
form.oninput=e=>{
 if(e.target===fields.speedUnit&&fields.speed.validity.valid){
  const converted=fields.speed.valueAsNumber*(fields.speedUnit.value==='min'?60:1/60)
  fields.speed.value=Number(converted.toFixed(9))
 }
 if(drawing&&e.target===$('mode')){preview();scaleDrawing(false)}
 if(drawing&&e.target===fields.scale)scaleDrawing(true)
 refresh()
}
form.onsubmit=e=>e.preventDefault()
form.onreset=()=>setTimeout(manual)
$('print').onclick=()=>window.print()
$('csv').onclick=()=>{
 if(!report.length)return
 const cell=s=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 const csv=report.map(row=>row.map(cell).join(';')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
 a.download='wycena-laser-'+fields.qty.value+'-szt.csv'
 a.click();window.ffExport?.(a.download.split('.').pop())
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
refresh()

if(location.hash==='#projekt'){
 error='Nie otrzymano projektu. Wczytaj plik SVG lub wróć do generatora i ponów wycenę.'
 if(window.opener){
  error='Oczekiwanie na projekt…'
  const token=revision
  const receive=event=>{
   if(event.origin!==location.origin||event.source!==window.opener||event.data?.type!=='ff-project')return
   window.removeEventListener('message',receive)
   if(token===revision)load(new File([event.data.svg],event.data.name,{type:'image/svg+xml'}))
  }
  window.addEventListener('message',receive)
  window.opener.postMessage('ff-quote-ready',location.origin)
  setTimeout(()=>{
   window.removeEventListener('message',receive)
   if(token===revision){
    error='Nie otrzymano projektu. Wczytaj plik SVG lub wróć do generatora i ponów wycenę.'
    refresh()
   }
  },15000)
 }
 refresh()
}
