'use strict'
// Imported DOM stays detached. Only normalised numeric paths reach the preview.
const NS='http://www.w3.org/2000/svg'
const mmPerPx=25.4/96
const units={mm:1,cm:10,in:25.4,pt:25.4/72,pc:25.4/6,px:mmPerPx,'':mmPerPx}
const fail=message=>{throw Error(message)}
function dimension(value,local=false){
 const match=/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(mm|cm|in|pt|pc|px)?$/i.exec(value.trim())
 if(!match)fail('Nieobsługiwana jednostka lub wartość procentowa. Zapisz wymiary w mm.')
 const unit=(match[2]||'').toLowerCase()
 return Number(match[1])*units[unit]/(local?mmPerPx:1)
}
function numbers(s){
 return s.trim().replace(/(\d)-/g,'$1 -').split(/[\s,]+/).map(Number)
}
function transform(value){
 let m=new DOMMatrix()
 const rest=value.replace(/([a-zA-Z]+)\s*\(([^()]*)\)/g,(_,name,raw)=>{
  const v=numbers(raw),[x,y]=v
  if(raw.trim()&&v.every(Number.isFinite)){
   if(name==='matrix'&&v.length===6)m=m.multiply(new DOMMatrix(v))
   else if(name==='translate'&&v.length<=2)m=m.translate(x,y||0)
   else if(name==='scale'&&v.length<=2)m=m.scale(x,y??x)
   else if(name==='rotate'&&v.length===1)m=m.rotate(x)
   else if(name==='rotate'&&v.length===3)m=m.translate(y,v[2]).rotate(x).translate(-y,-v[2])
   else if(name==='skewX'&&v.length===1)m=m.skewX(x)
   else if(name==='skewY'&&v.length===1)m=m.skewY(x)
   else fail('Nieobsługiwana transformacja SVG.')
  }else fail('Błąd transformacji SVG.')
  return ''
 })
 if(rest.replace(/[\s,]/g,''))fail('Nieznana transformacja SVG.')
 return m
}
function geometry(node){
 const get=key=>dimension(node.getAttribute(key)||'0',true)
 switch(node.localName){
  case 'path':return node.getAttribute('d')||''
  case 'line':return 'M'+get('x1')+' '+get('y1')+'L'+get('x2')+' '+get('y2')
  case 'polygon':case 'polyline':
   return 'M'+(node.getAttribute('points')||'')+(node.localName==='polygon'?'Z':'')
  case 'ellipse':case 'circle':{
   const x=get('cx'),y=get('cy'),a=node.localName==='circle'?get('r'):get('rx'),b=node.localName==='circle'?a:get('ry')
   if(a<=0||b<=0)return ''
   return `M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`
  }
  case 'rect':{
   const x=get('x'),y=get('y'),w=get('width'),h=get('height')
   if(w<=0||h<=0)return ''
   const a=Math.min(w/2,get(node.hasAttribute('rx')?'rx':'ry')),b=Math.min(h/2,get(node.hasAttribute('ry')?'ry':'rx'))
   if(a<=0||b<=0)return `M${x} ${y}h${w}v${h}h${-w}Z`
   const arc=`a${a} ${b} 0 0 1 `
   return `M${x+a} ${y}h${w-2*a}${arc}${a} ${b}v${h-2*b}${arc}${-a} ${b}h${2*a-w}${arc}${-a} ${-b}v${2*b-h}${arc}${a} ${-b}Z`
  }
 }
}
function measureSVG(source,forNesting=false){
 if(source.length>5000000||/<!ENTITY|<!DOCTYPE[^>]*\[|<\?xml-stylesheet/i.test(source))fail('Zapisz uproszczony SVG do 5 MB bez encji ani zewnętrznych stylów.')
 const doc=new DOMParser().parseFromString(source,'image/svg+xml'),root=doc.documentElement
 if(root.localName!=='svg'||doc.querySelector('parsererror'))fail('Nie udało się odczytać SVG. Sprawdź format pliku.')
 if(doc.getElementsByTagName('*').length>25000)fail('Za dużo elementów. Podziel projekt na mniejsze pliki.')
 const warnings=new Set(),paths=[]
 const view=root.hasAttribute('viewBox')?numbers(root.getAttribute('viewBox')):null
 if(view&&(view.length!==4||!view.every(Number.isFinite)||view[2]<=0||view[3]<=0))fail('Nieprawidłowy viewBox.')
 const width=root.getAttribute('width'),height=root.getAttribute('height')
 const physical=v=>v&&!v.includes('%')?dimension(v):0
 let w=physical(width),h=physical(height)
 if(view){
  if(!w&&!h)w=view[2]*mmPerPx
  if(!w)w=h*view[2]/view[3]
  if(!h)h=w*view[3]/view[2]
 }
 if(!(w>0&&h>0&&w<=100000&&h<=100000))fail('Brak prawidłowych wymiarów strony. Dodaj width i height lub viewBox.')
 if(![width,height].some(s=>s&&/(mm|cm|in|pt|pc)\s*$/i.test(s)))warnings.add('Przyjęto 96 px/cal. Sprawdź wymiary i w razie potrzeby zmień skalę.')
 let base=new DOMMatrix().scale(mmPerPx)
 if(view){
  const [x,y,vw,vh]=view
  const aspect=root.getAttribute('preserveAspectRatio')||'xMidYMid meet'
  let sx=w/vw,sy=h/vh
  if(!aspect.includes('none'))sx=sy=aspect.includes('slice')?Math.max(sx,sy):Math.min(sx,sy)
  const dx=(w-sx*vw)*(aspect.includes('xMin')?0:aspect.includes('xMax')?1:.5)
  const dy=(h-sy*vh)*(aspect.includes('YMin')?0:aspect.includes('YMax')?1:.5)
  base=new DOMMatrix().translate(dx,dy).scale(sx,sy).translate(-x,-y)
 }
 const rules=[]
 for(const style of doc.querySelectorAll('style')){
  const sheet=new CSSStyleSheet()
  sheet.replaceSync(style.textContent)
  for(const rule of sheet.cssRules){
   if(!rule.selectorText||rule.selectorText.split(',').some(q=>!/^([.#][\w-]+|[a-zA-Z][\w-]*)$/.test(q.trim()))||rules.length>=100){
    warnings.add('Pominięto złożone style CSS. Sprawdź zakres pomiaru.')
    continue
   }
   rules.push(rule)
  }
 }
 const probe=document.createElementNS(NS,'path')
 function walk(node,parent,stroke,depth,fill="black",rule="nonzero"){
  if(depth>80)fail('Zbyt wiele zagnieżdżonych grup.')
  const tag=node.localName
  if(['defs','style','title','desc','metadata','symbol','clipPath','mask','pattern','namedview'].includes(tag))return
  if(tag==='script'||tag==='foreignObject'||tag==='use'||(tag==='svg'&&depth))fail('Rozwiń kopie i zapisz płaski SVG bez skryptów, zagnieżdżonych rysunków ani obiektów osadzonych.')
  const style=Object.assign({},...['stroke','fill','fill-rule','display','visibility','opacity','clip-path','mask'].map(k=>({[k]:node.getAttribute(k)})))
  function apply(css){
   if(!css)return
   if(css.transform)fail('Zamień transformacje CSS na zwykłe ścieżki SVG.')
   for(const k in style)if(css.getPropertyValue(k))style[k]=css.getPropertyValue(k)
  }
  for(const rule of rules)if(node.matches(rule.selectorText))apply(rule.style)
  apply(node.style)
  if(style.display==='none'||style.visibility==='hidden'||style.opacity==='0')return
  if([style['clip-path'],style.mask].some(v=>v&&v!=='none'))fail('Przed pomiarem zamień maski i przycięcia na krzywe.')
  if(style.stroke&&style.stroke!=='inherit')stroke=style.stroke
  if(style.fill&&style.fill!=='inherit')fill=style.fill
  if(style['fill-rule'])rule=style['fill-rule']
  const m=parent.multiply(transform(node.getAttribute('transform')||''))
  if(['svg','g','a','switch'].includes(tag)){
   for(const child of node.children)walk(child,m,stroke,depth+1,fill,rule)
   return
  }
  const d=geometry(node)
  if(d===undefined){warnings.add('Pominięto tekst, obrazy lub inne obiekty. Tekst do cięcia zamień na krzywe.');return}
  if(!d)return
  const shape=svgpath(d)
  if(shape.err)fail('Błąd danych ścieżki. Sprawdź krzywe w edytorze.')
  shape.abs().unshort()
  if(!forNesting)shape.unarc()
  const data=shape.matrix([m.a,m.b,m.c,m.d,m.e,m.f]).round(6).toString()
  if(/NaN|Infinity/.test(data))fail('Błędne współrzędne.')
  probe.setAttribute('d',data)
  const length=probe.getTotalLength()
  if(!Number.isFinite(length))fail('Nie udało się zmierzyć ścieżki.')
  const color=stroke.toLowerCase().replace(/\s/g,'')
  if(length>0)paths.push({d:data,length,stroke,fill,rule,outline:color!=='none',red:['#f00','#ff0000','red','rgb(255,0,0)','rgb(100%,0%,0%)'].includes(color)})
 }
 walk(root,base,'none',0)
 if(!paths.length)fail('Nie znaleziono linii cięcia. Zamień tekst na krzywe lub wpisz długość ręcznie.')
 return {w,h,paths,warnings:[...warnings],mode:paths.some(p=>p.red)?'red':paths.some(p=>p.outline)?'outline':'all'}
}
