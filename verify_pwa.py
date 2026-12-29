"""Verify install metadata, scope isolation and actual offline navigation using Edge."""
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
MOUNT = '/medical-alarm-atlas/'
PUBLIC = 'https://eliolai.github.io' + MOUNT


@contextmanager
def local_site():
    """Serve only the public build. A subdirectory catches accidental site-root dependencies."""
    files = {MOUNT + p.relative_to(DIST).as_posix(): p.read_bytes()
             for p in DIST.rglob('*') if p.is_file()}
    files[MOUNT] = files[MOUNT + 'index.html']

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            path = urlsplit(self.path).path
            if path not in files:
                self.send_error(404)
                return
            mime = {'.webmanifest': 'application/manifest+json', '.js': 'text/javascript',
                    '.svg': 'image/svg+xml'}.get(Path(path).suffix)
            mime = mime or mimetypes.guess_type(path)[0] or 'text/html'
            self.send_response(200)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(files[path])))
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            try:
                self.wfile.write(files[path])
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                # Closing a profile cancels speculative downloads by the browser.
                return

    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}{MOUNT}', files
        finally:
            server.shutdown()
            thread.join()


def manifest_check(page, base):
    cdp = page.context.new_cdp_session(page)
    cdp.send('Page.enable')
    data = cdp.send('Page.getAppManifest')
    assert not data['errors'], data['errors']
    assert data['url'] == urljoin(base, 'manifest.webmanifest'), data['url']
    manifest = json.loads(data['data'])
    assert manifest == json.loads((DIST / 'manifest.webmanifest').read_text('utf8'))
    for key in ['id', 'scope', 'start_url']:
        assert urljoin(base, manifest[key]).startswith(base)
    assert manifest['display'] == 'standalone' and manifest['short_name'] == 'Alarm Atlas'
    assert manifest['background_color'] == manifest['theme_color'] == '#ffffff'
    assert {item['sizes'] for item in manifest['icons'] if item['purpose']=='any'} >= {'192x192', '512x512'}
    assert any(item['purpose']=='maskable' for item in manifest['icons'])
    problems = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
    assert not problems, problems
    cdp.detach()
    print('PASS manifest and browser installability checks', flush=True)
    return manifest


def verify_assets(page, manifest):
    icons = {icon['src']: int(icon['sizes'].split('x')[0]) for icon in manifest['icons']}
    icons.update({'icons/apple-touch-icon.png': 180, 'icons/favicon-32.png': 32})
    assert page.locator('link[rel="apple-touch-icon"]').get_attribute('href').endswith('icons/apple-touch-icon.png')
    assert page.locator('link[rel="icon"][type="image/svg+xml"]').get_attribute('href') == 'icons/favicon.svg'
    for path, size in icons.items():
        detail = page.evaluate("""async path => {
          const img = new Image()
          img.src = path
          await img.decode()
          const w = img.naturalWidth, h = img.naturalHeight
          const canvas = document.createElement('canvas')
          canvas.width = w; canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img,0,0)
          const data = ctx.getImageData(0,0,w,h).data
          let opaque = true, reach = 0, marked = 0
          for (let i=0;i<w*h;i++) {
            const [r,g,b,a] = data.subarray(4*i,4*i+4)
            if(a!==255) opaque=false
            if(Math.min(r,g,b)<248) {
              marked++
              reach=Math.max(reach,Math.hypot(i%w+.5-w/2,Math.floor(i/w)+.5-h/2)/w)
            }
          }
          return {w,h,opaque,reach,marked,white:[0,w-1,w*(h-1),w*h-1].every(i=>
            data.slice(i*4,i*4+4).every(c=>c===255))}
        }""", path)
        assert detail['w'] == detail['h'] == size, detail
        assert detail['opaque'] and detail['white'] and detail['marked']>size*size*.10, detail
        if 'maskable' in path:
            assert detail['reach'] <= .40, detail
    print('PASS white icons, true dimensions and maskable safe zone', flush=True)


def verify_update(page, base, files):
    """An upgrade must leave the worksheet and neighbouring sites on this origin alone."""
    page.goto(base + '?spl=cart')
    page.wait_for_function('navigator.serviceWorker.controller?.state === "activated"')
    page.click('#record')
    first = page.locator('.reading input').first
    first.fill('64')
    other = 'alarm-atlas:' + urljoin(base, '../other-site/') + ':untouched'
    page.evaluate('async key => { await caches.open(key) }', other)

    # Change only the test server's in-memory release. No files on disk are touched.
    worker = files[MOUNT + 'sw.js']
    head, body = worker.split(b'\n', 1)
    release = json.loads(head.decode().removeprefix('const release = '))
    before = 'alarm-atlas:' + base + ':' + release['revision']
    after = before + '-next'
    release['revision'] += '-next'
    files[MOUNT + 'index.html'] += b'\n<!-- test-upgrade -->'
    files[MOUNT + 'sw.js'] = ('const release = ' + json.dumps(release) + '\n').encode() + body
    page.evaluate("""async () => {
        window.originalController = navigator.serviceWorker.controller
        await (await navigator.serviceWorker.ready).update()
    }""")
    page.wait_for_function("""navigator.serviceWorker.controller !== window.originalController &&
                           navigator.serviceWorker.controller?.state === 'activated'""", timeout=25000)
    names = page.evaluate('caches.keys()')
    assert after in names and before not in names, names
    assert page.is_visible('#sheet') and first.input_value() == '64'
    assert other in names
    assert page.evaluate("""async name => {
      const index = await (await caches.open(name)).match(new URL('./index.html', location.href))
      return index && (await index.text()).endsWith('<!-- test-upgrade -->')
    }""", after), 'New shell not in cache'
    page.context.set_offline(True)
    res = page.goto(base + '?spl=cart&point=5')
    info = page.evaluate("""async cacheName => {
      const store = await caches.open(cacheName)
      const index = await store.match(new URL('./index.html', location.href))
      return [navigator.onLine, navigator.serviceWorker.controller?.state, await caches.keys(),
              index ? (await index.text()).slice(-30) : 'no cached index']
    }""",after)
    assert res.from_service_worker and res.body().endswith(b'<!-- test-upgrade -->'), (
        res.status, res.from_service_worker, res.body()[-40:], info)
    print('PASS cache upgrade, retained worksheet and independent app scope', flush=True)


def verify(base, files=None):
    # Private browsing disables browser installation. Use an isolated temporary profile.
    with TemporaryDirectory(prefix='alarm-pwa-') as profile, sync_playwright() as pw:
        context = pw.chromium.launch_persistent_context(profile, channel='msedge', headless=True,
                                                        viewport={'width':1440,'height':900})
        errors = []
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.on('request', lambda req: errors.append(req.url)
                   if any(k in req.url.lower() for k in ('.pdf','.doc','.ppt','search.js','file:///')) else None)
        page = context.new_page()
        page.set_default_timeout(15000)
        page.add_init_script("addEventListener('beforeinstallprompt',()=>window.hasInstallPrompt=true)")
        response = page.goto(base+'?install=1', timeout=40000)
        assert response.status==200 and response.body()==(DIST/'index.html').read_bytes()
        assert page.is_visible('#installApp') and page.is_visible('#world canvas')
        assert page.is_visible('#installGuide[open]') and 'install=' not in page.url
        page.wait_for_function('navigator.serviceWorker?.controller?.state === "activated"', timeout=35000)
        assert page.evaluate('navigator.serviceWorker.controller.scriptURL') == urljoin(base,'sw.js')
        page.wait_for_selector('#offlineStatus[data-state="ready"]')
        manifest = manifest_check(page, base)
        verify_assets(page, manifest)
        for preview in manifest['screenshots']:
            size = page.evaluate("""async src => {
              const img = new Image()
              img.src = src
              await img.decode()
              return img.naturalWidth+'x'+img.naturalHeight
            }""", preview['src'])
            assert size == preview['sizes']
        assert page.evaluate('document.querySelector(".appLogo").naturalWidth') > 0
        entries = page.evaluate("""async () => {
          const r = await navigator.serviceWorker.ready
          const name = (await caches.keys()).find(n=>n.startsWith('alarm-atlas:'+r.scope+':'))
          return (await (await caches.open(name)).keys()).map(q=>q.url)
        }""")
        expected = {urljoin(base, p.relative_to(DIST).as_posix()) for p in DIST.rglob('*')
                    if p.is_file() and p.name not in ['sw.js','.nojekyll'] and p.parent.name != 'screenshots'}
        assert set(entries)==expected, set(entries)^expected
        print('PASS scoped cache',len(entries),'files, native prompt event:',
              page.evaluate('!!window.hasInstallPrompt'),flush=True)
        page.keyboard.press('Escape')
        page.click('#lang')
        page.select_option('#std','iec22')
        assert page.get_attribute('#installApp','aria-label')=='Install app'
        # Restart the whole browser with the same temporary profile and no network.
        context.close()
        context = pw.chromium.launch_persistent_context(profile, channel='msedge', headless=True, offline=True,
                                                        viewport={'width':1440,'height':900})
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        page = context.new_page()
        page.set_default_timeout(10000)
        launch = page.goto(urljoin(base,manifest['start_url']))
        assert launch.ok and launch.from_service_worker, 'Cold offline launch did not use the worker'
        assert page.evaluate('isEn && edition==="iec22" && lesson===0')
        assert page.is_visible('#world canvas')
        assert page.evaluate('document.querySelector(".appLogo").naturalWidth')>0
        for link, expected_lab in zip(manifest['shortcuts'],[6,1,0],strict=True):
            navigation = page.goto(urljoin(base,link['url']))
            assert navigation.ok and navigation.from_service_worker and page.evaluate('lesson')==expected_lab
        for url, expected_lang, version, kind, pt in [
            ('?lang=zh&std=yy&spl=cart&point=5',False,'yy',0,5),
            ('index.html?lang=en&std=iec22&spl=portable&point=10',True,'iec22',1,10)
        ]:
            navigation=page.goto(urljoin(base,url))
            assert navigation.ok and navigation.from_service_worker
            assert page.evaluate('[isEn,edition,state.kind,state.point]')==[expected_lang,version,kind,pt]
            page.click('#record')
            assert page.is_visible('#sheet')
            page.keyboard.press('Escape')
            assert page.is_visible('#world canvas')
        context.set_offline(False)
        if files is not None:
            verify_update(page, base, files)
        assert not errors, errors
        print('PASS offline launch, shortcuts, English and Chinese deep links, 3D models and worksheets', flush=True)
        context.close()


if __name__=='__main__':
    if '--online' in sys.argv:
        verify(PUBLIC)
    else:
        with local_site() as (url, files):
            verify(url, files)
