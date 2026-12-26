"""Integration test using PHP with PDO SQLite, Chromium and isolated counters."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import urlencode
import hashlib, json, os, re, shutil, socket, sqlite3, subprocess, time
from playwright.sync_api import sync_playwright

with TemporaryDirectory() as tmp:
    root = Path(tmp)/'www'
    site = root/'generatory'
    shutil.copytree('generatory',site)
    report = site/'statystyki.php'
    test_key = 'test-only'
    report.write_text(re.sub('[a-f0-9]{64}', hashlib.sha256(test_key.encode()).hexdigest(), report.read_text()))
    db = Path(tmp)/'fabryka-generatory-data/visits.sqlite'
    db.parent.mkdir()
    with sqlite3.connect(db) as con:
        con.execute('CREATE TABLE visits (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)')
        con.execute('INSERT INTO visits VALUES (1,40)')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        host='127.0.0.1:'+str(sock.getsockname()[1])
    server=subprocess.Popen([os.environ.get('PHP','php'),'-S',host,'-t',str(root)],stderr=subprocess.DEVNULL)
    base='http://'+host+'/generatory/'
    def call(path='visits.php',data=None,headers=None,status=200):
        req=Request(base+path,data=None if data is None else urlencode(data).encode(),headers=headers or {})
        try:
            res=urlopen(req,timeout=5)
        except HTTPError as error:
            res=error
        assert res.status==status,(res.status,status)
        return res.read().decode()
    try:
        for _ in range(60):
            if server.poll() is not None: raise RuntimeError('PHP failed')
            try:
                assert json.loads(call())=={'visits':40}
                break
            except OSError:
                time.sleep(.05)
        call('statystyki.php',status=403)
        call('statystyki.php',{'key':'bad'},status=403)
        call(data={},status=403)
        headers={'X-Generatory-Visit':'1'}
        for bad in [{'kind':'visit'},{'item':'/generatory/secret/'},{'item':'category/not-real'},{'item':'/generatory/?name=secret'}]:
            call(data=bad,headers=headers,status=400)
        assert json.loads(call(data={'source':'google','item':'category/zwierzeta'},headers=headers))['visits']==41
        assert json.loads(call(data={},headers={**headers,'Cookie':'fabryka_generatory_visit=1'}))['visits']==41
        call(data={'kind':'sponsor','item':'/generatory/'},headers=headers,status=204)
        assert json.loads(call())['visits']==41
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':375,'height':820})
            page.goto(base)
            page.wait_for_selector('#visit-count:visible')
            assert json.loads(call())['visits']==41
            # Enable the human path only in this isolated test fixture.
            js=site/'visits.js'
            js.write_text(re.sub('const automatic = .*','const automatic = false',js.read_text()))
            requests=[]
            page.on('request',lambda r:requests.append(r.post_data) if r.url.endswith('visits.php') else None)
            for path,button in [('zwierzeta/adresowka-owalna/','.primary'),('pudelka/na-zabki/','#png'),('druk-3d/pudelko/','#save')]:
                page.goto(base+path+'?personal=secret')
                page.wait_for_selector('#visit-count:visible')
                if 'zwierzeta' in path: page.fill('[name=caption]','SECRET')
                with page.expect_response('**/visits.php') as event, page.expect_download():
                    page.click(button)
                assert event.value.status==204
            assert len(requests)==6 and 'secret' not in str(requests).lower(),requests
            data=json.loads(call('statystyki.php',{'key':test_key,'json':1}))
            assert data['total']==42,data
            counts={r['kind'] for r in data['includingPreviousPeriod']}
            assert counts=={'visit','view','sponsor','png','svg','stl'},counts
            page.set_content('<form method="post" action="'+base+'statystyki.php"><input name="key" value="test-only"><button>Raport</button></form>')
            page.click('button')
            page.wait_for_selector('h1')
            assert 'Zainteresowanie generatorami' in page.inner_text('h1')
            assert page.evaluate('document.documentElement.scrollWidth')<=375
            assert 'SECRET' not in page.content()
            browser.close()
        print('Counter migration, exclusions, privacy, access, mobile report and SVG/PNG/STL exports OK')
    finally:
        server.terminate()
        server.wait()
