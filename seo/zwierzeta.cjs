// Render the same panels, openings and engravings as the browser.
const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','panele','napisy/fonty','grawer','zwierzeta/akcesoria'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const pictures=vm.runInNewContext(code+`
Object.entries(models).map(([shape,[,params]])=>{
 const p={shape,...params,stroke:.01,kerf:0,ply:tagModel(shape)?3:6,caption:"Figa",phone:"000 000 000",explode:0}
 return [shape,illustration(build(p))]
})`)
for(const [id,svg] of pictures)fs.writeFileSync(root+'zwierzeta/'+id+'.svg',svg)
