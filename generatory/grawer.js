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
