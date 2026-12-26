'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const code=['arkusz','panele','meble/meble'].map(f=>fs.readFileSync(__dirname+'/generatory/'+f+'.js','utf8')).join('\n;\n')
const {models,build,illustration}=vm.runInNewContext(code+'\n;({models,build,illustration})')
const eps=1e-6
const near=(a,b)=>assert(Math.abs(a-b)<eps,a+' vs '+b)
function check(p){
  const f=build(p)
  assert(f.svg.includes('www.fajnafabryka.pl')&&f.svg.includes('#ff0000')&&!f.svg.includes('NaN'))
  assert(!illustration(f).includes('NaN'))
  const panels=f.scene
  assert.equal(panels.length,f.parts.length)
  for(const [i,name] of ['width','depth','height'].entries()){
    near(Math.min(...panels.map(a=>a.origin[i])),0)
    near(Math.max(...panels.map(a=>a.origin[i]+a.size[i])),p[name]/p.scale)
  }
  const adjacent=panels.map(()=>[])
  panels.forEach((a,i)=>{
    const part=f.parts[i]
    const axis={top:2,front:1,side:0}[a.axis]
    near(a.size[axis],p.ply)
    const [w,h]=a.size.filter((_,idx)=>idx!==axis)
    near(part.w,w+p.kerf);near(part.h,h+p.kerf)
    for(const ring of [...part.holes,...part.engrave]){
      assert(ring.length>=3)
      for(const [u,v] of ring)assert(u>0&&u<w&&v>0&&v<h,part.name)
    }
    for(let j=0;j<i;j++){
      const b=panels[j]
      const overlap=a.size.map((v,k)=>Math.min(a.origin[k]+v,b.origin[k]+b.size[k])-Math.max(a.origin[k],b.origin[k]))
      assert(Math.min(...overlap)<eps,a.name+' intersects '+b.name)
      if(Math.min(...overlap)>-eps&&overlap.filter(x=>x>eps).length===2){
        adjacent[j].push(i);adjacent[i].push(j)
      }
    }
  })
  const connected=new Set([0])
  for(const i of connected)for(const j of adjacent[i])connected.add(j)
  assert.equal(connected.size,panels.length,'unattached panel '+p.shape)
}
let count=0
assert.equal(Object.keys(models).length,20)
for(const [shape,[,width,depth,height,,qty,lo,hi]] of Object.entries(models)){
  const p={shape,width,depth,height,scale:12,qty:qty||1,stroke:.01,kerf:0,ply:2,explode:0}
  for(const scale of [6,8,10,12,16,18,24]){
    for(const ply of [1,2,3]){
      check({...p,scale,ply,kerf:ply===2?0:.15,explode:ply===1?65:0})
      count++
    }
  }
  for(const qty of [lo||1,hi||1]){
    check({...p,qty,width:width+50,height:height+20,depth:depth+30,ply:2.5,kerf:.2})
    count++
  }
  assert.throws(()=>build({...p,width:150,scale:24,ply:6}),/Za mało/)
}
console.log(count,'layouts checked')
