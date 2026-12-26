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
from pathlib import Path
import re, json

site=Path('generatory')
origin='https://fajnafabryka.pl/generatory/'
links=[node.text for node in ET.parse(site/'sitemap.xml').findall('.//{*}loc')]
assert len(links)==len(set(links))==len(list(site.rglob('index.html')))
seen={key:set() for key in ['title','description','h1','help','question']}
projects=set()
for url in links:
    assert url.startswith(origin) and url.endswith('/') and '?' not in url
    relative=url[len(origin):]
    html=(site/relative/'index.html').read_text()
    assert html.count('rel="canonical"')==1 and f'rel="canonical" href="{url}"' in html
    def unique(key,pattern,source=html):
        items=[re.sub('<[^>]+>', '', value) for value in re.findall(pattern,source,re.S)]
        assert len(items)==1 and items[0] and items[0] not in seen[key],(url,key,items)
        seen[key].add(items[0])
    unique('title',r'<title>(.*?)</title>')
    unique('description',r'<meta name="description" content="([^"]*)"')
    unique('h1',r'<h1>(.*?)</h1>')
    if 'class="guide project-help"' in html:
        projects.add(relative)
        help_text=html.split('class="guide project-help">')[1].split('</section>')[0]
        unique('help','<p>(.*?)</p>',help_text.split('</p>')[0]+'</p>')
        unique('question','<h3>(.*?)</h3>',help_text.split('</h3>')[0]+'</h3>')
    if 'data-model=' in html:
        schema=json.loads(re.search('<script type="application/ld\\+json">(.*?)</script>',html,re.S)[1])
        assert schema['url']==url and schema['name'] in seen['h1']
assert len(projects)==498
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=820))
    page.set_default_timeout(10000)
    page.set_default_navigation_timeout(30000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 and 'visits.php' not in r.url else None)
    cards=set()
    for path in ('?kategoria=all','druk-3d/'):
        page.goto(base+path)
        cards.update(link[len(base):] for link in page.locator('a.tile:visible, .levels a:visible').evaluate_all('nodes=>nodes.map(a=>a.href)'))
    assert cards==projects,(cards-projects,projects-cards)
    for path in sorted(projects):
        page.goto(base+path)
        assert page.locator('h1').inner_text() in seen['h1'],path
        assert page.locator('#save,.primary').first.is_enabled(),path
        assert page.evaluate('document.documentElement.scrollWidth')<=320,path
        assert page.locator('#scene svg,#scene canvas').count(),path
        assert not errors,(path,errors)
    for old,new in [('pudelka/?tryb=druk-3d','druk-3d/pudelko/'),('pudelka/?tryb=laser','pudelka/na-zabki/'),
                    ('pudelka/?model=galka','pudelka/galka/'),('ksztalty/?model=owal','ksztalty/owal/'),
                    ('kuwety/?model=sruby','kuwety/na-srubki/'),('flex/?model=duo','flex/duo/'),
                    ('puzzle/?model=serce&ile=30','puzzle/serce-30/'),('puzzle/?model=serce','puzzle/serce/')]:
        page.goto(base+old,wait_until='commit')
        page.wait_for_url(base+new)
    page.fill('[name=width]','301')
    page.select_option('[name=level]','2')
    page.wait_for_url(base+'puzzle/serce-30/')
    assert page.evaluate('current.width===301 && current.count===30')
    page.select_option('[name=shape]','motyl')
    page.wait_for_url(base+'puzzle/motyl-36/')
    assert page.evaluate('current.width===301 && current.count===36')
    assert not errors,errors
    browser.close()
server.shutdown()
print(len(links),'unique URLs,',len(projects),'projects OK')
