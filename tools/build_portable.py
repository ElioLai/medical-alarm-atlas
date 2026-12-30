"""Build a public, portable Windows app and a browser-only distribution.

Requires Windows with the .NET Framework C# compiler. The pinned Microsoft
WebView2 SDK is downloaded once on the build machine. No runtime is downloaded
by the resulting application. The private library is never an input.
"""
from argparse import ArgumentParser
from datetime import date
from hashlib import sha256
from io import BytesIO
import gzip
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'tools' / 'desktop'
OUTPUT = ROOT / '离线分发'
CACHE = ROOT / '检查' / '便携版' / 'sdk'
SDK = '1.0.4402.50'
PACKAGE = 'microsoft.web.webview2'
URL = f'https://api.nuget.org/v3-flatcontainer/{PACKAGE}/{SDK}/{PACKAGE}.{SDK}.nupkg'
PACKAGE_SHA256 = 'ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b'
COMPILER = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Microsoft.NET/Framework/v4.0.30319/csc.exe'
FILES = {'Alarm-Atlas.exe', 'Alarm-Atlas.html', 'Alarm-Atlas-HTML.zip'}
MANAGED = ('Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll')
sys.path.insert(0, str(ROOT))
from verify_public import check_file


def get_package(offline):
    cache = CACHE / f'Microsoft.Web.WebView2.{SDK}.nupkg'
    if CACHE.resolve() != CACHE or cache.is_symlink():
        raise ValueError('Unexpected SDK cache location')
    if cache.exists():
        contents = cache.read_bytes()
    else:
        if offline:
            raise FileNotFoundError('Missing offline SDK cache in ' + str(CACHE))
        with urlopen(URL, timeout=90) as response:
            contents = response.read()
    if sha256(contents).hexdigest() != PACKAGE_SHA256:
        raise ValueError('WebView2 SDK does not match the pinned NuGet package')
    if not cache.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(contents)
    return ZipFile(BytesIO(contents))


def app_icon():
    # An ICO directory can refer directly to the original, licensed PNG artwork.
    icons = []
    for size, file in [(32, 'favicon-32.png'), (192, 'alarm-192.png')]:
        png = (ROOT / 'icons' / file).read_bytes()
        if png[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>II', png[16:24]) != (size, size):
            raise ValueError('Unexpected icon: ' + file)
        icons.append((size, png))
    offset = 6 + 16 * len(icons)
    ico = bytearray(struct.pack('<HHH', 0, 1, len(icons)))
    for size, png in icons:
        ico.extend(struct.pack('<BBBBHHII', size, size, 0, 0, 1, 32, len(png), offset))
        offset += len(png)
    return bytes(ico) + b''.join(png for _, png in icons)


def make_resources(package, course, version):
    # Embed only named resources. Do not scan a working directory for files.
    licences = [(ROOT / path).read_text('utf8') for path in (
        'LICENSE', 'vendor/three.LICENSE.txt', 'vendor/emc-atlas.LICENSE.txt')]
    licences.append('Microsoft.Web.WebView2 ' + SDK)
    licences.extend(package.read(name).decode('utf-8-sig') for name in ('LICENSE.txt', 'NOTICE.txt'))
    panel = (TOOLS / 'desktop.js').read_text('utf8').replace('__VERSION__', version)
    panel = panel.replace('__NOTICES__', json.dumps('\n\n'.join(licences)))
    resources = {
        'sdk-version': SDK.encode('ascii'),
        'Alarm-Atlas.html': course,
        'desktop.js': panel.encode('utf8'),
    }
    for name in MANAGED:
        resources[name] = package.read('lib/net462/' + name)
    for arch in ('x64', 'x86', 'arm64'):
        resources[arch + '.loader'] = package.read(f'runtimes/win-{arch}/native/WebView2Loader.dll')
    return resources


def compile_exe(folder, resources, version):
    flags = [
        str(COMPILER), '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+',
        '/codepage:65001', '/warnaserror+', '/utf8output', '/out:Alarm-Atlas.exe',
        '/win32icon:alarm.ico', '/win32manifest:' + str(TOOLS / 'app.manifest'),
        '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
    ]
    (folder / 'alarm.ico').write_bytes(app_icon())
    for name, contents in resources.items():
        if name in MANAGED:
            (folder / name).write_bytes(contents)
            flags.append('/reference:' + name)
        compressed = gzip.compress(contents, compresslevel=9, mtime=0)
        (folder / (name + '.gz')).write_bytes(compressed)
        flags.append('/resource:' + name + '.gz,' + name)
    dt = date.fromisoformat(version)
    (folder / 'Version.cs').write_text(
        f'[assembly: System.Reflection.AssemblyFileVersion("{dt.year}.{dt.month}.{dt.day}.0")]\n'
        f'[assembly: System.Reflection.AssemblyInformationalVersion("{version}")]\n', encoding='utf8')
    subprocess.run(flags + [str(TOOLS / 'AlarmAtlas.cs'), 'Version.cs'], cwd=folder, check=True)


def build(offline=False):
    if OUTPUT.resolve() != OUTPUT or TOOLS.resolve() != TOOLS:
        raise ValueError('Keep output and desktop sources inside this project')
    if OUTPUT.exists():
        for p in OUTPUT.iterdir():
            if p.is_symlink() or not p.is_file() or p.name not in FILES:
                raise ValueError('Unrecognized distribution content: ' + p.name)
    if not COMPILER.is_file():
        raise FileNotFoundError('Use a Windows build machine with .NET Framework 4.6.2 or later')
    subprocess.run([sys.executable, '-X', 'utf8', '-B', str(ROOT / 'build_offline.py')],
                   cwd=ROOT, check=True)
    course = (ROOT / 'Alarm-Atlas.html').read_bytes()
    check_file('Alarm-Atlas.html', course, public=True)
    if b'window.sources=' in course or b'id="localAlarmArchive"' in course:
        raise ValueError('A private viewer cannot be packaged')
    version = date.today().isoformat()
    with get_package(offline) as package:
        resources = make_resources(package, course, version)
    notes = (TOOLS / 'readme.txt').read_text('utf8').replace('__VERSION__', version)
    check_file('README.txt', notes.encode('utf8'), public=True)
    with tempfile.TemporaryDirectory(prefix='atlas-') as tmp:
        folder = Path(tmp)
        compile_exe(folder, resources, version)
        (folder / 'Alarm-Atlas.html').write_bytes(course)
        with ZipFile(folder / 'Alarm-Atlas-HTML.zip', 'w', ZIP_DEFLATED, compresslevel=9) as web:
            web.writestr('Alarm-Atlas.html', course)
            web.writestr('README.txt', notes.replace('\n', '\r\n').encode('utf-8-sig'))
        OUTPUT.mkdir(exist_ok=True)
        for name in sorted(FILES):
            shutil.copyfile(folder / name, OUTPUT / name)
            print(name, (OUTPUT / name).stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--offline', action='store_true', help='Use the previously downloaded SDK only')
    build(**vars(parser.parse_args()))
