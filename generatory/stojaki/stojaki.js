'use strict'
// Outside width, depth, height, shelf depth, lean from vertical, number of tiers.
const models={
 telefon:['Podstawka pod telefon',60,90,110,16,18,1],
 tablet:['Stojak na tablet',135,155,150,22,22,1],
 laptop:['Podstawka pod laptop',260,230,85,0,0,0],
 sluchawki:['Stojak na słuchawki',76,145,260,0,0,0],
 ksiazka:['Podpórka do czytania',265,210,210,48,26,1],
 winyl:['Stojak na okładkę winylu',180,138,195,14,12,1],
 talerz:['Stojak na talerz',104,140,146,24,16,1],
 wizytowki:['Stojak na wizytówki',65,72,48,22,12,1],
 pocztowki:['Ekspozytor na pocztówki',85,145,140,18,10,3],
 gry:['Stojak na pudełka gier',155,220,165,52,6,2],
 perfumy:['Schodki na perfumy',235,210,115,0,0,3],
 figurki:['Podest na figurki',300,240,148,0,0,4]
}
function build(p){
 const {width:w,depth:d,height:h,shape:s,ply:t,clearance:c,kerf:k,seat:a,angle,levels:n}=p
 const steps=['perfumy','figurki'].includes(s),tower=s==='sluchawki',ramp=s==='laptop'
 const fail=m=>{throw Error(m)}
 if(k>=t/2||c>t/4)fail('Zmniejsz kerf lub luz względem grubości sklejki.')
 if(w<6*t||d<14*t||h<9*t)fail('Powiększ stojak lub zmniejsz grubość sklejki.')
 const parts=[],holes=[],bars=[],caps=[]
 function add(name,body,slots=[]){
   parts.push({name,body:offset(body,k/2),holes:slots.map(q=>offset(q,-k/2)),lines:[]})
 }
 // A centred tenon on each end of each horizontal rail.
 function rail(x,y,b){
   const u=b/4
   holes.push(rect(2*u+c,t+c,x+u-c/2,y-c/2))
   bars.push({x,y,b})
   add('Poprzeczka',[[t,0],[w-t,0],[w-t,u],[w,u],[w,3*u],[w-t,3*u],[w-t,b],[t,b],[t,3*u],[0,3*u],[0,u],[t,u]])
 }
 function cap(x,y,b){
   caps.push({x,y,b})
   add('Półka naklejana',rect(w,b))
 }
 let profile
 const base=6*t
 if(tower){
   if(h<18*t)fail('Zwiększ wysokość kolumny.')
   const l=d*.28,r=d-l
   profile=[[0,h-base],[d*.38,h-base],[d*.38,base],[l,base],[l,t],[r,t],[r,base],[d*.62,base],[d*.62,h-base],[d,h-base],[d,h],[0,h]]
   cap(l,0,r-l)
   rail(l,3*t,r-l)
 }else if(ramp){
   if(h<12*t)fail('Zwiększ wysokość tylnej krawędzi.')
   profile=[[0,h-10*t],[2*t,h-10*t],[2*t,h-7*t],[d,0],[d,h],[0,h]]
 }else if(steps){
   if(d/n<5*t||h/n<7*t)fail('Zmniejsz liczbę stopni lub powiększ podest.')
   profile=[]
   for(let i=0;i<n;i++){
     const y=h-h*(i+1)/n
     profile.push([d*i/n,y+t],[d*(i+1)/n,y+t])
     cap(d*i/n,y,d/n)
   }
   profile.push([d,h],[0,h])
 }else{
   const rise=(h-base)/n,run=d/n,lip=min(4*t,rise*.52)
   const shift=rise*Math.tan(angle*PI/180)
   if(rise<3*t||run<4*t+a+shift)fail('Brakuje miejsca na oparcie. Zwiększ głębokość lub zmniejsz nachylenie, półkę albo liczbę poziomów.')
   profile=[]
   for(let i=0;i<n;i++){
     const x=i*run,y=h-base-i*rise
     profile.push([x,y-lip],[x+2*t,y-lip],[x+2*t,y],[x+2*t+a,y],[x+2*t+a+shift,y-rise])
     if(i+1<n)profile.push([x+run,y-rise])
   }
   profile.push([d,0],[d,h],[0,h])
 }
 // Leave the middle clear for a charging lead.
 const b=min(7*t,d*.32)
 rail(t,h-3*t,b)
 rail(d-b-t,h-3*t,b)
 add('Bok lewy',profile,holes)
 add('Bok prawy',profile,holes)
 return layout(parts,p,{profile,bars,caps,steps,tower,ramp})
}
function illustration({profile,bars,caps,p}){
 const {width:w,depth:d,height:h,ply:t}=p
 const sw=max(w,d,h)/460,edge='#714322'
 const proj=(z,x,y)=>[round(z+.72*x),round(y-.44*x+.17*z)]
 let svg=''
 function face(points,fill){
   svg+='<polygon points="'+points.map(q=>proj(...q)).join(' ')+'" fill="'+fill+'"/>'
 }
 function side(z){
   profile.forEach(([x,y],i)=>{
     const [a,b]=profile[(i+1)%profile.length]
     if(a>x||b<y)face([[z,x,y],[z+t,x,y],[z+t,a,b],[z,a,b]],a>x?'#ffe1ab':'#c1854d')
   })
   face(profile.map(([x,y])=>[z+t,x,y]),'#e5ad6a')
 }
 function board({x,y,b},l,r){
   face([[l,x,y],[r,x,y],[r,x+b,y],[l,x+b,y]],'#ffe0a6')
   face([[l,x,y],[r,x,y],[r,x,y+t],[l,x,y+t]],'#c18852')
   face([[r,x,y],[r,x+b,y],[r,x+b,y+t],[r,x,y+t]],'#dea365')
 }
 side(0)
 for(const bar of [...bars].reverse())board(bar,t,w-t)
 side(w-t)
 for(const {x,y,b} of bars)face(rect(b/2,t,x+b/4,y).map(([a,v])=>[w,a,v]),'#985a2e')
 for(const cap of [...caps].reverse())board(cap,0,w)
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 ${-.44*d-2} ${w+.72*d+4} ${h+.44*d+.17*w+4}" role="img" aria-label="${models[p.shape][0]}" stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round">${svg}</svg>`
}
function defaults(){
 const m=models[fields.shape.value]
 for(const [i,name] of ['width','depth','height','seat','angle','levels'].entries()){
   const el=fields[name]
   el.value=m[i+1]
   el.disabled=el.parentElement.hidden=name==='levels'?m[6]<2:['seat','angle'].includes(name)&&!m[4]
 }
}
function filename(p){return 'stojak-'+p.shape}
function describe({p,steps,tower,ramp},size){
 const {width:w,depth:d,height:h,ply:t,levels:n}=p
 const info=steps?'Półka · '+size(w,d/n):tower?'Podpora pałąka · '+size(w,d*.44):ramp?'Nachylenie · '+(Math.atan2(h-7*t,d-2*t)*180/PI).toFixed(1)+'°':'Głębokość podparcia · '+size(p.seat)
 return '<strong>Stojak · '+size(w,d,h)+'</strong><span>'+info+' · Rozstaw osi boków · '+size(w-t)+'</span>'
}
