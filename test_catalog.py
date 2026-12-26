from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/generatory/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page()
    page.set_default_timeout(5000)
    page.set_default_navigation_timeout(30000)
    for width in [320,375,700,980,1280]:
        page.set_viewport_size(dict(width=width,height=820))
        page.goto(base)
        assert page.locator('.category:visible').count()==39
        assert page.locator('.tile:visible').count()==0
        assert page.evaluate('document.documentElement.scrollWidth')<=width
        assert page.evaluate('Array.from(document.images).every(i=>i.naturalWidth)')
        page.click('.methods a:last-child')
        assert page.url==base+'druk-3d/'
        assert page.locator('.tile').count()==25
        assert page.evaluate('document.documentElement.scrollWidth')<=width
        page.click('.printing a[href="pudelko/"]')
        assert page.inner_text('#save')=='Pobierz STL'
        assert page.is_hidden('#laser') and page.is_hidden('#laserTips')
        page.click('#back')
        page.click('.methods a:first-child')
        assert page.url==base
    page.goto(base+'?kategoria=druk',wait_until='commit')
    page.wait_for_url(base+'druk-3d/')
    for anchor,count in [('zwierzeta',15),('scienne',20),('szablony',20),('warsztat',25),('opakowania',20),('prezenty',12),('meble',20),('mechanizmy',15),('edukacja',20),('grafika',7),('kalibracja',5),('qr',6),('modele',25),('techniczne',12),('kartony',20),('ogrod',10),('planszowe',15),('dekoracje',15),('slub',15),('swieta',25),('organizery',10),('ekspozytory',15),('stojaki',12),('puzzle',11),('flex',14),('ksztalty',6),('pudelka',29),('top10',10)]:
        page.goto(base+('?kategoria=' if anchor in ('stojaki','ekspozytory','organizery','swieta','slub','dekoracje','planszowe','ogrod','kartony','techniczne','modele','qr','kalibracja') else '#')+anchor)
        page.wait_for_function('n=>document.querySelectorAll(".tile:not([hidden])").length===n',arg=count)
        assert not page.locator('a[href*="tryb=druk"]').count()
    browser.close()
server.shutdown()
