'use strict'
// MaxRects. Distances are integers in micrometres. Padding on the right and
// bottom of each bounding box is reclaimed along the two sheet edges.
const micro=n=>Math.round(n*1000)
const right=r=>r.x+r.w
const bottom=r=>r.y+r.h
const contains=(a,b)=>a.x<=b.x&&a.y<=b.y&&right(a)>=right(b)&&bottom(a)>=bottom(b)
function occupy(sheet,p){
 const next=[]
 for(const r of sheet.free){
  if(p.x>=right(r)||p.y>=bottom(r)||right(p)<=r.x||bottom(p)<=r.y){
   next.push(r)
   continue
  }
  if(p.x>r.x)next.push({...r,w:p.x-r.x})
  if(p.y>r.y)next.push({...r,h:p.y-r.y})
  if(right(p)<right(r))next.push({...r,x:right(p),w:right(r)-right(p)})
  if(bottom(p)<bottom(r))next.push({...r,y:bottom(p),h:bottom(r)-bottom(p)})
 }
 sheet.free=next.filter((a,i)=>!next.some((b,j)=>i!==j&&contains(b,a)&&(i>j||!contains(a,b))))
}
function earlier(a,b){
 if(!b)return true
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]
 return false
}
function pack(parts,{width,height,margin,gap,rotate}){
 const m=micro(margin),g=micro(gap)
 const W=micro(width)-2*m,H=micro(height)-2*m
 if(W<=0||H<=0)throw Error('Margines zajmuje cały arkusz. Zmniejsz go.')
 const empty={x:m,y:m,w:W+g,h:H+g}
 const items=parts.map(part=>{
  const w=Math.max(1,Math.ceil(part.w*1000-1e-7)),h=Math.max(1,Math.ceil(part.h*1000-1e-7))
  const options=[{w,h,turn:false}]
  if(rotate&&w!==h)options.push({w:h,h:w,turn:true})
  const fits=options.filter(a=>a.w<=W&&a.h<=H)
  if(!fits.length)throw Error('Plik „'+part.name+'” zawiera element '+w/1000+' × '+h/1000+' mm. Powiększ arkusz, zmniejsz margines lub zezwól na obrót.')
  return {part,w,h,fits}
 })
 let best,score
 const orders=[a=>a.w*a.h,a=>Math.max(a.w,a.h),a=>a.h,a=>a.w]
 for(const key of orders){
  const sorted=items.slice().sort((a,b)=>key(b)-key(a))
  for(let mode=0;mode<3;mode++){
   const sheets=[]
   for(const item of sorted){
    let target,rank
    for(const sheet of sheets){
     for(const r of sheet.free)for(const opt of item.fits){
      const dx=r.w-opt.w-g,dy=r.h-opt.h-g
      if(dx<0||dy<0)continue
      const fitness=mode===0?[Math.min(dx,dy),Math.max(dx,dy),r.y,r.x]:
        mode===1?[r.w*r.h,r.y,r.x]:[r.y+opt.h,r.x,Math.min(dx,dy)]
      if(earlier(fitness,rank)){
       rank=fitness
       target={sheet,x:r.x,y:r.y,...opt}
      }
     }
     if(target)break
    }
    if(!target){
     const sheet={free:[empty],placed:[],usedW:0,usedH:0,area:0}
     sheets.push(sheet)
     const opt=item.fits[0],alt=item.fits[1]
     const turn=alt&&(mode===2?alt.h<opt.h:Math.min(W-alt.w,H-alt.h)<Math.min(W-opt.w,H-opt.h))
     target={sheet,x:m,y:m,...(turn?alt:opt)}
    }
    const {sheet,x,y,w,h,turn}=target
    occupy(sheet,{x,y,w:w+g,h:h+g})
    sheet.placed.push({part:item.part,x:x/1000,y:y/1000,w:w/1000,h:h/1000,turn})
    sheet.usedW=Math.max(sheet.usedW,x+w-m)
    sheet.usedH=Math.max(sheet.usedH,y+h-m)
    sheet.area+=item.part.w*item.part.h
   }
   const test=[sheets.length,sheets.reduce((sum,s)=>sum+s.usedW*s.usedH,0),sheets.at(-1).usedH]
   if(earlier(test,score)){score=test;best=sheets}
  }
 }
 return best
}
