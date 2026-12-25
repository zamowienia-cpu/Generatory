'use strict'
// Outside W,D,H, columns, rows, front height, notch width.
const models={
 dlugopisy:['Schodkowy przybornik',165,105,110,3,2,58,0],
 karteczki:['Podajnik karteczek',86,86,52,1,1,0,32],
 dokumenty:['Sorter dokumentów A4',235,150,240,1,4,96,0],
 kable:['Organizer przewodów',204,85,46,6,1,0,7],
 spinacze:['Pojemnik na spinacze',174,94,35,4,2,18,0],
 piornik:['Piórnik na biurko',210,104,39,1,3,0,48],
 ladowanie:['Stacja ładowania',198,112,92,2,1,36,16],
 listy:['Sortownik korespondencji',250,110,125,1,3,64,50],
 pieczatki:['Stojak na pieczątki',222,120,58,4,2,0,30],
 zestaw:['Organizer wielofunkcyjny',270,160,108,5,2,35,0]
}
function build(p){
 const {width:w,depth:d,height:h,shape:s,ply:t,kerf:k,cols:n,rows:m,feature:f,second:a}=p
 const parts=[],scene=[],cells=[]
 function fail(msg){throw Error(msg)}
 if(k>=t/2)fail('Kerf musi być mniejszy od połowy grubości płyty.')
 const H=h-t,D=(d-(m+1)*t)/m
 if(H<4*t||D<3*t||f&&(f<3*t||f>H-t))fail('Sprawdź głębokość rzędów i wysokość ścianek. Front musi być niższy od pleców.')
 if(s==='dokumenty'&&(w-2*t<210||H<100))fail('Na pionowy arkusz A4 zostaw 210 mm szerokości wewnętrznej i przynajmniej 100 mm oparcia.')
 function add(name,axis,x,y,z,body){
   parts.push({name,body:offset(body,k/2),holes:[],lines:[]})
   scene.push({axis,x,y,z,body})
 }
 // A continuous base, full-width transverse walls and shorter dividers between them.
 add('Dno','base',0,0,H,rect(w,d))
 const count=j=>s==='zestaw'&&j===0?2:n
 const height=j=>s==='spinacze'&&j<m?f:f?f+(H-f)*j/m:H
 function wall(j){
   const b=height(j),outline=[[0,0]],N=count(j),step=(w-t)/N
   if(a&&(j<m||s==='kable'||s==='ladowanie')){
     if(a>step-3*t||a<=k+1)fail('Zmniejsz szerokość wycięcia lub liczbę kolumn. Zostaw materiał przy przegrodach.')
     for(let i=0;i<N;i++){
       const x=t/2+step*(i+.5),l=x-a/2,r=x+a/2
       if(['ladowanie','kable'].includes(s)){
         const bottom=s==='ladowanie'?b-t:b*.48
         outline.push([l,0],[l,bottom],[r,bottom],[r,0])
       }else{
         const drop=min(b-2*t,s==='karteczki'?b*.85:a*.58)
         for(let q=0;q<=32;q++)outline.push([x-a/2*cos(PI*q/32),drop*sin(PI*q/32)])
       }
     }
   }
   outline.push([w,0],[w,b],[0,b])
   add(j===m?'Plecy':j?'Ścianka poprzeczna':'Front','wall',0,j*(D+t),H-b,outline)
 }
 wall(m)
 for(let j=m-1;j>=0;j--){
   const N=count(j),W=(w-(N+1)*t)/N,B=s==='spinacze'?H:height(j+1)
   if(W<3*t)fail('Zwiększ szerokość lub zmniejsz liczbę kolumn.')
   cells.unshift({N,W,D})
   for(let i=0;i<=N;i++){
     const profile=s==='spinacze'?[[0,B-f],[D,0],[D,B],[0,B]]:rect(D,B)
     add(i&&i<N?'Przegroda':'Bok','side',i*(W+t),t+j*(D+t),H-B,profile)
   }
   wall(j)
 }
 return layout(parts,p,{scene,cells})
}
function illustration({p,scene}){
 const {width:w,depth:d,height:h,ply:t}=p
 const polys=[]
 for(const {axis,x,y,z,body} of scene){
   const point=([a,b],l)=>{
     const [u,v,r]=axis==='base'?[a,b,l]:axis==='wall'?[a,l,b]:[l,a,b]
     return [round(x+u+.55*(y+v)),round(z+r-.58*(y+v)+.15*(x+u))]
   }
   const draw=(pts,color)=>polys.push('<polygon points="'+pts.join(' ')+'" fill="'+color+'"/>')
   const face=axis==='side'?t:0
   draw(body.map(q=>point(q,t-face)),'#d19a5e')
   body.forEach((q,i)=>{
     const r=body[(i+1)%body.length]
     draw([point(q,0),point(r,0),point(r,t),point(q,t)],r[0]>q[0]?'#ffdfaa':'#b5783e')
   })
   draw(body.map(q=>point(q,face)),{base:'#f8d499',wall:'#efbb77',side:'#ce8e4d'}[axis])
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 ${-.58*d-2} ${w+.55*d+4} ${h+.58*d+.15*w+4}" role="img" aria-label="${models[p.shape][0]}" stroke="#714322" stroke-width="${max(w,d,h)/480}" stroke-linejoin="round">${polys.join('')}</svg>`
}
function defaults(){
 const s=fields.shape.value,m=models[s]
 for(const [i,name] of ['width','depth','height','cols','rows','feature','second'].entries()){
   const el=fields[name]
   el.value=m[i+1]
   el.disabled=el.parentElement.hidden=!m[i+1]||name==='cols'&&m[4]===1||name==='rows'&&(m[5]===1||s==='zestaw')
 }
 fields.cols.previousElementSibling.textContent=s==='zestaw'?'Tylne komory':'Kolumny'
 fields.feature.previousElementSibling.textContent=s==='spinacze'?'Przód boku (mm)':'Wysokość frontu (mm)'
}
function filename(p){return 'organizer-'+p.shape}
function describe({p,cells},size){
 const rows=p.shape==='zestaw'?cells:[cells[0]]
 return '<strong>Organizer · '+size(p.width,p.depth,p.height)+'</strong><span>Liczba komór · '+cells.reduce((v,r)=>v+r.N,0)+' · wymiary komory (szer. × gł.)</span>'+
   rows.map(({W,D},i)=>'<span>'+(rows.length===1?'':i?'Tył · ':'Przód · ')+size(W,D)+'</span>').join('')
}
