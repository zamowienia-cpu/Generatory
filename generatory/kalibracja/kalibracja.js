'use strict'
const models={
 kerf:['Pomiar kerfu',{square:30,rim:10}],
 zabki:['Pasowanie ząbków',{ply:3,tooth:7,kerf:.15,start:-.1,step:.05,count:5}],
 otwory:['Średnice otworów',{diameter:6,step:.1,count:7,kerf:.15}],
 giecie:['Gięcie sklejki',{pitch:1.6,increment:.4,count:4,bridge:2,length:16,kerf:.15}],
 grawer:['Matryca grawerowania',{power:10,powerStep:5,cols:5,speed:100,speedStep:50,rows:5,cell:10}]
}
function defaults(){
 const id=fields.shape.value,settings=models[id][1]
 for(const input of form.querySelectorAll('input')){
   input.parentElement.hidden=input.disabled=!Object.hasOwn(settings,input.name)
   input.value=settings[input.name]??input.min
 }
 fields.count.step=id==='otwory'?2:1
 fields.count.min=id==='otwory'?3:2
 fields.stroke.parentElement.hidden=id==='grawer'
 document.querySelector('#measure').hidden=id!=='kerf'
 document.querySelector('#matrixNote').hidden=id!=='grawer'
}
function filename(p){return 'kalibracja-'+p.shape}
function describe({info}){return '<strong>'+info+'</strong>'}
const label=(s,x,y,w,h=4)=>inscription(s,'Sans',[x,y,w,h])
const dPath=a=>'M'+a.map(pt=>pt.map(round).join(',')).join('L')
function matrix(p){
 const {power,powerStep,cols,speed,speedStep,rows,cell}=p
 if(power+(cols-1)*powerStep>100)throw Error('Ostatnia kolumna przekracza 100%. Zmniejsz moc początkową, krok lub liczbę kolumn.')
 const dx=max(15,cell+4),dy=cell+4,W=24+cols*dx,H=17+rows*dy
 const marks=label('mm/s',11,10,16)
 let cells=''
 for(let i=0;i<cols;i++)marks.push(...label((power+i*powerStep)+'%',24+(i+.5)*dx,10,dx-2))
 for(let j=0;j<rows;j++){
   const v=speed+j*speedStep,y=17+j*dy
   marks.push(...label(String(v),11,y+dy/2,18))
   for(let i=0;i<cols;i++){
     const m=power+i*powerStep,x=24+i*dx+(dx-cell)/2
     cells+='<path id="p'+m+'-v'+v+'" stroke="none" fill="#000000" d="'+dPath(rect(cell,cell,x,y+2))+'Z"><title>'+m+'% · '+v+' mm/s</title></path>'
   }
 }
 const paths='<path stroke="none" fill="#174d9b" d="'+marks.map(a=>dPath(a)+'Z').join('')+'"/>'+cells
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><desc>Wygenerowano dzięki www.fajnafabryka.pl · Przypisz moc i prędkość ręcznie</desc>${paths}</svg>`
 return {p,W,H,paths,svg,parts:[{name:'Matryca',w:W,h:H}],info:'Liczba pól · '+cols*rows+' · moc (%) × prędkość (mm/s)'}
}
function build(p){
 if(p.shape==='grawer')return matrix(p)
 const parts=[],k=p.kerf/2
 let info,rowWidth=0
 const add=(name,body,engrave,holes=[],lines=[])=>parts.push({name,body:offset(body,k),holes,lines,engrave})
 if(p.shape==='kerf'){
   const {square:a,rim:r}=p,w=a+2*r
   info='Bez kompensacji · zmierz otwór i wkładkę'
   add('Ramka z wkładką',rect(w,w),[...label('KERF',w/2,r/2,w-4,r-3),...label(a+' mm',w/2,w/2,a-4)], [rect(a,a,r,r)])
 }else if(p.shape==='otwory'){
   const {diameter,step,count}=p,mid=(count-1)/2
   const smallest=diameter-mid*step,largest=diameter+mid*step
   if(smallest-p.kerf<.5)throw Error('Najmniejsza średnica po kompensacji musi mieć co najmniej 0,5 mm.')
   const dx=max(20,largest+5),h=largest+18,holes=[],marks=[]
   for(let i=0;i<count;i++){
     const x=dx*(i+.5),d=diameter+(i-mid)*step,r=d/2-k
     holes.push(arc(x,largest/2+4,r,0,2*PI).slice(0,-1))
     marks.push(...label(d.toFixed(2),x,h-7,dx-3))
   }
   info='Średnice nominalne · '+round(smallest)+' – '+round(largest)+' mm'
   add('Wzornik',rect(dx*count,h),marks,holes)
 }else if(p.shape==='zabki'){
   const {ply,tooth:t,count,start,step}=p,w=7*t,h=17+ply
   rowWidth=2*(w+p.kerf)+5
   for(let i=0;i<count;i++){
     const gap=round(start+i*step)
     if(t-Math.abs(gap)-p.kerf<1)throw Error('Zwiększ szerokość ząbka albo zmniejsz zakres luzu.')
     // Three fixed fingers on A. Widen each matching recess on B by the total clearance.
     const a=[[0,ply]],b=[[0,0]]
     for(const j of [1,3,5]){
       const x=t*j,u=x-gap/2,v=x+t+gap/2
       a.push([x,ply],[x,0],[x+t,0],[x+t,ply])
       b.push([u,0],[u,ply],[v,ply],[v,0])
     }
     for(const [key,edge] of [['A',a],['B',b]]){
       const text=key+' '+gap.toFixed(2)
       add(text,[...edge,[w,edge[0][1]],[w,h],[0,h]],label(text,w/2,h-8,w-4))
     }
   }
   info='Pary A i B · '+count+' szt. · luz całkowity w mm'
 }else{
   const {count,pitch,increment,bridge,length}=p,w=86,h=3*length+2*bridge+6
   if(bridge>=length/2||min(bridge,pitch)<=p.kerf+.2)throw Error('Mostek musi być krótszy niż pół nacięcia. Mostek i rozstaw muszą przekraczać kerf o ponad 0,2 mm.')
   rowWidth=2*(w+p.kerf)+5
   for(let i=0;i<count;i++){
     const spacing=pitch+i*increment,lines=[],n=floor(46/spacing)+1,period=length+bridge
     for(let j=0;j<n;j++){
       const x=w/2+(j-(n-1)/2)*spacing
       for(let y=3-(j%2)*period/2;y<h-3;y+=period){
         const lo=max(3,y),hi=min(h-3,y+length)
         if(hi-lo>.1)lines.push([[x,lo],[x,hi]])
       }
     }
     const text=spacing.toFixed(2)
     add('Rozstaw '+text,rect(w,h),label(text,10,h/2,16),[],lines)
   }
   info='Paski · '+count+' szt. · rozstaw osi nacięć w mm'
 }
 return layout(parts,p,{rowWidth,info})
}
function illustration({W,H,parts,paths,p}){
 const svgStart=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${models[p.shape][0]}">`
 if(p.shape==='grawer')return svgStart+paths.replaceAll('#000000','#945b29').replaceAll('#174d9b','#573519')+'</svg>'
 const doc=new DOMParser().parseFromString('<svg>'+paths+'</svg>','image/svg+xml')
 for(const group of doc.querySelectorAll('g')){
   const cuts=group.querySelectorAll('path:not([fill])')
   const body=cuts[cuts.length-1]
   body.setAttribute('fill','#f7cb8f')
   group.prepend(body)
   group.append(group.querySelector('path[stroke=none]'))
   if(p.shape==='otwory'||p.shape==='kerf')for(const hole of [...cuts].slice(0,-1))hole.setAttribute('fill',p.shape==='kerf'?'#ffebc5':'white')
 }
 return svgStart+'<g stroke="#75421c" stroke-width="'+max(W,H)/470+'" fill="none">'+doc.documentElement.innerHTML.replaceAll('#174d9b','#563216')+'</g></svg>'
}
const measure=document.querySelector('#measure')
measure.oninput=()=>{
 const [hole,plug]=Array.from(measure.querySelectorAll('input'),input=>input.valueAsNumber)
 const result=measure.querySelector('output')
 result.textContent=!Number.isFinite(hole+plug)?'Wpisz oba pomiary w mm.':
   plug<=0||hole<=plug?'Otwór musi być większy od wkładki. Sprawdź pomiary.':'Pełny kerf · '+round((hole-plug)/2)+' mm'
}
