'use strict'
// Name, width, depth and height of one bottle, columns, rows, construction, front.
const models={
 wino:['Wino z wiekiem',78,78,320,1,1,'lid','plain'],
 duet:['Duet z oknami',80,80,315,2,1,'lid','arch'],
 whisky:['Whisky z medalionem',108,85,255,1,1,'lid','circle'],
 trio:['Trzy wina',82,82,315,3,1,'lid','plain'],
 sznur:['Wino ze sznurkiem',78,78,320,1,1,'rope','arch'],
 para:['Dwie butelki ze sznurkiem',86,86,305,2,1,'rope','plain'],
 cztery:['Nosidło na 4 butelki',68,68,240,2,2,'handle','circle'],
 szesc:['Nosidło na 6 butelek',70,70,255,3,2,'handle','plain'],
 piwo:['Skrzynka na 6 piw',70,70,250,3,2,'crate','slits'],
 dwanascie:['Skrzynka na 12 butelek',62,62,220,4,3,'crate','plain']
}
function capsule(x,y,w,h){
 const r=min(w,h)/2
 return w>=h?[...arc(x+w-r,y+r,r,-PI/2,PI/2),...arc(x+r,y+r,r,PI/2,3*PI/2)]:
 [...arc(x+r,y+r,r,PI,2*PI),...arc(x+r,y+h-r,r,0,PI)]
}
function build(p){
 const {width,depth,height,ply:t,kerf:k,clearance:c,shape:s}=p
 const [,,,,cols,rows,kind,style]=models[s]
 const lid=kind==='lid',handle=kind==='handle',crate=kind==='crate'
 const w=width+2*c,d=depth+2*c,W=cols*(w+t)+t,D=rows*(d+t)+t
 const h=lid?height+c+t:kind==='rope'?height+c+32:max(84,height*.58)
 const H=handle?height+c+72:h
 if(k>=t/2)throw Error('Zmniejsz kerf do wartości poniżej połowy grubości płyty.')
 if(handle&&W-2*t<120)throw Error('Uchwyt wymaga co najmniej 120 mm między bokami.')
 if(crate&&D<120)throw Error('Zwiększ głębokość komór. Uchwyty wymagają 120 mm.')
 const parts=[],faces=[]
 // Origin at the front left corner of the floor. Local Y points down on vertical panels.
 function add(name,body,holes,map,color){
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
   if(map)faces.push({rings:[body,...holes],map,color})
 }
 const front=(y,top=h)=>([a,b])=>[a,y,top-b]
 const side=x=>([a,b])=>[x,a,h-b]
 const top=z=>([a,b])=>[a,b,z]
 const wood='#edb676',pale='#ffdfa8',dark='#b7733d'
 const grip=(a,y)=>capsule(a/2-43,y,86,28)
 const ends=crate?[grip(D,17)]:kind==='rope'?[.28,.72].map(q=>arc(D*q,16,4,0,2*PI)):[]
 add('Dno',rect(W,D),[],top(0),dark)
 add('Tył',rect(W-2*t,h,t),[],front(D-t),'#ae6938')
 add('Lewy bok',rect(D,h),ends,side(0),dark)
 for(let row=rows-1;row>=0;row--){
   const y=t+row*(d+t)
   if(row>0){
     const length=W-2*t
     const panel=handle?[[t,H-h],[t+15,0],[W-t-15,0],[W-t,H-h],[W-t,H],[t,H]]:rect(length,h,t)
     add(handle?'Przegroda z uchwytem':'Długa przegroda',panel,handle?[grip(W,18)]:[],front(y-t,H),pale)
   }
   for(let j=1;j<cols;j++)add('Krótka przegroda',rect(d,h,y),[],side(j*(w+t)),wood)
 }
 add('Prawy bok',rect(D,h),ends,side(W),dark)
 const windows=[]
 for(let j=0;j<cols;j++){
   const x=t+w/2+j*(w+t)
   if(style==='arch')windows.push(capsule(x-w*.29,h*.24,w*.58,h*.58))
   if(style==='circle')windows.push(arc(x,h*.55,min(w,h)*.3,0,2*PI))
   if(style==='slits')for(let i=0;i<3;i++)windows.push(capsule(x-w*.34,h*(.22+i*.23),w*.68,9))
 }
 add('Front',rect(W-2*t,h,t),windows,front(0),wood)
 if(lid){
   add('Wieko',rect(W,D),[],top(h+t),pale)
   for(let i=0;i<cols;i++)add('Wkładka wieka',rect(w-1,d-1),[])
 }
 return layout(parts,p,{faces,outer:[W,D,H+t+(lid?t:0)],cols,rows,w,d})
}
function illustration({faces,outer:[W,D,H],p}){
 const pad=4
 const project=([x,y,z])=>[x+.52*y,H-z+.35*(D-y)+.13*x].map(round)
 const paths=faces.map(({rings,map,color})=>{
   const d=rings.map(r=>'M'+r.map(q=>project(map(q))).join('L')+'Z').join('')
   return '<path fill="'+color+'" d="'+d+'"/>'
 }).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${W+D*.52+2*pad} ${H+D*.35+W*.13+2*pad}" stroke="#724022" stroke-width="${max(W,D,H)/320}" stroke-linejoin="round" fill-rule="evenodd" aria-label="${models[p.shape][0]}" role="img">${paths}</svg>`
}
// UI
function defaults(){
 for(const [i,name] of ['width','depth','height'].entries())fields[name].value=models[fields.shape.value][i+1]
}
function describe({outer,cols,rows,w,d},size){
 return '<strong>Gabaryty · '+size(...outer)+'</strong><span>Komory · '+cols*rows+' szt. po '+size(w,d)+'</span>'
}
function filename(p){return 'butelki-'+p.shape}
