// Rebuild scale 1:12 previews with the same panel geometry as the browser.
const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','panele','meble/meble'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const pictures=vm.runInNewContext(code+`
Object.entries(models).map(([shape,[,width,depth,height,,qty]])=>{
 const p={shape,width,depth,height,qty:qty||1,stroke:.01,kerf:0,scale:12,explode:0,ply:2}
 return [shape,illustration(build(p))]
})`)
for(const [id,svg] of pictures)fs.writeFileSync(root+'meble/'+id+'.svg',svg)
