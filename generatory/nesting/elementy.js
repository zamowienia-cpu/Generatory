'use strict'
const paintProbe=document.createElement('canvas').getContext('2d')
function paint(color){
 if(color==='none')return 'none'
 paintProbe.fillStyle='#012345'
 paintProbe.fillStyle=color
 const value=paintProbe.fillStyle
 if(!/^#[\da-f]{6}$/i.test(value)||!CSS.supports('color',color)||/var\(|currentColor/i.test(color))
  fail('Zastąp gradienty i przezroczystości zwykłymi kolorami.')
 return value
}
function importParts(source,name,cutAll){
 const info=measureSVG(source,true)
 const problem=info.warnings.find(s=>!s.startsWith('Przyjęto'))
 if(problem)fail(problem+' Zapisz prosty SVG z samymi krzywymi.')
 const all=cutAll||info.mode!=='red'
 const probe=document.getElementById('probe')
 const paths=[]
 for(const path of info.paths){
  const cut=all||path.red
  // Absolute subpaths of compound cuts can be separated; keep fills intact.
  const chunks=cut?path.d.split(/(?=M)/):[path.d]
  for(const d of chunks){
   if(!d||!/^M[MLHVCSQTAZ0-9eE+.,\s-]+$/i.test(d))fail('Nieprawidłowa ścieżka w SVG.')
   probe.setAttribute('d',d)
   const {x,y,width:w,height:h}=probe.getBBox()
   if(!w&&!h)continue
   const stroke=cut?'#ff0000':paint(path.stroke),fill=cut?'none':paint(path.fill)
   if(stroke==='none'&&fill==='none')continue
   paths.push({d,x,y,w,h,cut,stroke,fill,rule:path.rule==='evenodd'?'evenodd':'nonzero'})
  }
 }
 if(!paths.length)fail('Brak widocznych konturów.')
 if(paths.length>12000)fail('Ponad 12 000 konturów. Podziel plik przed wczytaniem.')
 const bounds=group=>{
  const x=Math.min(...group.map(a=>a.x)),y=Math.min(...group.map(a=>a.y))
  return {x,y,w:Math.max(...group.map(right))-x,h:Math.max(...group.map(bottom))-y}
 }
 // Connected components of touching drawing extents. Do not separate holes,
 // engraving, living hinge slits or shared edges from their enclosing part.
 const groups=[]
 for(const line of paths.slice().sort((a,b)=>b.w*b.h-a.w*a.h)){
  const group={x:line.x,y:line.y,w:line.w,h:line.h,lines:[line]}
  for(let i=groups.length-1;i>=0;i--){
   const other=groups[i]
   if(right(other)+.001<group.x||right(group)+.001<other.x||bottom(other)+.001<group.y||bottom(group)+.001<other.y)continue
   Object.assign(group,bounds([group,other]))
   group.lines.push(...other.lines)
   groups.splice(i,1)
  }
  groups.push(group)
 }
 probe.removeAttribute('d')
 const part=group=>({...bounds(group),name,lines:group.slice().sort((a,b)=>Number(a.cut)-Number(b.cut)||a.w*a.h-b.w*b.h)})
 return {parts:groups.map(g=>part(g.lines)),whole:part(paths),all,warnings:info.warnings,
  hasOther:info.mode==='red'&&info.paths.some(q=>!q.red),size:paths.reduce((sum,q)=>sum+q.d.length,0)}
}
function drawSheet(sheet,settings,preview){
 const {width:w,height:h,margin:m,stroke}=settings
 const content=sheet.placed.map(({x,y,turn,part},i)=>{
  const at=turn?'translate('+(x+part.h)+' '+y+') rotate(90)':'translate('+x+' '+y+')'
  const transform=at+' translate('+(-part.x)+' '+(-part.y)+')'
  const lines=part.lines.map(q=>{
   const lineWidth=preview?Math.max(w,h)/1050:stroke
   return '<path d="'+q.d+'" fill="'+q.fill+'" fill-rule="'+q.rule+'" stroke="'+q.stroke+'" stroke-width="'+lineWidth+'"/>'
  }).join('')
  const bg=preview?'<rect x="'+part.x+'" y="'+part.y+'" width="'+part.w+'" height="'+part.h+'" rx="1" fill="'+['#f5daac','#c3e3da','#f4caba','#ddd6ee'][part.index%4]+'" opacity=".65"/>':''
  return '<g id="element-'+(i+1)+'" transform="'+transform+'">'+bg+lines+'</g>'
 }).join('\n')
 const guides=preview?'<rect x="'+m+'" y="'+m+'" width="'+(w-2*m)+'" height="'+(h-2*m)+'" stroke="#847461" stroke-width="'+Math.max(w,h)/900+'" fill="none" stroke-dasharray="4 3"/>':''
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+'mm" viewBox="0 0 '+w+' '+h+'"><desc>Wygenerowano dzięki www.fajnafabryka.pl · Nesting SVG</desc>'+guides+content+'</svg>'
}
