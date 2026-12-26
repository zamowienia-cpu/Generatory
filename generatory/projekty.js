// The static project pages work without fetching a catalogue. Keep old shared links usable.
(() => {
  const routes=JSON.parse(document.getElementById('project-routes').textContent)
  const {family,model}=document.documentElement.dataset
  const form=document.querySelector('form')
  const query=new URLSearchParams(location.search)
  if(!model){
    const legacy=query.get('model') || (family==='pudelka' && query.get('tryb')==='laser'?'klasyczne':'')
    const key=family==='pudelka' && query.get('tryb')==='druk-3d'?'stl':legacy
    const path=family==='puzzle'?routes[key+'-'+query.get('ile')] || routes[key]:routes[key]
    if(Object.hasOwn(routes,key) && path){
      location.replace(path+location.hash)
      return
    }
  }
  if(!form || family==='druk-3d')return
  // Carry the current workshop settings across an explicit project change.
  const slot='ff-project-settings'
  try{
    const saved=JSON.parse(sessionStorage.getItem(slot))
    if(saved?.target===location.pathname){
      sessionStorage.removeItem(slot)
      for(const [name,value] of Object.entries(saved.values)){
        const field=form.elements.namedItem(name)
        if(field && (!field.disabled || (family==='azury' && name==='radius')))field.value=value
      }
      form.dispatchEvent(new Event('input',{bubbles:true}))
    }
  }catch{ /* Storage can be disabled. Default values still work. */ }
  form.addEventListener('change',event=>{
    if(!event.target.matches('#variant, [name=shape], [name=level]'))return
    const shape=form.querySelector('#variant, [name=shape]').value
    const level=form.querySelector('[name=level]')
    const key=level?shape+'-'+parseInt(level.selectedOptions[0].textContent,10):shape
    const target=routes[key]
    if(!target || target===location.pathname)return
    const keep={
      azury:["width","height","border","radius","frame","bridge","angle","kerf","stroke"],
      lampy:["ply","kerf","stroke","clearance"],
      stojaki:["ply","kerf","stroke","clearance"],
      ekspozytory:["ply","kerf","stroke","clearance"],
      organizery:["ply","kerf","stroke"],
      swieta:["ply","kerf","stroke","clearance"],
      slub:["ply","kerf","stroke","font"],
      dekoracje:["ply","kerf","stroke","font"],
      zwierzeta:['kerf','stroke'],
      scienne:['ply','kerf','stroke','palette'],
      szablony:['margin','kerf','stroke','ink'],
      warsztat:['ply','kerf','stroke'],
      prezenty:['ply','kerf','stroke','clearance'],
      meble:['ply','kerf','stroke','scale'],
      mechanizmy:['ply','kerf','stroke','bore'],
      edukacja:['ply','kerf','stroke'],
      planszowe:["ply","kerf","stroke"],
      ogrod:["kerf","stroke"],
      kartony:["ply","kerf","stroke","clearance"],
      techniczne:["kerf","stroke"],
      modele:["width","ply","kerf","stroke","clearance"],
      napisy:["text","font","width","bridge","kerf","stroke","stick","spike"],
      puzzle:['width','seed','styleType','stroke'],
      ksztalty:['width','depth','ply','layers','wall','lid','clearance','kerf','stroke','cols'],
      flex:['ply','pitch','cut','bridge','kerf','stroke','tooth'],
      butelki:['ply','kerf','stroke','clearance'],
      regaly:['ply','kerf','stroke','clearance'],kuwety:['ply','kerf','stroke'],pudelka:['kerf','stroke']
    }[family]||[]
    const values={}
    for(const name of keep){
      const field=form.elements.namedItem(name)
      if(field && field.validity.valid && field.value)values[name]=field.value
    }
    try{sessionStorage.setItem(slot,JSON.stringify({target,values}))}catch{}
    location.assign(target)
  })
})()
