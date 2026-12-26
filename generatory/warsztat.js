(() => {
  const methods = document.querySelector('main .methods')
  const heading = document.querySelector('main h1')
  const anchor = methods || heading?.nextElementSibling?.matches('p') && heading.nextElementSibling || heading
  if (!anchor) return
  // Isolate controls from legacy generators that use global input and button selectors.
  const host = document.createElement('div')
  anchor.after(host)
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = '<link rel="stylesheet" href="/generatory/warsztat.css?v=1"><div id="bar"></div><div id="notice" role="status"></div><div id="panel"></div>'
  const $ = id => root.getElementById(id)
  const bar = $('bar'), panel = $('panel')
  const path = location.pathname.replace(/index\.html$/, '')
  const favorites = 'ff-favorites-v1', recent = 'ff-settings-v1'
  const memory = {}
  let offline = false
  function unavailable() {
    offline = true
    $('notice').textContent = 'Pamięć przeglądarki jest niedostępna. Zmiany pozostaną tylko na tej stronie.'
  }
  function read(key) {
    if (!offline) {
      try {
        const list = JSON.parse(localStorage.getItem(key) || '[]')
        if (Array.isArray(list)) memory[key] = list
      } catch { unavailable() }
    }
    return memory[key] || []
  }
  function write(key, list) {
    memory[key] = list
    if (!offline) {
      try { localStorage.setItem(key, JSON.stringify(list)) }
      catch { unavailable() }
    }
    refresh()
  }
  function el(tag, text, cls) {
    const node = document.createElement(tag)
    node.textContent = text
    if (cls) node.className = cls
    return node
  }
  function button(text, action, cls) {
    const b = el('button', text, cls)
    b.onclick = action
    return b
  }
  function link(text, href) {
    const a = el('a', text)
    a.href = href
    return a
  }
  function heart(url, title, compact=false) {
    const list = read(favorites)
    const active = list.includes(url)
    const label = active ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'
    const b = button((active?'♥':'♡') + (compact?'':' '+label), () => {
      const current = read(favorites)
      write(favorites, current.includes(url) ? current.filter(x=>x!==url) : [url,...current])
      Array.from(root.querySelectorAll('.heart')).find(node=>node.dataset.url===url)?.focus({preventScroll:true})
    }, 'heart')
    b.dataset.url = url
    b.title = label
    b.setAttribute('aria-label', label+' – '+title)
    b.setAttribute('aria-pressed',active)
    return b
  }
  const historyNote = 'Ostatnie 20 zestawów w tej przeglądarce. Zapisujemy wymiary i wybrane opcje. Teksty, hasła i pliki trzeba uzupełnić ponownie.'
  function record(row, restore) {
    const div = el('div','','record')
    const time = new Date(row.id).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short'})
    const details = el('details','')
    details.append(el('summary',row.summary))
    for (const line of row.options || []) details.append(el('div',line))
    div.append(el('small',time),details)
    const del = button('Usuń',()=>write(recent,read(recent).filter(r=>r.id!==row.id)),'plain')
    del.setAttribute('aria-label','Usuń ustawienia z '+time)
    div.append(restore,del)
    return div
  }
  let refresh = () => {}
  addEventListener('storage',()=>refresh())
  addEventListener('pageshow',()=>refresh())

  if (!methods) {
    const form = document.querySelector('form')
    const project = document.querySelector('.project-help')
    let open = false
    bar.append(heart(path,heading.textContent),link('Moje ulubione','/generatory/#ulubione'))
    if (!project || !form) {
      refresh = () => bar.firstChild.replaceWith(heart(path,heading.textContent))
      return
    }
    const toggle = button('',()=>{open=!open; refresh()})
    bar.insertBefore(toggle,bar.lastChild)
    refresh = () => {
      bar.firstChild.replaceWith(heart(path,heading.textContent))
      const rows = read(recent).filter(r=>r.path===path)
      toggle.textContent = 'Ostatnie ustawienia ('+rows.length+')'
      toggle.setAttribute('aria-expanded',open)
      panel.replaceChildren()
      if (!open) return
      panel.append(el('p',historyNote),link('Historia wszystkich projektów →','/generatory/#historia'))
      if (!rows.length) panel.append(el('p','Zmień parametry projektu, aby zapisać pierwszy zestaw.'))
      for (const row of rows) panel.append(record(row,button('Przywróć',()=>apply(row))))
    }
    // Text, URLs, credentials, contacts and uploads must never enter a snapshot.
    const allowed = field => field.matches('input[type=number],input[type=range],input[type=checkbox],select') &&
      !field.matches('#variant,[name=shape],[name=level],[name=security],[name=hiddenNetwork]')
    function fields() {
      return Array.from(form.elements, (field,i)=>[field.name || field.id || '@'+i,field])
        .filter(([,field])=>allowed(field))
    }
    let timer, pending=false, restoring=false
    function save() {
      clearTimeout(timer)
      pending=false
      if (form.querySelector('#save,.primary')?.disabled) return
      const values={}, labels=[], options=[]
      for (const [key,field] of fields()) {
        if (field.disabled || !field.getClientRects().length) continue
        if (!field.validity.valid) return
        values[key] = field.type==='checkbox' ? field.checked : field.value
        const title = field.labels?.[0]?.cloneNode(true)
        title?.querySelectorAll('select,input').forEach(node=>node.remove())
        const name = title?.textContent.trim().replace(/\s*\(?mm\)?$/,'').trim()
        if (!name) continue
        if (field.type==='number' && field.value) labels.push(name+' '+field.value)
        const display = field.selectedOptions?.[0]?.textContent ??
          (field.type==='checkbox' ? (field.checked?'tak':'nie') : field.value)
        options.push(name+' — '+display)
      }
      if (!Object.keys(values).length) return
      const rows = read(recent)
      const same = r=>r.path===path && JSON.stringify(r.values)===JSON.stringify(values)
      if (rows.length && same(rows[0])) return
      const row = {path, id:Date.now(), values, options, summary:labels.slice(0,3).join(' · ') || 'Opcje projektu'}
      write(recent,[row,...rows.filter(r=>!same(r))].slice(0,20))
    }
    function apply(row) {
      if (pending) save()
      restoring=true
      for (const [key,field] of fields()) {
        const value = row.values[key]
        if (field.type==='checkbox' && typeof value==='boolean') field.checked=value
        else if (typeof value==='string' && (!field.options || Array.from(field.options).some(o=>o.value===value))) field.value=value
      }
      form.dispatchEvent(new Event('input',{bubbles:true}))
      restoring=false
      open=false
      refresh()
      if (!offline) $('notice').textContent='Przywrócono ustawienia. Sprawdź teksty i pliki przed pobraniem.'
    }
    form.addEventListener('input',e=>{
      if (restoring || !allowed(e.target)) return
      if (!offline) $('notice').textContent=''
      clearTimeout(timer)
      pending=true
      timer=setTimeout(save,750)
    })
    form.addEventListener('reset',()=>{clearTimeout(timer); pending=false})
    form.addEventListener('submit',save)
    form.addEventListener('click',e=>{
      if (e.target.closest('.export,#png')) save()
    })
    addEventListener('pagehide',()=>{if(pending) save()})
    refresh()
    const id = location.hash.match(/^#ustawienia-(\d+)$/)?.[1]
    if (id) {
      const row = read(recent).find(r=>r.path===path && r.id===Number(id))
      if (row) apply(row)
      else if (!offline) $('notice').textContent='Ten zestaw ustawień nie jest już dostępny w tej przeglądarce.'
      history.replaceState(history.state,'',location.pathname+location.search)
    }
    return
  }

  host.className='workshop'
  bar.innerHTML='<label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" aria-label="Szukaj projektów" placeholder="Szukaj projektów, np. puzzle, pudełko, gwint"></label>'
  const input = bar.querySelector('input')
  const normalize = s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replace(/[^a-z0-9]+/g,' ').trim()
  const state = history.state?.warsztat || {}
  let mode = state.mode || ({'#ulubione':'fav','#historia':'history'}[location.hash] || '')
  let filter = state.filter || '', limit = state.limit || 18, index, failed=false
  input.value=state.query || ''
  const fav = button('',()=>switchMode('fav'))
  const last = button('Historia',()=>switchMode('history'))
  bar.append(fav,last)
  function switchMode(next) {
    mode = mode===next?'':next
    filter=''
    limit=18
    input.value=''
    refresh()
  }
  input.oninput=()=>{
    if (!mode || mode==='search') mode=input.value.trim()?'search':''
    limit=18
    refresh()
  }
  input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();switchMode('')}}
  function card(item,row) {
    const box=el('article','','card')
    const a=link('',item.path)
    const img=el('img','')
    img.src=item.image
    img.alt=''
    img.loading='lazy'
    const body=el('div','')
    body.append(el('small',item.format),el('strong',item.title))
    a.append(img,body)
    box.append(a,heart(item.path,item.title,true))
    if (row) box.append(record(row,link('Przywróć',item.path+'#ustawienia-'+row.id)))
    return box
  }
  refresh = () => {
    const saved=read(favorites)
    fav.textContent='♥ Ulubione ('+saved.length+')'
    fav.setAttribute('aria-pressed',mode==='fav')
    last.setAttribute('aria-pressed',mode==='history')
    host.classList.toggle('active',!!mode)
    history.replaceState({...history.state,warsztat:{mode,filter,limit,query:input.value}},'',location.pathname+location.search+(['#historia','#ulubione'].includes(location.hash)?'':location.hash))
    panel.replaceChildren()
    if (!mode) return
    const top=el('div','','top')
    const count=el('strong','')
    count.setAttribute('role','status')
    top.append(count,button('Wróć do katalogu',()=>switchMode(''),'plain'))
    panel.append(top)
    if (!index) {
      count.textContent=failed?'Nie udało się wczytać projektów. Odśwież stronę.':'Wczytywanie projektów…'
      return
    }
    const terms=normalize(input.value).split(' ')
    const rows=read(recent)
    let results
    if (mode==='history') {
      panel.append(el('p',historyNote))
      if (rows.length) panel.append(button('Wyczyść historię',()=>{
        if (confirm('Usunąć wszystkie zapisane ustawienia projektów?')) write(recent,[])
      },'plain'))
      results=rows.map(row=>({row,item:index.get(row.path)}))
    } else results=(mode==='fav'?saved.map(url=>index.get(url)):[...index.values()]).map(item=>({item}))
    results=results.filter(({item})=>item && terms.every(t=>item.words.includes(t)))
    if (mode==='search') {
      const score = item=>terms.filter(t=>item.name.includes(t)).length
      results.sort((a,b)=>score(b.item)-score(a.item))
    }
    const tabs=el('div','','filters')
    for (const type of ['', 'Laser','Druk 3D · STL']) {
      const tab=button(type || 'Wszystkie',()=>{filter=type;limit=18;refresh()})
      tab.setAttribute('aria-pressed',filter===type)
      tabs.append(tab)
    }
    panel.append(tabs)
    if (filter) results=results.filter(r=>r.item.type===filter)
    count.textContent=({fav:'Ulubione',history:'Historia',search:'Wyniki wyszukiwania'}[mode])+' ('+results.length+')'
    if (!results.length) panel.append(el('p',mode==='fav' && !saved.length?'Kliknij serce przy projekcie, aby dodać go do ulubionych w tej przeglądarce.':mode==='history' && !rows.length?'Zmień parametry w generatorze, aby zapisać pierwszy zestaw.':'Brak wyników. Zmień filtr lub wpisz krótszą nazwę.'))
    const grid=el('div','','grid')
    for (const {item,row} of results.slice(0,limit)) grid.append(card(item,row))
    panel.append(grid)
    if (results.length>limit) panel.append(button('Pokaż więcej',()=>{limit+=18;refresh()}))
  }
  refresh()
  fetch('/generatory/indeks.json').then(res=>res.json()).then(data=>{
    index=new Map()
    for (const item of data) {
      item.type=item.path.startsWith('/generatory/druk-3d/')?'Druk 3D · STL':'Laser'
      item.format=item.type==='Laser'?'Laser · SVG':item.type
      if (item.path==='/generatory/grafika/grawer/') item.format='Laser · PNG'
      if (['/generatory/grafika/foto-puzzle/','/generatory/grafika/kontur/'].includes(item.path)) item.format='Laser · SVG + PNG'
      item.name=normalize(item.title+' '+item.alias)
      item.words=normalize([item.name,item.path.slice(12),item.format,item.description].join(' '))
      index.set(item.path,item)
    }
  }).catch(()=>{failed=true}).finally(refresh)
})()
