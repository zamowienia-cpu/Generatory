// Orthographic projection. Draw panels behind each other before drawing their visible faces.
function panelView({p,dims,scene,light=false}){
 const factor=1+Number(p.explode||0)/100
 const blocks=scene.map(o=>({...o,lo:o.origin.map((v,i)=>(v+o.size[i]/2)*factor-o.size[i]/2)}))
 const corners=blocks.flatMap(o=>seq(8,i=>o.lo.map((v,j)=>v+((i>>j)&1)*o.size[j])))
 const project=([x,y,z])=>[.88*x+.57*y,.32*x-.49*y-z]
 const xy=corners.map(project),xs=xy.map(v=>v[0]),ys=xy.map(v=>v[1])
 const margin=max(...dims)*.05
 const view=[min(...xs)-margin,min(...ys)-margin,max(...xs)-min(...xs)+2*margin,max(...ys)-min(...ys)+2*margin]
 function behind(a,b){
   let separated=false
   for(let i=0;i<3;i++){
     const [first,last]=i===1?[b,a]:[a,b]
     if(last.lo[i]+last.size[i]<=first.lo[i]+1e-6)return false
     if(first.lo[i]+first.size[i]<=last.lo[i]+1e-6)separated=true
   }
   return separated
 }
 const colors=[['#e7ac6e','#bf7a43','#ffda9d'],['#80baa9','#519885','#afe1c8'],['#f5c27e','#d28b52','#ffe1a8'],
   ['#d47060','#af5247','#f59c82'],['#88a4cb','#5b779d','#c3d9ee'],['#c797bf','#966789','#f0c9df']]
 const path=q=>'M'+q.map(pt=>project(pt).map(v=>+v.toFixed(3)).join(',')).join('L')+'Z'
 const face=(q,fill,holes=[])=>'<path fill="'+fill+'" fill-rule="evenodd" d="'+[q,...holes].map(path).join('')+'"/>'
 let content=''
 while(blocks.length){
   const index=blocks.findIndex(b=>!blocks.some(a=>a!==b&&behind(a,b)))
   const panel=blocks.splice(max(0,index),1)[0]
   const {lo:[x,y,z],size:[a,b,h],axis,color,holes,engrave}=panel
   const shades=colors[color]
   const faces=[
     ['front',a,h,([u,v])=>[x+u,y,z+h-v],[0,b,0]],
     ['side',b,h,([u,v])=>[x+a,y+u,z+h-v],[-a,0,0]],
     ['top',a,b,([u,v])=>[x+u,y+v,z+h],[0,0,-h]]
   ]
   for(const [i,[name,width,height,map,delta]] of faces.entries()){
     const openings=name===axis?holes.map(q=>q.map(map)):[]
     if(!light)for(const q of openings){
       const rear=q.map(pt=>pt.map((v,j)=>v+delta[j]))
       for(let j=0;j<q.length;j++)content+=face([q.at(j-1),q[j],rear[j],rear.at(j-1)],shades[1])
     }
     content+=face(rect(width,height).map(map),shades[i],openings)
     if(name===axis&&engrave.length)content+='<path stroke="none" fill="#6c3e24" d="'+engrave.map(q=>path(q.map(map))).join('')+'"/>'
   }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view.join(' ')+'" role="img" aria-label="'+models[p.shape][0]+'" stroke="#643e27" stroke-width="'+max(...dims)*.0035+'" stroke-linejoin="round">'+content+'</svg>'
}
