"""Build a private lookup copy outside the source tree. Never used for a public release."""
from argparse import ArgumentParser
from pathlib import Path
import json
import posixpath
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import fitz

project = Path(__file__).resolve().parent
parser = ArgumentParser(description=__doc__)
parser.add_argument('--library', type=Path, default=project.with_name(project.name + ' 本机资料'))
parser.add_argument('--reuse', action='store_true', help='Keep the existing private index')
args = parser.parse_args()
library = args.library.resolve()
root = (library / '资料').resolve()
index = root / 'search.js'
viewer = library / 'Alarm-Atlas-local.html'
for location in (library, root, index, viewer):
    if location.resolve().is_relative_to(project):
        parser.error('Keep original documents and private outputs outside the project.')
public = (project / 'Alarm-Atlas.html').read_text(encoding='utf8')
if not root.is_dir():
    parser.error('The external library must contain a 资料 directory')


def slides(path):
    with ZipFile(path) as deck:
        targets = {r.get('Id'): r.get('Target') for r in
                   ET.fromstring(deck.read('ppt/_rels/presentation.xml.rels'))}
        order = ET.fromstring(deck.read('ppt/presentation.xml')).find('{*}sldIdLst')
        for ref in order:
            rid = next(v for k, v in ref.items() if k.endswith('}id'))
            name = 'ppt/' + targets[rid]
            slide = ET.fromstring(deck.read(name))
            content = [''.join(t.text or '' for t in p.findall('.//{*}t'))
                       for p in slide.findall('.//{*}p')]
            folder, filename = posixpath.split(name)
            rels = f'{folder}/_rels/{filename}.rels'
            if rels in deck.namelist():
                for rel in ET.fromstring(deck.read(rels)):
                    if not rel.get('Type', '').endswith('/notesSlide'):
                        continue
                    path_in_zip = posixpath.normpath(posixpath.join(folder, rel.get('Target')))
                    notes = ET.fromstring(deck.read(path_in_zip))
                    for shape in notes.findall('.//{*}sp'):
                        if shape.find('.//{*}ph[@type="body"]') is None:
                            continue
                        body = ' '.join(t.text or '' for t in shape.findall('.//{*}t'))
                        if body.strip():
                            content.append('【讲者备注】' + body)
            yield ' '.join(content)


def pages(path):
    if path.suffix == '.pptx':
        yield from slides(path)
    else:
        with fitz.open(path) as doc:
            for page in doc:
                text = page.get_text()
                text = re.sub(r'[^\x00-\x7f]{8,}', '', text) if path.name.startswith('IEC') else text
                yield re.sub(r'\s+', ' ', text).strip()


files = ['YY 9706.108-2021清晰可搜索.pdf', 'IEC60601-1-8Y2012(EF).pdf',
         '9706.108培训20241022.pptx', 'IEC 60601-1-8 2006.pdf']
if not args.reuse:
    data = []
    for name in files:
        content = list(pages(root / name))
        print(name, len(content))
        data.append(dict(name=name, pages=content))
    for path in sorted(root.glob('*')):
        if path.suffix in ('.pdf', '.pptx') and path.name not in files:
            data.append(dict(name=path.name, pages=[], count=len(list(pages(path)))))
    index.write_text('window.sources=' + json.dumps(data, ensure_ascii=False), encoding='utf8')
if not index.is_file():
    parser.error('Missing external index. Run without --reuse to build it.')
private_html = public.replace('<script>', '<script src="资料/search.js"></script>\n<script>', 1)
if private_html == public:
    raise ValueError('Rebuild the public single-file viewer first')
viewer.write_text(private_html, encoding='utf8')
print(viewer)
