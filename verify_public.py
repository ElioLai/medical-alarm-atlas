"""Check the exact Git index and the separate Pages payload before publishing."""
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

ROOT = Path(__file__).resolve().parent
ICONS = {f'icons/{name}' for name in (
    'alarm.svg', 'favicon.svg', 'alarm-192.png', 'alarm-512.png', 'apple-touch-icon.png',
    'favicon-32.png', 'maskable-512.png',
)}
PREVIEWS = {f'screenshots/{name}.jpg' for name in ('cart', 'acoustics', 'sound-levels')}
CORE = ICONS | {'index.html', 'manifest.webmanifest'}
PUBLIC = CORE | PREVIEWS | {'sw.js', '.nojekyll'}
SOURCE_IMAGES = ICONS | {'pwa/' + name for name in PREVIEWS}
SOURCE_TEXT = {'.js', '.css', '.py', '.mjs', '.ps1'}
METADATA = {'.gitignore', 'README.md', 'LICENSE', 'index.html', 'manifest.webmanifest',
            'vendor/emc-atlas.LICENSE.txt', 'vendor/three.LICENSE.txt',
            'tools/desktop/AlarmAtlas.cs', 'tools/desktop/app.manifest', 'tools/desktop/readme.txt'}

# Look for actual document headers and encoded payloads, even under a different extension.
DOCUMENT = re.compile(
    rb'%PDF-[12]\.\d|PK\x03\x04|\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1|Rar!\x1a\x07|7z\xbc\xaf\x27\x1c'
    rb'|RIFF[\s\S]{4}WAVE|(?:JVBERi0|UEsDB|UklGR|0M8R4KGxGu)[A-Za-z0-9+/=]{24}'
    rb'|window\.sources\s*=\s*\[\s*\{|data:audio/[a-zA-Z0-9.+-]+;base64,'
)


def check_file(name, data, *, public):
    path = PurePosixPath(name)
    if not public:
        if (name not in SOURCE_IMAGES | METADATA and path.suffix not in SOURCE_TEXT
                or path.name.lower() == 'search.js'
                or path.parts[0] in {'dist', '检查', '资料'}):
            raise ValueError('Not a source file: ' + name)
    if DOCUMENT.search(data):
        raise ValueError('Document, audio, archive or private index found in ' + name)
    if path.suffix in {'.png', '.jpg'}:
        if b'Exif\x00\x00' in data or b'<x:xmpmeta' in data:
            raise ValueError('Unexpected photo metadata in ' + name)
    else:
        text = data.decode('utf8')
        if '\x00' in text or re.search(r'file:///[a-z]:/|[a-z]:\\+Users\\+', text, re.I):
            raise ValueError('Binary content or a local path in ' + name)
        if re.search(r"""["'][^"'\r\n]{1,240}\.(pdf|pp[ts][mx]?|doc[mx]?|xls[bmx]?)["']""", text, re.I):
            raise ValueError('Private document name in ' + name)
        if public and re.search(r'\.(pdf|pp[ts][mx]?|doc[mx]?|xls[bmx]?)\b|search\.js|id="localAlarmArchive"', text, re.I):
            raise ValueError('Private resource reference in ' + name)


def staged_sources():
    def git(*args, data=None):
        return subprocess.check_output(['git', *args], input=data, cwd=ROOT)

    files = {}
    for entry in git('ls-files', '--stage', '-z').split(b'\0'):
        if not entry:
            continue
        header, path = entry.split(b'\t', 1)
        mode, oid, stage = header.split()
        if mode not in (b'100644', b'100755') or stage != b'0':
            raise ValueError('Check index mode and merge state')
        files[path.decode('utf8')] = oid
    # One batch reads exactly the bytes that will be committed, even with unstaged edits.
    raw = git('cat-file', '--batch', data=b'\n'.join(files.values()) + b'\n')
    offset = 0
    for name, oid in files.items():
        end = raw.index(b'\n', offset)
        actual, kind, size = raw[offset:end].split()
        if actual != oid or kind != b'blob':
            raise ValueError('Cannot read staged file ' + name)
        offset = end + 1
        yield name, raw[offset:offset+int(size)]
        offset += int(size) + 1


def check_release():
    sources = dict(staged_sources())
    for name, data in sources.items():
        check_file(name, data, public=False)
    dist = ROOT / 'dist'
    payload = {p.relative_to(dist).as_posix(): p.read_bytes() for p in dist.rglob('*') if p.is_file()}
    if payload.keys() != PUBLIC:
        raise ValueError('Unexpected or missing files in the Pages build')
    for name, data in payload.items():
        check_file(name, data, public=True)
        if name in ICONS | PREVIEWS:
            source = 'pwa/' + name if name in PREVIEWS else name
            if sources.get(source) != data:
                raise ValueError('Image differs from staged source: ' + name)
    header = payload['sw.js'].split(b'\n', 1)[0].decode('utf8')
    release = json.loads(header.removeprefix('const release = '))
    expected = {name: 'sha256-' + b64encode(sha256(payload[name]).digest()).decode() for name in CORE}
    if release['files'] != sorted(CORE) or release['integrity'] != expected:
        raise ValueError('Offline list or checksums differ from the release')
    print(f"PASS {len(sources)} staged sources, {len(payload)} public files, {len(CORE)} verified offline files")


if __name__ == '__main__':
    check_release()
