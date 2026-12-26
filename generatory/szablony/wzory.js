'use strict'
const models={
 alfabet:['Alfabet polski',{caption:'A Ą B C Ć D E Ę F\nG H I J K L Ł M N\nŃ O Ó P R S Ś T\nU W Y Z Ź Ż',width:280}],
 cyfry:['Cyfry',{caption:'0 1 2 3 4\n5 6 7 8 9',width:190}],
 napis:['Napis wielowierszowy',{caption:'FAJNA\nFABRYKA',width:220}],
 inicjaly:['Inicjały z rombami',{caption:'A B',width:110}],
 grochy:['Grochy',{cols:7,rows:4,size:20}],
 plastry:['Plaster miodu',{cols:6,rows:4,size:32}],
 romby:['Romby',{cols:7,rows:4,size:32}],
 trojkaty:['Trójkąty',{cols:6,rows:3,size:36}],
 szewron:['Szewron',{cols:5,rows:4,size:40}],
 cegla:['Cegiełki',{cols:5,rows:5,size:42}],
 fale:['Fale',{cols:4,rows:4,size:52}],
 luski:['Łuski',{cols:5,rows:4,size:40}],
 gwiazdy:['Gwiazdy',{cols:5,rows:3,size:36}],
 serca:['Serca',{cols:5,rows:3,size:36}],
 listki:['Listki',{cols:6,rows:3,size:32}],
 kwiaty:['Kwiaty',{cols:4,rows:2,size:48}],
 rozeta:['Rozeta',{cols:1,rows:1,size:160}],
 koniczyna:['Koniczyna',{cols:4,rows:2,size:48}],
 strzalki:['Strzałki',{cols:4,rows:2,size:48}],
 gory:['Góry',{cols:4,rows:1,size:56}]
}
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const polar=(r,a)=>[r*cos(a),r*sin(a)]
const ring=(n,r)=>series(n,i=>polar(r(i),2*PI*i/n-PI/2))
const diamond=[[0,-.5],[.5,0],[0,.5],[-.5,0]]
const ribbon=(fn,t)=>[...series(33,i=>[i/32-.5,fn(i/32)]),...series(33,i=>[.5-i/32,fn(1-i/32)+t])]
function petals(n,length,width,radius){
 return series(n,i=>{
   const a=2*PI*i/n
   return series(40,j=>{
     const b=2*PI*j/40,x=radius+length*cos(b),y=width*sin(b)
     return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
   })
 })
}
// Local coordinates are fractions of one repeat. Each ring is a paint opening.
function motif(s){
 switch(s){
  case 'grochy':return [ring(64,()=>.5)]
  case 'plastry':return [ring(6,()=>.5)]
  case 'romby':return [diamond.map(([x,y])=>[.64*x,y])]
  case 'trojkaty':return [[[-.5,.43],[0,-.43],[.5,.43]]]
  case 'szewron':return [[[-.5,-.05],[0,-.35],[.5,-.05],[.5,.22],[0,-.08],[-.5,.22]]]
  case 'cegla':return [rect(1,.46,-.5,-.23)]
  case 'fale':return [ribbon(x=>.16*sin(2*PI*x)-.08,.16)]
  case 'luski':return [ribbon(x=>.35*sin(PI*x)-.25,.15)]
  case 'gwiazdy':return [ring(10,i=>i%2?.23:.5)]
  case 'serca':return [series(80,i=>{
    const a=2*PI*i/80
    return [.5*sin(a)**3,(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a)-2)/32]
  })]
  case 'listki':return [series(48,i=>{
    const a=PI*i/24,u=.5*cos(a),v=.22*sin(a)*Math.abs(sin(a))
    return [(u+v)*.7,(v-u)*.7]
  })]
  case 'kwiaty':return [ring(32,()=>.1),...petals(8,.155,.082,.34)]
  case 'rozeta':return [ring(32,()=>.065),...petals(8,.08,.048,.18),...petals(16,.1,.049,.39)]
  case 'koniczyna':return [ring(96,i=>.37+.13*cos(8*PI*i/96))]
  case 'strzalki':return [[[-.5,-.12],[.08,-.12],[.08,-.37],[.5,0],[.08,.37],[.08,.12],[-.5,.12]]]
  case 'gory':return [[[-.5,.4],[0,-.4],[.5,.4],[.27,.4],[0,-.04],[-.27,.4]]]
 }
}
function repeats({shape:s,cols,rows,size,gap,margin}){
 const unit=motif(s),stagger=['cegla','luski','plastry'].includes(s)&&rows>1
 const dx=size*({romby:.64,plastry:Math.sqrt(3)/2}[s]||1)+gap
 const dy=size*({cegla:.46,szewron:.3,fale:.19,luski:.51,plastry:.75}[s]||1)+gap
 const w=dx*(cols+(stagger?.5:0))-gap,h=dy*(rows-1)+size
 const holes=[]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=margin+(dx-gap)/2+dx*(i+(stagger&&j%2 ? .5 : 0))
   const y=margin+size/2+dy*j
   for(const q of unit){
     const path=q.map(([u,v])=>{
       if(s==='listki'&&i%2)u=-u
       if(s==='trojkaty'&&(i+j)%2)v=-v
       return point((x+size*u)*1000,(y+size*v)*1000)
     })
     holes.push(outside(path)?path:path.reverse())
   }
 }
 return {w:w+2*margin,h:h+2*margin,holes,repeat:[dx*cols,dy*rows]}
}
function words(p){
 const lines=p.caption.normalize('NFC').trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(!lines.length||lines.length>6)throw Error('Wpisz od jednego do sześciu wierszy.')
 const monogram=p.shape==='inicjaly'
 if(monogram&&(lines.length>1||Array.from(lines[0].replaceAll(' ','')).length>3))throw Error('Wpisz do trzech inicjałów w jednym wierszu.')
 // Measure ink bounds so short and long lines share the same type size.
 const widths=lines.map(line=>{
   let x=0,left=Infinity,right=-Infinity
   for(const c of line){
     const glyph=fonts[p.font][c]||(c==='♥'&&fonts.Sans[c])
     if(!glyph)throw Error('Brak znaku „'+c+'” w wybranym kroju.')
     for(const q of glyph[1])for(const [u] of q){
       left=min(left,x+u)
       right=max(right,x+u)
     }
     x+=glyph[0]+60
   }
   return right-left
 })
 const scale=p.width/max(...widths)
 const extra=monogram?p.width*.22:0
 const w=p.width+2*(p.margin+extra),holes=[]
 let y=p.margin
 for(const [i,line] of lines.entries()){
   const width=widths[i]*scale
   const glyphs=lettering({text:line,width,spacing:6,font:p.font})
   const height=bounds(glyphs).bottom/1000
   if(height<max(6,4*p.bridge))throw Error('Powiększ napis lub zmniejsz mostki.')
   holes.push(...glyphs.map(q=>q.map(v=>point((w-width)*500+v.X,y*1000+v.Y))))
   y+=height+(i<lines.length-1?p.gap:0)
 }
 if(monogram)for(const x of [p.margin+extra/2,w-p.margin-extra/2]){
   const d=min(extra*.7,(y-p.margin)*.8)
   holes.push(diamond.map(([u,v])=>point((x+d*u)*1000,((y+p.margin)/2+d*v)*1000)))
 }
 return {w,h:y+p.margin,holes}
}
function build(p){
 const text=!!models[p.shape][1].caption
 const {w,h,holes,repeat}=text?words(p):repeats(p)
 const frame=box(0,0,w*1000,h*1000)
 let sheet=combine([frame],holes)
 if(text)sheet=connect(sheet,p.bridge*1000,true)
 const count=sheet.length
 if(count<2||sheet.filter(outside).length!==1||(!text&&count!==holes.length+1))
   throw Error('Sprawdź odstępy i szerokość mostków.')
 const paint=sheet.filter(q=>!outside(q))
 if(p.kerf)sheet=expand(sheet,p.kerf*500)
 if(sheet.length!==count||sheet.filter(outside).length!==1)throw Error('Kerf zmienia liczbę otworów. Powiększ wzór.')
 const mmPath=q=>q.map(v=>[v.X/1000,v.Y/1000])
 const part={name:'Szablon',body:mmPath(sheet.find(outside)),holes:sheet.filter(q=>!outside(q)).map(mmPath),lines:[]}
 const {caption,...safe}=p
 return layout([part],safe,{w,h,paint,repeat,rowWidth:w+10})
}
function illustration({w,h,paint,p}){
 const d=paint.map(q=>'M'+q.map(v=>[v.X/1000,v.Y/1000]).join('L')+'Z').join('')
 const ink=['#14665e','#af492b','#293951','#84530c'].includes(p.ink)?p.ink:'#14665e'
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Efekt malowania"><rect width="100%" height="100%" rx="4" fill="#fff9ed"/><path fill="'+ink+'" d="'+d+'"/></svg>'
}
function describe({w,h,paint,repeat,p},size){
 const note=repeat&&(
   (p.rows%2&&['cegla','luski','plastry','trojkaty'].includes(p.shape))||
   (p.cols%2&&['listki','trojkaty'].includes(p.shape)))
 return '<strong>Szablon · '+size(w,h)+'</strong><span>Otwory · '+paint.length+'</span>'+(repeat?'<span>Przesunięcie w poziomie / pionie · '+size(...repeat)+'</span>':'')+(note?'<span>Do ciągłego wzoru wybierz parzystą liczbę rzędów i kolumn.</span>':'')
}
function filename(p){return 'szablon-'+p.shape}
function defaults(){
 const preset=models[fields.shape.value][1]
 fields.gap.previousElementSibling.textContent=preset.caption?'Między wierszami (mm)':'Odstęp (mm)'
 for(const key of ['caption','width','bridge','font','cols','rows','size','gap']){
   const e=fields.namedItem(key)
   const visible=key in preset||(preset.caption?['bridge','font','gap'].includes(key)&&!(key==='gap'&&fields.shape.value==='inicjaly'):key==='gap')
   e.disabled=e.parentElement.hidden=!visible
   e.value=preset[key]??e.defaultValue??'Sans'
 }
}
