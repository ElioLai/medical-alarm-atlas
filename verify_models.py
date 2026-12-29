"""Browser checks for dimensions, visibility, rig changes and offline operation."""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
PRIVATE_INDEX = ROOT / '资料' / 'search.js'


def record_console_error(message, failures):
    if message.type != 'error':
        return
    # A source-only checkout deliberately omits the private full-text index.
    missing_index = (
        message.location.get('url') == PRIVATE_INDEX.as_uri()
        and not PRIVATE_INDEX.exists()
        and 'ERR_FILE_NOT_FOUND' in message.text
    )
    if not missing_index:
        failures.append(message.text)

# Inspect the public Three objects only in the test page. Nothing is exposed
# by the shipped viewer, and the cameras still run through the actual UI.
PROBE = """
() => {
    const labLight = EMCLab.lightLab
    EMCLab.lightLab = (scene, chamber) => {
        const release = labLight(scene, chamber)
        scene.onAfterRender = (renderer, _, camera) => {
            window.labProbe = {scene, camera, renderer}
        }
        return release
    }
    window.inspectLab = () => {
        const {scene, camera, renderer} = labProbe
        const objects = []
        scene.traverseVisible(o => objects.push(o))
        const named = name => objects.filter(o => o.name === name)
        const centre = o => o.getWorldPosition(new THREE.Vector3())
        const placed = p => p.clone().project(camera).toArray().map(Math.abs)
        const cart = named('ultrasound-cart')[0]
        const target = cart || named('patient-monitor')[0]
        const origin = centre(target)
        const casing = []
        const extent = new THREE.Box3()
        target.traverseVisible(o => {
            if(o.isMesh && !o.userData.overlay) {
                casing.push(o)
                if(cart) extent.expandByObject(o,true)
            }
        })
        // Mobile equipment uses the 1.5 m horizontal plane, independent
        // of the height of the display and the geometric centre.
        if(cart) origin.setY(1.5)
        const mics = named('microphone centre')
        const meter = named('class 1 sound level meter')[0]
        const selected = meter || named('array microphone ' + state.point)[0]
        const head = selected?.getObjectByName('microphone centre')
        const screen = origin.clone().add(new THREE.Vector3(0,0,.0915))
        const frameWidth = new THREE.Vector3(.1,0,0)
        const distances = objects.filter(o => o.name.startsWith('dimension ')).map(group => {
            const points = group.children[0].geometry.attributes.position
            const point = i => new THREE.Vector3().fromBufferAttribute(points,i)
            return {
                label: group.name, length: point(0).distanceTo(point(1)),
                error: head && centre(head).distanceTo(point(1)),
                onScreen: [point(0),point(1)].every(p => placed(p).every(a=>a<=1))
            }
        })
        let visible = true
        if (head) {
            const eye = camera.position
            const offset = centre(head).sub(eye)
            const ray = new THREE.Raycaster(eye,offset.clone().normalize(),.01,offset.length())
            visible = placed(centre(head)).every(a=>a<=1) && !ray.intersectObjects(casing,false).length
        }
        return {
            id:target.uuid,
            equipment:target.name,
            cartCentre:cart && extent.getCenter(new THREE.Vector3()).toArray(),
            cartHeight:cart && extent.max.y,
            wheels:named('caster tyre').map(o=>new THREE.Box3().setFromObject(o,true).min.y),
            cartScreens:named('ultrasound display').length+named('auxiliary display').length,
            probes:named('ultrasound probe').length,
            supports:named('height-adjustable support').length,
            lights:objects.filter(o=>o.isLight).length,
            memory:{...renderer.info.memory},
            cameras:named('video timing reference').length,
            distance:camera.position.distanceTo(screen),
            projected:screen.clone().add(frameWidth).project(camera).x-
                screen.clone().sub(frameWidth).project(camera).x,
            displays:named('EMC Atlas · display').length,
            scope:named('digital-oscilloscope').length,
            wedges:named('paired acoustic wedges').length,
            mobile:named('mobile stand').length,
            spheres:mics.map(m=>centre(m).distanceTo(origin)),
            height:head && centre(head).y,
            visible, distances,
            plan:!!camera.isOrthographicCamera,
            draws:renderer.info.render.calls,
            active:document.getElementById('focusModel').getAttribute('aria-pressed')
        }
    }
    window.checkOverlay = () => {
        const rect = el => el.getBoundingClientRect()
        const view = rect(document.getElementById('stage'))
        const els = [...document.querySelectorAll('#pins .pin, #sceneTools, #method, #modelTools, #room')]
            .filter(el => el.offsetWidth && el.offsetHeight)
        const overlap = []
        els.forEach((el,i) => {
            const a=rect(el)
            const name=o=>o.id||o.textContent
            if (a.left<view.left-1 || a.right>view.right+1 || a.top<view.top-1 || a.bottom>view.bottom+1)
                overlap.push('outside: '+name(el))
            for(const other of els.slice(i+1)) {
                const b=rect(other)
                if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
                    Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
                    overlap.push(name(el)+' / '+name(other))
            }
        })
        return overlap
    }
}
"""


def verify_models(page, filename):
    page.set_default_timeout(8000)
    page.goto((ROOT / filename).as_uri())
    page.evaluate(PROBE)

    def click(selector):
        page.locator(selector).first.click()

    def wait_for_scene():
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))')

    def scene():
        data = page.evaluate('inspectLab()')
        assert data['lights'] == 3 and data['draws'] > 10, data
        return data

    def overlay():
        collisions = page.evaluate('checkOverlay()')
        assert not collisions, (page.viewport_size, collisions, page.locator('#room').inner_text())

    def switch(lesson):
        if not page.is_visible('#menu'):
            click('#catalog')
        click(f'#menu [data-lesson="{lesson}"]')
        wait_for_scene()

    def option(key, value):
        click(f'#method [data-key="{key}"][data-value="{value}"]')

    def ruler(data, length):
        return next(item for item in data['distances'] if abs(item['length'] - length) < 1e-6)

    option('dist', 1)
    far = scene()
    assert far['cameras'] == far['scope'] == far['displays'] == 1
    assert ruler(far, 4)['onScreen']
    overlay()
    option('dist', 0)
    initial = scene()
    assert ruler(initial, 1)['onScreen']
    overlay()
    click('#observer')
    near_eye = scene()
    assert abs(near_eye['distance'] - 1) < 1e-6
    assert page.is_disabled('#plus')
    option('dist', 1)
    far_eye = scene()
    assert abs(far_eye['distance'] - 4) < 1e-6
    assert abs(near_eye['projected']/far_eye['projected'] - 4) < 1e-6
    click('#focusModel')
    assert page.is_enabled('#plus')
    option('dist', 0)
    click('#labels')
    assert not scene()['distances'] and not page.is_visible('#pins')
    click('#labels')
    click('#expand')
    click('#parts [data-part="1"]')
    click('#focusModel')
    assert scene()['active'] == 'true'
    assert '光电探测器' in page.inner_text('#room')
    page.locator('#world canvas').focus()
    page.keyboard.press('ArrowRight')
    page.keyboard.press('Home')
    assert scene()['active'] == 'false'
    page.keyboard.press('Escape')
    assert not page.locator('#lab.expanded').count()

    switch(1)
    assert scene()['scope'] == 1 and not scene()['wedges']
    option('route', 1)
    acoustic = scene()
    assert acoustic['wedges'] == 2 and acoustic['scope'] == 1
    assert ruler(acoustic, 1)['error'] < 1e-6
    overlay()

    switch(6)
    click('#depth button:nth-child(2)')
    for kind, ids in [(0, [1, 3, 5, 7]), (1, [2, 4, 6, 8, 10, 12])]:
        option('kind', kind)
        name = '便携监护仪' if kind else '台车式超声仪'
        assert page.locator('#parts button').first.inner_text() == name
        click('#record')
        assert ('可携带 · 半球' if kind else '非移动 / 移动 · 圆周') in page.inner_text('#rows')
        assert page.locator('#rows tbody tr').first.locator('input').count() == len(ids)+2
        page.keyboard.press('Escape')
        for array in (False, True):
            if array:
                click('#array')
            data = scene()
            rig = data['id']
            assert data['equipment'] == ('patient-monitor' if kind else 'ultrasound-cart')
            assert data['displays'] == data['supports'] == kind
            if not kind:
                x, cy, z = data['cartCentre']
                assert abs(x) < .001 and abs(z) < .001, data
                assert 1.6 < data['cartHeight'] < 1.9 and cy < 1, data
                assert len(data['wheels']) == 4 and all(abs(h) < .001 for h in data['wheels'])
                assert data['probes'] == data['cartScreens'] == 2
            else:
                assert not data['wheels'] and not data['cartScreens']
            click('#parts [data-part="0"]')
            click('#focusModel')
            assert name in page.inner_text('#room')
            assert not scene()['spheres']
            click('#home')
            overlay()
            for point in ids:
                click(f'#reader [data-point="{point}"]')
                data = scene()
                assert data['id'] == rig, 'Moving a meter rebuilt the entire room'
                assert len(data['spheres']) == (len(ids) if array else 1)
                assert data['mobile'] == int(not array)
                assert all(abs(r - 1) < 1e-6 for r in data['spheres']), data
                assert ruler(data, 1)['error'] < 1e-6
                if not kind:
                    assert abs(data['height'] - 1.5) < 1e-6
                    assert ruler(data, 1.5)['onScreen']
                assert f'{point} 号点' in page.inner_text('#room')
                overlay()
            click('#focusModel')
            for point in ids:
                click(f'#reader [data-point="{point}"]')
                data = scene()
                assert data['visible'] and data['active'] == 'true', (point, data)
                assert f'{point} 号点' in page.inner_text('#room')
            click('#top')
            assert scene()['plan']
            assert not any(item['label']=='dimension 1.5 m' for item in scene()['distances'])
            overlay()
            click('#home')
            click(f'#pins button[aria-label="选择 {ids[0]} 号测点"]')
            assert page.locator('#reader .points .on').inner_text() == str(ids[0])
            if array:
                click('#array')

    for width, height in [(320, 710), (360, 780), (390, 844), (962, 760), (1366, 768)]:
        page.set_viewport_size({'width': width, 'height': height})
        wait_for_scene()
        if width <= 390:
            click('#depth button:first-child')
            click('#parts [data-part="1"]')
            page.evaluate("document.getElementById('focus').scrollIntoView({block:'center'})")
            click('#focus')
            assert page.evaluate("""() => {
                const rect = id => document.querySelector(id).getBoundingClientRect()
                return rect('#stage').top >= rect('header').bottom - 1 &&
                    rect('#stage').bottom <= rect('.bar').top + 1
            }"""), width
            click('#home')
        for selector in ['#home', '#top', '#home', '#array', '#top', '#home', '#array']:
            click(selector)
            overlay()

    switch(0)
    final = scene()
    assert final['memory'] == initial['memory'], (initial['memory'], final['memory'])
    overlay()
    click('nav button:nth-child(2)')
    click('[data-lab="1"]')
    assert scene()['scope'] == 1 and not page.locator('#lab').is_hidden()
    overlay()
    for variant, model, point in [('cart', '台车式超声仪', 1), ('portable', '便携监护仪', 2)]:
        page.goto((ROOT / filename).as_uri() + '?spl=' + variant)
        page.evaluate(PROBE)
        assert page.inner_text('#heading') == '声压级测点'
        assert page.locator('#parts button').first.inner_text() == model
        assert f'{point} 号点' in page.inner_text('#room')
        click('#reset')
        assert page.locator('#parts button').first.inner_text() == model
        overlay()
    print(filename, 'geometry, 20 microphone positions, focus, labels, memory passed', flush=True)


def verify_fallback(page):
    page.add_init_script("""
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function(kind,...args){
            return kind.includes('webgl') ? null : get.call(this,kind,...args)
        }
    """)
    page.goto((ROOT / 'Alarm-Atlas.html').as_uri())
    assert page.is_visible('#unit') and not page.is_visible('#focusModel')
    page.click('[data-lesson="6"]')
    assert page.is_visible('#measurement') and not page.is_visible('#array')
    assert '台车式超声仪' in page.inner_text('#measurement')
    page.click('#play')
    assert '半球测量面 · 便携监护仪' in page.inner_text('#measurement')
    assert not page.evaluate('!!window.sources')
    print('offline fallback passed', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=True)
        for name in ['index.html', 'Alarm-Atlas.html']:
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            failures = []
            page.on('pageerror', lambda err: failures.append(str(err)))
            page.on('console', lambda msg: record_console_error(msg, failures))
            page.on('request', lambda req: failures.append(req.url) if req.url.startswith('http') else None)
            verify_models(page, name)
            assert not failures, failures
            page.close()
        verify_fallback(browser.new_page())
        browser.close()
