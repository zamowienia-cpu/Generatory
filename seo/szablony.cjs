const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','napisy/fonty','napisy/geometria','szablony/wzory'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const run=script=>vm.runInNewContext(code+`
const params=(shape,opts={})=>({shape,...models[shape][1],font:'Sans',bridge:1.6,gap:5,margin:12,stroke:.01,kerf:0,...opts})
`+script,{ClipperLib:require(root+'napisy/clipper.js')})
module.exports=run
if(require.main===module){
 const pictures=run(`Object.keys(models).map((s,i)=>[s,illustration(build(params(s,{ink:['#14665e','#af492b','#293951','#84530c'][i%4]})))])`)
 for(const [id,svg] of pictures)fs.writeFileSync(root+'szablony/'+id+'.svg',svg)
}
