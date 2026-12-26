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
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base)
    search=page.get_by_role('searchbox')
    search.fill('puzzle serce 30')
    puzzle=page.locator('.card a[href$="/puzzle/serce-30/"]')
    puzzle.wait_for()
    assert page.is_hidden('#directory')
    puzzle.locator('..').locator('.heart').click()
    page.reload()
    assert search.input_value()=='puzzle serce 30'
    page.locator('#bar button').first.click()
    assert page.locator('.card a').first.get_attribute('href').endswith('serce-30/')
    page.locator('.card .heart').click()
    assert not page.locator('.card').count()
    page.goto(base+'druk-3d/')
    search.fill('Pudelko')
    page.locator('.filters button').last.click()
    page.locator('.card').first.wait_for()
    assert all('/druk-3d/' in a.get_attribute('href') for a in page.locator('.card a').all())
    page.set_viewport_size(dict(width=320,height=820))
    assert page.evaluate('document.documentElement.scrollWidth')<=320
    page.goto(base+'pudelka/na-zabki/')
    page.locator('#bar .heart').click()
    width=page.locator('form input[type=number]:visible').first
    width.fill('185')
    page.select_option('#lid','lift')
    page.fill('#kerf','0.15')
    page.wait_for_timeout(900)
    width.fill('210')
    page.goto(base+'druk-3d/gwint/')
    page.locator('input[name=diameter]').fill('63')
    page.goto(base+'qr/wifi/')
    page.locator('[name=ssid]').fill('secret-network')
    page.locator('[name=password]').fill('secret-password')
    page.locator('[name=sizeMm]').fill('50')
    page.goto(base+'#historia')
    page.locator('.record').first.wait_for()
    assert page.locator('.record').count()==4
    assert 'secret' not in page.evaluate('JSON.stringify(localStorage)')
    assert page.evaluate('document.documentElement.scrollWidth')<=320
    page.locator('.record a').last.click()
    assert width.input_value()=='185'
    assert page.input_value('#lid')=='lift' and page.input_value('#kerf')=='0.15'
    page.locator('#bar button').last.click()
    page.locator('.record button').first.click()
    assert width.input_value()=='210'
    page.goto(base+'#historia')
    page.locator('.record button').first.click()
    assert page.locator('.record').count()==3
    page.locator('.record a').first.click()
    assert page.locator('[name=diameter]').input_value()=='63'
    page.goto(base+'#historia')
    page.on('dialog',lambda dialog:dialog.accept())
    page.get_by_text('Wyczyść historię').click()
    assert not page.locator('.record').count()
    page.locator('#bar button').first.click()
    page.locator('.card a[href$="/pudelka/na-zabki/"]').wait_for()
    assert not errors,errors
    browser.close()
server.shutdown()
