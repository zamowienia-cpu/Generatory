const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {storage,binarySTL}=vm.runInNewContext(['bryly','organizacja'].map(name=>
 fs.readFileSync('generatory/druk-3d/'+name+'.js','utf8')).join('\n')+';({storage,binarySTL})',{TextEncoder})
const {models}=require('./seo/organizacja.json')
let tests=0
for(const [kind,defaults] of Object.entries(models)){
 const wall=!!defaults.mount
 const variants=wall?[{wall:2.1,drill:2,mount:15},{wall:6,drill:8,mount:22}]:
   [{rows:1,cols:1,wall:5.7},{rows:10,cols:10,width:205.2,depth:184.3,wall:2.2}]
 for(const patch of [{},...variants]){
   const p={kind,...defaults,...patch}
   const {body,w,d,h}=storage(p)
   const bytes=Buffer.from(binarySTL(body))
   assert(bytes.includes('www.fajnafabryka.pl'))
   assert.equal(bytes.length,84+body.length*50)
   const vertices=new Set(),edges=new Set(),rim=[new Set(),new Set()]
   const low=[Infinity,Infinity,Infinity],high=[0,0,0]
   for(let i=0;i<body.length;i++){
     const face=[0,1,2].map(j=>[0,1,2].map(k=>bytes.readFloatLE(96+50*i+12*j+4*k)))
     for(const [j,a] of face.entries()){
       const b=face[(j+1)%3]
       assert.notEqual(a+'',b+'')
       assert(!edges.has(a+'>'+b))
       edges.add(a+'>'+b)
       vertices.add(a+'')
       a.forEach((v,k)=>{low[k]=Math.min(v,low[k]);high[k]=Math.max(v,high[k])})
       if(wall&&a[1]===0&&Math.abs(a[2]-h+11)<5){
         const side=a[0]<w/2?0:1,cx=(w+(side?1:-1)*p.mount)/2
         assert(Math.abs(Math.hypot(a[0]-cx,a[2]-h+11)-p.drill/2)<.0001)
         rim[side].add(a+'')
       }
     }
   }
   if(wall)assert.deepEqual(rim.map(x=>x.size),[64,64])
   for(const edge of edges)assert(edges.has(edge.split('>').reverse().join('>')))
   assert.equal(vertices.size-edges.size/2+body.length,wall?-2:2)
   assert.deepEqual(low,[0,0,0])
   ;[w,d,h].forEach((v,i)=>assert(Math.abs(high[i]-v)<.0001))
   tests++
 }
}
assert.throws(()=>storage({kind:'telefon',...models.telefon,width:40,slot:32}))
assert.throws(()=>storage({kind:'pilot',...models.pilot,mount:58}))
assert.throws(()=>storage({kind:'szuflada',...models.szuflada,depth:40,rows:10}))
console.log(tests,'STL OK')
