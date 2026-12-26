'use strict'
const $=s=>document.querySelector(s)
const form=$('form'),fields=form.elements
const requested=document.documentElement.dataset.model || new URLSearchParams(location.search).get('model')
const initial=[...fields.shape.options].find(o=>o.value===requested)||fields.shape.options[0]
initial.defaultSelected=true
const round=n=>+n.toFixed(5)
const {PI,cos,sin,sqrt}=Math
let flat=false,file

// Positive inset is measured perpendicular to each edge, in mm.
function profile(shape,w,depth){
  if(shape==='serce'){
    // Two equal circular lobes joined to tangent lines at 45 degrees.
    const R=w/3.28,a=w/2-R
    return {height:R+a+Math.SQRT2*R,limit:R-a,room:R-a,center:R,
      path(x,y,inset){
        const r=R-inset,q=r/Math.SQRT2
        y+=R
        const arc=' A'+round(r)+' '+round(r)+' 0 0 1 '
        const notch=round(x)+' '+round(y-sqrt(r*r-a*a))
        const corner=sign=>round(x+sign*(a+q))+' '+round(y+q)
        return 'M'+notch+arc+round(x+a+r)+' '+round(y)+arc+corner(1)
          +' L'+round(x)+' '+round(y+a+2*q)+' L'+corner(-1)
          +arc+round(x-a-r)+' '+round(y)+arc+notch+' Z'
      }}
  }
  if(shape==='kolo'||shape==='owal'){
    const R=shape==='kolo'?w/2:depth/2,a=w/2-R
    return {height:2*R,limit:R,room:R,center:R,
      path(x,y,inset){
        const r=round(R-inset),l=round(x-a),u=round(x+a),top=round(y+inset),bottom=round(y+2*R-inset)
        const arc=' A'+r+' '+r+' 0 0 1 '
        // Quarter arcs avoid precision loss at exactly 180 degrees in SVG readers.
        const mid=round(y+R)
        return 'M'+l+' '+top+(a?' H'+u:'')+arc+round(u+r)+' '+mid+arc+u+' '+bottom
          +(a?' H'+l:'')+arc+round(l-r)+' '+mid+arc+l+' '+top+' Z'
      }}
  }
  // All edges of each polygon have the same distance from its centre.
  const star=shape==='gwiazda',n=star?10:shape==='szesciokat'?6:8
  const pts=Array.from({length:n},(_,i)=>{
    const angle=i*2*PI/n-PI/2+(star?0:PI/n),r=(star && i%2) ? 0.56 : 1
    return [r*cos(angle),r*sin(angle)]
  })
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const scale=w/(Math.max(...xs)-Math.min(...xs))
  const [a,b]=pts[0],[c,d]=pts[1]
  const apothem=scale*Math.abs(a*d-b*c)/Math.hypot(a-c,b-d)
  const center=-scale*Math.min(...ys)
  return {height:center+scale*Math.max(...ys),center,limit:apothem,room:apothem,
    path(x,y,inset){
      const k=scale*(1-inset/apothem)
      return 'M'+pts.map(([u,v])=>[round(x+u*k),round(y+center+v*k)].join(' ')).join(' L')+' Z'
    }}
}

function build(p){
  const {shape,width:w,depth,wall,layers,lid,kerf,ply,stroke}=p
  const closed=lid!=='open',clearance=closed?p.clearance:0
  if(shape==='owal' && depth>w)throw Error('Głębokość owalu nie może przekraczać szerokości.')
  const g=profile(shape,w,depth)
  const h=g.height,half=kerf/2,insert=wall+clearance
  if(kerf>=ply)throw Error('Kerf musi być mniejszy od grubości sklejki.')
  if(insert+half>=g.limit-.5)throw Error('Zwiększ szerokość pudełka lub zmniejsz szerokość ścianki i luz.')
  // At the heart centre, the nearest boundary is the notch or the tangent lines.
  const room=shape==='serce'?sqrt((w/3.28-insert)**2-(w/2-w/3.28)**2):g.room-insert
  if(lid==='hole' && room<13)throw Error('Za mało miejsca na otwór Ø20 mm. Powiększ pudełko lub zmień pokrywkę.')
  const pieces=['dno',...Array(layers).fill('ramka')]
  if(closed)pieces.push('wieko','wkladka')
  const cols=Math.min(p.cols,pieces.length),rows=Math.ceil(pieces.length/cols)
  const W=round(cols*(w+5)),H=round(rows*(h+5))
  const paths=pieces.map((name,i)=>{
    const x=(i%cols)*(w+5)+w/2+2.5,y=Math.floor(i/cols)*(h+5)+2.5
    let d=''
    if(name==='ramka')d=g.path(x,y,wall+half)
    if(lid==='hole' && (name==='wieko'||name==='wkladka')){
      d=profile('kolo',20).path(x,y+g.center-10,half)
    }
    const outer=g.path(x,y,(name==='wkladka'?insert:0)-half)
    return (d?'<path d="'+d+'"/>':'')+'<path id="'+name+'-'+i+'" d="'+outer+'"/>'
  }).join('\n')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<desc>Wygenerowano dzięki www.fajnafabryka.pl</desc>
<metadata>https://www.fajnafabryka.pl/generatory/ksztalty/ | ${shape} | sklejka ${ply} mm | kerf ${kerf} mm</metadata>
<g fill="none" stroke="#ff0000" stroke-width="${stroke}">${paths}</g></svg>`
  return {svg,paths,W,H,w,h,g,closed,p,count:pieces.length}
}
function model({w,h,g,closed,p}){
  const z=(p.layers+1)*p.ply
  const gap=w*.12, total=closed?2*w+gap:w
  const front=h*.68+z, line=Math.min(w/200,p.ply/5)
  function slice(x,y,inset,inner,color){
    return `<path transform="translate(${x} ${y}) scale(1 .68)" d="${g.path(0,0,inset)} ${inner}" fill-rule="evenodd" fill="${color}" stroke="#81512c" stroke-width="${line}"/>`
  }
  let out=''
  const x=w/2,steps=Math.max(2,Math.min(40,Math.ceil(p.ply/line)))
  const ring=g.path(0,0,p.wall)
  // Paint successive cross-sections from bottom to top. Hide the intermediate seams.
  function layer(cx,y,inner,color){
    const lower=slice(cx,y+p.ply,0,inner,'#bc7a3d')
    const body=Array.from({length:steps},(_,i)=>slice(cx,y+i*p.ply/steps,0,inner,'#dfa261').replace('stroke="#81512c"','stroke="none"')).join('')
    return lower+body+slice(cx,y,0,inner,color)
  }
  out+=layer(x,z-p.ply,'','#ba7944')
  for(let i=p.layers-1;i>=0;i--)out+=layer(x,i*p.ply,ring,i?'#c98646':'#ffe0ab')
  if(closed){
    const hole=p.lid==='hole'?profile('kolo',20).path(0,g.center-10,0):''
    out+=layer(x+w+gap,z-p.ply,hole,'#f8cb8c')
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w*.04} ${-w*.04} ${total+w*.08} ${front+w*.08}" role="img" aria-label="Pudełko warstwowe${closed?' i zdjęta pokrywka':''}"><desc>Wygenerowano dzięki www.fajnafabryka.pl</desc>${out}</svg>`
}
function render(){
  const p={}
  for(const field of form.querySelectorAll('input,select'))p[field.name]=field.type==='number'?field.valueAsNumber:field.value
  $('#depthField').hidden=fields.depth.disabled=p.shape!=='owal'
  $('#clearanceField').hidden=fields.clearance.disabled=p.lid==='open'
  $('#size').textContent=p.shape==='kolo'?'Średnica (mm)':'Szerokość (mm)'
  const status=$('#status')
  try{
    const bad=form.querySelector('input:invalid')
    if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
    file=build(p)
    const {W,H,w,h,closed,count,paths}=file
    $('#scene').innerHTML=flat?`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rozkrój"><g fill="none" stroke="#f00" stroke-width="${Math.max(W,H)/390}">${paths}</g></svg>`:model(file)
    const size=[w,h,(p.layers+1+Number(closed))*p.ply].map(n=>+n.toFixed(2)).join(' × ')
    status.innerHTML=`<strong>${size} mm</strong><span>Głębokość użytkowa · ${round((p.layers-Number(closed))*p.ply)} mm</span><span>Rozkrój · ${count} szt. · ${W} × ${+H.toFixed(2)} mm</span>`
  }catch(e){
    file=null
    status.textContent=e.message
    $('#scene').textContent='Popraw parametry projektu'
  }
  status.classList.toggle('error',!file)
  for(const b of form.querySelectorAll('.export'))b.disabled=!file
}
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
form.oninput=render
form.onreset=()=>setTimeout(()=>show(false))
form.onsubmit=e=>{
  e.preventDefault()
  render()
  if(file)save(new Blob([file.svg],{type:'image/svg+xml'}),'pudelko-'+file.p.shape+'.svg')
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
  canvas.toBlob(blob=>{if(blob)save(blob,'pudelko-'+p.shape+'-podglad.png')})
}
render()
