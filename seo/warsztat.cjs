// Render the same boards, tool slots and labels as the browser.
const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','panele','napisy/fonty','grawer','warsztat/narzedzia'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const pictures=vm.runInNewContext(code+`
Object.entries(models).map(([shape,[,params]])=>{
 const p={shape,...params,stroke:.01,kerf:0,ply:3,explode:0}
 return [shape,panelView({...build(p),light:true})]
})`)
for(const [id,svg] of pictures)fs.writeFileSync(root+'warsztat/'+id+'.svg',svg)
