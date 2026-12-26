'use strict'
const models={
 lotos:['Lotos','radial',12],kompas:['Róża wiatrów','radial',8],
 koronka:['Koronka','radial',16],slonce:['Słońce','radial',18],
 lis:['Lis','animal'],kot:['Kot','animal'],sowa:['Sowa','animal'],
 mis:['Niedźwiedź','animal'],motyl:['Motyl','animal'],
 dab:['Dąb','tree',7],wierzba:['Wierzba','tree',9],jablon:['Jabłoń','tree',6],
 tatry:['Grań','scene'],bory:['Bory','scene'],wydmy:['Wydmy','scene'],
 ocean:['Fale','scene'],miasto:['Miasto','scene'],most:['Wiadukt','scene'],
 latarnia:['Latarnia','scene'],jezioro:['Jezioro','scene']
}
const colors={
 las:['#ffe6b4','#d7a260','#5b8574','#193f40'],
 zachod:['#ffdfac','#ed9d60','#b95139','#512d40'],
 noc:['#def2f2','#85b6c4','#46618a','#192745'],
 drewno:['#f5dab0','#d3a268','#995531','#492d21']
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const tau=2*PI
const positive=q=>outside(q)?q:q.reverse()
const polygon=pts=>positive(pts.map(([x,y])=>point(x,y)))
const oval=(x,y,a,b=a,n=64)=>seq(n,i=>point(x+a*cos(i*tau/n),y+b*sin(i*tau/n)))
const disk=r=>oval(0,0,r,r,180)
function mandala({shape:s,count:n},r){
 const sheets=[[disk(r)]]
 for(const front of [false,true]){
   const holes=[oval(0,0,r*(front?.115:.078))]
   for(let j=0;j<n;j++){
     const angle=tau*j/n-PI/2
     const petal=(lo,hi,width,phase,kind)=>{
       const a=angle+phase*tau/n
       const coords=kind==='diamond'?[[lo,0],[(lo+hi)/2,-1],[hi,0],[(lo+hi)/2,1]]:
         kind==='ray'?[[lo,-.46],[hi,-1],[hi,1],[lo,.46]]:
         seq(44,i=>{
           const t=tau*i/44
           return [(hi+lo)/2+(hi-lo)*cos(t)/2,sin(t)*(kind==='drop'?1+.36*cos(t):1)]
         })
       holes.push(polygon(coords.map(([d,v])=>{
         const y=v*width/n
         return [r*(d*cos(a)-y*sin(a)),r*(d*sin(a)+y*cos(a))]
       })))
     }
     const f=front?1:.64
     if(s==='lotos'){
       petal(.16,.61,.8*f,0,'drop')
       petal(.65,.94,1.52*f,.5,'drop')
     }else if(s==='kompas'){
       petal(.15,j%2?.66:.93,1.18*f,0,'diamond')
       petal(.69,.86,.92*f,.5,'diamond')
     }else if(s==='koronka'){
       for(let i=0;i<3;i++)petal(.16+.27*i,.38+.27*i,(.51+i*.61)*f,i%2*.5,'oval')
     }else{
       petal(.3,.92,1.7*f,0,'ray')
       petal(.15,.256,.43*f,.5,'oval')
     }
   }
   sheets.push(combine([disk(r)],holes))
 }
 return sheets
}
// Half-faces meet along shared edges. Inset each facet to leave a continuous web.
function animal({shape:s,web,base},w){
 const mid=[0,0],chin=[0,44],nose=[0,30],brow=[0,-27]
 let faces,edge
 if(s==='motyl'){
   const a=[3,-5],b=[5,8],c=[32,1],d=[50,-34],e=[24,-29],f=[46,-7],g=[33,38],h=[15,32]
   edge=[[0,-18],a,e,d,f,c,[42,18],g,h,[0,27]]
   faces=[[[0,-18],a,b,[0,27]],[a,e,d],[a,d,c],[d,f,c],[a,c,b],[b,c,g],[c,[42,18],g],[b,g,h],[b,h,[0,27]]]
 }else if(s==='sowa'){
   const ear=[44,-38],temple=[48,-5],wing=[33,30],cheek=[21,9],beak=[0,14]
   edge=[brow,ear,temple,wing,chin]
   faces=[[brow,ear,temple,cheek,mid],[beak,cheek,chin],[cheek,wing,chin],[cheek,temple,wing]]
 }else{
   const cat=s==='kot',bear=s==='mis'
   const top=bear?[0,-34]:brow,ear=cat?[44,-52]:bear?[37,-42]:[50,-50]
   const root=cat?[22,-23]:[23,-25],outer=cat?[41,-4]:bear?[45,-16]:[38,-6]
   const side=cat?[47,12]:bear?[46,13]:[49,5],jaw=cat?[27,33]:bear?[32,36]:[21,22]
   const eye=cat?[10,8]:bear?[10,4]:[14,1],corner=cat?[34,0]:[33,-5],muzzle=bear?[16,19]:[11,24]
   faces=[[top,root,mid],[root,eye,mid],[root,corner,eye],[root,outer,corner],[outer,side,corner],
     [corner,side,jaw],[corner,jaw,eye],[eye,jaw,muzzle],[mid,eye,muzzle],
     [nose,muzzle,chin],[muzzle,jaw,chin]]
   edge=[top,root,...(bear?[[25,-42],ear,[49,-33]]:[ear]),outer,side,jaw,chin]
   if(bear)faces.push([root,[25,-42],ear,[49,-33],outer])
   else faces.push([root,ear,outer])
 }
 const scale=w/(2*max(...faces.flat().map(q=>q[0])))
 const facets=[1,-1].flatMap(sign=>faces.map(q=>polygon(q.map(([x,y])=>[x*scale*sign,y*scale]))))
 const silhouette=edge.concat(edge.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
 const outline=[polygon(silhouette.map(([x,y])=>[x*scale,y*scale]))]
 const openings=facets.flatMap(q=>expand([q],-web*500))
 if(s==='sowa'){
   openings.length=0
   for(const sign of [-1,1]){
     openings.push(oval(sign*22*scale,-8*scale,13*scale,13*scale))
     openings.push(...expand([polygon([[0,-27],[44,-38],[28,-25],[13,-24]].map(([x,y])=>[x*scale*sign,y*scale]))],-web*500))
   }
   openings.push(...facets.flatMap((q,i)=>i%4?expand([q],-web*500):[]))
 }else if(s!=='motyl'){
   // A narrow solid brow finishes the edge of each triangular eye.
   for(const sign of [-1,1]){
     const eye=polygon([[11,1],[32,-6],[23,7]].map(([x,y])=>[sign*x*scale,y*scale]))
     const trimmed=combine(openings,[eye])
     openings.splice(0,openings.length,...trimmed.filter(outside))
   }
 }
 const front=combine(outline,openings)
 return base==='yes'?[outline,front]:[front]
}
function tree({shape:s,count:n,base,web},r){
 const frame=combine([disk(r)],[disk(r*.94)])
 const objects=[...frame],paths=[]
 const xy=(x,y)=>point(x*r,y*r)
 const stem=(...pts)=>paths.push(pts.map(([x,y])=>xy(x,y)))
 objects.push(polygon([[-.24,.8],[-.07,.46],[-.037,.04],[0,-.46],[.06,.36],[.23,.8],[0,.66]].map(([x,y])=>[x*r,y*r])))
 for(let i=0;i<n;i++){
   const u=2*i/(n-1)-1,a=u*1.22,x=.74*sin(a),y=-.74*cos(a)
   const fork=[x*.51,y*.56]
   stem([0,.27-.18*Math.abs(u)],fork,[x,y])
   for(const sign of [-1,1]){
     const b=a+sign*.74/n
     const tip=[.94*sin(b),-.94*cos(b)]
     stem([x*.84,y*.84],tip)
     if(s==='dab')objects.push(oval(tip[0]*r*.84,tip[1]*r*.84,.059*r,.081*r,28))
   }
   if(s==='jablon'){
     stem([x*.85,y*.85],[x*.86,y*.85+.14])
     objects.push(oval(x*r*.86,(y*.85+.16)*r,.057*r))
   }
   if(s==='wierzba'&&Math.abs(u)>.05){
     const u1=x*1.08
     stem([x,y],[u1,y+.14],[u1,.46-.17*Math.abs(u)])
   }
   const t=.99*u
   stem([0,.4],[u*.31,.63],[.96*sin(t),.96*cos(t)])
 }
 objects.push(...expand(paths,web*500,true))
 const front=combine(objects)
 return base==='yes'?[[disk(r)],front]:[front]
}
// Each plane retains the entire perimeter for alignment during glue-up.
function panorama({shape:s,peaks:n,frame,sky},w,h){
 const sheets=[[box(0,0,w,h)]],f=frame*1000
 for(let layer=0;layer<3;layer++){
   const y=(s==='most'&&layer===1?.74:.42+.17*layer),phase=.7+layer*2.35
   const level=x=>{
     if(s==='tatry'||(s==='jezioro'&&!layer)){
       const v=x*(n+layer)+layer*.37
       return y+.065-.19*(1-Math.abs(2*(v-floor(v))-1))+.046*cos(v*3)
     }
     if(s==='ocean'||(s==='latarnia'&&layer))return y+.044*sin(tau*n*x+phase)+.019*sin(tau*2*n*x+phase)
     if(s==='wydmy')return y+.065*sin(n*x+phase)+.024*sin(n*2*x-phase)
     if(s==='jezioro'&&layer===1)return .61
     return y+.038*sin(phase+x*n)+.016*cos(x*13+phase)
   }
   const poly=q=>polygon(q.map(([x,v])=>[x*w,v*h]))
   const hills=seq(321,i=>[i/320,level(i/320)])
   const solids=[poly([...hills,[1,1],[0,1]])]
   if(!layer){
     const x=sky/100
     solids.push(oval(x*w,(level(x)-.025)*h,h*.124,h*.124,100))
   }
   if(s==='bory'||(s==='jezioro'&&layer===2)){
     for(let i=0;i<n+layer;i++){
       const x=(i+.5)/(n+layer),t=level(x),a=.39/(n+layer),b=.115+.068*(1+sin(i*4+phase))/2
       if(s==='jezioro'&&Math.abs(x-.5)<.2)continue
       solids.push(poly([[x-a,t+.039],[x-a*.4,t-b*.39],[x-a*.7,t-b*.32],[x,t-b],
         [x+a*.7,t-b*.32],[x+a*.4,t-b*.39],[x+a,t+.039]]))
     }
   }
   if(s==='miasto'){
     for(let i=0;i<n+layer;i++){
       const x=(i+.5)/(n+layer),t=level(x),a=.43/(n+layer),b=.07+.09*(1+cos(phase+i*3.6))/2
       solids.push(poly([[x-a,t+.05],[x-a,t-b],[x,t-b-(i%2?.052:0)],[x+a,t-b],[x+a,t+.05]]))
     }
   }
   if(s==='most'&&layer===1){
     const arches=[box(0,.45*h,w,.48*h)]
     for(let i=0;i<n;i++)arches.push(oval((i+.5)*w/n,.695*h,.397*w/n,.19*h))
     solids.push(...combine(arches.slice(0,1),arches.slice(1)))
   }
   if(s==='latarnia'&&layer===1){
     const x=sky>50?.25:.75
     solids.push(poly([[x-.056,.69],[x-.03,.29],[x-.052,.29],[x,.21],[x+.052,.29],[x+.03,.29],[x+.056,.69]]))
   }
   const windows=[]
   if(s==='miasto'&&layer===2)for(let i=0;i<n+layer;i++){
     const x=(i+.5)/(n+layer),t=level(x),a=.43/(n+layer)
     for(const sign of [-1,1])windows.push(box((x+sign*a*.38-a*.12)*w,(t-.032)*h,a*.24*w,.045*h))
   }
   if(s==='latarnia'&&layer===1)windows.push(box(((sky>50?.25:.75)-.014)*w,.313*h,.028*w,.054*h))
   const border=combine([box(0,0,w,h)],[box(f,f,w-2*f,h-2*f)])
   sheets.push(combine([...border,...solids],windows))
 }
 return sheets
}
function build(p){
 const kind=models[p.shape][1],w=p.width*1000
 if(kind==='scene'&&min(p.width,p.height)<p.frame*7)throw Error('Zmniejsz ramkę do 1/7 krótszego boku.')
 if(kind==='scene'&&(p.height>p.width||p.width>p.height*4))throw Error('Ustaw poziomy format od 1:1 do 4:1.')
 if(kind==='tree'&&p.web>p.width*.036)throw Error('Zmniejsz szerokość gałęzi lub zwiększ średnicę drzewa.')
 const planes=kind==='scene'?panorama(p,w,p.height*1000):kind==='radial'?mandala(p,w/2):
   kind==='animal'?animal(p,w):tree(p,w/2)
 // Intersections near the rim or a branch can leave pinholes. Fill the
 // same remnants in both the artwork and the toolpath before compensation.
 const sheets=planes.map(plane=>plane.filter(q=>outside(q)||
   (Math.abs(C.Clipper.Area(q))>=2000000&&expand([q.slice().reverse()],-450).length)))
 const b=bounds(sheets[0]),height=(b.bottom-b.top)/1000
 const toMM=q=>q.map(v=>[v.X/1000,v.Y/1000])
 const parts=sheets.map((sheet,i)=>{
   let cut=sheet
   if(p.kerf){
     const tool=new C.ClipperOffset(2,.3)
     tool.AddPaths(sheet,C.JoinType.jtRound,C.EndType.etClosedPolygon)
     cut=[]
     tool.Execute(cut,p.kerf*500)
   }
   if(sheet.filter(outside).length!==1||cut.filter(outside).length!==1||cut.length!==sheet.length)
     throw Error('Sprawdź szerokość mostków i kerf. Zmień rozmiar lub liczbę detali.')
   return {name:'Warstwa '+(i+1)+(i===sheets.length-1?' · przód':i===0?' · tło':''),
     body:toMM(cut.find(outside)),holes:cut.filter(q=>!outside(q)).map(toMM),lines:[]}
 })
 return layout(parts,p,{sheets,b,height,rowWidth:p.width*2+10})
}
function illustration({sheets,b,p,height}){
 const palette=colors[p.palette]||colors.las,d=p.spread*p.width/100
 const span=(sheets.length-1)*d
 const paths=sheets.map((layer,i)=>{
   const path=layer.map(q=>'M'+q.map(({X,Y})=>[(X-b.left)/1000,(Y-b.top)/1000]).join('L')+'Z').join('')
   const index=i===sheets.length-1?3:i===0?0:4-sheets.length+i
   return '<path transform="translate('+i*d+' '+i*d*.5+')" fill="'+palette[index]+'" fill-rule="evenodd" d="'+path+'"/>'
 })
 return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Warstwy obrazu" viewBox="-3 -3 '+(p.width+span+6)+' '+(height+span*.5+6)+'">'+paths.join('')+'</svg>'
}
function describe({height,sheets,p},size){
 return '<strong>Obraz · '+size(p.width,height,sheets.length*p.ply)+'</strong><span>Warstwy od tyłu do przodu · '+sheets.length+'</span>'
}
function filename(p){return 'obraz-'+p.shape}
function defaults(){
 const [,kind,count]=models[fields.shape.value]
 const active={radial:['count'],tree:['count','base','web'],animal:['base','web'],scene:['height','frame','sky','peaks']}[kind]
 for(const key of ['count','base','web','height','frame','sky','peaks']){
   const e=fields.namedItem(key)
   e.disabled=e.parentElement.hidden=!active.includes(key)
 }
 const treeMode=kind==='tree'
 fields.count.previousElementSibling.textContent=treeMode?'Konary':'Segmenty'
 fields.count.min=treeMode?4:6
 fields.count.max=treeMode?10:20
 fields.count.step=treeMode?1:2
 fields.count.value=count||8
 fields.spread.value=0
}
