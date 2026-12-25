'use strict'
// Width and height describe the print for frames, otherwise the assembled item.
const models={
 adres:['Numer domu z ulicą','sign',280,210,6,'24A | ul. Leśna'],
 ulica:['Szyld uliczny','sign',380,120,6,'Lipowa 12'],
 mieszkanie:['Numer mieszkania','sign',122,122,4,'18'],
 chmurka:['Chmurka z imieniem','sign',260,150,4,'Łucja'],
 klamka:['Zawieszka na klamkę','sign',100,235,52,'Cisza | Trwa nagranie'],
 drzwi:['Owalna tabliczka na drzwi','sign',235,116,4,'Pracownia'],
 luk:['Ramka z łukiem','frame',100,150,0,'Wakacje'],
 owal:['Ramka owalna','frame',130,180,0,'Babcia'],
 duet:['Ramka na dwa zdjęcia','frame',100,100,0,'Razem'],
 gory:['Panorama gór','sign',365,182,5,'Bieszczady'],
 rodzina:['Domek rodzinny','sign',285,245,5,'Nasz dom | Kowalscy'],
 slonce:['Słońce na ścianę','sign',245,245,4,'Dzień dobry'],
 doniczka:['Kwietnik pojedynczy','plant',140,106,98,'Monstera'],
 para:['Kwietnik podwójny','plant',260,92,100,'Zielony kąt'],
 ziola:['Zielnik na parapet','plant',355,85,91,'Zioła']
}
const ellipse=(x,y,a,b=a)=>arc(0,0,1,0,2*PI).map(([u,v])=>[x+a*u,y+b*v])
function build({names,...p}){
 const {width:w,height:h,depth:d,shape:s,ply:t,kerf:k,diameter:a,border:b,font}=p
 const group=models[s][1],parts=[],scene=[]
 const lines=font==='none'?['']:names.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 function fail(m){throw Error(m)}
 if(!lines.length||lines.length>30||lines.some(x=>x.length>70))fail('Podaj od 1 do 30 wpisów, maksymalnie 70 znaków każdy.')
 if(k>=t/2||k>min(w,h)*.012)fail('Zmniejsz kerf lub zwiększ wymiary projektu.')
 let W=w,H=h,info=''
 for(const [index,line] of lines.entries()){
   function add(name,body,holes=[],area=null){
     let engrave=[]
     if(area&&line){
       const rows=line.split('|').map(v=>v.trim())
       if(rows.length>2||rows.some(v=>!v))fail('Wpisz jeden tekst albo dwa niepuste napisy oddzielone znakiem |.')
       const [x,y,u,v]=area
       engrave=rows.length===1?inscription(line,font,area):[
         ...inscription(rows[0],font,[x,y-v*.20,u,v*.58]),
         ...inscription(rows[1],font,[x,y+v*.34,u,v*.31])]
     }
     if(!index)scene.push({body:clean(body),holes,engrave})
     parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   }
   if(group==='frame'){
     // 1 mm clearance per edge, 3 mm overlap on each side of the print.
     const n=s==='duet'?2:1,band=b+1
     if(b<2*t||min(w,h)<30||w/h>5||h/w>5)fail('Poszerz margines lub sprawdź proporcje zdjęcia.')
     W=n*(w+2)+(n+1)*b
     H=h+3*b+2
     const openings=[]
     for(let i=0;i<n;i++){
       const x=band+i*(w+2+b)
       const u=w-6,v=h-6,l=x+3,y=band+3
       if(s==='owal')openings.push(ellipse(x+w/2,band+h/2,u/2,v/2))
       else if(s==='luk')openings.push([[l,y+v],...arc(0,0,1,PI,2*PI).map(([r,z])=>[l+u*(1+r)/2,y+v*.35*(1+z)]),[l+u,y+v]])
       else openings.push(rect(u,v,l,y))
     }
     add('Front ramki',rect(W,H),openings,[W/2,H-b,W*.83,b*1.14])
     add('Plecy',rect(W,H))
     add('Dolna listwa',rect(W,2*b))
     for(let j=0;j<=n;j++)add('Pionowa listwa',rect(b,H-2*b))
     info='Okno · '+(w-6)+' × '+(h-6)+' mm · szczelina na zdjęcie '+t+' mm'
   }else if(group==='plant'){
     const n={doniczka:1,para:2,ziola:3}[s],step=(w-2*t)/n
     if(a<20||a+2*t>min(step,d-2*t)||h<7*t)fail('Zostaw wokół otworów miejsce na ścianki i przynajmniej jedną grubość sklejki zapasu.')
     add('Front',rect(w,h-2*t),[],[w/2,(h-2*t)/2,w*.78,(h-2*t)*.46])
     add('Płyta górna',rect(w,d),Array.from({length:n},(_,i)=>ellipse(t+step*(i+.5),d/2,a/2)))
     add('Dno',rect(w,d))
     add('Tył',rect(w,h-2*t))
     for(let i=0;i<2;i++)add('Bok',rect(d-2*t,h-2*t))
     info='Miejsca · '+n+' · od góry do dna '+round(h-t)+' mm'
   }else{
     let body,area=[50,50,68,48],mounts=[[8,50],[92,50]]
     const poly=q=>q.map(([x,y])=>[w*x/100,h*y/100])
     switch(s){
       case 'adres':
         body=poly([[0,25],[50,0],[100,25],[100,100],[0,100]])
         mounts=[[8,36],[92,36],[8,89],[92,89]];area=[50,58,68,62];break
       case 'ulica':
         body=poly([[0,20],[6,0],[94,0],[100,20],[100,80],[94,100],[6,100],[0,80]])
         area=[50,50,71,58];break
       case 'mieszkanie':
         body=poly([[28,0],[72,0],[100,28],[100,72],[72,100],[28,100],[0,72],[0,28]])
         area=[50,50,65,56];break
       case 'chmurka':
         body=poly([[0,63],[3,47],[10,37],[17,36],[22,20],[31,14],[38,17],[44,5],[54,0],[65,5],[72,22],[82,21],[89,31],[91,43],[98,51],[100,66],[97,83],[88,95],[71,96],[58,100],[42,96],[23,98],[9,92],[2,81]])
         mounts=[[28,33],[72,33]];area=[50,64,76,35];break
       case 'klamka':
         body=[[0,h],...arc(0,0,1,PI,2*PI).map(([x,y])=>[w*(1+x)/2,h*.25*(1+y)]),[w,h]]
         mounts=[[50,25]];area=[50,72,81,39];break
       case 'drzwi':body=ellipse(w/2,h/2,w/2,h/2);area=[50,50,68,49];break
       case 'gory':
         body=poly([[0,57],[19,12],[32,35],[49,0],[69,40],[81,18],[100,58],[100,100],[0,100]])
         mounts=[[19,39],[81,39]];area=[50,73,82,34];break
       case 'rodzina':
         body=poly([[0,36],[50,0],[71,15],[71,5],[84,5],[84,24.5],[100,36],[92,36],[92,100],[8,100],[8,36]])
         mounts=[[17,43],[83,43]];area=[50,69,65,39];break
       case 'slonce':
         body=Array.from({length:32},(_,i)=>{
           const r=i%2 ? .39 : .5
           return [w*(.5+r*sin(i*PI/16)),h*(.5-r*cos(i*PI/16))]
         })
         mounts=[[35,26],[65,26]];area=[50,53,60,30];break
     }
     const limit=s==='klamka'?min(w*.69,h*.36):min(w,h)*.085
     if(a>limit||a<=k+1||max(w/h,h/w)>6)fail('Sprawdź proporcje tabliczki i średnicę otworów. Maksymalna średnica to '+round(limit)+' mm.')
     const points=poly(mounts)
     add(models[s][0],body,points.map(([x,y])=>ellipse(x,y,a/2)),area.map((v,i)=>v*(i%2?h:w)/100))
     info='Otwory · '+points.length+' × Ø'+a+' mm'
     if(points.length>1)info+=' · rozstaw poziomy '+round(points[1][0]-points[0][0])+' mm'
   }
 }
 return layout(parts,p,{Wout:W,Hout:H,scene,group,info,count:lines.length})
}
function illustration({p,scene,group,Wout:w,Hout:h}){
 const {depth:d,shape:s,ply:t}=p
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 const face=(q,color)=>'<path d="'+path(q)+'" fill="'+color+'"/>'
 function panel(i,transform,fill){
   const {body,holes,engrave}=scene[i]
   return '<g transform="'+transform+'"><path fill="'+fill+'" fill-rule="evenodd" d="'+[body,...holes].map(path).join('')+'"/>'+(engrave.length?'<path stroke="none" fill="#613416" d="'+engrave.map(path).join('')+'"/>':'')+'</g>'
 }
 let art=panel(0,'','#f3c98d'),W=w,H=h
 if(group==='plant'){
   const dx=d*.48,dy=d*.55
   W+=dx;H+=dy
   art=face([[0,dy],[w,dy],[w,dy+h],[0,dy+h]],'#bd7d41')+
     face([[w,dy],[W,0],[W,h],[w,dy+h]],'#b47844')+
     face([[0,dy],[dx,0],[W,0],[w,dy]],'#714322')+
     panel(1,'matrix(1 0 -.48 .55 '+dx+' 0)','#ffdfa5')+
     panel(0,'translate(0 '+(dy+t)+')','#efbb77')
 }
 const pad=w*.03
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W+2*pad} ${H+2*pad}" role="img" aria-label="${models[s][0]}" stroke="#714322" stroke-width="${w/340}" stroke-linejoin="round">${art}</svg>`
}
function defaults(){
 const [,group,w,h,a,text]=models[fields.shape.value]
 fields.names.value=text
 fields.width.value=w
 fields.height.value=h
 fields.depth.value=145
 fields.diameter.value=a||5
 fields.border.value=16
 fields.diameter.previousElementSibling.textContent=group==='plant'?'Otwór doniczki (mm)':'Średnica otworu (mm)'
 for(const [name,hide] of Object.entries({depth:group!=='plant',diameter:!a,border:group!=='frame'})){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
 fields.width.previousElementSibling.textContent=group==='frame'?'Szerokość zdjęcia (mm)':'Szerokość (mm)'
 fields.height.previousElementSibling.textContent=group==='frame'?'Wysokość zdjęcia (mm)':'Wysokość (mm)'
}
function filename(p){return 'dekoracja-'+p.shape}
function describe({count,info,Wout,Hout,group,p},size){
 const dimensions=group==='plant'?size(Wout,p.depth,Hout):size(Wout,Hout)
 return '<strong>Wymiary · '+dimensions+'</strong><span>'+info+'</span>'+(count>1?'<span>Podgląd 1 z '+count+' · rozkrój całej serii</span>':'')
}
