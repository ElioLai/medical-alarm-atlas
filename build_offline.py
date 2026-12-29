"""Package only the allowlisted client-side lessons and Three.js, never private sources."""
from pathlib import Path
import re

root = Path(__file__).parent
html = (root / 'index.html').read_text('utf8')
for css in ('atlas.css', 'study.css', 'measurement.css'):
    html = html.replace(f'<link rel="stylesheet" href="{css}">',
                        '<style>\n' + (root / css).read_text('utf8') + '\n</style>')
for script in ('locale.js','geometry.js','rules.js','vendor/three.min.js', 'vendor/emc-atlas.js',
               'courses.js','english.js','measurement.js','editions.js',
               'models/kit.js','models/instruments.js','models/bench.js',
               'models/chamber.js','models/ultrasound.js','models/acoustics.js',
               'models/markers.js','scene.js',
               'atlas.js', 'study.js', 'records.js', 'reference.js'):
    code = (root / script).read_text('utf8').replace('</script', r'<\/script')
    html = html.replace(f'<script src="{script}"></script>', '<script>\n' + code + '\n</script>')
licenses = ('LICENSE', 'vendor/three.LICENSE.txt', 'vendor/emc-atlas.LICENSE.txt')
license_text = '\n'.join((root / name).read_text('utf8') for name in licenses)
html = html.replace('</html>', '<!--\n' + license_text + '\n-->\n</html>')
if re.search(r'<script\b[^>]*\bsrc=|<link rel="stylesheet"|window\.sources\s*=|资料/search\.js|'
             r'application/pdf|%PDF-|JVBERi0|\.(?:pdf|pptx?|docx?|xls[mx]?)\b|file:///', html, re.I):
    raise ValueError('Unexpected external dependency or private index')
(root / 'Alarm-Atlas.html').write_text(html, encoding='utf8', newline='\n')
