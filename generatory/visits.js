(() => {
  const page = new URL(document.querySelector('link[rel=canonical]')?.href || location.origin).pathname
  const category = new URLSearchParams(location.search).get('kategoria')
  const chosen = page === '/generatory/' && category &&
    Array.from(document.querySelectorAll('[data-filter]')).some(a => a.dataset.filter === category)
  const item = chosen ? 'category/' + category : page
  const automatic = navigator.webdriver || /bot\b|crawler|spider|lighthouse|headless/i.test(navigator.userAgent)

  function source() {
    if (!document.referrer) return 'direct'
    const host = new URL(document.referrer).hostname
    if (host === location.hostname || host.endsWith('.fajnafabryka.pl')) return 'internal'
    if (/(^|\.)google\.(com|pl)$/.test(host)) return 'google'
    if (/(^|\.)(bing|duckduckgo|yahoo)\.com$/.test(host)) return 'search'
    if (/(^|\.)(facebook|instagram|pinterest|tiktok|youtube)\.com$/.test(host)) return 'social'
    return 'other'
  }
  async function send(kind) {
    try {
      if (automatic && kind !== 'view') return
      const options = {cache:'no-store',referrerPolicy:'no-referrer',keepalive:true}
      if (!automatic) {
        options.method = 'POST'
        options.headers = {'X-Generatory-Visit':'1'}
        options.body = new URLSearchParams({kind,item,source:kind==='view'?source():''})
      }
      const response = await fetch('/generatory/visits.php',options)
      if (!response.ok || kind !== 'view') return
      const {visits} = await response.json()
      const counter = document.getElementById('visit-count')
      if (!counter || !Number.isSafeInteger(visits) || visits < 0) return
      counter.textContent = 'Odwiedziny: ' + visits.toLocaleString('pl-PL')
      counter.hidden = false
    } catch {
      // Failure must not interrupt a project or download.
    }
  }
  window.ffExport = extension => {
    const format = extension.toLowerCase()
    send(['svg','stl','png','jpg','jpeg','webp','csv','zip','pdf','dxf'].includes(format)?format:'file')
  }
  document.addEventListener('click',event => {
    if (event.isTrusted && event.target.closest?.('a[rel~="sponsored"]')) send('sponsor')
  },true)
  if (document.prerendering) document.addEventListener('prerenderingchange',()=>send('view'),{once:true})
  else send('view')
})()
