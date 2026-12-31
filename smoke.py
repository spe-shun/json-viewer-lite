"""Run with Python Playwright and system Chromium. No external network needed."""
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
    browser = pw.chromium.launch(executable_path=which('chromium'))
    ctx = browser.new_context()
    script = (ext / 'viewer.js').read_text()
    def run_viewer():
        page.evaluate(script)
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin=url)
    page = ctx.new_page()
    page.set_default_timeout(4000)
    page.on('pageerror', lambda e: print(e,flush=True))
    page.goto(url+'/json')
    page.wait_for_timeout(500)
    run_viewer()
    page.locator('header').wait_for()
    formatted = page.locator('pre').text_content()
    assert formatted.startswith('{\n  "id": 9007199254740993,\n  "id": 1.00,')
    assert page.locator('.key').count() == 4
    page.get_by_text('复制',exact=True).click()
    page.get_by_text('已复制').wait_for()
    assert page.evaluate('navigator.clipboard.readText()') == formatted
    page.get_by_text('查看原文').click()
    assert page.locator('pre').text_content() == raw
    page.get_by_text('格式化').click()
    assert page.locator('pre').text_content() == formatted
    for path in ['/vendor','/text']:
        page.goto(url+path)
        run_viewer()
        page.locator('header').wait_for()
    for path in ['/broken','/log','/html']:
        page.goto(url+path)
        run_viewer()
        page.wait_for_timeout(350)
        assert not page.locator('header').count()
    assert hits.count('/image') == 1
    for i in range(2):
        page.reload()
        run_viewer()
        page.wait_for_timeout(500)
        assert hits.count('/image') == i+2
        assert page.locator('pre').text_content() == '{"ok":true}'
    print('PASS')
    ctx.close()
server.shutdown()
