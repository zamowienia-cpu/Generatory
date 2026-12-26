// Regenerate catalogue art from the default models with node seo/mechanizmy.cjs.
const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','mechanizmy/mechanizmy'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const pictures=vm.runInNewContext(code+`
Object.entries(models).map(([shape,[,,width,,,,qty]])=>{
 const p={shape,width,qty:qty||1,stroke:.01,kerf:0,clearance:.25,bore:5,angle:shape==="rownolegle"?60:320,ply:3}
 const svg=illustration(build(p))
 return [shape,svg.replace(/-?\\d+\\.\\d{3,}/g,v=>String(+Number(v).toFixed(2)))]
})`)
for(const [id,svg] of pictures)fs.writeFileSync(root+'mechanizmy/'+id+'.svg',svg)
