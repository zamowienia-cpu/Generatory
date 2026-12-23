from pathlib import Path
from collections import Counter
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=1320,height=920))
    page.set_default_timeout(3000)
    catalog = (Path(__file__).parent/"generatory/index.html").read_text()
    page.set_content(catalog)
    assert page.locator(".tile").evaluate_all("links => links.map(a=>a.getAttribute('href'))") == ["pudelka/?tryb=laser", "pudelka/?tryb=druk-3d"]
    page.set_content((Path(__file__).parent/'generatory/pudelka/index.html').read_text())
    def download():
        with page.expect_download() as result:
            page.click('#save')
        return result.value.path().read_text()
    page.click('text=Rozkrój')
    svg = ET.fromstring(download())
    assert [(r.get('width'),r.get('height')) for r in svg[0]] == [('160','100'),('160','72'),('160','72'),('94','72'),('94','72')]
    page.click('text=Druk 3D')
    vertices = [tuple(map(float,l.split()[1:])) for l in download().splitlines() if l.startswith('vertex')]
    assert len(vertices)==84
    edges = Counter()
    volume6 = 0
    for i in range(0,len(vertices),3):
        a,b,c = vertices[i:i+3]
        edges.update([(a,b),(b,c),(c,a)])
        volume6 += sum(a[j]*(b[(j+1)%3]*c[(j+2)%3]-b[(j+2)%3]*c[(j+1)%3]) for j in range(3))
    assert all(n==edges[v,u]==1 for (u,v),n in edges.items())
    assert volume6/6==160*100*75-154*94*72
    page.locator('input').first.fill('5')
    assert page.is_disabled('#save')
    page.click('#reset')
    page.wait_for_selector('#scene svg')
    for width in [1320,375,320]:
        page.set_viewport_size(dict(width=width,height=920))
        assert page.evaluate('document.documentElement.scrollWidth')<=width
    browser.close()
    print('OK')
