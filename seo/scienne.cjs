const fs=require('node:fs'),vm=require('node:vm')
const root=__dirname+'/../generatory/'
const code=['arkusz','napisy/geometria','scienne/obrazy'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;\n')
const run=script=>vm.runInNewContext(code+`
const params=(shape,opts={})=>({shape,count:models[shape][2]||8,width:300,height:190,frame:10,web:5,ply:3,sky:32,peaks:5,base:'yes',palette:'las',spread:0,stroke:.01,kerf:0,...opts})
`+script,{ClipperLib:require(root+'napisy/clipper.js')})
module.exports=run
if(require.main===module){
 const pictures=run(`Object.keys(models).map((s,i)=>[s,illustration(build(params(s,{palette:Object.keys(colors)[i%4]})))])`)
 for(const [id,svg] of pictures)fs.writeFileSync(root+'scienne/'+id+'.svg',svg)
}
