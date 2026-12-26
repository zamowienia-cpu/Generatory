"""Generate static Polish project pages from the working generators and edited copy."""
from pathlib import Path
from html import escape, unescape
from urllib.parse import urljoin
from collections import defaultdict
import json
import re

base = Path(__file__).parent
site = base / 'generatory'
origin = 'https://fajnafabryka.pl/generatory/'
groups = defaultdict(list)
routes = defaultdict(dict)
aliases = {}

def rows(name):
    for line in (base/'seo'/name).read_text().splitlines():
        if line and not line.startswith('#'):
            yield line.split('|')

def register(family, key, slug, name, intro, how, question, answer, count=None, spec=''):
    assert re.fullmatch('[a-z0-9-]+', slug)
    path = f'{family}/{slug}/'
    target = '/generatory/'+path
    model = key if not count else f'{key}-{count}'
    assert model not in routes[family]
    routes[family][model] = target
    groups[family].append((key, path, name, intro, how, question, answer, count, spec))
    if family=='druk-3d' and key=='stl':
        routes['pudelka']['stl']=target
    else:
        suffix=f'&amp;ile={count}' if count else ''
        aliases[f'{family}/?model={key}{suffix}']=path
        if count and slug==key:
            aliases[f'puzzle/?model={key}']=path
            routes[family][key]=target

for row in rows('projekty.txt'):
    if len(row)==1:
        family=row[0].strip('[]')
    else:
        register(family,*row)
aliases['pudelka/?tryb=laser']='pudelka/na-zabki/'

designs=json.loads((site/'puzzle/wzory.js').read_text().split('=',1)[1].strip().rstrip(';'))
shapes={'serce':'w kształcie serca','klasyczne':'prostokątne','kolo':'okrągłe','motyl':'w kształcie motyla',
        'kot':'z głową kota','gwiazda':'w kształcie gwiazdy','ryba':'w kształcie ryby',
        'kwiat':'w kształcie kwiatu','domek':'w kształcie domku','choinka':'w kształcie choinki'}
for key,n,intro,how,question,answer in rows('puzzle.txt'):
    design=designs[key]
    levels=design['levels']
    level=next(a for a in levels if len(a['faces'])==int(n))
    slug=key if level==levels[1] else f'{key}-{n}'
    name=f"Puzzle {shapes[key]} – {n} "+('elementy' if n[-1] in '234' and not 12<=int(n)<=14 else 'elementów')
    height=f"{1.2*design['height']:.2f}".rstrip('0').rstrip('.').replace('.',',')
    cuts=len(level['cuts'])
    term='odcinki' if 2<=cuts%10<=4 and not 12<=cuts%100<=14 else 'odcinków'
    spec=f'Przy szerokości 240 mm wysokość układanki wynosi {height} mm. Rozkrój zawiera {cuts} {term} wewnątrz jednego obrysu. Każdą wspólną krawędź laser powinien przejść tylko raz.'
    register('puzzle',key,slug,name,intro,how,question,answer,n,spec)

def update(source, block):
    # Allow repeated generation without accumulating previously rendered sections.
    return re.sub(r'<!-- '+block+r' -->.*?<!-- /'+block+r' -->\n?', '', source, flags=re.S)

def marked(name, content):
    return f'<!-- {name} -->\n{content}\n<!-- /{name} -->\n'

def guide(title,how,q,a,spec=''):
    detail=f'<p>{escape(spec)}</p>' if spec else ''
    return f'''<section class="guide project-help">
<h2>{escape(title)}</h2>
<p>{escape(how)}</p>{detail}
<h3>{escape(q)}</h3>
<p>{escape(a)}</p>
</section>'''

def related(family,items):
    links=''.join(f'<li><a href="/generatory/{p}">{escape(name)}</a></li>' for _,p,name,*_ in items)
    return '<section class="guide"><h2>Powiązane projekty</h2><ul>'+links+'</ul></section>'

def routing(family):
    config=json.dumps(routes[family],ensure_ascii=False,separators=(',',':'))
    version={"zwierzeta":"?v=25","scienne":"?v=24","szablony":"?v=23","warsztat":"?v=22","prezenty":"?v=21","meble":"?v=20","mechanizmy":"?v=19","edukacja":"?v=18","modele":"?v=17","techniczne":"?v=16","kartony":"?v=15","ogrod":"?v=14","planszowe":"?v=13","dekoracje":"?v=12","slub":"?v=11","swieta":"?v=10","organizery":"?v=9","ekspozytory":"?v=8","stojaki":"?v=7","azury":"?v=6","lampy":"?v=5","napisy":"?v=4","regaly":"?v=3","butelki":"?v=3"}.get(family,"")
    return f'<script type="application/json" id="project-routes">{config}</script>\n<script defer src="/generatory/projekty.js{version}"></script>'

def render(family,template,item,index):
    key,path,name,intro,how,q,a,count,spec=item
    url=origin+path
    folder='pudelka' if key=='stl' else family
    doc=template.replace('<html ',f'<html data-model="{key}" data-count="{count or ""}" ',1)
    doc=doc.replace('<meta charset="utf-8">',f'<meta charset="utf-8">\n<base href="/generatory/{folder}/">',1)
    doc=re.sub(r'<title>.*?</title>',f'<title>{escape(name)} – '+('generator STL' if family=='druk-3d' else 'generator SVG')+'</title>',doc,count=1)
    doc=re.sub(r'<meta name="description".*?>',f'<meta name="description" content="{escape(intro)}">',doc,count=1)
    doc=re.sub(r'<link rel="canonical".*?>',f'<link rel="canonical" href="{url}">',doc,count=1)
    doc=re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '',doc,flags=re.S)
    schema={'@context':'https://schema.org','@type':'WebApplication','name':name,'description':intro,
            'url':url,'applicationCategory':'DesignApplication','operatingSystem':'Any','inLanguage':'pl',
            'isAccessibleForFree':True,'offers':{'@type':'Offer','price':'0','priceCurrency':'PLN'}}
    doc=doc.replace('<title>', '<script type="application/ld+json">'+json.dumps(schema,ensure_ascii=False)+'</script>\n<title>',1)
    doc=re.sub('<h1>.*?</h1>',f'<h1>{escape(name)}</h1>',doc,count=1)
    doc=re.sub(r'(<h1>.*?</h1>\s*<p[^>]*>).*?</p>',lambda m:m[1]+escape(intro)+'</p>',doc,count=1)
    if folder=='pudelka':
        # The box engine still needs its two guide targets, even in a single-mode view.
        doc=re.sub(r'<section class="guide" id="laserTips">.*?<div id="visit-count"', '<div id="laserTips" hidden></div><div id="printTips" hidden></div>\n<div id="visit-count"',doc,flags=re.S)
        if key=='stl':
            doc=doc.replace('href="../?kategoria=boxes"','href="../druk-3d/"').replace('← Pudełka ze sklejki','← Druk 3D')
    title='Jak przygotować układankę do cięcia?' if count else 'Jak przygotować model do druku?' if family=='druk-3d' else 'Przygotowanie i montaż'
    if family=="zwierzeta":title="Dopasowanie i użytkowanie"
    if family=="scienne":title="Wykończenie i układ warstw"
    if family=="szablony":title="Wskazówki do malowania"
    if family=="warsztat":title="Przygotowanie stanowiska i montaż"
    if family=="prezenty":title="Montaż opakowania"
    if family=="meble":title="Montaż miniatury"
    if family=="mechanizmy":title="Montaż i zasada działania"
    if family=="edukacja":title="Przygotowanie i propozycja ćwiczenia"
    if family=="planszowe":title="Przygotowanie i zasady gry"
    content=guide(title,how,q,a,spec)
    if count:
        doc=re.sub(r'<section class="guide">.*?</section>', '',doc,count=1,flags=re.S)
        content=content.replace('</section>', '<h3>Co zawiera SVG?</h3>\n<p>Plik zawiera czerwone linie cięcia w milimetrach. Grafikę dodaj w edytorze, np. CorelDRAW. Najpierw wykonaj grawer, potem podział wewnętrzny bez kompensacji rzazu, na końcu obrys. Przetestuj luz na ścinku materiału.</p>\n</section>')
    if family=='kuwety' and key in ('sruby','siatka','kanaly'):
        doc=re.sub(r'<h3>Jaki rozmiar wybrać na dokumenty.*?</p>', '',doc,count=1,flags=re.S)
    siblings=groups[family]
    if count:
        links=[row for row in siblings if row[0]==key and row!=item]
    else:
        links=(siblings[index+1:]+siblings[:index])[:3]
    anchor='<div id="visit-count"'
    first='<section class="guide">' if '<section class="guide">' in doc else anchor
    doc=doc.replace(first,content+'\n'+first,1)
    if links:
        doc=doc.replace(anchor,related(family,links)+'\n'+anchor,1)
    target=site/path/'index.html'
    target.parent.mkdir(exist_ok=True)
    target.write_text(doc)

technical=json.loads((base/'seo/technika.json').read_text())

def storage_template(key):
    source=(base/'seo/organizacja.html').read_text()
    settings=json.loads((base/'seo/organizacja.json').read_text())
    if key in technical['models']:
        settings=technical
        source=source.replace('<script defer src="organizacja.js"></script>', '<script defer src="earcut.min.js"></script>\n<script defer src="technika.js"></script>').replace('pokrywy.js?v=2','pokrywy.js?v=5')
        source=source.replace('<div id="parameters"></div>', '<div id="parameters"></div><p>Podaj wymiary w milimetrach. Po zmianie sprawdź rozmiar modelu pod podglądem.</p>')
        source=source.replace('Zmierz pierwszy wydruk i w razie potrzeby skoryguj wymiary projektu.', 'Zmierz pierwszy wydruk i w razie potrzeby skoryguj wymiary projektu. Projekty służą do prób pasowania i lekkich zastosowań. Nie używaj ich w instalacjach ciśnieniowych, gazowych, gorących ani w napędach maszyn.')
    fields=[]
    for field,value in settings['models'][key].items():
        name,lo,hi,step=settings['fields'][field]
        name={
            ('odkurzacz','upper'):'Gniazdo ssawki · Ø wewn. (mm)',
            ('pokretlo','flat'):'Nakrętka pod klucz (mm)',
            ('pokretlo','gap'):'Luz nakrętki na stronę (mm)',
            ('pokretlo','diameter'):'Ø po wypustach (mm)',
            ('kolo-zebate','height'):'Szerokość wieńca (mm)',
        }.get((key,field),name)
        if field=='height' and key=='przybornik':
            name='Wysokość przodu (mm)'
        if key in ('pilot','telefon') and field in ('width','depth'):
            name=name.replace(' (mm)',' kieszeni (mm)')
        fields.append(f'<label>{name}<input type="number" name="{field}" value="{value}" min="{lo}" max="{hi}" step="{step}" required></label>')
    mounted='mount' in settings['models'][key]
    if not mounted:
        source=re.sub('<div id="montaz">.*?</div>', '',source)
    return source.replace('<div id="parameters"></div>', '\n'.join(fields)).replace('>Rzut<','>Od frontu<' if mounted else '>Z góry<')

letter_defaults={
    'brelok':('Zosia',49,4,0,3,'Sans'),
    'tabliczka':('Pracownia',120,8,2,3,'Serif'),
    'obrys':('Miłość',110,4,0,3,'pisany'),
    'litery':('ABC',110,4,10,8,'Sans')
}

def letter_template(key):
    text,width,margin,space,thickness,font=letter_defaults[key]
    bare=key=='litery'
    params=dict(text=text,width=width,margin=margin,space=space,thickness=thickness,
                base='Grubość liter' if bare else 'Grubość podstawy',
                depth='Górna warstwa' if bare else 'Wysokość lub głębokość liter')
    doc=(base/'seo/napisy3d.html').read_text()
    for field,value in params.items():
        doc=doc.replace('@'+field+'@',str(value))
    return doc.replace(f'value="{font}"',f'value="{font}" selected')

sources={}
for family in groups:
    if family=='druk-3d':
        continue
    root=site/family/'index.html'
    doc=update(update(root.read_text(),'links'),'routes')
    if 'data-family=' not in doc:
        doc=doc.replace('<html ',f'<html data-family="{family}" ',1)
    sources[family]=doc
    # Keep the model directory discoverable on the family landing page.
    doc=doc.replace('<div id="visit-count"',marked('links',related(family,groups[family]))+'<div id="visit-count"',1)
    doc=doc.replace('</body>',marked('routes',routing(family))+'</body>')
    root.write_text(doc)
for family,items in groups.items():
    template=sources['pudelka' if family=='druk-3d' else family]
    template=template.replace('data-family="pudelka"',f'data-family="{family}"')
    for index,item in enumerate(items):
        source=template
        if family=='druk-3d' and item[0]!='stl':
            if item[0] in ('nasuwana','zatrzask','gwint'):
                source=(base/'seo/pokrywy.html').read_text()
            elif item[0] in letter_defaults:
                source=letter_template(item[0])
            elif item[0] in ('okragla','wielokatna','spiralna','ryflowana'):
                source=(base/'seo/doniczki.html').read_text()
            else:
                source=storage_template(item[0])
        render(family,source.replace('</body>',routing(family)+'\n</body>'),item,index)

for slug,title,how,q,a in rows('porady.txt'):
    p=site/slug/'index.html'
    doc=update(p.read_text(),'advice')
    p.write_text(doc.replace('<div id="visit-count"',marked('advice',guide(title,how,q,a))+'<div id="visit-count"',1))

catalog=site/'index.html'
html=update(catalog.read_text(),'education')
def section(family,title,description,link,category=None):
    category=category or family
    material='Malowanie' if family=='szablony' else 'Sklejka'
    cards=[]
    for key,path,name,intro,*_ in groups[family]:
        cards.append(f'''<a class="tile" data-category="{category}" href="{path}">
<div class="art"><img src="{family}/{key}.svg" alt=""><span>SVG</span></div>
<div class="content"><small>{title} · {material}</small>
<h3>{escape(name)}</h3><p>{escape(intro)}</p>
<b>Otwórz generator <span aria-hidden="true">→</span></b></div></a>''')
    return f'''<section class="collection"><h2 id="{category}">{title}</h2>
<p>{description} <a href="{family}/">{link} →</a></p>
<div class="projects">'''+''.join(cards)+'</div></section>'

education=section('edukacja','Zabawki edukacyjne','20 projektów do zajęć z dorosłym. Małe części grożą zadławieniem. Nie dla dzieci poniżej 3 lat.','Wybierz pomoc edukacyjną')
pets=section('zwierzeta','Akcesoria dla zwierząt','15 projektów dla opiekunów psów i kotów. Sprawdź wymiary i bezpieczeństwo przed użyciem.','Wybierz akcesorium')
wall_art=section('scienne','Dekoracje ścienne','20 obrazów ze sklejki. Mandale, zwierzęta, drzewa życia i wielowarstwowe pejzaże.','Wybierz obraz')
stencils=section('szablony','Szablony malarskie','20 wzorów do malowania ścian, mebli i oznaczeń.','Wybierz szablon')
workshop_tools=section('warsztat','Organizacja warsztatu','25 projektów do przechowywania narzędzi, osprzętu i drobnych części.','Wybierz organizer')
gifts=section('prezenty','Opakowania prezentowe','20 projektów ze sklejki z opcjonalną dedykacją do grawerowania.','Wybierz opakowanie','opakowania')
furniture=section('meble','Meble miniaturowe','20 mebli do domku dla lalek w skalach od 1:6 do 1:24.','Wybierz mebel')
mechanics=section('mechanizmy','Mechanizmy drewniane','15 modeli do ręcznego badania ruchu. Przesuń suwak kąta, aby sprawdzić położenie części.','Wybierz mechanizm')
anchor='<section class="collection">\n    <h2 id="planszowe">'
assert anchor in html
sections={'education':education,'mechanics':mechanics,'furniture':furniture,'gifts':gifts,'workshop-tools':workshop_tools,'stencils':stencils,'wall-art':wall_art,'pets':pets}
for marker in sections:
    html=update(html,marker)
html=html.replace(anchor,''.join(marked(key,value) for key,value in sections.items())+anchor,1)
for old,new in aliases.items():
    html=html.replace('href="'+old+'"','href="'+new+'"')
catalog.write_text(html)
printing=site/'druk-3d/index.html'
printing.write_text(printing.read_text().replace('../pudelka/?tryb=druk-3d','pudelko/'))

from seo.grafika import generate
generate(site, origin, guide, marked, update)

# Install the calculator only on SVG export pages. Keep regeneration idempotent.
quote_script='<script defer src="/generatory/kalkulator/wycen.js"></script>\n'
for page in site.rglob('index.html'):
    text=page.read_text()
    clean=text.replace(quote_script,'')
    if 'id="png"' in clean and 'data-family="druk-3d"' not in clean and 'data-family="qr"' not in clean and page.parent != site/'kalibracja'/'grawer':
        clean=clean.replace('</body>',quote_script+'</body>')
    if clean!=text:
        page.write_text(clean)

# Preserve the order of the existing family pages. Derive every project URL from its file.
files={p.parent.relative_to(site).as_posix() for p in site.rglob('index.html')}
paths={'' if name=='.' else name+'/' for name in files}
sitemap=site/'sitemap.xml'
old=re.findall(r'<loc>'+re.escape(origin)+r'([^<]*)</loc>',sitemap.read_text())
order=[p for p in old if p in paths]+sorted(paths-set(old))
assert len(order)==len(set(order))==len(files)
sitemap.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
                   ''.join(f'  <url><loc>{origin}{path}</loc></url>\n' for path in order)+'</urlset>\n')
print(sum(map(len,groups.values())), 'project variants,', len(order),'URLs')

# Reuse the published titles, thumbnails and copy across both catalogues.
cards={}
for listing in (catalog, printing):
    folder='/generatory/' if listing==catalog else '/generatory/druk-3d/'
    for block in re.split(r'<(?:a|article) class="tile[^"]*"',listing.read_text())[1:]:
        image=re.search(r'<img src="([^"]+)"',block)
        heading=re.search(r'<h[23]>(.*?)</h[23]>',block)
        if image and heading:
            alias=unescape(re.sub('<[^>]+>', '', heading[1]))
            for href in re.findall(r'href="([^"]+)"',block.split('</article>')[0] if 'class="levels"' in block else block.split('</a>')[0]):
                cards[urljoin(folder,href)]=(urljoin(folder,image[1]),alias)

workshop='<script defer src="/generatory/warsztat.js?v=2"></script>\n'
projects=[]
for path in order:
    page=site/path/'index.html'
    text=page.read_text()
    clean=text.replace(workshop,'')
    if 'class="guide project-help"' in clean or path in ('nesting/','kalkulator/'):
        url='/generatory/'+path
        title=unescape(re.sub('<[^>]+>','',re.search(r'<h1[^>]*>(.*?)</h1>',clean,re.S)[1])).strip()
        description=unescape(re.search(r'<meta name="description" content="([^"]+)"',clean)[1])
        img,alias=cards.get(url,(url+'mini.svg',''))
        if path.startswith('zwierzeta/'):
            alias+=' akcesoria dla zwierząt pies kot sklejka'
        if path.startswith('scienne/'):
            alias+=' dekoracje ścienne obrazy sklejka'
        if path.startswith('szablony/'):
            alias+=' szablony malarskie stencil malowanie'
        if path.startswith('warsztat/'):
            alias+=' organizacja warsztatu sklejka narzędzia'
        if path.startswith('prezenty/'):
            alias+=' opakowania prezentowe prezenty sklejka dedykacja'
        if path.startswith('meble/'):
            alias+=' meble miniaturowe domek dla lalek sklejka'
        if path.startswith('mechanizmy/'):
            alias+=' mechanizmy drewniane sklejka'
        if path.startswith('edukacja/'):
            alias+=' zabawki edukacyjne pomoce dydaktyczne'
        assert (base/img.lstrip("/")).is_file(), (url,img)
        projects.append(dict(path=url,title=title,description=description,image=img,alias=alias))
    elif page not in (catalog,printing):
        continue
    page.write_text(clean.replace('</body>',workshop+'</body>'))
(site/'indeks.json').write_text(json.dumps(projects,ensure_ascii=False,indent=1)+'\n')

# Static notice remains readable without JavaScript, including on family pages.
notice = '''<footer id="project-notice" style="box-sizing:border-box;display:block;width:min(1060px,94%);margin:0 auto;padding:20px 0 32px;border-top:1px solid #d5c6ae;color:#5e5850;font:14px/1.65 Arial,sans-serif;text-align:left;background:transparent">
<strong style="color:#2b2a29">Projekty edukacyjne · Fajna Fabryka</strong><br>
Projekty i wygenerowane pliki służą celom edukacyjnym i mogą zawierać błędy. Przed cięciem, grawerowaniem lub drukiem sprawdź wymiary, geometrię, materiał i ustawienia urządzenia. Wykonaj próbę i przestrzegaj instrukcji producenta. Korzystasz z projektów na własne ryzyko. W zakresie dozwolonym przez prawo nie ponosimy odpowiedzialności za błędy w projektach ani szkody wynikające z ich wykorzystania.
</footer>'''
for path in order:
    page=site/path/'index.html'
    clean=update(page.read_text(),'notice')
    assert clean.count('</main>')==1, path
    page.write_text(clean.replace('</main>','</main>'+marked('notice',notice)))
