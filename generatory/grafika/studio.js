'use strict'
;(()=>{
const mode=document.documentElement.dataset.model
const $=id=>document.getElementById(id)
const form=document.querySelector('form'), preview=document.querySelector('canvas')
const save=$('save'), extra=$('extra'), status=$('status')
const is=(...modes)=>modes.includes(mode)
const fmt=is('grawer')?'PNG':is('litofan')?'STL':'SVG'
const credit='Wygenerowano dzięki www.fajnafabryka.pl'
let source, file, second, uploadId=0
function control(name,label,value,min,max,step=1){
  const wrap=document.createElement('label')
  wrap.textContent=label
  const select=Array.isArray(value)
  const f=document.createElement(select?'select':'input')
  f.name=name
  if(select){
    value.forEach((v,i)=>f.add(new Option(v,i,i===0,i===0)))
    wrap.className='wide'
  }else if(typeof value==='boolean'){
    f.type='checkbox'
    wrap.className='wide'
    wrap.style.display='block'
  }else{
    Object.assign(f,{type:'number',min,max,step,defaultValue:value,required:true})
  }
  wrap.append(f)
  $('controls').append(wrap)
}
control('width','Szerokość (mm)',is('foto-puzzle')?240:120,20,600,.1)
if(is('grawer','foto-puzzle'))control('pixels','Szerokość (px)',1200,100,3600)
if(is('grawer'))control('style','Tryb graweru',['Floyd–Steinberg','Odcienie szarości','Próg czerni'])
if(is('kontur')){
  control('mask','Źródło konturu',['Ciemne obszary','Kanał alfa PNG'])
  control('margin','Zapas (mm)',3,0,20,.1)
}
if(is('grawer','kontur','wektor'))control('threshold','Próg (1–254)',145,1,254)
if(is('kontur','wektor','warstwy','litofan'))control('samples','Próbki w poziomie',is('litofan')?200:320,48,is('litofan')?400:800)
if(is('warstwy'))control('layers','Warstwy z bazą',4,3,7)
if(is('poltony')){
  control('style','Kształt rastra',['Kropki','Poziome kreski'])
  control('cols','Kolumny',70,8,200)
  control('size','Rozmiar (%)',90,10,100)
}
if(is('portret'))control('turns','Liczba zwojów',56,10,120)
if(is('foto-puzzle')){
  control('cols','Kolumny',6,1,40)
  control('rows','Rzędy',4,1,40)
}
if(is('litofan')){
  control('thin','Minimum (mm)',.8,.4,5,.1)
  control('thick','Maksimum (mm)',3.2,1,10,.1)
}
if(!is('foto-puzzle')){
  control('contrast','Kontrast (%)',100,10,300)
  control('light','Jasność (±)',0,-150,150)
  control('invert','Odwróć jasność ',false)
}
if(fmt==='SVG' && !is('poltony'))control('stroke','Linia SVG (mm)',.01,.01,1,.01)
save.textContent='Pobierz '+fmt
extra.hidden=!is('foto-puzzle','kontur','litofan')
extra.textContent=is('litofan')?'Pokaż relief':'Pobierz dopasowany PNG'
function canvas(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
// Original landscape used before the visitor selects a local file.
function example(){
  const c=canvas(1200,900), ctx=c.getContext('2d')
  const sky=ctx.createLinearGradient(0,0,0,900)
  ;['#86bfc7','#ffe2ab','#fff2cf','#76adb0','#173d51'].forEach((v,i)=>sky.addColorStop(i/4,v))
  ctx.fillStyle=sky;ctx.fillRect(0,0,1200,900)
  ctx.fillStyle='#ffae48';ctx.beginPath();ctx.arc(755,290,153,0,Math.PI*2);ctx.fill()
  function shape(color,points){
    ctx.fillStyle=color;ctx.beginPath()
    for(const p of points)ctx.lineTo(...p)
    ctx.closePath();ctx.fill()
  }
  shape('#869aaa',[[0,515],[208,268],[310,346],[515,163],[873,493],[1050,272],[1200,450],[1200,552],[0,552]])
  shape('#fff7e2',[[380,285],[515,163],[673,309],[522,252],[477,285],[480,248]])
  shape('#386675',[[0,403],[169,322],[458,504],[593,530],[0,565]])
  shape('#214656',[[1200,311],[650,566],[1200,531]])
  for(let i=0;i<18;i++){
    ctx.fillStyle='#ffebae';ctx.fillRect(740+32*Math.sin(i*12)-i*4,575+i*11,35+i*6,4)
  }
  shape('#102f39',[[0,599],[466,800],[1200,862],[1200,900],[0,900]])
  for(const [x,y,h] of [[85,711,365],[248,762,484],[412,824,288],[1080,898,303],[1166,897,476]]){
    ctx.fillStyle='#102f39';ctx.fillRect(x-9,y-h,18,h)
    for(let i=0;i<5;i++){
      const r=h*(.09+.025*i),b=y-h+i*h*.14
      shape('#102f39',[[x,b],[x-r,b+h*.32],[x+r,b+h*.32]])
    }
  }
  return c
}
function show(c){
  preview.width=c.width;preview.height=c.height
  preview.getContext('2d').drawImage(c,0,0)
}
function engrave(gray,w,h,p){
  const c=canvas(w,h), ctx=c.getContext('2d'), data=ctx.createImageData(w,h)
  for(let i=0;i<gray.length;i++){
    const v=p.style===1?gray[i]:gray[i]<p.threshold?0:255
    if(!p.style){
      const error=(gray[i]-v)/16
      if(i%w<w-1)gray[i+1]+=7*error
      if(i+w<gray.length){
        if(i%w)gray[i+w-1]+=3*error
        gray[i+w]+=5*error
        if(i%w<w-1)gray[i+w+1]+=error
      }
    }
    data.data.fill(v,i*4,i*4+3);data.data[i*4+3]=255
  }
  ctx.putImageData(data,0,0)
  return c
}
// Trace exposed unit edges clockwise. At diagonal contacts keep the two islands separate.
function contours(mask,w,h,external){
  const stride=w+1, edges=new Map(), dirs=[1,stride,-1,-stride]
  function add(i,d){
    if(edges.size>140000)throw Error('Zbyt wiele krawędzi. Zmniejsz liczbę próbek lub uprość tło.')
    edges.set(i,(edges.get(i)||0)|(1<<d))
  }
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const x=i%w,k=i+Math.floor(i/w)
    if(!mask[i-w])add(k,0)
    if(x===w-1||!mask[i+1])add(k+1,1)
    if(!mask[i+w])add(k+1+stride,2)
    if(!x||!mask[i-1])add(k+stride,3)
  }
  const lines=[]
  for(const start of edges.keys())while(edges.has(start)){
    let k=start,d=0,area=0
    const points=[]
    do{
      const bits=edges.get(k)
      const next=[(d+1)%4,d,(d+3)%4,(d+2)%4].find(n=>bits&(1<<n))
      if(!points.length||next!==d)points.push([k%stride,Math.floor(k/stride)])
      d=next
      const left=bits^(1<<d)
      if(left)edges.set(k,left);else edges.delete(k)
      if(d%2)area+=(d===1?1:-1)*(k%stride)
      k+=dirs[d]
    }while(k!==start)
    if(!external||area>0)lines.push('M'+points.join('L')+'Z')
  }
  return lines.join('')
}
// Horizontal nearest-pixel distances followed by vertical disk spans.
function offset(mask,w,h,r){
  if(!r)return mask
  const out=new Uint8Array(mask.length), dist=new Uint16Array(mask.length)
  for(let y=0;y<h;y++){
    let left=-w,right=2*w
    for(let x=0;x<w;x++){
      const i=y*w+x
      if(mask[i])left=x
      dist[i]=x-left
    }
    for(let x=w-1;x>=0;x--){
      const i=y*w+x
      if(mask[i])right=x
      dist[i]=Math.min(dist[i],right-x)
    }
  }
  for(let x=0;x<w;x++){
    const diff=new Int32Array(h+1)
    for(let y=0;y<h;y++){
      const dx=dist[y*w+x]
      if(dx>r)continue
      const dy=Math.floor(Math.sqrt(r*r-dx*dx))
      diff[Math.max(0,y-dy)]++;diff[Math.min(h,y+dy+1)]--
    }
    let count=0
    for(let y=0;y<h;y++)out[y*w+x]=(count+=diff[y])>0?1:0
  }
  return out
}
function puzzle(w,h,p){
  const dx=w/p.cols,dy=h/p.rows,r=Math.min(dx,dy)*.16
  if(p.rows*p.cols<2||Math.min(dx,dy)<12)throw Error('Ustaw minimum dwa elementy o wymiarach co najmniej 12 × 12 mm.')
  let path='M0 0H'+w+'V'+h+'H0Z'
  for(const vertical of [false,true]){
    const [n,m]=vertical?[p.cols,p.rows]:[p.rows,p.cols]
    for(let i=1;i<n;i++){
      const xy=(u,v)=>vertical?[i*dx+v,u]:[u,i*dy+v]
      path+='M'+xy(0,0)
      for(let j=0;j<m;j++){
        const c=(j+.5)*(vertical?dy:dx),a=(i+j)%2?r:-r
        path+='L'+xy(c-r,0)+'C'+[xy(c+r*.4,0),xy(c-r*1.6,a*1.5),xy(c,a*1.5)]
        path+='C'+[xy(c+r*1.6,a*1.5),xy(c-r*.4,0),xy(c+r,0)]
      }
      path+='L'+xy(vertical?h:w,0)
    }
  }
  return path
}
// Two triangulated surfaces and four strips of walls with shared boundary samples.
function lithophane(gray,w,h,p,height){
  const count=4*(w-1)*(h-1)+4*(w+h-2)
  const data=new DataView(new ArrayBuffer(84+50*count))
  new Uint8Array(data.buffer).set(new TextEncoder().encode(credit))
  data.setUint32(80,count,true)
  let pos=84
  function triangle(a,b,c){
    const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i])
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const len=Math.hypot(...n)
    for(const f of [...n.map(t=>t/len),...a,...b,...c]){
      data.setFloat32(pos,f,true);pos+=4
    }
    pos+=2
  }
  function quad(a,b,c,d){triangle(a,b,c);triangle(a,c,d)}
  function pair(x,y){
    const X=x*p.width/(w-1), Y=height*(1-y/(h-1))
    return [[X,Y,p.thick-(p.thick-p.thin)*gray[y*w+x]/255],[X,Y,0]]
  }
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const [a,A]=pair(x,y),[b,B]=pair(x,y+1),[c,C]=pair(x+1,y+1),[d,D]=pair(x+1,y)
    quad(a,b,c,d);quad(A,D,C,B)
    if(!x)quad(a,A,B,b)
    if(!y)quad(d,D,A,a)
    if(x===w-2)quad(c,C,D,d)
    if(y===h-2)quad(b,B,C,c)
  }
  return new Blob([data],{type:'model/stl'})
}
function spiral(gray,w,h,p){
  const cx=w/2,cy=h/2,pitch=(Math.min(cx,cy)-1)/(p.turns+1)
  const points=[]
  for(let t=0;t<p.turns;t+=.28/(1+t*6.28)){
    const a=2*Math.PI*t, x=Math.cos(a),y=Math.sin(a)
    const v=gray[Math.floor(cy+t*pitch*y)*w+Math.floor(cx+t*pitch*x)]
    const radius=pitch*(t+.39*(1-v/255)*Math.sin(4*t+12*t*t))
    points.push((cx+x*radius).toFixed(2)+','+(cy+y*radius).toFixed(2))
  }
  return 'M'+points.join('L')
}
function dots(gray,w,p){
  const figures=[]
  for(let i=0;i<gray.length;i++){
    const x=i%w+.5,y=Math.floor(i/w)+.5
    const f=(1-gray[i]/255)*p.size/100
    if(f<.01)continue
    if(p.style)figures.push('<rect x="'+(x-f/2)+'" y="'+(y-.36)+'" width="'+f+'" height=".72"/>')
    else figures.push('<circle cx="'+x+'" cy="'+y+'" r="'+Math.sqrt(f)*.49+'"/>')
  }
  return figures.join('')
}
function error(msg){
  file=null
  status.className='error';status.textContent=msg
  save.disabled=extra.disabled=true
  preview.getContext('2d').clearRect(0,0,preview.width,preview.height)
}
let relief=false
function render(){
  save.disabled=extra.disabled=true
  if(!source)return
  try{
    if(form.querySelector(':invalid'))throw Error('Sprawdź zakres i dokładność wpisanych wartości.')
    const p={}
    for(const f of $('controls').querySelectorAll('input,select'))p[f.name]=f.type==='checkbox'?f.checked:Number(f.value)
    const ratio=source.height/source.width
    const w=p.pixels||p.samples||(is('poltony')?p.cols:800), h=Math.max(2,Math.round(w*ratio))
    if(h>5000||w*h>12000000||ratio>4||ratio<.25)throw Error('Użyj zdjęcia o proporcjach od 1:4 do 4:1 lub zmniejsz rozdzielczość.')
    if(is('litofan')&&(p.thick<=p.thin||w*h>200000))throw Error('Maksimum musi być większe od minimum. Użyj do 200 tys. próbek łącznie.')
    const raw=canvas(w,h), ctx=raw.getContext('2d')
    const alpha=p.mask===1
    if(!alpha){ctx.fillStyle='white';ctx.fillRect(0,0,w,h)}
    ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,w,h)
    const rgba=ctx.getImageData(0,0,w,h).data
    const gray=new Float32Array(is('foto-puzzle')?0:w*h)
    for(let i=0;i<gray.length;i++){
      const n=4*i, l=.2126*rgba[n]+.7152*rgba[n+1]+.0722*rgba[n+2]
      const v=Math.max(0,Math.min(255,(l-128)*(p.contrast/100)+128+p.light))
      gray[i]=alpha?255-rgba[n+3]:p.invert?255-v:v
    }
    const scale=p.width/w
    let W=w,H=h, note='',content='',filled=false
    const num=x=>Math.round(x*1000)/1000
    const path=(d,x=0)=>'<path transform="translate('+x+' 0)" d="'+d+'"/>'
    if(is('grawer')){
      file=engrave(gray,w,h,p);show(file)
      note=w+' × '+h+' px · '+Math.round(25.4/scale)+' dpi po ustawieniu szerokości w programie lasera.'
    }else if(is('litofan')){
      const reliefGray=gray.map((v,i)=>Math.min(255,Math.max(0,170+(v-gray[i%w?i-1:i])*2+(v-gray[i>=w?i-w:i])*2)))
      show(engrave(relief?reliefGray:gray,w,h,{style:1}))
      extra.textContent=relief?'Pokaż pod światło':'Pokaż relief'
      file=()=>lithophane(gray,w,h,p,H*scale)
      note=(relief?'Cieniowanie reliefu':'Symulacja pod światło')+' · '+p.thin+'–'+p.thick+' mm · '+w+' × '+h+' próbek.'
    }else{
      const origin=0
      if(is('foto-puzzle')){
        second=raw
        content=path(puzzle(p.width,h*scale,p))
        note='Liczba elementów: '+p.cols*p.rows+'. Wydrukuj PNG na szerokość '+p.width+' mm.'
      }else if(is('portret')){content=path(spiral(gray,w,h,p));note=p.turns+' zwojów · jedna ścieżka.'}
      else if(is('poltony')){
        content=dots(gray,w,p);filled=true
        note='Czerwone pola są przeznaczone do grawerowania wypełnień.'
      }else if(is('warstwy')){
        const step=w+Math.ceil(5/scale)
        W=w+(p.layers-1)*step
        content=path('M0 0H'+w+'V'+h+'H0Z')
        let empty=0
        for(let i=1;i<p.layers;i++){
          const d=contours(Uint8Array.from(gray,v=>v<255*(1-i/p.layers)),w,h,false)
          if(d)content+=path(d,i*step)
          else empty++
        }
        note='Szerokość warstwy '+p.width+' mm. Od lewej podkład i kolejne cienie. Puste pola: '+empty+'.'
        if(empty===p.layers-1)throw Error('Brak cieni. Zmniejsz jasność zdjęcia.')
      }else{
        const r=Math.round((p.margin||0)/scale)
        W=w+2*r;H=h+2*r
        if(W*H>3000000)throw Error('Zmniejsz margines lub liczbę próbek.')
        const mask=new Uint8Array(W*H)
        for(let i=0;i<gray.length;i++)if(gray[i]<p.threshold)mask[(Math.floor(i/w)+r)*W+i%w+r]=1
        const d=contours(offset(mask,W,H,r),W,H,is('kontur'))
        if(d)content=path(d)
        note='Krok obrysu '+num(scale)+' mm.'
        if(is('kontur')){
          const k=Math.max(1,Math.min(6,Math.floor(2400/Math.max(W,H))))
          second=canvas(W*k,H*k)
          second.getContext('2d').drawImage(source,r*k,r*k,w*k,h*k)
          note+=' Zapas '+num(r*scale)+' mm. Wyrównaj pola PNG i SVG.'
        }
      }
      if(!content)throw Error('Brak widocznych kształtów. Zmień próg lub jasność.')
      const unit=is('foto-puzzle')?1:scale
      const view=[origin,origin,W*scale/unit,H*scale/unit].join(' ')
      const start='<svg xmlns="http://www.w3.org/2000/svg" width="'+num(W*scale)+'mm" height="'+num(H*scale)+'mm" viewBox="'+view+'"><metadata>'+credit+'</metadata>'
      const svg=(color,stroke)=>start+'<g '+(filled?'fill="'+color+'"':'fill="none" stroke="'+color+'" stroke-width="'+stroke/unit+'"')+'>'+content+'</g></svg>'
      file=new Blob([svg('#ff0000',p.stroke)],{type:'image/svg+xml'})
      const factor=Math.min(1800/W,1600/H)
      preview.width=Math.round(W*factor);preview.height=Math.round(H*factor)
      const pc=preview.getContext('2d')
      pc.fillStyle='white';pc.fillRect(0,0,preview.width,preview.height)
      if(!extra.hidden)pc.drawImage(second,0,0,preview.width,preview.height)
      let drawing=svg(extra.hidden?'#392917':'#e00000',Math.max(p.stroke,3*scale/factor))
        .replace(/width="[^"]+" height="[^"]+"/,'width="'+preview.width+'" height="'+preview.height+'"')
      if(is('warstwy','wektor')){
        drawing=drawing.replace('fill="none"', 'fill="#dca862" fill-rule="evenodd"')
      }
      const overlay=new Image(),url=URL.createObjectURL(new Blob([drawing],{type:'image/svg+xml'}))
      const current=file
      overlay.onload=()=>{
        if(current===file)pc.drawImage(overlay,0,0,preview.width,preview.height)
        URL.revokeObjectURL(url)
      }
      overlay.onerror=()=>{URL.revokeObjectURL(url);if(current===file)error('Błąd podglądu. Zmniejsz liczbę próbek.')}
      overlay.src=url
    }
    status.className=''
    status.textContent=num(W*scale)+' × '+num(H*scale)+' mm · '+note
    save.disabled=extra.disabled=false
  }catch(e){error(e.message)}
}
function download(data,extension){
  if(typeof data==='function')data=data()
  if(data instanceof HTMLCanvasElement)return data.toBlob(blob=>download(blob,'png'))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(data);a.download='fajnafabryka-'+mode+'.'+extension
  a.click();window.ffExport?.(a.download.split('.').pop());setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
form.onsubmit=e=>{e.preventDefault();if(!save.disabled)download(file,fmt.toLowerCase())}
extra.onclick=()=>{
  if(is('litofan')){relief=!relief;render()}
  else download(second,'png')
}
form.oninput=e=>{if(e.target!==$('photo'))render()}
function reset(){
  source?.close?.()
  uploadId++;source=example();relief=false;$('source').textContent='Przykład · Góry'
  render()
}
form.onreset=()=>setTimeout(reset)
$('photo').onchange=async e=>{
  const selected=e.target.files[0]
  if(!selected)return reset()
  const id=++uploadId
  source?.close?.()
  source=null;file=null;save.disabled=extra.disabled=true
  $('source').textContent=selected.name
  status.textContent='Wczytywanie zdjęcia…'
  try{
    if(!['image/jpeg','image/png'].includes(selected.type)||selected.size>20*1024*1024)throw Error()
    const img=await createImageBitmap(selected)
    if(id!==uploadId){img.close();return}
    source=img;render()
  }catch{if(id===uploadId)error('Wybierz prawidłowy plik PNG lub JPG do 20 MB.')}
}
reset()
})()
