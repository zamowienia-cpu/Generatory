'use strict'
const $=s=>document.querySelector(s)
const form=$('form'), f=form.elements
const page=document.documentElement.dataset
const params=page.model?new URLSearchParams({model:page.model,ile:page.count}):new URLSearchParams(location.search)
const custom=!!f.cols
const initial=custom?null:Object.hasOwn(designs,params.get('model'))?params.get('model'):'klasyczne'
const start=custom?-1:designs[initial].levels.findIndex(level=>level.faces.length===Number(params.get('ile')))
let technical=false, current
const round=n=>+n.toFixed(5)
const colors=['#F1B860','#8CC6BC','#E98E74','#FFE3A6','#94B4CB','#D2AADE','#A9C682']

// Work in mm. One record per shared edge, also used backwards for the coloured preview.
function puzzle(slug,index,width,style,seed,stroke){
  const design=custom?null:designs[slug]
  const scale=custom?1:width/200
  const height=custom?+f.height.value:round(design.height*scale)
  const grid=custom?rectangle(width,height,+f.cols.value,+f.rows.value,style):design.levels[index]
  const {nodes,faces,outer,cuts}=grid
  if(custom)slug='prostokatne-'+grid.cols+'x'+grid.rows
  const points=nodes.map(([x,y])=>[round(2+x*scale),round(2+y*scale)])
  const joins=new Map()
  let tabs=0
  const lines=cuts.map(([a,b,r],i)=>{
    const [x,y]=points[a],[u,v]=points[b]
    const len=Math.hypot(u-x,v-y)
    const size=r*scale
    let rand=(Math.imul(i+1,2654435761)^Math.imul(seed+7,1597334677))>>>0
    rand=Math.imul(rand^(rand>>>16),2246822507)>>>0
    const sign=(custom && i===0 ? seed%2 : (rand>>>15)&1)?1:-1
    function point(t,h){
      const dx=(u-x)*size/len,dy=(v-y)*size/len
      return [round((x+u)/2+dx*t-dy*h*sign),round((y+v)/2+dy*t+dx*h*sign)]
    }
    // Control points lie inside an empty disk around the edge midpoint.
    let curve=[]
    if(style==='zamek' && size>=3.5){
      curve=[[-.92,0],[-.37,0],[-.16,-.16],[-.26,.14],
        [-.55,.83],[.55,.83],[.26,.14],[.16,-.16],[.37,0],[.92,0]]
      tabs++
    }else if(style==='fala' && size>=1.8){
      curve=[[-.98,0],[-.52,0],[-.48,.65],[0,0],[.48,-.65],[.52,0],[.98,0]]
      tabs++
    }
    const coords=curve.map(pair=>point(...pair))
    function route(end,pts){
      return (pts.length?' L'+pts[0]+' C'+pts.slice(1).join(' '):'')+' L'+points[end]
    }
    const forward=route(b,coords)
    joins.set(a+':'+b,forward)
    joins.set(b+':'+a,route(a,coords.reverse()))
    return 'M'+points[a]+forward
  })
  const perimeter='M'+outer.map(i=>points[i]).join(' L')+' Z'
  const shapes=lines.map(d=>'<path d="'+d+'"/>').join('\n')+'\n<path id="obrys" d="'+perimeter+'"/>'
  const painted=faces.map((face,i)=>{
    const d='M'+points[face[0]]+face.map((a,j)=>{
      const b=face[(j+1)%face.length]
      return joins.get(a+':'+b)||' L'+points[b]
    }).join('')+' Z'
    const shade=custom?(i%grid.cols+3*Math.floor(i/grid.cols)+seed):i+seed
    return '<path fill="'+colors[shade%colors.length]+'" d="'+d+'"/>'
  }).join('')
  const W=round(width+4),H=round(height+4)
  const info='<desc>Wygenerowano dzięki www.fajnafabryka.pl</desc>'
  function documentSvg(body,attrs=''){
    return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs} viewBox="0 0 ${W} ${H}">${info}${body}</svg>`
  }
  const svg=documentSvg(`<metadata>https://www.fajnafabryka.pl/generatory/puzzle/ | ${slug} | ${faces.length} | ${style} | ${seed}</metadata>
<g id="ciecie" stroke="#ff0000" stroke-width="${stroke}" fill="none">${shapes}</g>`,`width="${W}mm" height="${H}mm"`)
  const picture=outline=>documentSvg(outline?
    `<g stroke="#ff0000" stroke-width="${width/480}" fill="none">${shapes}</g>`:
    `<g stroke="#654124" stroke-linejoin="round" stroke-width="${width/385}">${painted}</g>`)
  return {svg,picture,width,height,W,H,count:faces.length,tabs,slug,cellW:grid.cellW,cellH:grid.cellH}
}

function levels(index){
  f.level.replaceChildren()
  designs[f.shape.value].levels.forEach(({faces},i)=>{
    f.level.add(new Option(faces.length+' el.',i,i===index,i===index))
  })
}
function render(){
  const status=$('#status')
  try{
    const bad=form.querySelector('input:invalid')
    if(bad)throw Error('Sprawdź pole „'+bad.parentElement.textContent.trim()+'”. Zakres '+bad.min+'–'+bad.max+', krok '+bad.step.replace('.',',')+'.')
    const p=puzzle(f.shape?.value,+f.level?.value,+f.width.value,f.styleType.value,+f.seed.value,f.stroke.value)
    if(!p.tabs && f.styleType.value!=='proste')throw Error('Zwiększ szerokość układanki, żeby zmieścić wybrane łączenia.')
    current=p
    $('#scene').innerHTML=p.picture(technical)
    status.textContent=p.count+' el. · '+p.width+' × '+(+p.height.toFixed(2))+' mm'
    if(custom){
      const size=[p.cellW,p.cellH].map(n=>n.toLocaleString('pl-PL',{maximumFractionDigits:2})).join(' × ')
      $('#cell').textContent='Pole bez wypustek · '+size+' mm'
    }
    $('#legend').textContent=technical?'Czerwone linie cięcia · po 2 mm marginesu w SVG':'Kolory pomagają odróżnić elementy. SVG zawiera tylko cięcia.'
  }catch(error){
    current=null
    if(custom)$('#cell').textContent=''
    status.textContent=error.message
    $('#scene').textContent='Popraw parametry'
    $('#legend').textContent=''
  }
  f.seed.disabled=$('#mix').disabled=f.styleType.value==='proste'
  status.classList.toggle('error',!current)
  for(const button of form.querySelectorAll('.export'))button.disabled=!current
}
function view(mode){
  technical=mode
  $('#color').setAttribute('aria-pressed',!mode)
  $('#outline').setAttribute('aria-pressed',mode)
  render()
}
function restore(){
  if(custom)return view(false)
  f.shape.value=initial
  levels(start<0?1:start)
  view(false)
}
if(custom){
  for(const button of form.querySelectorAll('[data-size]')){
    button.onclick=()=>{
      const [w,h]=button.dataset.size.split('x')
      f.width.value=w
      f.height.value=h
      render()
    }
  }
  $('#rotate').onclick=()=>{
    for(const [a,b] of [[f.width,f.height],[f.cols,f.rows]]){
      const old=a.value
      a.value=b.value
      b.value=old
    }
    render()
  }
}else{
  for(const [id,d] of Object.entries(designs))f.shape.add(new Option(d.label,id))
}
form.oninput=e=>{
  if(e.target===f.shape)levels(+f.level.value)
  if(e.target===f.styleType && !f.seed.validity.valid)f.seed.value=1
  render()
}
form.onreset=()=>setTimeout(restore)
$('#mix').onclick=()=>{f.seed.value=(+f.seed.value||0)%999+1;render()}
$('#color').onclick=()=>view(false)
$('#outline').onclick=()=>view(true)
function save(blob,p,suffix){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='puzzle-'+p.slug+'-'+p.count+'el-'+p.width+(custom?'x'+p.height:'')+'mm'+suffix
  a.click();window.ffExport?.(a.download.split('.').pop())
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
form.onsubmit=e=>{
  e.preventDefault()
  render()
  if(current)save(new Blob([current.svg],{type:'image/svg+xml'}),current,'.svg')
}
$('#png').onclick=()=>{
  render()
  if(!current)return
  const p=current,scale=2048/Math.max(p.W,p.H)
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(p.W*scale)
  canvas.height=Math.ceil(p.H*scale)
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.scale(scale,scale)
  ctx.strokeStyle=technical?'#ff0000':'#654124'
  ctx.lineWidth=(technical?2.5:4)/scale
  ctx.lineJoin='round'
  const doc=new DOMParser().parseFromString(p.picture(technical),'image/svg+xml')
  for(const path of doc.querySelectorAll('path')){
    const line=new Path2D(path.getAttribute('d'))
    if(!technical){ctx.fillStyle=path.getAttribute('fill');ctx.fill(line)}
    ctx.stroke(line)
  }
  canvas.toBlob(blob=>{if(blob)save(blob,p,'-podglad.png')})
}
restore()
