const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {shells,binarySTL}=vm.runInNewContext(fs.readFileSync('generatory/druk-3d/bryly.js','utf8')+';({shells,binarySTL})',{TextEncoder})
const options={width:100,depth:65,height:50,diameter:60,wall:2,gap:.25,pitch:4,lip:10,catchMm:.2}
for(const kind of ['nasuwana','zatrzask','gwint']){
 for(const patch of [{},{diameter:25,width:25,depth:25,height:25,wall:5,pitch:3,gap:.15,lip:6},{diameter:220,width:260,depth:200,height:200,wall:1.2,pitch:6,gap:.6,lip:30}]){
   const model=shells({...options,kind,...patch})
   for(const key of ['body','lid']){
     const faces=model[key],data=Buffer.from(binarySTL(faces)),edges=new Map()
     assert.equal(data.readUInt32LE(80),faces.length)
     assert.equal(data.length,84+faces.length*50)
     let minZ=Infinity,maxZ=0,volume=0
     for(let i=0;i<faces.length;i++){
       const pts=[0,1,2].map(j=>[0,1,2].map(k=>data.readFloatLE(96+50*i+12*j+4*k)))
       for(const [j,a] of pts.entries()){
         minZ=Math.min(minZ,a[2]);maxZ=Math.max(maxZ,a[2])
         const b=pts[(j+1)%3],edge=a+'>'+b
         assert.notEqual(a+'',b+'')
         assert(!edges.has(edge))
         edges.set(edge,b+'>'+a)
       }
       const [a,b,c]=pts
       volume+=a[0]*(b[1]*c[2]-c[1]*b[2])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0])
     }
     assert(volume>0)
     for(const edge of edges.values())assert(edges.has(edge))
     assert.equal(minZ,0)
     assert(Math.abs(maxZ-model[key==='body'?'h':'lidH'])<1e-4)
     if(process.env.STL_TEST_DIR&&!patch.height)fs.writeFileSync(process.env.STL_TEST_DIR+'/'+kind+'-'+key+'.stl',data)
   }
 }
}
assert.throws(()=>shells({...options,kind:'gwint',height:12}))
console.log('18 STL meshes OK')
if(process.env.STL_TEST_DIR){
 const extreme=shells({...options,kind:'gwint',pitch:6,gap:.1,diameter:300})
 for(const key of ['body','lid']){
   fs.writeFileSync(process.env.STL_TEST_DIR+'/skrajny-'+key+'.stl',Buffer.from(binarySTL(extreme[key])))
 }
}
