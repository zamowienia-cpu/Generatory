'use strict'
// Dimensions in mm. Positive offsets expand clockwise contours (screen coordinates).
const {PI,cos,sin,hypot,min,max,floor,ceil}=Math
const round=n=>+n.toFixed(5)
const rect=(w,h,x=0,y=0)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
const dist=([x,y],[u,v])=>hypot(u-x,v-y)
const close=a=>a.concat([a[0]])
const lengthOf=a=>a.slice(1).reduce((s,p,i)=>s+dist(p,a[i]),0)
function arc(x,y,r,a,b){
  const n=ceil(Math.abs(b-a)*max(16,Math.sqrt(r*8)))
  return Array.from({length:n+1},(_,i)=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n)])
}
function clean(a){
  const b=a.filter((p,i)=>!i||dist(p,a[i-1])>.0001)
  if(dist(b[0],b.at(-1))<.0001)b.pop()
  return b
}
function offset(poly,d){
  const a=clean(poly)
  const normals=a.map(([x,y],i)=>{
    const [u,v]=a[(i+1)%a.length],l=hypot(u-x,v-y)
    return [(v-y)/l,(x-u)/l]
  })
  return a.map(([x,y],i)=>{
    const [u,v]=normals.at(i-1),[s,t]=normals[i],f=d/(1+u*s+v*t)
    return [x+(u+s)*f,y+(v+t)*f]
  })
}
function rounded(w,h,[a,b,c,d]){
  return clean([[a,a,a],[w-b,b,b],[w-c,h-c,c],[d,h-d,d]].flatMap(([x,y,r],i)=>
    r?arc(x,y,r,PI*(1+i/2),PI*(1.5+i/2)):[[x,y]]))
}
function heart(w){
  // Two lobes with tangent transitions at both the cleft and the tip.
  const half=[[.5,.18]]
  function curve(b,c,d){
    const a=half.at(-1)
    for(let i=1;i<=64;i++){
      const t=i/64,s=1-t
      half.push(a.map((x,j)=>x*s**3+3*b[j]*s*s*t+3*c[j]*s*t*t+d[j]*t**3))
    }
  }
  curve([.56,.18],[.59,0],[.76,0])
  curve([.90,0],[1,.1],[1,.25])
  curve([1,.47],[.78,.65],[.59,.83])
  curve([.55,.87],[.54,.89],[.5,.89])
  return half.concat(half.slice(1,-1).reverse().map(([x,y])=>[1-x,y])).map(p=>p.map(x=>x*w))
}
const models={
 chlebak:['Chlebak',250,300,175,48,'Przesuwna osłona chowa się pod stałą tylną częścią dachu.'],
 duo:['Podwójna klapka',185,105,60,30,'Dwie klapki otwierane od środka na boki.'],
 flex:['Cztery łuki',150,115,110,24,'Jeden pas otacza cztery zaokrąglone naroża.'],
 luk:['Półokrągły dach',110,95,145,55,'Wysoka szkatułka z unoszonym, łukowym frontem.'],
 zawias:['Wieko na zawiasie',130,115,95,24,'Proste ścianki i klapka z giętym tylnym narożem.'],
 piornik:['Piórnik',210,78,58,29,'Długie wieko przechodzi płynnie w półokrągły bok.'],
 kapsula:['Kapsuła',165,100,78,39,'Owalny przekrój i klapka otwierana z jednej strony.'],
 okladka:['Okładka notesu',150,210,32,16,'Dwie okładki z elastycznym, półokrągłym grzbietem.'],
 serce:['Serce FLEX',180,160,52,22,'Szkatułka z giętą ścianką i zdejmowanym wiekiem.'],
 oble:['Zaokrąglone boki',155,100,78,28,'Pionowe łuki i zdejmowane wieko z wkładką.'],
 roleta:['Pudełko z roletą',175,155,132,34,'Ruchoma roleta przesuwa się w dwóch prowadnicach.'],
 koszyk:['Koszyk z uchwytem',210,135,90,25,'Organizer z uchwytem i czterema przegródkami.'],
 u:['Pudełko U',135,115,110,36,'Zdejmowana obudowa w kształcie litery U na osobnej podstawie.'],
 probka:['Próbka gięcia',60,80,40,25,'Mały pasek z polem nacięć do próby zgięcia o 90°.']
}
function build(p){
 const {shape:s,width:w,depth:d,height:h,ply:t,radius:r,kerf:k,pitch,bridge,cut,tooth}=p
 const parts=[],note=[]
 const fail=msg=>{throw Error(msg)}
 const is=(...a)=>a.includes(s)
 const upright=is('serce','oble','koszyk'),roll=is('chlebak','roleta')
 const fixed=is('duo','kapsula','piornik')?h/2:s==='luk'?w/2:s==='okladka'?h/2:r
 const R=fixed
 if(is('chlebak','roleta')&&floor((R+t/2)*PI/2/pitch)<4)fail('Zmniejsz rozstaw nacięć rolety.')
 if(k>=min(t,bridge,pitch)/2)fail('Zmniejsz kerf lub zwiększ mostki i rozstaw.')
 if(cut<2*bridge)fail('Długość cięcia musi wynosić przynajmniej dwie szerokości mostka.')
 if(s!=='serce' && R<3*t)fail('Zwiększ promień gięcia do co najmniej trzech grubości sklejki.')
 function part(name,body,holes=[],lines=[]){
   parts.push({name,body:offset(body,k/2),holes:holes.map(a=>offset(a,-k/2)),lines})
 }
 function mesh(start,len,width){
   const rows=floor(len/pitch)
   if(rows<4)fail('Za mało rzędów nacięć. Zmniejsz rozstaw lub zwiększ promień.')
   const lines=[],edge=max(bridge,t*.65),period=cut+bridge
   for(let i=0;i<rows;i++){
     const x=start+(len-(rows-1)*pitch)/2+i*pitch
     for(let y=edge-(i%2)*period/2;y<width-edge;y+=period){
       const a=max(edge,y),b=min(width-edge,y+cut)
       if(b-a>max(1,k*2))lines.push([[x,a],[x,b]])
     }
   }
   return lines
 }
 let profile,guide
 if(is('okladka','probka')){
   const angle=s==='probka'?PI/2:PI,L=angle*(R+t/2)
   part(s==='probka'?'Próbka':'Okładka',rect(w*2+L,d),[],mesh(w,L,d))
   profile=s==='probka' ? [...arc(R,R,R,PI,1.5*PI),[R+w,0],[R+w,t],...arc(R,R,R-t,1.5*PI,PI),[t,R+w],[0,R+w]] : rounded(w+R,2*R,[R,0,0,R])
   guide=s==='probka'?'Zegnij środek próbki o 90° na wzorniku o wybranym promieniu. Zostaw oba proste końce do trzymania.':'Szerokość określa jedną płaską okładkę, a grubość bloku wyznacza wewnętrzną średnicę grzbietu. Uformuj grzbiet na wałku i wklej wyklejki tylko na prostych odcinkach.'
 }else if(roll){
   // Track centreline is a pair of quarter circles and three tangents.
   const g=t+.65,b=2*t+g/2,A=R+b,F=h*(s==='chlebak'?.28:.4),y=h-F
   if(2*A+6*t>w||A+6*t>y||d<14*t||F<4*t)fail('Powiększ korpus lub zmniejsz promień. Zostaw miejsce na obie prowadnice i otwór.')
   const top=w-2*A,front=y-A,back=h-t-A
   const full=front+PI*R+top+back
   const length=front+PI*R/2+top*(s==='chlebak'?.55:1)+t
   const span=d-2*t-.6
   profile=rounded(w,h,[A,A,0,0])
   const track=(delta)=>rounded(w-2*delta,h-delta,[A-delta,A-delta,0,0]).map(([x,z])=>[x+delta,z+delta])
   const rail=clean([...track(0).slice(0,-2),[w,h],[w-2*t,h],...track(2*t).slice(0,-2).reverse(),[2*t,h],[0,h]])
   for(let i=0;i<2;i++){
     part('Bok zewnętrzny',profile)
     part('Prowadnica zewnętrzna',rail)
     part('Rdzeń prowadnicy',track(2*t+g))
   }
   const inside=d-4*t
   part('Dno',rect(w,inside))
   part('Front',rect(F-t,inside))
   const roof=s==='chlebak'?top*.5:0
   const rearBend=PI/2*(A-t/2)
   part('Tył z łukiem',rect(roof+rearBend+back,inside),[],mesh(roof,rearBend,inside))
   const hole=min(9,front*.22)
   part('Roleta',rect(length,span),[arc(front/2,span/2,hole,0,2*PI)],mesh(0,length,span))
   // Leave the finger opening and its immediate surroundings intact.
   const shutter=parts.at(-1)
   shutter.lines=shutter.lines.flatMap(([[x,a],[,b]])=>{
     if(Math.abs(x-front/2)>hole+2*t)return [[[x,a],[x,b]]]
     return [[a,min(b,span/2-hole-2*t)],[max(a,span/2+hole+2*t),b]].filter(([u,v])=>v-u>1).map(([u,v])=>[[x,u],[x,v]])
   })
   note.push('Kanał '+round(g)+' mm · zapas toru '+(full-length).toFixed(1)+' mm')
   guide='Na każdym pełnym boku przyklej wąski łuk i rdzeń, wyrównując dolne brzegi. Użyj dystansu '+round(g)+' mm wzdłuż całego łuku. Dno wklej między warstwy prowadnic, front i tył na dnie przy zewnętrznych krawędziach. Zagnij tył na łuku obu zewnętrznych prowadnic, zachowując wolny prześwit dla rolety. Wsuń roletę otworem do przodu przed zamknięciem drugiego boku. '+(s==='chlebak'?'Prosty koniec tyłu o długości '+round(roof)+' mm tworzy stały dach nad tylną połową prostego toru. ':'')+'Kanał jest otwarty od dołu. Po sprawdzeniu ruchu wklej ograniczniki z odpadów na wysokości frontu i przy dnie z tyłu.'
 }else if(upright){
   const heartBox=s==='serce',basket=s==='koszyk'
   if(heartBox && w<42*t)fail('Dla serca zwiększ szerokość do co najmniej 42 grubości sklejki.')
   if(!heartBox&&min(w,d)<2*r+4*t)fail('Zmniejsz promień lub zwiększ wymiary dna.')
   if(h<6*t)fail('Zwiększ wysokość ścianki.')
   profile=heartBox?heart(w):rounded(w,d,[r,r,r,r])
   const L=heartBox?lengthOf(close(offset(profile,t/2))):2*(w+d-4*r)+2*PI*(r+t/2)
   const lines=[]
   if(heartBox)lines.push(...mesh(0,L,h))
   else{
     let x=(w-2*r)/2
     for(let i=0;i<4;i++){
       const bend=PI/2*(r+t/2)
       lines.push(...mesh(x,bend,h))
       x+=bend+((i%2?w:d)-2*r)
     }
   }
   part('Pas boczny',rect(L,h),[],lines)
   part('Dno',profile)
   if(!basket){
     part('Wieko',offset(profile,t))
     part('Wkładka',offset(profile,-.35))
     guide='Owiń pas wokół dna od '+(heartBox?'wcięcia serca':'środka długiej krawędzi')+'. Przyklej dolny brzeg do krawędzi dna i połącz końce pasa. Mniejszą wkładkę przyklej centralnie pod wiekiem. Luz wynosi 0,35 mm na stronę.'
   }else{
     if(w<110||d<60||h<45)fail('Koszyk wymaga dna co najmniej 110 × 60 mm i wysokości 45 mm.')
     const H=h-t,extra=56,slot=t+.2,grip=min(w-30,95)
     const handle=rounded(w,H+extra,[16,16,0,0]).slice(0,-1)
     handle.push([w/2+slot/2,H+extra],[w/2+slot/2,extra+H/2],[w/2-slot/2,extra+H/2],[w/2-slot/2,H+extra],[0,H+extra])
     part('Uchwyt',handle,[rounded(grip,28,[12,12,12,12]).map(([x,y])=>[x+(w-grip)/2,y+14])])
     part('Przegroda',[[0,0],[(d-slot)/2,0],[(d-slot)/2,H/2],[(d+slot)/2,H/2],[(d+slot)/2,0],[d,0],[d,H],[0,H]])
     guide='Owiń pas od środka dłuższego boku i przyklej do krawędzi dna. Zsuń przegrodę i uchwyt nacięciami do siebie. Wklej krzyż na dno i połącz ze ściankami. Sprawdź wytrzymałość uchwytu przed obciążeniem.'
   }
 }else{
   // Walk the end plate clockwise. Map each straight edge to matching
   // notches on the two long sides of the wrap. Square corners split it.
   const radii={
     duo:[R,R,R,R],kapsula:[R,R,R,R],flex:[R,R,R,R],luk:[R,R,0,0],
     zawias:[0,R,0,0],piornik:[R,0,0,R],u:[R,R,0,0]
   }[s]
   const [a,b,c,e]=radii
   const spans=[w-a-b,h-b-c,w-c-e,h-e-a]
   if((is('duo','kapsula','piornik') && spans[0]<3*t)|| (s==='flex' && spans[0]<3*t))fail('Zwiększ szerokość, żeby utworzyć płaską klapkę.')
   if(spans.some(n=>n<0||n>0&&n<3*t)||w<6*t||h<6*t)fail('Zmniejsz promień lub powiększ przekrój. Zostaw miejsce na proste odcinki.')
   if(tooth<1.5*t)fail('Zwiększ ząbek do co najmniej 1,5 grubości sklejki.')
   const base=s==='u'
   profile=rounded(w,h,radii)
   const cap=[],segments=[]
   const origins=[[a,0],[w,b],[w-c,h],[0,h-e]]
   for(let i=0;i<4;i++){
     const [x,y]=origins[i],l=spans[i],dx=[1,0,-1,0][i],dy=[0,1,0,-1][i]
     const at=(u,v=0)=>[x+dx*u+dy*v,y+dy*u-dx*v]
     const tabs=[]
     cap.push(at(0))
     const free=i===0&&!base||i===2&&base
     const n=free?0:max(0,floor((l-2*t+tooth)/(2*tooth)))
     for(let j=0;j<n;j++){
       const u=(l-(2*n-1)*tooth)/2+2*j*tooth,v=u+tooth
       cap.push(at(u),at(u,t),at(v,t),at(v))
       tabs.push([u,v])
     }
     cap.push(at(l))
     const rad=radii[(i+1)%4]
     segments.push({len:l,tabs,side:i})
     if(rad){
       const [cx,cy]=at(l,-rad)
       cap.push(...arc(cx,cy,rad,(i-1)*PI/2,i*PI/2))
       segments.push({len:(rad+t/2)*PI/2,bend:true})
     }else segments.push({split:true})
   }
   if(!segments.some(a=>a.tabs?.length))fail('Zmniejsz ząbek lub zwiększ długość prostej krawędzi.')
   part('Bok',cap);part('Bok',cap)
   let x=0,lines=[],notches=[]
   function finish(){
     if(x<=0)return
     const edge=[[0,0]]
     for(const [u,v] of notches)edge.push([u,0],[u,t],[v,t],[v,0])
     edge.push([x,0])
     part('Pas '+(parts.length-1),edge.concat(edge.map(([u,v])=>[u,d-v]).reverse()),[],lines)
     x=0;lines=[];notches=[]
   }
   if(s==='duo'){
     segments[0].len=spans[0]/2
     segments.push({...segments[0]})
   }else if(s==='piornik'){
     segments.push(segments.shift())
   }else if(s==='luk'){
     // Opening across the front vertical face, above a fixed lower sill.
     const i=segments.findIndex(seg=>seg.side===3)
     const sill=spans[3]*.35
     if(sill<2*t)fail('Zwiększ wysokość poniżej łuku.')
     segments[i]={len:sill,tabs:[],side:3}
     segments.splice(i+1,0,{split:true},{len:spans[3]-sill,tabs:[],side:3})
     segments.push(...segments.splice(0,i+2))
   }else if(base){
     const n=segments.findIndex(seg=>seg.side===3)
     segments.push(...segments.splice(0,n))
   }
   for(const seg of segments){
     if(seg.split){finish();continue}
     if(seg.bend)lines.push(...mesh(x,seg.len,d))
     else{
       if(seg.side===0&&!a||seg.side===2&&!c)x+=t
       for(const [u,v] of seg.tabs)notches.push([x+u,x+v])
     }
     x+=seg.len
     if(seg.side===0&&!b||seg.side===2&&!e)x+=t
   }
   finish()
   if(base)part('Wkładka podstawy',rect(w-.7,d-2*t-.7))
   guide='Wpasuj ząbki obu boków w wycięcia pasa, wyrównując krawędzie na płasko. '+({
     duo:'Sklej tylko dolną płaszczyznę. Oba łuki i połówki wieka pozostaw ruchome.',
     kapsula:'Zacznij od styku wieka z lewym łukiem. Przyklej spód i lewy łuk. Prawy łuk pracuje jako zawias.',
     flex:'Spoina wypada na początku górnej prostej. Przyklej spód i pionowe ścianki. Zostaw górę i prawy górny łuk ruchome.',
     luk:'Przyklej podstawę, dolny próg i tył. Przednia część z dachem pozostaje ruchoma.',
     zawias:'Przyklej dno i pionowe ścianki. Górna część z łukiem tworzy klapkę.',
     piornik:'Przyklej prawą ściankę i dno. Lewy półokrąg przechodzi w ruchome wieko.',
     u:'Przyklej pas do obu boków poza podstawą. Do oddzielnej podstawy przyklej centralnie wkładkę. Obudowę zdejmuje się w całości.'
   })[s]
 }
 return layout(parts,p,{guide,note,profile,upright,roll,R})
}
function layout(parts,p,extra){
 const path=a=>'M'+a.map(pt=>pt.map(round).join(',')).join('L')
 let W=0,H=0,x=3,y=3,row=0
 const span=max(...parts.map(part=>{
   const X=part.body.map(a=>a[0]),Y=part.body.map(a=>a[1])
   part.x=min(...X);part.y=min(...Y)
   part.w=max(...X)-part.x;part.h=max(...Y)-part.y
   return part.w
 }))
 const paths=parts.map(part=>{
   if(x>3&&x+part.w>max(span,p.width*2+12)+4){x=3;y+=row+5;row=0}
   const move=a=>path(a.map(([u,v])=>[x+u-part.x,y+v-part.y]))
   const lines=part.lines.map(move).join('')
   const html='<g><title>'+part.name+'</title>'+(lines?'<path d="'+lines+'"/>':'')+
     [...part.holes,part.body].map(a=>'<path d="'+move(a)+'Z"/>').join('')+'</g>'
   W=max(W,x+part.w+3);H=max(H,y+part.h+3)
   x+=part.w+5;row=max(row,part.h)
   return html
 }).join('\n')
 W=round(W);H=round(H)
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<desc>Wygenerowano dzięki www.fajnafabryka.pl · ${models[p.shape][0]}</desc>
<metadata>${JSON.stringify(p)}</metadata><g stroke="#ff0000" stroke-width="${p.stroke}" fill="none">${paths}</g></svg>`
 return {...extra,W,H,svg,paths,parts,p}
}
