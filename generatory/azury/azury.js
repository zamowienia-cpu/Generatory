'use strict'
// Display name, pitch in millimetres, optional number of radial sectors.
const models={
 plaster:['Plaster miodu',32],
 voronoi:['Mozaika Voronoi',36],
 fale:['Fale',24],
 rozeta:['Rozeta',38,16],
 mandala:['Mandala',25,12],
 spirala:['Spirala',30,20],
 slonce:['Promienie słońca',36,24],
 wachlarz:['Wachlarz',26,18],
 siec:['Pajęczyna',24,12],
 luski:['Rybie łuski',34],
 liscie:['Liście',34],
 koniczyna:['Koniczyna',40],
 gwiazdy:['Gwiazdy',40],
 kolka:['Okrągła perforacja',26],
 lamele:['Lamele',22],
 zygzak:['Zygzak',28],
 romby:['Romby',36],
 trojkaty:['Trójkąty',38],
 cegly:['Cegiełki',26],
 kratka:['Kratka',30]
}
const C=ClipperLib
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const polar=(r,a)=>[r*cos(a),r*sin(a)]
const circlePoints=(n,f)=>series(n,i=>polar(f(i*2*PI/n,i),i*2*PI/n))
const move=(ring,x,y)=>ring.map(([a,b])=>[a+x,b+y])
const rotate=(ring,c,s)=>ring.map(([x,y])=>[c*x-s*y,c*y+s*x])
const curve=(n,f)=>series(n+1,i=>f(i/n))
// Half-plane clipping with the perpendicular bisector of two seed points.
function bisect(cell,[x,y],[u,v]){
 const side=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y)
 let prev=cell.at(-1),d=side(prev)
 const out=[]
 for(const q of cell){
  const e=side(q)
  if((d>0)!==(e>0))out.push(prev.map((n,i)=>n+(q[i]-n)*d/(d-e)))
  if(e<=0)out.push(q)
  prev=q
  d=e
 }
 return out
}
function voronoi(nx,ny,pitch,seed,emit){
 // A repeatable, jittered lattice avoids clusters of nearly coincident points.
 let state=seed
 const jitter=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296-.5)*.84
 const grid=series(2*ny+1,j=>series(2*nx+1,i=>[(i-nx+jitter())*pitch,(j-ny+jitter())*pitch]))
 grid.forEach((row,j)=>row.forEach((p,i)=>{
  let cell=rect(4*pitch,4*pitch,p[0]-2*pitch,p[1]-2*pitch)
  for(let y=max(0,j-3);y<=min(2*ny,j+3);y++)
   for(let x=max(0,i-3);x<=min(2*nx,i+3);x++)
    if(i!==x||j!==y)cell=bisect(cell,p,grid[y][x])
  emit(cell)
 }))
}
function tiles(p,X,Y,emit){
 const {shape:id,pitch:a}=p
 const nx=ceil(X/a)+2,ny=ceil(Y/a)+2
 if(id==='voronoi')return voronoi(nx,ny,a,p.seed,emit)
 const wave=id==='fale',zig=id==='zygzak',scales=id==='luski'
 if(wave||zig||scales){
  const period=a*(wave?4:zig?2:1),cycles=2*ceil(X/period+1)
  const line=j=>curve(cycles*(wave?40:zig?2:20),t=>{
   const u=(t-.5)*cycles
   const dy=wave?.42*sin(2*PI*u):zig?Math.abs(2*(u-floor(u)) -1):.55*Math.abs(sin(PI*u))
   return [period*u,a*(j*(scales ? .72:1)+dy)]
  })
  for(let j=-ny*2;j<ny*2;j++){
   const top=line(j),bottom=line(j+1)
   if(scales){
    for(let i=0;i<cycles;i++)emit([...top.slice(i*20,i*20+21),...bottom.slice(i*20,i*20+21).reverse()])
   }else emit([...top,...bottom.reverse()])
  }
  return
 }
 const hex=id==='plaster',tri=id==='trojkaty'
 const dx=id==='cegly'?2*a:a,dy=hex||tri?a*Math.sqrt(3)/2:id==='romby'?a*.36:id==='lamele'?a*3:a
 for(let j=-ceil(Y/dy)-1;j<=ceil(Y/dy)+1;j++){
  const stagger=hex||tri||['romby','cegly','kolka','lamele','gwiazdy'].includes(id)
  for(let i=-nx;i<=nx;i++){
   const x=(i+(stagger&&j%2 ? .5:0))*dx,y=j*dy
   const put=q=>emit(move(q,x,y))
   switch(id){
    case 'plaster':put(series(6,k=>polar(a/Math.sqrt(3),PI/6+k*PI/3)));break
    case 'trojkaty':
     put([[0,0],[a,0],[a/2,dy]])
     put([[0,0],[a/2,dy],[-a/2,dy]])
     break
    case 'romby':put([[0,-dy],[a/2,0],[0,dy],[-a/2,0]]);break
    case 'kolka':put(circlePoints(56,()=>a*.5));break
    case 'koniczyna':put(circlePoints(96,t=>a*(.405+.095*cos(4*t))));break
    case 'gwiazdy':put(series(10,k=>polar(a*(k%2 ? .255:.5),k*PI/5-PI/2)));break
    case 'liscie':{
     const edge=sign=>curve(24,t=>[a*(t-.5),a*(t-.5+sign*.26*sin(PI*t))*(j%2?1:-1)])
     put([...edge(1),...edge(-1).reverse()])
     break
    }
    case 'lamele':put([...arc(0,-a,a*.45,PI,2*PI),...arc(0,a,a*.45,0,PI)]);break
    default:put(rect(dx,dy,-dx/2,-dy/2))
   }
  }
 }
}
// Adjacent sectors share sampled boundaries before the bridge allowance.
function radial(p,R,emit){
 const {shape:id,sectors:n,pitch:a}=p
 const fan=id==='wachlarz',flower=id==='rozeta',web=id==='siec'
 const shift=fan?p.height/2-p.frame:0
 const span=(fan?PI:2*PI)/n
 const inner=flower||id==='slonce'||id==='spirala'?min(a/2,min(p.width,p.height)*.4):min(a*.48,R*.15)
 const outer=R+shift+a
 const rings=['mandala','siec','wachlarz'].includes(id)?ceil((outer-inner)/a):1
 for(let j=0;j<rings;j++){
  const r=inner+j*a,b=rings===1?outer:r+a
  const twist=d=>id==='spirala'?d*1.7/R:0
  for(let i=0;i<n;i++){
   const start=(fan?PI:-PI/2)+(i+(id==='mandala'&&j%2 ? .5:0))*span
   const xy=(d,t)=>{const [x,y]=polar(d,start+span*t+twist(d));return [x,y+shift]}
   if(flower){
    const l=min(p.width,p.height)*.5-p.frame
    const petal=s=>curve(48,t=>xy(inner+(l-inner)*t,.5+s*.5*sin(PI*t)))
    emit([...petal(1),...petal(-1).reverse()])
    continue
   }
   const side=t=>curve(id==='spirala'?48:1,u=>xy(r+(b-r)*u,t))
   const rim=d=>curve(web?1:16,t=>xy(d,t))
   emit([...rim(r),...side(1),...rim(b).reverse(),...side(0).reverse()])
  }
 }
}
// Keep Clipper coordinates in micrometres. Positive rings are material or individual cells.
function integerRing(a){
 const ring=a.map(([x,y])=>({X:Math.round(x*1000),Y:Math.round(y*1000)}))
 return C.Clipper.Orientation(ring)?ring:ring.reverse()
}
const mm=q=>q.map(v=>[v.X/1000,v.Y/1000])
function inset(ring,d){
 if(!d)return [ring]
 const result=[],op=new C.ClipperOffset(2,8)
 op.AddPath(ring,C.JoinType.jtRound,C.EndType.etClosedPolygon)
 op.Execute(result,-d*1000)
 return result.filter(q=>C.Clipper.Area(q)>0)
}
function outline(p){
 const x=p.width/2,y=p.height/2
 if(p.border==='oval')return series(192,i=>[x*cos(PI*i/96),y*sin(PI*i/96)])
 if(p.border==='hex')return [[-x/2,-y],[x/2,-y],[x,0],[x/2,y],[-x/2,y],[-x,0]]
 if(p.border==='round'){
  const r=p.radius
  if(r>min(x,y))throw Error('Promień przekracza połowę krótszego boku.')
  return [[x-r,y-r],[-x+r,y-r],[-x+r,-y+r],[x-r,-y+r]].flatMap(([u,v],i)=>arc(u,v,r,i*PI/2,(i+1)*PI/2))
 }
 return rect(2*x,2*y,-x,-y)
}
// A concave motif cut by the frame can break into neighbouring fragments.
// Distances between distinct cells are ensured by the two half-bridge insets.
function nearEdge(a,b,gap){
 const limit=gap*gap
 let start=b.at(-1)
 for(const end of b){
  const dx=end.X-start.X,dy=end.Y-start.Y,len=dx*dx+dy*dy
  for(const pt of a){
   const x=pt.X-start.X,y=pt.Y-start.Y
   const t=len?max(0,min(1,(x*dx+y*dy)/len)):0
   if((x-t*dx)**2+(y-t*dy)**2<limit)return true
  }
  start=end
 }
 return false
}
function build(p){
 const {width:w,height:h,pitch:a,frame:f,bridge:b,kerf:k,shape:id}=p
 const radialMode=!!models[id][2]
 if(2*f+2*b>=min(w,h))throw Error('Zmniejsz ramkę lub mostki. Brakuje miejsca na wzór.')
 if(!['rozeta','slonce','spirala'].includes(id)&&b+k>=a*.7)throw Error('Zwiększ rozstaw wzoru lub zmniejsz szerokość mostka.')
 const outer=integerRing(outline(p))
 const body=mm(inset(outer,-k/2)[0])
 const [mask]=inset(outer,max(0,f-b/2))
 if(!mask)throw Error('Za mało miejsca wewnątrz ramki.')
 const angle=p.angle*PI/180,c=cos(angle),s=sin(angle)
 const X=(Math.abs(c)*w+Math.abs(s)*h)/2,Y=(Math.abs(c)*h+Math.abs(s)*w)/2
 const radius=hypot(w,h)/2
 if(!radialMode&&4*X*Y/(a*a)>650)throw Error('Zbyt gęsty wzór. Zwiększ rozstaw lub zmniejsz format.')
 if(radialMode&&['mandala','siec','wachlarz'].includes(id)&&p.sectors*ceil((radius+h/2)/a)>1600)
  throw Error('Zmniejsz liczbę sektorów lub zwiększ rozstaw.')
 const holes=[]
 let area=0
 function emit(poly){
  const q=integerRing(rotate(poly,c,s)),bounds=C.Clipper.GetBounds([q])
  if(bounds.left>=500*w||bounds.right<=-500*w||bounds.top>=500*h||bounds.bottom<=-500*h)return
  const clip=new C.Clipper(C.Clipper.ioStrictlySimple),cut=[]
  clip.AddPath(q,C.PolyType.ptSubject,true)
  clip.AddPath(mask,C.PolyType.ptClip,true)
  clip.Execute(C.ClipType.ctIntersection,cut)
  const candidates=[]
  for(const cell of cut){
   if(!C.Clipper.Orientation(cell))continue
   for(const hole of inset(cell,(b+k)/2)){
    const size=C.Clipper.Area(hole)/1e6
    if(size<1||!inset(hole,.3).length)continue
    candidates.push({hole,size})
   }
  }
  const kept=[],gap=(b+k)*1000
  for(const {hole,size} of candidates.sort((a,b)=>b.size-a.size)){
   if(kept.some(q=>nearEdge(q,hole,gap)||nearEdge(hole,q,gap)))continue
   kept.push(hole)
   holes.push(mm(hole))
   area+=size
  }
 }
 if(radialMode)radial(p,radius,emit)
 else tiles(p,X,Y,emit)
 if(!holes.length)throw Error('Brak otworów. Powiększ wzór lub zmniejsz mostki.')
 const length=[body,...holes].reduce((sum,q)=>sum+lengthOf(close(q)),0)
 return layout([{name:'Panel',body,holes,lines:[]}],p,{percent:100*area*1e6/C.Clipper.Area(outer),length})
}
function illustration({parts:[part],p}){
 const path=[part.body,...part.holes].map(r=>'M'+r.join('L')+'Z').join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-p.width/2-2} ${-p.height/2-2} ${p.width+4} ${p.height+4}" role="img" aria-label="${models[p.shape][0]}"><defs><linearGradient id="wood" x2=".35" y2="1"><stop stop-color="#f6c57f"/><stop offset="1" stop-color="#bd7336"/></linearGradient></defs><path fill-rule="evenodd" fill="url(#wood)" d="${path}"/></svg>`
}
function updateRadius(){
 fields.radius.disabled=fields.radius.parentElement.hidden=fields.border.value!=='round'
}
function defaults(){
 const id=fields.shape.value
 const radialMode=!!models[id][2]
 if(id===(requested||'plaster')){
  fields.height.value=radialMode?240:180
  fields.border.value=radialMode?'oval':'round'
 }
 fields.pitch.value=models[id][1]
 fields.pitch.parentElement.querySelector('span').textContent=['rozeta','slonce','spirala'].includes(id)?'Skala środka (mm)':'Rozstaw (mm)'
 $('#shuffle').hidden=id!=='voronoi'
 $('#shuffle').onclick=()=>{
  fields.seed.value=((Number(fields.seed.value)+floor(Math.random()*999998))%999999)+1
  render()
 }
 updateRadius()
 form.addEventListener('input',updateRadius,true)
 fields.sectors.value=models[id][2]||16
 for(const [name,visible] of Object.entries({sectors:!!models[id][2],seed:id==='voronoi'})){
  fields[name].disabled=fields[name].parentElement.hidden=!visible
 }
}
function describe({parts,percent,length},size){
 return '<strong>Otwory · '+parts[0].holes.length+' szt. · '+percent.toFixed(1).replace('.',',')+'% pola panelu</strong><span>Długość cięcia · '+(length/1000).toFixed(2).replace('.',',')+' m</span>'
}
function filename(p){return 'azur-'+p.shape+'-'+p.width+'x'+p.height}
