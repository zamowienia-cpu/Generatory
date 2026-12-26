"""Generate graphic tool pages and the matching static catalogue entries."""
from html import escape
import json
from pathlib import Path

def generate(site, origin, guide, marked, update):
    folder=Path(__file__).parent
    template=(folder/'grafika.html').read_text()
    laser=site/'index.html'
    printpage=site/'druk-3d/index.html'
    home=update(update(laser.read_text(),'graphic-category'),'graphic-tools')
    printing=update(printpage.read_text(),'graphic-print')
    header=home[home.index('<header>'):home.index('<main>')].replace('href="./"','href="/generatory/"').replace('src="logo.svg"','src="/generatory/logo.svg"')
    cards=[]
    for line in (folder/'grafika.txt').read_text().splitlines():
        key,title,fmt,desc,how,tip,q,a=line.split('|')
        stl=fmt=='STL'
        path=('druk-3d/' if stl else 'grafika/')+key+'/'
        url=origin+path
        schema=dict(name=title,url=url,description=desc,applicationCategory='DesignApplication',operatingSystem='Any')
        schema.update({'@context':'https://schema.org','@type':'WebApplication'})
        doc=template.replace('HEADER',header).replace('SCHEMA',json.dumps(schema,ensure_ascii=False))
        doc=doc.replace('TITLE',escape(title)).replace('DESC',escape(desc)).replace('CANONICAL',url)
        doc=doc.replace('MODEL',key).replace('GUIDE',guide(how,tip,q,a))
        doc=doc.replace('BACK','druk-3d/#litofan' if stl else '?kategoria=grafika')
        (site/path).mkdir(exist_ok=True,parents=True)
        (site/path/'index.html').write_text(doc)
        card=f'''<a class="tile" data-category="{'druk' if stl else 'grafika'}" href="{'litofan/' if stl else path}">
<div class="art"><img src="/generatory/grafika/{key}.png" alt=""><span>{fmt}</span></div>
<div class="content"><small>{'Druk 3D' if stl else 'Narzędzia graficzne'}</small><h3>{title}</h3>
<p>{desc}</p><b>Otwórz narzędzie <span aria-hidden="true">→</span></b></div></a>'''
        if stl:
            block='<h2 class="directory-title" id="litofan">Fotografia 3D</h2><div class="printing">'+card+'</div>'
            printing=printing.replace('<section class="guide">',marked('graphic-print',block)+'<section class="guide">')
        else:
            cards.append(card)
    category='<a class="category mint" data-filter="grafika" href="?kategoria=grafika"><span>Narzędzia graficzne</span><img src="grafika/poltony.png" alt=""><i aria-hidden="true">→</i></a>'
    entry='<div class="directory-grid">'
    home=home.replace(entry,entry+marked('graphic-category',category),1)
    block='''<section class="collection"><h2 id="grafika">Narzędzia graficzne</h2>
<p>Zdjęcia są przetwarzane w przeglądarce. Chcesz wydrukować obraz w 3D? <a href="druk-3d/litofan/">Utwórz litofan STL →</a></p>
<div class="projects graphic-tools">'''+''.join(cards)+'</div></section>'
    entry='<section class="collection">'
    laser.write_text(home.replace(entry,marked('graphic-tools',block)+entry,1))
    printpage.write_text(printing)
