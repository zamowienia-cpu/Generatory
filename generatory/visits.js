(async () => {
  const counter = document.getElementById('visit-count')
  try {
    const response = await fetch('/generatory/visits.php', {
      method: 'POST',
      headers: {'X-Generatory-Visit': '1'},
      cache: 'no-store'
    })
    if (!response.ok) return
    const {visits} = await response.json()
    if (!Number.isSafeInteger(visits) || visits < 0) return
    counter.textContent = 'Odwiedziny: ' + visits.toLocaleString('pl-PL')
    counter.hidden = false
  } catch {
    // Brak licznika nie blokuje pracy generatora.
  }
})()
