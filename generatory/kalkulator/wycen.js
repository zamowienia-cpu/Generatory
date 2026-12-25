// Pass only the current SVG to a same-origin tab, without uploading or storing it.
function openProject(tool,svg,name){
 const target=window.open('/generatory/'+tool+'/#projekt','_blank')
 if(!target){alert('Zezwól na otwarcie nowej karty lub pobierz SVG i wczytaj go w narzędziu.');return}
 const receive=event=>{
  if(event.origin!==location.origin||event.source!==target||event.data!=='ff-quote-ready')return
  target.postMessage({type:'ff-project',name,svg},location.origin)
  window.removeEventListener('message',receive)
 }
 window.addEventListener('message',receive)
 setTimeout(()=>window.removeEventListener('message',receive),30000)
}
;(()=>{
 const png=document.getElementById('png')
 if(!png||png.hidden)return
 function action(tool,id,label){
  const button=document.createElement('button')
  button.id=id
  button.type='button'
  button.className='export'
  button.textContent=label+' ↗'
  button.title=label+' w nowej karcie'
  button.style.cssText='width:100%;margin-top:10px;padding:12px;background:#edf6f1;color:#235f50;border:1px solid #a6cbbc;border-radius:9px;font:bold 14px Arial;cursor:pointer'
  png.after(button)
  const sync=()=>{button.disabled=png.disabled;button.hidden=png.hidden}
  new MutationObserver(sync).observe(png,{attributes:true,attributeFilter:['disabled','hidden']})
  sync()
  button.onclick=()=>{
   const project=typeof current!=='undefined'?current:typeof file!=='undefined'?file:null
   const svg=project?.svg||project?.source||project?.data
   if(svg&&!png.disabled)openProject(tool,svg,document.querySelector('h1').textContent+'.svg')
  }
 }
 action('kalkulator','wycen','Wyceń cięcie')
 action('nesting','nest','Ułóż na arkuszu')
})()
