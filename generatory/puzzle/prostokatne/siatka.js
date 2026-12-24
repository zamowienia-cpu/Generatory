'use strict'
// One vertex per grid crossing. Cells share their right and lower edges
// with their neighbours. The perimeter includes every boundary crossing.
function rectangle(width,height,cols,rows,style){
  const cellW=width/cols,cellH=height/rows
  const limit={zamek:12,fala:6,proste:3}[style]
  if(rows*cols<2)throw Error('Ustaw przynajmniej dwie kolumny lub dwa rzędy.')
  if(Math.min(cellW,cellH)<limit)throw Error('Pole musi mieć co najmniej '+limit+' × '+limit+' mm. Powiększ układankę lub zmniejsz liczbę podziałów.')
  const nodes=[],faces=[],outer=[],cuts=[]
  const stride=cols+1
  // The curve stays inside a disk smaller than half the distance to the
  // nearest perpendicular edge midpoint, even for a square cell.
  const radius=.32*Math.min(cellW,cellH)
  for(let y=0;y<=rows;y++){
    for(let x=0;x<=cols;x++){
      const n=nodes.length
      nodes.push([width*x/cols,height*y/rows])
      if(x===cols||y===rows)continue
      faces.push([n,n+1,n+1+stride,n+stride])
      if(x+1<cols)cuts.push([n+1,n+1+stride,radius])
      if(y+1<rows)cuts.push([n+stride,n+stride+1,radius])
    }
  }
  for(let x=0;x<cols;x++)outer.push(x)
  for(let y=0;y<rows;y++)outer.push(y*stride+cols)
  for(let x=cols;x>0;x--)outer.push(rows*stride+x)
  for(let y=rows;y>0;y--)outer.push(y*stride)
  return {nodes,faces,outer,cuts,cellW,cellH,cols,rows}
}
