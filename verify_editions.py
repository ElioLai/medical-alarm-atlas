"""End-to-end checks for test edition, language, position and worksheet integrity."""
import csv
from io import StringIO
from math import atan2, cos, dist, hypot, sin, sqrt
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from verify_models import PROBE, ROOT

POSITION_DATA = """() => {
  const list = []
  labProbe.scene.traverseVisible(o => list.push(o))
  const obj = name => list.find(o => o.name===name)
  const centre = node => node.getWorldPosition(new THREE.Vector3()).toArray()
  const unit = obj('ultrasound-cart') || obj('patient-monitor')
  const box = new THREE.Box3()
  unit.traverseVisible(o=>{if(o.isMesh && !o.userData.overlay) box.expandByObject(o,true)})
  const bars = list.filter(o=>o.name.startsWith('dimension ')).map(node=>{
    const xyz=node.children[0].geometry.attributes.position
    return [0,1].map(i=>new THREE.Vector3().fromBufferAttribute(xyz,i).toArray())
  })
  return {
    pinIds:[...document.querySelectorAll('#pins .number:not([hidden])')].map(x=>Number(x.textContent)),
    mics:list.filter(o=>o.name==='microphone centre').map(centre),
    selected:state.point,
    min:box.min.toArray(),max:box.max.toArray(),
    origin:box.getCenter(new THREE.Vector3()).toArray(),
    boom:!!obj('overhead microphone boom'),
    supports:!!obj('height-adjustable support'),
    bars, overlaps:checkOverlay(), width:document.documentElement.scrollWidth,
    floating:!!window.sources
  }
}"""

# Independently check measured XYZ against the published bearings and heights.
# Positions are given in the drawing frame. Three uses the vertical Y axis.
B_RATIOS = [
    (16,-96,22),(78,-60,20),(78,55,31),(16,90,41),(-83,32,45),
    (-83,-40,38),(-26,-65,71),(74,-7,67),(-26,50,83),(10,-10,99)
]
F_AXES = {1:(1,0), 3:(0,1), 5:(-1,0), 7:(0,-1)}
F_DIAGONALS = {2:(1,1),4:(-1,1),6:(-1,-1),8:(1,-1),10:(-27,65),12:(27,-65)}


def expectation(version, kind, point, centre_height):
    if version == 'iec22':
        x, y, z = B_RATIOS[point-1]
        r = 1 if kind else 2
        dz = r*z/100
        origin = .188 if kind else .85763
    elif kind:
        x, y = F_DIAGONALS[point]
        r, origin = 1, centre_height
        dz = .71 if point >= 10 else 1.5-origin
    else:
        x, y = F_AXES[point]
        r = 1 if version == 'yy' else 1.4105
        dz, origin = 0, 1.5
    h = sqrt(r*r-dz*dz)
    theta = atan2(y,x)
    return [h*cos(theta),origin+dz,-h*sin(theta)],origin,r


def select_lab(page, i):
    if not page.is_visible('#menu'):
        page.click('#catalog')
    page.click(f'#menu [data-lesson="{i}"]')


def no_language_leaks(p):
    visible = p.evaluate("""() => {
      const items=[...document.querySelectorAll('button, input, select, canvas')]
        .filter(el => el.offsetWidth && el.offsetHeight)
      return [document.title,document.body.innerText,...items.flatMap(el=>[
        el.title,el.getAttribute('placeholder'),el.getAttribute('aria-label')])].join(' ')
    }""")
    import re
    bad = re.search(r'[一-龥]', visible.replace('中文',''))
    assert not bad, visible[max(0,bad.start()-30):bad.start()+40]


def verify_positions(p, std, kind, hc=1.5):
    p.select_option('#std',std)
    p.click(f'#method [data-value="{kind}"]')
    if kind and std!='iec22':
        p.select_option('#hc',str(hc).rstrip('0').rstrip('.'))
    ids=list(range(1,11)) if std=='iec22' else list(F_DIAGONALS if kind else F_AXES)
    distances=[]
    for array in [False,True]:
        if array:
            p.click('#array')
        for point in ids:
            p.locator(f'#reader [data-point="{point}"]').click()
            data=p.evaluate(POSITION_DATA)
            label=(std,kind,hc,point,array,p.viewport_size['width'])
            assert data['pinIds']==ids and data['selected']==point, (label,data)
            assert not data['overlaps'],(label,data['overlaps'])
            assert not data['floating'] and data['width']<=p.viewport_size['width']
            if p.evaluate('isEn'):
                no_language_leaks(p)
            expected,origin,r=expectation(std,kind,point,hc)
            assert len(data['mics'])==(len(ids) if array else 1),label
            centre=[0,origin,0]
            is_s=std=='iec21' and not kind
            assert abs(data['origin'][0])<1e-5 and abs(data['origin'][2])<1e-5,(label,data['origin'])
            if std=='iec22' or kind:
                assert dist(centre, data['origin'])<1e-5,(label,data['origin'],centre)
            if not kind or std=='iec22':
                assert abs(data['min'][1])<1e-5,(label,data['min'])
            assert data['supports']==(kind and std!='iec22'),label
            if not array and std=='iec22' and point==10:
                assert data['boom'],label
            for mic in data['mics']:
                assert abs(dist(centre,mic)-r)<1e-6,(label,mic)
            assert min(dist(expected,m) for m in data['mics'])<1e-6,(label,expected,data['mics'])
            start,end=next((a,b) for a,b in data['bars'] if dist(expected,b)<1e-5)
            if is_s:
                axis=0 if point in [1,5] else 2
                assert abs(abs(start[axis])-data['max'][axis])<1e-4,(label,start)
                distances.append(dist(start,end))
            else:
                assert dist(start,centre)<1e-6,(label,start,centre)
            assert any(abs(a[1])<1e-6 and abs(b[1]-expected[1])<1e-5 for a,b in data['bars']),label
            assert p.locator('#pins .pin.height:visible').count()==1
            assert p.locator('#pins .pin.radius:visible').count()==1
        p.click('#top')
        assert p.locator('#pins .pin.height:visible').count()==0
        assert not p.evaluate('checkOverlay()'),(std,kind,p.evaluate('checkOverlay()'))
        p.click('#home')
        if array:
            p.click('#array')
    if distances:
        assert abs(sum(distances)/len(distances)-1)<1e-6 and min(distances)<1<max(distances)
    p.click('#plot [data-coordinates]')
    assert p.locator('#coordinates tbody tr').count()==len(ids)
    p.click('#coordinates tbody button')
    assert p.evaluate('state.point')==ids[0]
    p.keyboard.press('Escape')
    p.click('#record')
    line=p.locator('table.reading tbody tr').first
    assert line.locator('input').count()==len(ids)+2
    assert p.locator('table.reading tbody tr').count()==6
    p.keyboard.press('Escape')
    print('PASS',std,kind,hc,'positions',len(ids),'single & array',flush=True)


def verify_records(p):
    p.select_option('#std','iec22')
    p.click('#method [data-value="1"]')
    p.click('#record')
    assert 'LAFmax' in p.inner_text('#rows')
    row=p.locator('.reading tbody tr').first
    for i in range(10):
        row.locator('input').nth(i).fill('60')
    assert row.locator('.mean').inner_text()=='60.0'
    p.locator('[data-key="condition-0-0"]').fill('Demo A')
    p.keyboard.press('Escape')
    p.click('#lang')
    p.click('#record')
    assert p.locator('[data-key="condition-0-0"]').input_value()=='Demo A'
    assert p.locator('.reading input').first.input_value()=='60'
    with p.expect_download() as event:
        p.click('#exportPractice')
    values=list(csv.reader(StringIO(event.value.path().read_text(encoding='utf-8-sig'))))
    assert 'Ed. 2.2' in values[1][0]
    assert any('Demo A' in line for line in values)
    assert len([line for line in values if len(line)==7 and line[0].isdigit()])==10
    p.keyboard.press('Escape')
    for std,kind in [('iec22',0),('iec21',1),('yy',1)]:
        p.select_option('#std',std)
        p.click(f'#method [data-value="{kind}"]')
        p.click('#record')
        assert p.locator('.reading input').first.input_value()==''
        p.keyboard.press('Escape')
    print('PASS draft isolation, language and CSV',flush=True)


def verify_english(p):
    if not p.evaluate('isEn'):
        p.click('#lang')
    p.select_option('#std','iec22')
    for i in range(8):
        select_lab(p,i)
        for layer in range(4):
            p.locator('#depth button').nth(layer).click()
            no_language_leaks(p)
        p.locator('#reader .answer').first.click()
        no_language_leaks(p)
        if i==1:
            p.click('#settings [data-key="program"][data-value="1"]')
            assert p.evaluate('pulses[3][0]-pulses[2][1]')==170
            p.click('#depth button:nth-child(3)')
            assert '5 peaks' in p.inner_text('#reader')
            p.click('#settings [data-key="level"][data-value="2"]')
            assert p.evaluate('state.ms')==500
            p.click('#settings [data-key="level"][data-value="0"]')
            p.click('#settings [data-key="program"][data-value="0"]')
            assert p.evaluate('pulses[3][0]-pulses[2][1]')==350
        p.click('#record')
        no_language_leaks(p)
        p.keyboard.press('Escape')
    for i in [1,2,3]:
        p.locator('nav button').nth(i).click()
        no_language_leaks(p)
    p.fill('#query','LAFmax')
    p.click('button[data-lab="6"]')
    assert 'Sound levels' in p.inner_text('#heading')
    print('PASS all eight labs, four levels, records, annex G and reference views in English',flush=True)


def verify(target):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        page=browser.new_page(viewport={'width':1440,'height':900})
        page.set_default_timeout(7000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        def check_request(req):
            url = req.url.split('?', 1)[0]
            if ((url.startswith('file:') and url != target)
                    or any(s in url.lower() for s in ['.pdf','.ppt','search.js','.doc','.xls'])):
                errors.append('Unexpected resource '+req.url)
        page.on('request',check_request)
        response=page.goto(target+'?lang=en&std=iec22&spl=portable&point=10',timeout=30000)
        if target.startswith('https://'):
            assert response.status==200
            assert response.body().decode('utf8').replace('\r\n','\n')==(ROOT/'dist'/'index.html').read_text('utf8')
        assert page.evaluate("isEn && edition==='iec22' && state.kind===1 && state.point===10")
        page.evaluate(PROBE)
        select_lab(page,0)
        select_lab(page,6)
        for std in ['yy','iec21','iec22']:
            for kind in [0,1]:
                verify_positions(page,std,kind)
        verify_positions(page,'iec21',1,.82)
        verify_positions(page,'yy',1,1)
        verify_records(page)
        verify_english(page)
        assert not errors,errors
        browser.close()


if __name__=='__main__':
    verify(sys.argv[1] if len(sys.argv)>1 else (ROOT/'Alarm-Atlas.html').as_uri())
