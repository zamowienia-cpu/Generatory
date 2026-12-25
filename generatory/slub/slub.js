'use strict'
// Model, group, width, height, stand depth / box depth / spike length, sample.
const models={
 luk:['Winietka z łukiem','flat',95,45,0,'Zofia'],
 serce:['Winietka serce','flat',90,75,0,'Łucja'],
 listek:['Winietka listek','flat',105,42,0,'Michał'],
 stol:['Numer stołu na podstawce','stand',112,155,64,'7'],
 romb:['Numer stołu Art Déco','stand',124,146,62,'12'],
 szesciokat:['Numer stołu w sześciokącie','stand',145,137,68,'3'],
 obraczki:['Pudełko na obrączki','box',96,38,86,'A & M'],
 dwie:['Szkatułka z przegrodą','box',145,42,82,'Ola i Jan'],
 dziekujemy:['Zawieszka na upominek','tag',68,40,0,'Dziękujemy'],
 butelka:['Bilecik na butelkę','tag',55,78,0,'Na zdrowie'],
 witamy:['Tablica powitalna','sign',420,290,0,'Julia i Adam'],
 menu:['Tabliczka na bufet','stand',164,92,55,'Słodki stół'],
 tort:['Topper z sercem','spike',145,115,80,'Ania i Piotr'],
 ciasto:['Topper na dwóch nóżkach','spike',172,77,85,'Młoda Para'],
 serwetka:['Pierścień na serwetkę','ring',79,92,0,'Maria']
}
function inscription(value,font,[x,y,w,h]){
 let cursor=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 const outlines=[]
 for(const ch of value.normalize('NFC')){
   const glyph=fonts[font][ch]||(ch==='♥'&&fonts.Sans[ch])
   if(!glyph)throw Error('Znak „'+ch+'” nie występuje w tym kroju.')
   const [advance,rings]=glyph
   for(const ring of rings)outlines.push(ring.map(([u,v])=>{
     const a=cursor+u
     left=min(left,a);right=max(right,a);top=min(top,v);bottom=max(bottom,v)
     return [a,v]
   }))
   cursor+=advance
 }
 if(!outlines.length)throw Error('Wpisz widoczny tekst lub wyłącz grawer.')
 const factor=min(w/(right-left),h/(bottom-top))
 if(factor*(bottom-top)<1.5)throw Error('Grawer poniżej 1,5 mm. Skróć napis lub powiększ dekorację.')
 return outlines.map(q=>q.map(([u,v])=>[x+(u-(left+right)/2)*factor,y+(v-(top+bottom)/2)*factor]))
}
function build(params){
 // Never embed the guest list as raw text in the SVG.
 const {names,...p}=params
 const {width:w,height:h,depth:d,shape:s,ply:t,kerf:k,clearance:c,font}=p
 const group=models[s][1],parts=[],scene=[]
 const lines=font==='none'?['']:names.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 const fail=m=>{throw Error(m)}
 if(!lines.length||lines.length>30||lines.some(x=>x.length>55))fail('Podaj od 1 do 30 wpisów, maksymalnie 55 znaków w wierszu.')
 if(k>=t/2||min(w,h)<k*50)fail('Zmniejsz kerf w stosunku do wymiarów i grubości materiału.')
 const circle=(x,y,r)=>arc(x,y,r,0,2*PI)
 const scaled=q=>q.map(([x,y])=>[w*x/100,h*y/100])
 const arch=()=>[[0,h],[0,h*.36],...arc(0,0,1,PI,2*PI).map(([x,y])=>[w*(x+1)/2,h*.36*(y+1)]),[w,h]]
 const heart=scaled([[0,27],[3,14],[12,3],[24,0],[36,3],[50,15],[64,3],[76,0],[88,3],[97,14],[100,27],[96,46],[50,100],[4,46]])
 let info=''
 for(const [index,text] of lines.entries()){
   function add(name,body,holes=[],area=null){
     const engrave=area&&text?inscription(text,font,area):[]
     if(!index)scene.push({body:clean(body),holes,engrave})
     parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   }
   let body=rect(w,h),holes=[],area=[w*.5,h*.52,w*.8,h*.43]
   if(group==='box'){
     if(min(w,d)<8*t||h<5*t||c>t/2)fail('Zwiększ pudełko lub zmniejsz grubość sklejki i luz wieka.')
     add('Wieko',rect(w,d),[],[w/2,d/2,w*.82,d*.55])
     add('Wkładka wieka',rect(w-2*t-2*c,d-2*t-2*c))
     add('Dno',rect(w,d))
     for(let i=0;i<2;i++){
       add('Front i tył',rect(w,h-2*t))
       add('Bok',rect(d-2*t,h-2*t))
     }
     if(s==='dwie')add('Przegroda',rect(d-2*t,h-3*t-c))
     const W=s==='dwie'?(w-3*t)/2:w-2*t
     info='Wnętrze komory · '+[W,d-2*t,h-3*t].map(round).join(' × ')+' mm'
     continue
   }
   if(s==='luk'||s==='stol'||s==='witamy')body=arch()
   if(s==='serce'||s==='tort'){
     body=heart
     area=[w*.5,h*.4,w*.70,h*.29]
   }
   if(s==='listek'){
     body=scaled([[0,50],[18,18],[36,3],[57,0],[78,12],[100,50],[78,88],[57,100],[36,97],[18,82]])
     area=[w*.5,h*.5,w*.66,h*.42]
   }
   if(group==='tag'||group==='sign'){
     const r=p.diameter/2
     if(r>min(w,h)*.07||2*r<=k+1)fail('Dopasuj średnicę otworu do wielkości tabliczki.')
     if(s==='dziekujemy'){
       body=scaled([[0,30],[14,0],[100,0],[100,100],[14,100],[0,70]])
       holes=[circle(w*.108,h/2,r)]
       area=[w*.58,h/2,w*.71,h*.46]
     }else if(s==='butelka'){
       body=arch()
       holes=[circle(w/2,h*.145,r)]
       area=[w/2,h*.61,w*.82,h*.44]
     }else{
       holes=[.22,.78].map(x=>circle(w*x,h*.24,r))
       area=[w/2,h*.59,w*.82,h*.41]
     }
   }
   if(group==='ring'){
     const r=p.diameter/2
     if(r>min(w*.39,h*.265)||r<8)fail('Otwór na serwetkę wymaga większej zawieszki lub innej średnicy.')
     body=arch()
     holes=[circle(w/2,h*.67,r)]
     area=[w/2,h*.235,w*.62,h*.19]
   }
   if(group==='spike'){
     const b=p.stick
     if(b>w*.14||b<2*k+2)fail('Zmień szerokość nóżki lub powiększ topper.')
     if(s==='tort'){
       const y=h*(1-.54*b/(.92*w))
       body=heart.slice(0,-2).concat([[w/2+b/2,y],[w/2+b/2,h+d],[w/2-b/2,h+d],[w/2-b/2,y]],[heart.at(-1)])
     }else{
       body=scaled([[0,100],[0,0],[100,0],[100,100]])
       for(const x of [w*.77,w*.23])body.push([x+b/2,h],[x+b/2,h+d],[x-b/2,h+d],[x-b/2,h])
     }
     info='Użyj osłonek dopuszczonych do kontaktu z żywnością.'
   }
   if(group==='stand'){
     if(min(w,d)<6*t||c>t/2)fail('Powiększ podstawę lub zmniejsz luz i grubość płyty.')
     if(s==='romb')body=scaled([[0,100],[0,22],[16,22],[16,11],[32,11],[32,0],[68,0],[68,11],[84,11],[84,22],[100,22],[100,100]])
     if(s==='szesciokat')body=scaled([[25,100],[0,50],[25,0],[75,0],[100,50],[75,100]])
     if(s==='menu')body=scaled([[0,100],[0,12],[8,0],[92,0],[100,12],[100,100]])
     const u=w*.32,L=(w-u)/2,R=w-L
     body.push([R,h],[R,h+t],[L,h+t],[L,h])
     area=[w*.5,h*.55,w*.64,h*.5]
     add('Tabliczka',body,holes,area)
     add('Podstawka',rect(w,d),[rect(u+c,t+c,L-c/2,(d-t-c)/2)])
     info='Gniazdo · '+round(u+c)+' × '+round(t+c)+' mm'
   }else add(models[s][0],body,holes,area)
 }
 return layout(parts,p,{scene,info,group,count:lines.length})
}
function illustration({p,scene,group}){
 const {width:w,depth:d,height:h,shape:s,ply:t}=p
 const path=q=>'M'+q.map(pt=>pt.map(round)).join('L')+'Z'
 const {body,holes,engrave}=scene[0]
 let bg='',matrix='',box=[0,0,w,max(...body.map(q=>q[1]))]
 const face=(q,color)=>'<path d="'+path(q)+'" fill="'+color+'"/>'
 if(group==='stand'){
   bg=face([[0,h+d*.18],[w,h+d*.18],[w+d*.46,h-d*.18],[d*.46,h-d*.18]],'#d69a58')
   matrix='translate('+d*.23+' '+(-t)+')'
   box=[0,-t,w+d*.46,h+d*.18+t]
 }else if(group==='box'){
   const dx=d*.48,dy=d*.55
   bg=face([[0,dy],[w,dy],[w,dy+h],[0,dy+h]],'#dea061')+face([[w,dy],[w+dx,0],[w+dx,h],[w,dy+h]],'#be7e43')+face([[0,dy],[w,dy],[w+dx,0],[w+dx,t],[w,dy+t],[0,dy+t]],'#bd7d41')
   matrix='matrix(1 0 -.48 .55 '+dx+' 0)'
   box=[0,0,w+dx,h+dy]
 }
 const pad=w*.03
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.map((n,i)=>n+(i<2?-pad:2*pad)).join(' ')}" role="img" aria-label="${models[s][0]}" stroke="#714322" stroke-width="${w/340}" stroke-linejoin="round">${bg}<g transform="${matrix}"><path fill="#f3c98d" fill-rule="evenodd" d="${[body,...holes].map(path).join('')}"/>${engrave.length?'<path stroke="none" fill="#613416" d="'+engrave.map(path).join('')+'"/>':''}</g></svg>`
}
function defaults(){
 const [,group,w,h,d,text]=models[fields.shape.value]
 fields.names.value=text
 fields.width.value=w
 fields.height.value=h
 fields.depth.value=d||60
 fields.diameter.value=group==='ring'?42:group==='sign'?8:4
 fields.clearance.value=group==='box' ? .4 : .1
 fields.depth.previousElementSibling.textContent=({stand:'Głębokość stopy',box:'Głębokość pudełka',spike:'Długość nóżki'}[group]||'Głębokość')+' (mm)'
 fields.clearance.previousElementSibling.textContent=group==='box'?'Luz wieka na stronę (mm)':'Luz gniazda (mm)'
 for(const [name,hide] of Object.entries({depth:!d,stick:group!=='spike',diameter:!['sign','ring','tag'].includes(group),clearance:!['stand','box'].includes(group)})){
   fields[name].disabled=fields[name].parentElement.hidden=hide
 }
}
function filename(p){return 'slub-'+p.shape}
function describe({count,info},size){
 return '<strong>Liczba projektów · '+count+'</strong>'+(count>1?'<span>Podgląd pierwszej sztuki. Rozkrój zawiera całą serię.</span>':'')+(info?'<span>'+info+'</span>':'')
}
