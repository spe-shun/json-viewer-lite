"""Run with Python Playwright and system Chromium. No external network needed."""
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

raw = r'{"id":9007199254740993,"id":1.00,"msg":"<img src=/image>\":,","a":[{},[],true,null]}'
cases = {
    '/json': ('application/json', raw),
    '/vendor': ('application/problem+json', '[1,2]'),
    '/text': ('text/plain', '  [true,false] '),
    '/broken': ('application/json', '{bad}'),
    '/log': ('text/plain', '123'),
    '/html': ('text/html', '<img src="/image"><pre>{"ok":true}</pre>'),
    '/image': ('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"/>'),
}
hits = []

class Fixture(BaseHTTPRequestHandler):
    def do_GET(self):
        hits.append(self.path)
        mime, body = cases.get(self.path, ('text/plain', ''))
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body.encode())

server = ThreadingHTTPServer(('127.0.0.1', 0), Fixture)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
ext = Path(__file__).resolve().parent / 'extension'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or which('chromium'))
    ctx = browser.new_context()
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin=url)
    page = ctx.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    scripts = [(ext / name).read_text() for name in ('vendor/scanner.js','model.js','ui.js','viewer.js')]
    def visit(path):
        page.goto(url + path)
        script = '\n'.join(scripts)
        if path == '/panel':
            script = script.replace('location.protocol === "chrome-extension:" && location.pathname === "/panel.html"', 'true')
        page.evaluate('async () => { ' + script.replace('(async () => {','return (async () => {') + ' }')
        assert not errors, errors
    loc = page.locator
    def click(selector):
        loc(selector).click()
    def clipboard():
        return page.evaluate('navigator.clipboard.readText()')
    cases['/panel'] = ('text/html','<!doctype html><body></body>')
    visit('/json')
    assert loc('.key').count() == 4
    click('#copy')
    formatted = clipboard()
    assert formatted.startswith('{\n  "id": 9007199254740993,\n  "id": 1.00,')
    click('#min')
    assert clipboard() == raw
    click('#raw')
    assert loc('#original').input_value() == raw
    click('#raw')
    for path in ['/vendor','/text']:
        visit(path)
        assert loc('#json-lite').count()
    for path in ['/broken','/log','/html','/html','/html']:
        visit(path)
        assert not loc('#json-lite').count()
    assert hits.count('/image') == 3, hits
    assert loc('pre').text_content() == '{"ok":true}'
    visit('/panel')
    click('#theme')
    assert loc('#json-lite').evaluate('el => el.style.colorScheme') == 'dark'
    click('#theme')
    click('#demo')
    before = loc('aside').bounding_box()['width']
    loc('#split').press('ArrowRight')
    assert loc('aside').bounding_box()['width'] > before
    for width in [320, 390, 768, 900, 1050, 1280]:
        page.set_viewport_size(dict(width=width, height=800))
        for part in ['header', '.actions', 'nav', 'footer', '.tools', '.bottom']:
            assert loc(part).evaluate('el => el.scrollWidth <= el.clientWidth + 1'), (width, part)
    click('#clear')
    editor = loc('aside textarea')
    editor.fill('{oops}')
    click('#format')
    assert '解析失败' in loc('#error').inner_text()
    editor.fill(' { "x.y" : [ "ab c" , true, -1.0E-5, null, {} ] }')
    click('#compact')
    assert editor.input_value() == '{"x.y":["ab c",true,-1.0E-5,null,{}]}'
    click('#fold')
    assert loc('.row').count() == 1
    loc('#query').fill('AB C')
    loc('mark').wait_for()
    click('#cp')
    assert clipboard() == '$["x.y"][0]', clipboard()
    click('#node')
    assert clipboard() == '"ab c"'
    click('#clear')
    assert editor.input_value() == ''
    from time import monotonic
    import json
    count = int(os.environ.get("JSON_ROWS", "125000"))
    data = ('[' + ','.join('{"id":%d,"name":"test string","ok":true}' % i for i in range(count)) + ']').encode()
    start = monotonic()
    loc('#pick').set_input_files({'name':'large.json','mimeType':'application/json','buffer':data})
    loc('.row').first.wait_for()
    print('file bytes', len(data), 'render seconds', round(monotonic()-start,2))
    assert 0 < loc('.row').count() < 100
    click('#fold')
    loc('#query').fill(str(count-1))
    loc('mark').wait_for()
    click('#cp')
    assert clipboard() == f'$[{count-1}].id', clipboard()
    click('#expand')
    loc('#query').fill(str(count-2))
    page.get_by_text(str(count-2),exact=True).first.wait_for()
    assert loc('#page').inner_text().startswith(f'{(5*(count-2)+2)//20000+1} /'), loc('#page').inner_text()
    with page.expect_download() as event:
        click('#save')
    assert json.loads(event.value.path().read_bytes()) == json.loads(data)
    assert not errors, errors
    print('PASS')
    ctx.close()
server.shutdown()
