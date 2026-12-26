// Generate gift thumbnails using the same assemblies as the interactive preview.
const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','panele','napisy/fonty','grawer','prezenty/prezenty'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const pictures=vm.runInNewContext(code+`
Object.entries(models).map(([shape,[,width,depth,height,caption,,qty]])=>{
 const p={shape,width,depth,height,caption,qty:qty||1,stroke:.01,kerf:0,clearance:.35,ply:3,diameter:shape==='kolczyki'?2:20,rows:2,open:windows.includes(shape)||pockets.includes(shape)?0:80}
 return [shape,illustration(build(p))]
})`)
for(const [id,svg] of pictures)fs.writeFileSync(root+'prezenty/'+id+'.svg',svg)
