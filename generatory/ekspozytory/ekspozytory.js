'use strict'
// Outside W,D,H, columns, rows, feature width, secondary dimension.
const models={
 kolczyki:['Panel na kolczyki',220,95,250,5,5,2,16],
 naszyjniki:['Wieszak na naszyjniki',260,145,340,7,1,6,20],
 breloki:['Haczyki na breloki',270,160,320,5,3,44,0],
 okulary:['Panel na okulary',195,190,340,1,4,22,135],
 spinki:['Wystawka na spinki',230,110,260,3,5,46,8],
 przypinki:['Panel na przypinki',180,85,200,5,5,2,0],
 ulotki:['Kieszeń na ulotki DL',114,56,170,1,1,65,0],
 katalogi:['Teczka na katalogi A4',228,85,255,1,1,110,0],
 broszury:['Podwójna kieszeń A5',321,70,180,2,1,68,0],
 wizytownik:['Wizytownik z przegrodami',294,48,49,3,1,22,0],
 szminki:['Wkład na pomadki',210,120,40,7,4,21,0],
 olejki:['Ekspozytor na olejki',235,150,34,5,3,34,0],
 probki:['Statyw na próbki',174,92,42,8,4,12,0],
 mydla:['Taca na mydełka',310,165,24,3,2,88,60],
 dlugopisy:['Stacja na długopisy',240,85,75,10,2,15,0]
}
const pockets=['ulotki','katalogi','broszury','wizytownik']
const trays=['szminki','olejki','probki','mydla','dlugopisy']
function build(p){
 const {width:w,depth:d,height:h,shape:s,ply:t,kerf:k,clearance:c,cols:n,rows:m,feature:a,second:b}=p
 const parts=[],scene=[]
 const fail=msg=>{throw Error(msg)}
 if(k>=t/2||(!pockets.includes(s)&&!trays.includes(s)&&c>t/4))fail('Zmniejsz kerf lub luz w stosunku do grubości materiału.')
 if(min(w,d)<6*t||h<5*t)fail('Powiększ ekspozytor lub wybierz cieńszą płytę.')
 // Position the same nominal contours in the assembly and on the cutting sheet.
 function add(name,axis,x,y,z,body,holes=[]){
   scene.push({axis,x,y,z,body,holes})
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[]})
 }
 const top=(...args)=>add(args[0],'top',...args.slice(1))
 const front=(...args)=>add(args[0],'front',...args.slice(1))
 const side=(...args)=>add(args[0],'side',...args.slice(1))
 let info
 if(pockets.includes(s)){
   const inner=(w-(n+1)*t)/n
   if(inner<10||a>h-2*t||a<2*t)fail('Sprawdź szerokość kieszeni i wysokość przedniej ścianki.')
   info='Wnętrze kieszeni · '+round(inner).toFixed(2)+' × '+round(d-2*t)+' mm'
   top('Dno',0,0,h-t,rect(w,d))
   front('Plecy',0,d-t,0,rect(w,h-t))
   for(let i=0;i<=n;i++)side(i&&i<n?'Przegroda':'Bok',i*(inner+t),t,0,[[0,h-t-a],[d-2*t,0],[d-2*t,h-t],[0,h-t]])
   front('Próg',0,0,h-t-a,rect(w,a))
 }else if(trays.includes(s)){
   const dx=(w-2*t)/n,dy=(d-2*t)/m,depth=s==='mydla'?b:a
   if(dx<a+2*t||dy<depth+2*t||min(a,depth)<=k+1)fail('Zmniejsz otwory lub liczbę miejsc. Między wycięciami potrzeba dwóch grubości płyty.')
   const holes=[]
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const x=t+dx*(i+.5),y=t+dy*(j+.5)
     holes.push(['mydla','szminki'].includes(s)?rect(a,depth,x-a/2,y-depth/2):arc(x,y,a/2,0,2*PI))
   }
   info=holes.length+' miejsc · głębokość do dna '+round(h-t)+' mm'
   top('Dno',0,0,h-t,rect(w,d))
   for(const y of [d-t,0])front('Listwa długa',0,y,t,rect(w,h-2*t))
   for(const x of [0,w-t])side('Listwa boczna',x,t,t,rect(d-2*t,h-2*t))
   top('Maskownica',0,0,0,rect(w,d),holes)
 }else{
   const H=h-t,Y=(d-t)/2,dx=w/n,dy=(H-4*t)/m
   if(w<12*t||h<10*t)fail('Zwiększ panel względem grubości sklejki.')
   const slot=(x,y,u,v)=>rect(u+c,v+c,x-c/2,y-c/2)
   top('Stopa',0,0,H,rect(w,d),[slot(w/6,Y,w/6,t),slot(2*w/3,Y,w/6,t)])
   const outline=[[0,0]],holes=[],hooks=[]
   if(s==='naszyjniki'){
     if(dx<a+2*t||b>H-4*t||b<t)fail('Zmniejsz liczbę lub głębokość nacięć.')
     for(let i=0;i<n;i++){
       const x=dx*(i+.5)-a/2
       outline.push([x,0],[x,b],[x+a,b],[x+a,0])
     }
   }else{
     const pair=['kolczyki','okulary'].includes(s),peg=s==='breloki',clip=s==='spinki'
     const u=peg?t:a,v=peg?3*t:clip?b:a
     if(dx<u+(pair?b:0)+2*t||dy<v+2*t||pair&&b<a+t||peg&&(a>Y||a<4*t)||min(u,v)<=k+.5)
       fail('Sprawdź rozstaw i wielkość wycięć. Haczyk musi mieścić się nad stopą i mieć długość co najmniej czterech grubości płyty.')
     for(let i=0;i<n;i++)for(let j=0;j<m;j++){
       const x=dx*(i+.5),y=t+dy*(j+.5)
       if(peg){
         holes.push(slot(x-t/2,y-1.5*t,t,3*t))
         hooks.push([x-t/2,Y-a,y-3*t])
       }else if(clip)holes.push(rect(a,b,x-a/2,y-b/2))
       else for(const delta of pair?[-b/2,b/2]:[0])holes.push(arc(x+delta,y,a/2,0,2*PI))
     }
   }
   outline.push([w,0],[w,H],[5*w/6,H],[5*w/6,h],[2*w/3,h],[2*w/3,H],[w/3,H],[w/3,h],[w/6,h],[w/6,H],[0,H])
   front('Panel',0,Y,0,outline,holes)
   for(const pos of hooks)side('Haczyk',...pos,[[0,0],[t,0],[t,2*t],[a,2*t],[a,1.5*t],[a+t,1.5*t],[a+t,4.5*t],[a,4.5*t],[a,4*t],[0,4*t]])
   info=n*m+' miejsc · rozstaw kolumn '+(n>1?dx.toFixed(1)+' mm':'—')
 }
 return layout(parts,p,{scene,info})
}
function illustration({p,scene}){
 const {width:w,depth:d,height:h,ply:t}=p
 const project=([x,y,z])=>[round(x+.49*y),round(z-.48*y+.11*x)]
 let svg=''
 for(const {axis,x,y,z,body,holes} of scene){
   const point=([a,b],l)=>project(axis==='top'?[x+a,y+b,z+l]:axis==='side'?[x+l,y+a,z+b]:[x+a,y+l,z+b])
   const plane=axis==='side'?t:0
   const path=(q,l)=>'M'+q.map(v=>point(v,l)).join('L')+'Z'
   // Draw exposed edges before the outward face.
   body.forEach((v,i)=>{
     const u=body[(i+1)%body.length]
     svg+='<polygon points="'+[point(v,0),point(u,0),point(u,t),point(v,t)].join(' ')+'" fill="#b77942"/>'
   })
   svg+='<path fill="'+({top:'#ffe0a6',side:'#d69a58',front:'#efbb77'}[axis])+'" d="'+path(body,plane)+'"/>'
   if(holes.length)svg+='<path fill="#704126" d="'+holes.map(q=>path(q,plane)).join('')+'"/>'
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 ${-.48*d-2} ${w+.49*d+4} ${h+.48*d+.11*w+4}" role="img" aria-label="${models[p.shape][0]}" stroke="#714322" stroke-width="${max(w,d,h)/500}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const s=fields.shape.value,m=models[s]
 for(const [i,name] of ['width','depth','height','cols','rows','feature','second'].entries()){
   const el=fields[name]
   el.value=m[i+1]
   el.disabled=el.parentElement.hidden=!m[i+1]||name==='rows'&&(pockets.includes(s)||s==='naszyjniki')
 }
 fields.feature.previousElementSibling.textContent=(pockets.includes(s)?'Wysokość progu':({naszyjniki:'Szerokość nacięcia',breloki:'Wysięg haczyka',spinki:'Szerokość szczeliny',szminki:'Bok otworu',mydla:'Szerokość otworu'}[s]||'Średnica otworu'))+' (mm)'
 fields.second.previousElementSibling.textContent=({naszyjniki:'Głębokość nacięcia',spinki:'Wysokość szczeliny',mydla:'Głębokość otworu'}[s]||'Rozstaw pary')+' (mm)'
 fields.clearance.disabled=fields.clearance.parentElement.hidden=pockets.includes(s)||trays.includes(s)
}
function filename(p){return 'ekspozytor-'+p.shape}
function describe({p,info},size){
 return '<strong>Ekspozytor · '+size(p.width,p.depth,p.height)+'</strong><span>'+info+'</span>'
}
