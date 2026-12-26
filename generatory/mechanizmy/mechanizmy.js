'use strict'
const gears=['para','posrednie','reduktor','planety']
const belts=['pas','krzyz','stopnie']
const gearsSpec=['Moduł (mm)',2.5,2,5,'Zęby małego koła',20,18,32,2]
const beltSpec=['Mały promień (mm)',28,20,60,'Rozstaw osi (× promień)',4,4,7]
const models={
 para:['Para kół',...gearsSpec],posrednie:['Koło pośrednie',...gearsSpec],
 reduktor:['Reduktor 4 do 1',...gearsSpec],planety:['Koła planetarne',...gearsSpec],
 pas:['Pas otwarty',...beltSpec],krzyz:['Pas skrzyżowany',...beltSpec],stopnie:['Koła stopniowe',...beltSpec],
 korba:['Korba regulowana','Ramię (mm)',80,60,160],
 beben:['Bęben z korbą','Promień rdzenia (mm)',32,20,70,'Warstwy rdzenia',4,2,10],
 suwak:['Korbowód','Promień korby (mm)',30,20,55,'Długość cięgna (× promień)',4,4,7],
 jarzmo:['Jarzmo szkockie','Promień korby (mm)',28,20,55],
 wahacz:['Wahacz','Promień korby (mm)',30,20,60],
 rownolegle:['Równoległobok','Ramię (mm)',75,40,120],
 mimosrod:['Mimośród','Promień tarczy (mm)',45,30,75,'Przesunięcie osi (%)',25,10,40],
 elipsa:['Elipsa','Duża półoś (mm)',55,35,90,'Mała półoś (%)',65,50,90]
}
const tau=2*PI
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const polar=(r,a)=>[r*cos(a),r*sin(a)]
const circle=(r,x=0,y=0)=>arc(x,y,r,0,tau)
const capsule=(l,r)=>[...arc(l,0,r,-PI/2,PI/2),...arc(0,0,r,PI/2,PI*1.5)]
const colors=['#f3d9a8','#70b8aa','#ef9764','#eac05f','#95b8da']
const degrees=a=>a*180/PI
const mm=x=>+x.toFixed(2)+' mm'
// External 20 degree involutes. Split the backlash equally between the wheels.
function toothWheel(z,m,play){
 const r=m*z/2,base=r*cos(PI/9),root=r-1.25*m,tip=r+m
 const inv=t=>t-Math.atan(t)
 const half=PI/(2*z)-play/(4*r)+inv(Math.tan(PI/9))
 const param=v=>Math.sqrt(max(0,(v/base)**2-1))
 const flank=seq(13,i=>{
   const t=param(root)+(param(tip)-param(root))*i/12
   return [base*Math.sqrt(1+t*t),half-inv(t)]
 })
 if(root<base)flank.unshift([root,half])
 const period=tau/z,top=flank.at(-1)[1],foot=flank[0][1]
 return seq(z,i=>{
   const a=i*period
   return [...flank.map(([v,b])=>polar(v,a-b)),
     ...seq(3,j=>polar(tip,a+top*(j-1)/2)),
     ...flank.slice().reverse().map(([v,b])=>polar(v,a+b)),
     ...seq(3,j=>polar(root,a+foot+(period-2*foot)*(j+1)/4))]
 }).flat()
}
function build(p){
 const {shape:s,width:u,qty:n,bore:b,kerf:k,clearance:c,ply:t}=p
 if(k>min(.45,t*.35)||gears.includes(s)&&k>u*.15)throw Error('Zmniejsz kerf. Maksimum to 0,45 mm, 35% grubości i 15% modułu koła.')
 const parts=[],scene=[],r=b/2,R=r+5,hole=circle(r)
 let info='',bounds,lines=[]
 function part(name,body,holes=[],color=1,pose=()=>[0,0,0],engrave=[],visible=true){
   parts.push({name,body:offset(body,k/2),holes:holes.map(q=>offset(q,-k/2)),lines:[],engrave})
   if(visible)scene.push({name,body,holes,engrave,color,pose})
 }
 const fixed=(x,y,a=0)=>()=>[x,y,a]
 const link=(name,l,color,pose)=>part(name,capsule(l,R),[hole,circle(r,l)],color,pose)
 function support(xs){
   part('Listwa osi',capsule(xs.at(-1),R+5),xs.map(x=>circle(r,x)),0)
 }
 function rotor(name,q,color,pose,radius){
   part(name,q,[hole],color,pose,[circle(1.7,radius*.62)])
 }
 if(gears.includes(s)){
   const d=n*u,step=d*1.5
   function wheel(z,x,angle,color){
     rotor('Koło Z'+z,toothWheel(z,u,c),color,typeof x==='function'?x:a=>[x,0,angle(a)],z*u/2)
   }
   if(s==='planety'){
     const positions=seq(3,i=>polar(d,tau*i/3))
     part('Jarzmo satelitów',circle(d+R),[hole,...positions.map(([x,y])=>circle(r,x,y))],0,a=>[0,0,a])
     wheel(n,0,()=>0,2)
     positions.forEach((v,i)=>wheel(n,a=>{
       const angle=a+i*tau/3
       return [...polar(d,angle),2*angle+PI/n]
     },null,i===1?4:1))
     bounds=[-1.7*d,-1.7*d,3.4*d,3.4*d]
     info='4 × Z'+n+' · promień orbity '+mm(d)+' · słońce nieruchome'
   }else{
     const last=s==='para'?step:s==='posrednie'?d+step:2*step
     support(s==='para'?[0,last]:[0,s==='posrednie'?d:step,last])
     wheel(n,0,a=>a,1)
     let angle=a=>a
     if(s==='posrednie'){
       angle=a=>PI/n-a
       wheel(n,d,angle,3)
     }
     if(s==='reduktor'){
       angle=a=>PI/(2*n)-a/2
       wheel(2*n,step,angle,3)
       wheel(n,step,angle,4)
     }
     wheel(2*n,last,a=>PI/(2*n)-angle(a)/2,2)
     bounds=[-.7*d,-1.2*d,last+1.9*d,2.4*d]
     info='Z'+n+' → Z'+2*n+' · '+(s==='reduktor'?'4:1':'2:1')+' · rozstaw '+(s==='posrednie'?mm(d)+' + ':s==='reduktor'?'2 × ':'')+mm(step)
   }
 }else if(belts.includes(s)){
   const D=n*u,v=u*1.5,reverse=s==='krzyz',diff=reverse?v+u:v-u
   const beta=Math.asin(diff/D),length=2*Math.sqrt(D*D-diff*diff)+PI*(u+v)+2*diff*beta
   support([0,D])
   function spool(x,radius,rate,color,top){
     const pose=a=>[x,0,rate*a]
     part('Policzek Ø '+2*(radius+4),circle(radius+4),[hole],color,pose,[],false)
     part('Rdzeń Ø '+2*radius,circle(radius),[hole],color,pose,[],false)
     rotor('Policzek Ø '+2*(radius+4),circle(radius+4),top?4:color,pose,radius)
   }
   const rate=(reverse?-1:1)*u/v
   spool(0,u,1,1);spool(D,v,rate,2)
   if(s==='stopnie'){spool(0,v,1,1,true);spool(D,u,rate,2,true)}
   const slope=(reverse?1:-1)*diff/D
   for(const sign of [-1,1]){
     const y=sign*cos(beta),end=reverse?-v:v
     lines.push([[slope*u,y*u],[D+slope*end,y*end]])
   }
   bounds=[-2*u,-2*u,D+4*u,4*u]
   info='Pas ok. '+mm(length)+' · rozstaw '+mm(D)+' · rowek '+mm(t)+' · '+(s==='stopnie'?'3:2 lub 2:3':'3:2')
 }else if(s==='korba'||s==='beben'){
   const crank=s==='korba',L=crank?u:2*u
   if(!crank){
     for(let i=0;i<n;i++)part('Rdzeń',circle(u),[hole],0,fixed(0,0),[],false)
     for(let i=0;i<2;i++)part('Policzek bębna',circle(u+7),[hole],3,a=>[0,0,a],[],i===1)
   }
   const xs=crank?[0,L/2,.75*L,L]:[0,L]
   part('Ramię korby',capsule(L,R),xs.map(x=>circle(r,x)),1,a=>[0,0,a])
   bounds=[-L-12,-L-12,2*L+24,2*L+24]
   info=crank?'Promienie '+xs.slice(1).map(mm).join(' / '):'Szerokość '+mm(t*n)+' · zwój ok. '+mm(tau*u)
 }else if(s==='wahacz'||s==='rownolegle'){
   const parallel=s==='rownolegle',D=parallel?2*u:4*u,L=parallel?D:3.5*u,B=parallel?u:2.5*u
   support([0,D])
   function positions(a){
     const angle=parallel?-a:a,[x,y]=polar(u,angle)
     const distance=hypot(D-x,y)
     const direction=parallel?0:Math.atan2(-y,D-x)-Math.acos((distance**2+L**2-B**2)/(2*distance*L))
     return {x,y,direction,angle,out:Math.atan2(y+L*sin(direction),x+L*cos(direction)-D)}
   }
   link('Ramię wejściowe',u,1,a=>[0,0,positions(a).angle])
   link('Ramię wyjściowe',B,2,a=>[D,0,positions(a).out])
   link('Łącznik',L,3,a=>{const q=positions(a);return [q.x,q.y,q.direction]})
   bounds=[-u-14,-B-14,D+u+B+28,B+u+28]
   info='Rozstaw osi '+mm(D)+' · łącznik '+mm(L)+' · wyjście '+mm(B)
 }else if(s==='suwak'||s==='jarzmo'){
   const slot=s==='jarzmo',D=slot?3*u:n*u,guideX=slot?2*u:D-u-18
   const guideL=slot?2*u:2*u+36,gap=12+c
   const rails=[-gap-9,gap]
   part('Podstawa',rect(guideX+guideL+32,56,-20,-28),[hole],0,fixed(0,0),
     rails.map(y=>rect(guideL-4,1,guideX+2,y+4)))
   rails.forEach(y=>part('Prowadnica',rect(guideL,9),[],0,fixed(guideX,y)))
   link('Korba',u,1,a=>[0,0,a])
   if(slot){
     const groove=capsule(2*u+2,r+c).map(([x,y])=>[-y,x-u-1])
     part('Wodzik',rect(24,2*u+26,-12,-u-13),[groove],2,a=>[u*cos(a),0,0])
     part('Ramię wodzika',rect(4*u,24,0,-12),[],3,a=>[u*cos(a)+r+c+1,0,0])
   }else{
     const target=a=>u*cos(a)+Math.sqrt(D*D-(u*sin(a))**2)
     part('Suwak',rect(32,24,-16,-12),[hole],2,a=>[target(a),0,0])
     link('Korbowód',D,3,a=>[...polar(u,a),-Math.asin(u*sin(a)/D)])
   }
   bounds=[-u-18,-u-20,(slot?6*u+42:D+2*u+56),2*u+40]
   info='Skok '+mm(2*u)+' · dystans prowadnic w świetle '+mm(2*gap)
 }else{
   const eccentric=s==='mimosrod',v=u*n/100,high=eccentric?u+v:u,low=eccentric?u-v:v
   const half=.65*u,guideY=-high-58
   const rails=[-19-c,10+c]
   part('Podstawa',rect(52,high+80,-26,guideY-6),[hole],0,fixed(0,0),
     rails.map(x=>rect(1,36,x+4,guideY+2)))
   rails.forEach(x=>part('Prowadnica',rect(9,40),[],0,fixed(x,guideY)))
   const q=eccentric?circle(u,v):seq(240,i=>[u*cos(tau*i/240),v*sin(tau*i/240)])
   part('Krzywka',q,[hole],1,a=>[0,0,a],[circle(2,u*.6)])
   const H=high-low+68
   const follower=[[-10,-H],[10,-H],[10,-10],[half,-10],[half,0],[-half,0],[-half,-10],[-10,-10]]
   part('Popychacz',follower,[],2,a=>[0,eccentric?v*sin(a)-u:-hypot(u*sin(a),v*cos(a)),0])
   bounds=[-high-10,-H-high-10,2*high+20,H+2*high+20]
   info='Skok '+mm(high-low)+' · '+(eccentric?'1 cykl':'2 cykle')+' na obrót'
 }
 return layout(parts,p,{scene,bounds,info,lines,rowWidth:400})
}
function illustration({scene,bounds,lines,p},angle=Number(p.angle)){
 const path=q=>'M'+q.map(pt=>pt.map(n=>+n.toFixed(3)).join(',')).join('L')+'Z'
 const content=scene.map(({body,holes,engrave,color,pose})=>{
   const [x,y,a]=pose(angle*PI/180)
   return '<g transform="translate('+x+' '+y+') rotate('+degrees(a)+')"><path fill="'+colors[color]+'" fill-rule="evenodd" d="'+[body,...holes].map(path).join('')+'"/>'+
     (engrave.length?'<path fill="#744124" stroke="none" d="'+engrave.map(path).join('')+'"/>':'')+'</g>'
 }).join('')
 const orbit=p.shape==='korba'?[.5,.75,1]:p.shape==='beben'?[2]:['suwak','jarzmo','wahacz'].includes(p.shape)?[1]:[]
 const guide=orbit.map(scale=>'<circle r="'+scale*p.width+'" fill="none" stroke="#996837" stroke-dasharray="3 3"/>').join('')
 const belt=lines.map(([a,b])=>'<path stroke-width="2" d="M'+a+'L'+b+'"/>').join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+bounds.join(' ')+'" role="img" aria-label="'+models[p.shape][0]+'" stroke="#61381f" stroke-width=".58" stroke-linejoin="round">'+guide+content+belt+'</svg>'
}
function defaults(){
 const s=fields.shape.value
 const [,title,width,lo,hi,label,qty,a,b,step]=models[s]
 function set(f,name,val,min,max,step=1,visible=true){
   Object.assign(f,{min,max,step,disabled:!visible,value:val})
   f.parentElement.hidden=!visible
   f.previousElementSibling.textContent=name
 }
 set(fields.width,title,width,lo,hi,.1)
 set(fields.qty,label||'Liczba',qty||1,a||1,b||1,step)
 fields.qty.parentElement.hidden=fields.qty.disabled=!qty
 const wheel=gears.includes(s)
 set(fields.clearance,wheel?'Luz pary (mm)':'Luz na stronę (mm)',.25,.1,wheel?.5:1,.05,wheel||['suwak','jarzmo','mimosrod','elipsa'].includes(s))
 const parallel=s==='rownolegle'
 set(fields.angle,'Kąt wejścia (°)',parallel?60:320,parallel?25:0,parallel?155:360)
}
function describe({info,p}){return '<strong>'+info+'</strong><span>Położenie wejścia · '+p.angle+'°</span>'}
function filename(p){return 'mechanizm-'+p.shape}
