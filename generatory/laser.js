'use strict'
const form = document.querySelector('form')
const kind = document.body.dataset.kind
const scene = document.querySelector('#scene')
const fmt = x => +x.toFixed(4)
const circle = (x,y,r) => `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}"/>`
const rect = (w,h,r=0,x=0,y=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const path = d => `<path d="${d}Z"/>`
const requireFit = (ok,msg) => {if(!ok) throw new Error(msg)}

// Fit actual glyph bounds, including accents and descenders, in the engraving area.
function label(text,x,y,w,h){
  if(!text)return ''
  let cursor=0, left=Infinity, right=-Infinity, low=Infinity, high=-Infinity
  const paths=[]
  for(const char of text.normalize('NFC')){
    const glyph=letters[char]
    requireFit(glyph,'Zmień nieobsługiwany znak „'+char+'”.')
    const [advance,d,bounds]=glyph
    if(bounds){
      const [a,b,c,e]=bounds
      left=Math.min(left,cursor+a);right=Math.max(right,cursor+c)
      low=Math.min(low,b);high=Math.max(high,e)
      paths.push(`<path transform="translate(${cursor} 0)" d="${d}"/>`)
    }
    cursor+=advance
  }
  if(!paths.length)return ''
  const scale=Math.min(w/(right-left),h/(high-low))
  requireFit(scale*1500>=1.5,'Skróć napis lub powiększ projekt. Litery są za małe.')
  return `<g transform="translate(${x} ${y}) scale(${scale} ${-scale}) translate(${-(left+right)/2} ${-(low+high)/2})">${paths.join('')}</g>`
}

function project(params){
  let {w,h,hole,rim,depth,rows,cols,slot,stake}=params
  const text=params.text?.trim()
  let cut='', engrave='', inner=''
  const x=w/2
  switch(kind){
    case 'brelok':
      requireFit(w>=h+12 && hole<=h*0.42,'Zwiększ długość breloka lub zmniejsz otwór.')
      cut=rect(w,h,h/2)
      inner=circle(h*.27,h/2,hole/2)
      engrave=label(text,w/2+h*.16,h/2,w-h*.78,h*.42)
      break
    case 'podkladka':
      h=w
      cut=circle(x,x,x)
      engrave=`<circle fill="none" stroke="black" stroke-width="0.5" cx="${x}" cy="${x}" r="${x-rim}"/>`
      engrave+=label(text,x,x,(x-rim)*1.6,(x-rim)*.68)
      break
    case 'bombka': {
      h=w+10
      const neck=Math.max(9,hole/2+4)
      const join=10+x-Math.sqrt(x*x-neck*neck)
      cut=path(`M${x-neck} ${join}V4Q${x-neck} 0 ${x-neck+4} 0H${x+neck-4}Q${x+neck} 0 ${x+neck} 4V${join}A${x} ${x} 0 1 1 ${x-neck} ${join}`)
      inner=circle(x,6,hole/2)
      engrave=label(text,x,x+10,w*.78,w*.22)
      if(params.stars==='tak')for(const sign of [-1,1])engrave+=label('★  ★  ★',x,x+10+sign*w*.26,w*.46,w*.09)
      break
    }
    case 'zakladka':
      requireFit(w>2*h,'Długość musi przekraczać dwukrotność szerokości.')
      cut=path(`M0 0H${w}L${w-h*.32} ${h/2}L${w} ${h}H0`)
      inner=circle(h*.35,h/2,hole/2)
      engrave=label(text,x+h*.1,h/2,w-h*1.1,h*.45)
      break
    case 'tabliczka':
      requireFit(w>h && h>=hole+12,'Zwiększ szerokość tabliczki lub zmniejsz otwory.')
      cut=rect(w,h,Math.min(10,h/4))
      for(const a of [hole/2+5,w-hole/2-5])inner+=circle(a,h/2,hole/2)
      engrave=label(text,x,h/2,w-2*(hole+10),h*.6)
      break
    case 'zawieszka':
      cut=path(`M0 ${h*.25}L${h*.25} 0H${w}V${h}H${h*.25}L0 ${h*.75}`)
      inner=circle(h*.31,h/2,hole/2)
      engrave=label(text,x+h*.22,h/2,w-h*.84,h*.5)
      break
    case 'ramka': {
      const border=rim+2
      inner=rect(w-4,h-4,0,border,border)
      w+=2*rim;h+=2*rim
      cut=rect(w,h,4)
      engrave=label(text,w/2,h-border/2,w*.78,border*.55)
      break
    }
    case 'zegar':
      h=w
      cut=circle(x,x,x)
      inner=circle(x,x,hole/2)
      for(let i=1;i<=12;i++){
        const angle=i*Math.PI/6
        const a=x+.39*w*Math.sin(angle), b=x-.39*w*Math.cos(angle)
        engrave+=params.dial==='cyfry'?label(String(i),a,b,w*.13,w*.078):circle(a,b,w*.012)
      }
      engrave+=label(text,x,x+w*.16,w*.46,w*.085)
      break
    case 'znacznik':
      cut=path(`M0 0H${w}V${h}H${x+7}V${h+stake-20}L${x} ${h+stake}L${x-7} ${h+stake-20}V${h}H0`)
      engrave=label(text,x,h/2,w*.85,h*.6)
      h+=stake
      break
    case 'przegrody': {
      requireFit(w/cols>=slot+4 && depth/rows>=slot+4,'Zmniejsz liczbę przegródek lub szerokość szczeliny.')
      // Rotate the second set of strips by 180 degrees during assembly.
      const strip=(length,n,y)=>{
        let d=`M0 ${y}`
        for(let i=1;i<n;i++)d+=`H${fmt(length*i/n-slot/2)}v${h/2}h${slot}V${y}`
        return path(d+`H${length}v${h}H0`)
      }
      let y=0
      for(let i=1;i<rows;i++){cut+=strip(w,cols,y);y+=h+5}
      for(let i=1;i<cols;i++){cut+=strip(depth,rows,y);y+=h+5}
      h=y-5;w=Math.max(w,depth)
      break
    }
  }
  return {w,h,cut,inner,engrave}
}

let file
function render(){
  const data=Object.fromEntries(new FormData(form))
  for(const field of form.querySelectorAll('input[type=number]'))data[field.name]=field.valueAsNumber
  const status=document.querySelector('#status')
  try{
    requireFit(form.checkValidity(),'Sprawdź zakresy pól. Wymiary podaj z dokładnością do 0,1 mm.')
    const {w,h,cut,inner,engrave}=project(data)
    const W=fmt(w+4),H=fmt(h+4)
    function svg(preview){
      const line=preview?Math.max(w,h)/230:data.stroke
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="-2 -2 ${W} ${H}">
<desc>Wygenerowano dzięki www.fajnafabryka.pl</desc>
<metadata>https://www.fajnafabryka.pl/generatory/${kind}/</metadata>
<g id="grawer" fill="#000000">${engrave}</g>
<g id="ciecie" stroke="#ff0000" stroke-width="${line}" fill="none">${inner}${cut}</g></svg>`
    }
    file={source:svg(false),preview:svg(true),W,H}
    scene.innerHTML=file.preview
    status.textContent=(kind==='przegrody'?'Rozkrój':'Wymiary')+' · '+fmt(w)+' × '+fmt(h)+' mm'
  }catch(error){
    file=null
    scene.textContent='Popraw parametry projektu'
    status.textContent=error.message
  }
  status.classList.toggle('error',!file)
  for(const btn of form.querySelectorAll('.export'))btn.disabled=!file
}
function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click();window.ffExport?.(a.download.split('.').pop())
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
form.oninput=render
form.onreset=()=>setTimeout(render)
form.onsubmit=e=>{
  e.preventDefault()
  render()
  if(file)download(new Blob([file.source],{type:'image/svg+xml'}),kind+'.svg')
}
document.querySelector('#png').onclick=async()=>{
  render()
  if(!file)return
  const {preview,W,H}=file
  const img=new Image()
  img.src=URL.createObjectURL(new Blob([preview],{type:'image/svg+xml'}))
  try{
    await img.decode()
    const canvas=document.createElement('canvas')
    const scale=2048/Math.max(W,H)
    canvas.width=Math.ceil(W*scale)
    canvas.height=Math.ceil(H*scale)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    canvas.toBlob(blob=>{if(blob)download(blob,kind+'-podglad.png')})
  }catch{
    document.querySelector('#status').textContent='Nie udało się utworzyć PNG.'
  }finally{URL.revokeObjectURL(img.src)}
}
render()
