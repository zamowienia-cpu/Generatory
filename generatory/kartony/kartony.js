'use strict'
// Nominal dimensions between crease centres, in millimetres.
const models={
 klapowy:['Karton klapowy',250,180,120,24],
 zakladka:['Karton z pełną zakładką',210,135,90,22],
 otwarty:['Karton bez górnych klap',240,160,185,20],
 uchwyty:['Pudło z uchwytami',330,230,210,28],
 wentylacja:['Pudło wentylowane',280,175,145,22],
 proste:['Pudełko z klapkami z jednej strony',95,48,140,14],
 odwrotne:['Pudełko z klapkami naprzemiennymi',74,42,128,12],
 okienko:['Pudełko z okienkiem',120,58,170,15],
 obwoluta:['Obwoluta na pudełko',170,115,48,16],
 pas:['Opaska na zestaw',145,46,34,14],
 tacka:['Tacka klejona',185,120,38,19],
 uchylne:['Pudełko z uchylnym wiekiem',165,108,48,20],
 fasonowe:['Pudełko z bocznymi skrzydełkami',225,155,55,22],
 wieko:['Pudełko z osobnym wiekiem',178,125,68,16],
 witryna:['Wieko z oknem ekspozycyjnym',185,135,48,14],
 szuflada:['Pudełko szufladkowe',165,96,39,16],
 poduszka:['Pudełko poduszka',115,0,162,12],
 koperta:['Koperta na zaproszenie',170,120,0,16],
 piramida:['Piramidka ze wstążką',82,0,104,0],
 trojkat:['Pudełko trójkątne',65,0,195,13]
}
const sleeves=['obwoluta','pas']
const trays=['tacka','uchylne','fasonowe','wieko','witryna','szuflada']
const pairs=['wieko','witryna','szuflada']
function build(p){
 const {width:w,depth:d,height:h,shape:s,flap:g,kerf:k,ply:t,clearance:c}=p
 const parts=[]
 const fail=m=>{throw Error(m)}
 if(k>min(t,.6))fail('Zmniejsz kerf do grubości kartonu lub mniej, maksymalnie 0,6 mm.')
 const segment=(x,y,X,Y)=>[[x,y],[X,Y]]
 const dot=(x,y,r)=>arc(x,y,r,0,2*PI)
 function add(name,body,folds,holes=[]){
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],folds})
 }
 // Walk the four edges of the central panel clockwise. Local negative y points out.
 function radial(name,W,D,edge,holes=[]){
   const body=[],folds=[]
   for(let i=0;i<4;i++){
     const rotate=([x,y])=>[[x,y],[W-y,x],[W-x,D-y],[y,D-x]][i]
     const len=i%2?D:W
     const {outline,extra=[],punch=[]}=edge(len,i)
     body.push(...outline.map(rotate))
     folds.push(segment(0,0,len,0).map(rotate),...extra.map(q=>q.map(rotate)))
     holes.push(...punch.map(q=>q.map(rotate)))
   }
   add(name,body,folds,holes)
 }
 function strip(name,panels,H,edge,holes=[]){
   const top=[],bottom=[],folds=[]
   let x=0
   for(const [i,L] of panels.entries()){
     folds.push(segment(x,0,x,H))
     for(const up of [true,false]){
       const {outline,extra=[]}=edge(i,L,up)
       const move=([u,v])=>[x+u,up?v:H-v]
       // A short flat cut at every flap root keeps kerf offsets out of acute valleys.
       if(outline.length){
         const inset=max(.6,k*1.5)
         outline.unshift([inset,0])
         outline.push([L-inset,0])
         folds.push(segment(inset,0,L-inset,0).map(move))
       }
       folds.push(...extra.map(q=>q.map(move)))
       ;(up?top:bottom).push([x,up?0:H],...outline.map(move))
     }
     x+=L
   }
   const bevel=min(g*.28,H*.2)
   add(name,[...top,[x,0],[x,H],...bottom.reverse(),[-g,H-bevel],[-g,bevel]],folds,holes)
 }
 function sleeve(W,D,H){
   if(g>min(W,H)*.8)fail('Zmniejsz język klejowy obwoluty.')
   strip('Obwoluta',[W,H,W,H],D,()=>({outline:[]}))
 }
 function tray(name,W,D,H,lid,holes=[]){
   const tab=min(g,H*.88)
   if(2*tab+2*t>D||H<5*t)fail('Zmniejsz zakładki lub zwiększ głębokość i wysokość tacki.')
   const gap=max(1,t,2*k),ch=min(H*.17,tab*.32)
   radial(name,W,D,(L,i)=>{
     if(i%2)return {outline:[[0,0],[0,-H],[L,-H]]}
     const outline=[[0,0],[0,-gap],[-tab,-gap-ch],[-tab,-H+ch],[0,-H]]
     const extra=[segment(0,-gap,0,-H),segment(W,-gap,W,-H)]
     if(lid&&i===0){
       const end=-H-D,ear=min(H*.7,W*.28),b=min(g*.28,W*.12)
       extra.push(segment(0,-H,W,-H),segment(gap,end,W-gap,end))
       if(s==='fasonowe'){
         outline.push([0,-H-gap],[-ear,-H-gap-ch],[-ear,end+gap+ch],[0,end+gap])
         extra.push(segment(0,-H-gap,0,end+gap),segment(W,-H-gap,W,end+gap))
       }
       outline.push([0,end],[gap,end],[gap+b,end-g],[W-gap-b,end-g],[W-gap,end],[W,end])
       if(s==='fasonowe')outline.push([W,end+gap],[W+ear,end+gap+ch],[W+ear,-H-gap-ch],[W,-H-gap])
     }
     outline.push([W,-H],[W+tab,-H+ch],[W+tab,-gap-ch],[W,-gap])
     return {outline,extra}
   },holes)
 }
 const blank={outline:[]}
 if(s!=='piramida'&&g<max(4,3*t))fail('Zwiększ zakładkę do co najmniej trzech grubości kartonu i 4 mm.')
 if(trays.includes(s)){
   if(g>h||min(w,d)<8*t||s==='fasonowe'&&d<max(2*t+g,10))fail('Zmniejsz zakładkę lub zwiększ wymiary pudełka.')
   tray('Tacka',w,d,h,['uchylne','fasonowe'].includes(s))
   // Allow one board thickness plus the chosen clearance on either side.
   const W=w+2*(t+c),D=d+2*(t+c)
   if(s==='szuflada')sleeve(W,d,h+2*(t+c))
   if(s==='wieko'||s==='witryna'){
     const rim=max(10*t,min(h*.6,40))
     if(rim>h)fail('Zwiększ wysokość podstawy lub zmniejsz grubość materiału.')
     tray('Wieko',W,D,rim,false,s==='witryna'?[rect(.72*W,.66*D,.14*W,.17*D)]:[])
   }
 }else if(sleeves.includes(s))sleeve(w,d,h)
 else if(s==='piramida'){
   if(h<w*.65||w<55)fail('Zwiększ podstawę do 55 mm i wysokość ściany do co najmniej 65% boku.')
   radial('Piramida',w,w,L=>({outline:[[0,0],[L/2,-h]],punch:[dot(L/2,-h*.8,2)]}))
 }else if(s==='koperta'){
   if(w<d||g>d*.35)fail('Wybierz poziomy format koperty i mniejsze boczne skrzydełka.')
   radial('Koperta',w,d,(L,i)=>{
     const reach=i===0?d*.54:i===2?d*.66:g
     const bevel=i===0?w*.32:i===2?min(g*.35,8):min(g*.45,10)
     return {outline:[[0,0],[bevel,-reach],[L-bevel,-reach]]}
   })
 }else if(s==='poduszka'){
   const rise=.16*w
   if(h<rise*3||g>w*.38)fail('Wydłuż korpus poduszki lub zmniejsz zakładkę.')
   const curve=(x,y,dy)=>Array.from({length:41},(_,j)=>[x+j*w/40,y+dy*sin(j*PI/40)])
   const body=[],folds=[segment(0,0,0,h),segment(w,0,w,h)]
   for(const x of [0,w]){
     body.push(...curve(x,0,-rise))
     folds.push(curve(x,0,rise),curve(x,h,-rise))
   }
   for(const x of [w,0])body.push(...curve(x,h,rise).reverse())
   add('Poduszka',[...body,[-g,h-g*.35],[-g,g*.35]],folds)
 }else if(s==='trojkat'){
   if(g>w*.31||g>h*.6)fail('Zakładka nie może przekraczać 31% boku trójkąta.')
   strip('Graniastosłup',[w,w,w],h,(i,L)=>({outline:i===1?[[L/2,-L*Math.sqrt(3)/2]]:[[g*.7,-g],[L-g*.7,-g]]}))
 }else{
   const tuck=['proste','odwrotne','okienko'].includes(s),holes=[]
   if(w<d||g>min(d*.65,h*.8))fail('Szerokość musi być co najmniej równa głębokości. Sprawdź wielkość zakładki.')
   if(s==='uchwyty'){
     if(d<120||h<95)fail('Uchwyty wymagają głębokości od 120 mm i wysokości od 95 mm.')
     for(const x of [w+d/2,2*w+1.5*d])holes.push([...arc(x+29,42,12,-PI/2,PI/2),...arc(x-29,42,12,PI/2,PI*1.5)])
   }
   if(s==='wentylacja')for(const x of [0,w+d])for(let i=1;i<=5;i++)holes.push(dot(x+i*w/6,h/2,min(8,w/22,h/6)))
   if(s==='okienko')holes.push(rect(.68*w,.57*h,.16*w,.215*h))
   strip('Korpus',[w,d,w,d],h,(i,L,up)=>{
     if(s==='otwarty'&&up)return blank
     const gap=max(1,t,2*k)
     if(tuck&&i%2===0){
       if(i!==(up||s==='proste'?2:0))return blank
       const b=min(g*.4,w*.12)
       return {outline:[[gap,-d],[gap+b,-d-g],[w-gap-b,-d-g],[w-gap,-d]],extra:[segment(gap,-d,w-gap,-d)]}
     }
     const reach=tuck?min(.65*d,.45*w):s==='zakladka'&&i%2===0?d:d/2
     const bevel=tuck?min(reach*.25,d*.17):gap
     return {outline:[[bevel,-reach],[L-bevel,-reach]]}
   },holes)
 }
 const crease=parts.reduce((sum,q)=>sum+q.folds.reduce((v,r)=>v+lengthOf(r),0),0)
 return layout(parts,p,{crease})
}
function illustration({p}){
 const {width:w,depth:d,height:h,shape:s}=p
 const light='#ffe2ad',kraft='#ebba7f',side='#c98b50',ink='#734521'
 let svg='',W=w,H=h
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 const face=(q,color,holes=[])=>{svg+='<path d="'+[q,...holes].map(path).join('')+'" fill="'+color+'" fill-rule="evenodd"/>'}
 if(s==='koperta'){
   H=d
   face(rect(w,d),kraft)
   face([[0,0],[w*.5,d*.6],[w,0],[w,d],[0,d]],side)
   face([[0,d],[w*.32,d*.34],[w*.68,d*.34],[w,d]],kraft)
   face([[0,0],[w,0],[w*.68,d*.54],[w*.32,d*.54]],light)
 }else if(s==='piramida'){
   const peak=Math.sqrt(h*h-w*w/4)
   H=peak+w*.36;W=w*1.28
   const apex=[W*.5,0]
   face([apex,[W,H-.32*w],[w,H]],side)
   face([apex,[w,H],[0,H-.1*w]],kraft)
   face(arc(W*.48,H*.2,2,0,2*PI),ink)
 }else if(s==='poduszka'){
   const r=.16*w
   H=h+2*r
   svg=`<path fill="${kraft}" d="M0 ${r} Q${w/2} ${-r} ${w} ${r} L${w} ${h+r} Q${w/2} ${H+r} 0 ${h+r}Z"/><path fill="${light}" d="M0 ${r} Q${w/2} ${-r} ${w} ${r} Q${w/2} ${3*r} 0 ${r}Z"/><path fill="${side}" d="M0 ${h+r} Q${w/2} ${H+r} ${w} ${h+r} Q${w/2} ${h-r} 0 ${h+r}Z"/>`
 }else if(s==='trojkat'){
   const rise=w*Math.sqrt(3)/2
   W=w+h*.78;H=rise+h*.32
   face([[w/2,h*.32],[w/2+h*.78,0],[W,rise],[w,H]],light)
   face([[0,H],[w/2,h*.32],[w,H]],kraft)
 }else{
   const dx=d*.61,y=d*.39
   W=w+dx;H=h+y
   const lid=[[0,y],[dx,0],[W,0],[w,y]],right=[[w,y],[W,0],[W,h],[w,H]]
   const roof=(x,b)=>[x+dx*b,y*(1-b)]
   const front=rect(w,h,0,y),open=['otwarty','tacka'].includes(s)
   face(lid,open?'#976130':light)
   if(open){
     const f=min(1,h/y)
     face([[0,y],[dx,0],[dx,h],[0,H]],'#b57a44')
     face([[dx,0],[W,0],[W,h],[dx,h]],'#d79a5a')
     if(f<1)face([[dx,h],[W,h],[w,y],[dx*f,y]],light)
   }
   face(right,side)
   face(front,kraft)
   if(['klapowy','uchwyty','wentylacja'].includes(s))face([roof(0,.5),roof(w,.5)],ink)
   if(s==='uchwyty')face(arc(0,0,1,0,2*PI).map(([a,b])=>[w+dx*.5+22*a,y*.5+42-14*a+12*b]),ink)
   if(s==='wentylacja')for(let i=1;i<=5;i++)face(arc(w*i/6,y+h/2,min(8,w/22,h/6),0,2*PI),ink)
   if(s==='okienko')face(rect(.68*w,.57*h,.16*w,y+.215*h),ink)
   if(['witryna','wieko'].includes(s)){
     const rim=max(10*p.ply,min(h*.6,40))
     face(rect(w,rim,0,y),'#f8ce94')
     face([[w,y],[W,0],[W,rim],[w,y+rim]],'#d69c5c')
     if(s==='witryna')face([roof(.14*w,.17),roof(.14*w,.83),roof(.86*w,.83),roof(.86*w,.17)],ink)
   }
   if(sleeves.includes(s)||s==='szuflada'){
     const b=min(w,h)*.1
     face(rect(w-2*b,h-2*b,b,y+b),s==='szuflada'?'#dca665':ink)
   }
   if(['fasonowe','uchylne','proste','odwrotne'].includes(s))face(rect(w*.75,min(h*.18,p.flap),w*.125,y),'#f2c88a')
 }
 const pad=max(W,H)*.03
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W+2*pad} ${H+2*pad}" role="img" aria-label="${models[s][0]}" stroke="${ink}" stroke-width="${pad/10}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const s=fields.shape.value
 for(const [i,name] of ['width','depth','height','flap'].entries()){
   const el=fields[name],value=models[s][i+1]
   el.value=value||el.min
   el.disabled=el.parentElement.hidden=!value
 }
 fields.clearance.disabled=fields.clearance.parentElement.hidden=!pairs.includes(s)
 fields.width.previousElementSibling.textContent=({trojkat:'Bok trójkąta',piramida:'Bok podstawy',poduszka:'Panel na płasko'}[s]||'Szerokość')+' (mm)'
 fields.height.previousElementSibling.textContent=({piramida:'Wysokość ściany',trojkat:'Długość',poduszka:'Między końcami łuków'}[s]||'Wysokość')+' (mm)'
 fields.depth.previousElementSibling.textContent=(sleeves.includes(s)?'Szerokość pasa':'Głębokość')+' (mm)'
}
function filename(p){return 'karton-'+p.shape+'-'+p.width+'mm'}
function describe({crease,parts},size){
 const cut=parts.reduce((sum,q)=>sum+[...q.holes,q.body].reduce((v,r)=>v+lengthOf(close(r)),0),0)
 return '<strong>Cięcie · '+round(cut/1000).toFixed(3)+' m</strong><span>Bigowanie · '+round(crease/1000).toFixed(3)+' m</span>'
}
