"""Build a single local file and a separate, explicitly allowlisted Pages release."""
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parent
dist = root / 'dist'
icons = (
    'icons/alarm.svg', 'icons/favicon.svg', 'icons/favicon-32.png',
    'icons/apple-touch-icon.png', 'icons/alarm-192.png', 'icons/alarm-512.png',
    'icons/maskable-512.png',
)


previews = ('screenshots/sound-levels.jpg', 'screenshots/cart.jpg', 'screenshots/acoustics.jpg')


def icon_uri(name):
    mime = 'image/svg+xml' if name.endswith('.svg') else 'image/png'
    return 'data:' + mime + ';base64,' + b64encode((root / name).read_bytes()).decode('ascii')


def validate_public(text):
    if re.search(r'<script\b[^>]*\bsrc=|<link rel="stylesheet"|window\.sources\s*=|资料/search\.js|'
                 r'application/pdf|%PDF-|JVBERi0|UEsDB[A-Za-z0-9+/]{20}|0M8R4KGxGu|'
                 r'data:audio/|UklGR[A-Za-z0-9+/]{24}|id="localAlarmArchive"|'
                 r'\.(?:pdf|pp[ts][mx]?|doc[mx]?|xls[bmx]?|zip|7z|rar)\b|file:///|[a-z]:[\\]+', text, re.I):
        raise ValueError('Unexpected external dependency or private index')


html = (root / 'index.html').read_text('utf8')
for css in ('atlas.css', 'study.css', 'measurement.css', 'sounds.css', 'concepts.css'):
    html = html.replace(f'<link rel="stylesheet" href="{css}">',
                        '<style>\n' + (root / css).read_text('utf8') + '\n</style>')
for script in ('progress.js','locale.js','geometry.js','rules.js','vendor/three.min.js', 'vendor/emc-atlas.js',
               'courses.js','english.js','measurement.js','editions.js',
               'models/kit.js','models/instruments.js','models/bench.js',
               'models/chamber.js','models/ultrasound.js','models/acoustics.js',
               'models/markers.js','scene.js',
               'lab-actions.js', 'atlas.js', 'study.js', 'records.js', 'signal-files.js', 'signal-synth.js', 'sound-player.js', 'cases.js', 'reference.js'):
    code = (root / script).read_text('utf8').replace('</script', r'<\/script')
    html = html.replace(f'<script src="{script}"></script>', '<script>\n' + code + '\n</script>')
licenses = ('LICENSE', 'vendor/three.LICENSE.txt', 'vendor/emc-atlas.LICENSE.txt')
license_text = '\n'.join((root / name).read_text('utf8') for name in licenses)
html = html.replace('</html>', '<!--\n' + license_text + '\n-->\n</html>')
# File URLs cannot install a service worker. Keep their icons embedded, with no network requests.
local = html
for name in ('icons/alarm.svg', 'icons/favicon.svg', 'icons/favicon-32.png'):
    local = local.replace('"' + name + '"', '"' + icon_uri(name) + '"')
validate_public(local)
(root / 'Alarm-Atlas.html').write_text(local, encoding='utf8', newline='\n')

metadata = '''<meta name="alarm-release" content="__ALARM_RELEASE__">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Alarm Atlas">
<meta name="apple-mobile-web-app-status-bar-style" content="default">'''
css = (root / 'pwa/install.css').read_text('utf8')
js = '\n'.join((root / 'pwa' / filename).read_text('utf8')
               for filename in ('offline.js', 'install.js'))
hosted = html.replace('<header>', metadata + '\n<style>\n' + css + '\n</style>\n<header>', 1)
hosted = hosted.replace('</html>', '<script>\n' + js + '\n</script>\n</html>')
validate_public(hosted)
manifest = (root / 'manifest.webmanifest').read_text('utf8')
validate_public(manifest)
assets = {'index.html': hosted.encode(), 'manifest.webmanifest': manifest.encode()}
for name in icons:
    assets[name] = (root / name).read_bytes()
descriptor = json.loads(manifest)
for item in descriptor['icons']:
    if item['src'] not in assets:
        raise ValueError('Missing icon ' + item['src'])
if {item['src'] for item in descriptor['screenshots']} != set(previews):
    raise ValueError('Only the approved installation screenshots may be published')

worker = (root / 'pwa/sw.js').read_text('utf8')
validate_public(worker)
for name in icons:
    if name.endswith('.svg'):
        validate_public(assets[name].decode('utf8'))
digest = sha256(worker.encode())
for name, content in sorted(assets.items()):
    digest.update(name.encode() + b'\0' + sha256(content).digest())
# Derive the page and worker label from the same inputs, then protect the final bytes.
revision = digest.hexdigest()[:20]
assets['index.html'] = assets['index.html'].replace(b'__ALARM_RELEASE__', revision.encode())
integrity = {name: 'sha256-' + b64encode(sha256(content).digest()).decode('ascii')
             for name, content in assets.items()}
release = {'revision': revision, 'files': sorted(assets), 'integrity': integrity}
assets['sw.js'] = ('const release = ' + json.dumps(release) + '\n' + worker).encode()
# Installation previews are requested by the browser. They never block offline setup.
for name in previews:
    assets[name] = (root / 'pwa' / name).read_bytes()
assets['.nojekyll'] = b'\n'
for name, content in assets.items():
    if name.endswith('.jpg') and not (content.startswith(b'\xff\xd8\xff') and content.endswith(b'\xff\xd9')):
        raise ValueError('Invalid installation preview: ' + name)
    if name.endswith('.png') and not (content.startswith(b'\x89PNG\r\n\x1a\n') and content.endswith(b'IEND\xae\x42\x60\x82')):
        raise ValueError('Invalid icon: ' + name)
if dist.is_symlink() or dist.resolve().parent != root:
    raise ValueError('Build folder must be in this project')
for path in dist.rglob('*'):
    unexpected = path.is_file() and path.relative_to(dist).as_posix() not in assets
    if path.is_symlink() or not path.resolve().is_relative_to(dist) or unexpected:
        raise ValueError('Unexpected path in Pages build folder: ' + str(path))
for name, content in assets.items():
    dest = dist / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(content)
print(f"Alarm-Atlas.html and dist/ built. PWA {release['revision']}, {len(assets)} public files.")
