"""Headless, muted playback. Public tests use in-memory fixtures, never the private library."""
from contextlib import nullcontext
from io import BytesIO
import sys
import wave
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from playwright.sync_api import sync_playwright
from verify_pwa import PUBLIC, ROOT, local_site


# Observe the real source and the signal after the gain stage, without system audio or a microphone.
PROBE = """() => {
    window.played = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(when, offset) {
        const data = this.buffer.getChannelData(0)
        window.played.push([data.length, this.buffer.sampleRate, offset])
        if (window.generated) window.generated.push(data)
        return start.call(this, when, offset)
    }
    const connect = GainNode.prototype.connect
    GainNode.prototype.connect = function(output) {
        const result = connect.call(this, output)
        window.probe = this.context.createAnalyser()
        window.probe.fftSize = 4096
        connect.call(this, window.probe)
        return result
    }
    window.audible = () => {
        if (!window.probe) return false
        const signal = new Float32Array(window.probe.fftSize)
        window.probe.getFloatTimeDomainData(signal)
        return signal.some(v => Math.abs(v) > 0.00001)
    }
}"""

CATEGORIES = ('cardiovascular', 'oxygenation', 'ventilation', 'temperature',
              'drug_delivery', 'perfusion', 'failure')


def sample():
    stream = BytesIO()
    with wave.open(stream, 'wb') as wav:
        wav.setparams((1, 2, 16000, 0, 'NONE', ''))
        # Two rectangular test levels, no recording.
        wav.writeframes(b'\x00\x08' * 16000 + b'\x00\x04' * 16000)
    return stream.getvalue()


def fixture_zip(method=ZIP_DEFLATED):
    stream = BytesIO()
    with ZipFile(stream, 'w', compression=method) as archive:
        for name in ['high', 'medium', 'low']:
            archive.writestr('pointers/' + name + '.wav', sample())
        for prefix in ('', 'MP-', 'HP-'):
            for key in CATEGORIES:
                label = (prefix + key).replace('MP-ventilation', 'MP-ventliation')
                archive.writestr('samples/' + label + '.wav', sample())
        archive.writestr('unrelated.txt', b'ignored')
    return stream.getvalue()


def source_check(page):
    page.wait_for_selector('#soundLab[open]')
    assert page.locator('#soundSource a').get_attribute('href') == (
        'https://www.iso.org/committee/52012.html?view=documents')
    assert 'IEC 60601-1-8 auditory alarm signal files' in page.inner_text('#soundSource')
    assert 'ISO/TC 121/SC 3' in page.inner_text('#soundSource')
    assert page.evaluate('played.length') == 0


def put(page, *files):
    page.set_input_files('#soundFiles', [
        {'name': name, 'mimeType': 'application/zip' if name.endswith('.zip') else 'audio/wav',
         'buffer': content} for name, content in files
    ])
    page.wait_for_function('!document.querySelector("#chooseSounds").disabled')


def assert_groups(page, *, generated=False):
    page.wait_for_selector('#soundControls')
    if not generated:
        assert '24' in page.inner_text('#soundCount')
    assert page.locator('#soundGroups button').count() == 3
    for key, count in [('pointer', 3), ('icon', 7), ('combined', 14)]:
        assert page.inner_text(f'[data-group="{key}"]').endswith(str(count))
    assert page.input_value('#soundVolume') == '15'
    assert page.evaluate('played.length') == 0


def play_test(page):
    page.click('[data-group="combined"]')
    page.select_option('#soundCategory', 'ventilation')
    page.click('[data-priority="1"]')
    assert page.inner_text('#soundFilename') == 'MP-ventliation.wav'
    assert page.locator('[data-priority="2"]').count() == 0
    page.click('#soundPlay')
    page.wait_for_function('audible() && document.getElementById("soundSeek").valueAsNumber>20')
    page.click('#soundPlay')
    assert page.get_attribute('#soundPlay', 'aria-pressed') == 'false'
    page.fill('#soundSeek', '500')
    page.fill('#soundVolume', '22')
    page.click('#soundPlay')
    assert page.evaluate('played.at(-1)') == [32000, 16000, 1]
    page.click('#soundStop')
    assert page.input_value('#soundSeek') == '0'
    page.click('#soundPlay')
    page.click('[data-group="icon"]')
    assert page.inner_text('#soundFilename') == 'ventilation.wav'
    assert page.input_value('#soundSeek') == '0'
    assert page.get_attribute('#soundPlay', 'aria-pressed') == 'false'
    page.click('#soundPlay')
    page.keyboard.press('Escape')
    page.wait_for_function('window.probe.context.state === "closed"')
    assert not page.is_visible('#soundLab') and not page.evaluate('running')
    page.click('#lang')
    page.click('#listen')
    assert 'Alarm sounds' in page.inner_text('#soundLab')
    assert page.input_value('#soundVolume') == '15'
    assert page.inner_text('#soundFilename') == 'ventilation.wav'
    assert page.evaluate('edition==="yy" && lesson===1')
    print('PASS explicit play, output signal, pause, seek, volume, stop, switching, close and English', flush=True)


def bad_inputs(page):
    bad = bytearray(fixture_zip(ZIP_STORED))
    offset = bad.index(sample())
    bad[offset + 250] ^= 1
    for name, data in [('damaged.zip', bytes(bad)), ('broken.zip', b'incomplete'),
                       ('wrong.wav', b'wrong type'), ('too-large.wav', bytes(8*1024*1024+1))]:
        put(page, (name, data))
        assert page.is_visible('#soundError') and page.is_visible('#soundControls')
        assert '24' in page.inner_text('#soundCount')
    put(page, ('high.wav', sample()), ('high.WAV', sample()))
    assert page.is_visible('#soundError')
    put(page, ('high.wav', sample()), ('local-<b>test</b>.wav', sample()))
    page.click('[data-group="local"]')
    assert page.locator('#soundFilename b').count() == 0
    assert 'test' in page.inner_text('#soundFilename')
    page.click('#clearSounds')
    assert page.is_visible('#soundEmpty') and not page.is_visible('#soundControls')
    assert page.evaluate("""!document.querySelector('#soundBars').hasAttribute('d')
        && !document.querySelector('#soundFilename').textContent
        && !document.querySelector('#soundCategory').options.length""")
    put(page, ('another.zip', fixture_zip(ZIP_STORED)))
    assert page.is_visible('#soundControls') and '24' in page.inner_text('#soundCount')
    print('PASS stored/deflated ZIP, multiple WAVs, corrupt, oversized, duplicate and cleared inputs', flush=True)


def page_for(browser, target, *, private=False):
    page = browser.new_page(viewport={'width': 1366, 'height': 852})
    page.set_default_timeout(13000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script('(' + PROBE + ')()')
    page.goto(target+'?lang=zh&lab=1&std=yy&listen=1', timeout=45000)
    source_check(page)
    if target.startswith('https:') or target.startswith('http:'):
        page.wait_for_function('navigator.serviceWorker.controller?.state === "activated"', timeout=40000)
        assert page.evaluate("!document.querySelector('#localAlarmArchive')")
    elif private:
        assert page.evaluate("!!document.querySelector('#localAlarmArchive')")
    page.context.set_offline(True)
    # Chromium asks for the tab icons again when the language changes the page URL.
    icons = {target + 'icons/' + name for name in ('apple-touch-icon.png','favicon.svg','favicon-32.png')}
    def check_request(req):
        if req.resource_type == 'other' and req.method == 'GET' and req.url in icons and not private:
            return
        errors.append([req.method, req.resource_type])
    page.on('request', check_request)
    page.on('websocket', lambda _: errors.append('websocket'))
    return page, errors, check_request


def check_digital_signals(page):
    """Observe the samples that were actually sent to each audio source node."""
    stats = page.evaluate("""() => {
      const signals = window.generated
      const levels = signals.map(data => {
        let peak=0, sum=0
        for (const v of data) {
          peak = Math.max(peak, Math.abs(v))
          sum += v*v
        }
        if (!(peak<1 && sum>0) || Math.abs(data[0])>1e-6 || Math.abs(data.at(-1))>1e-6)
          throw Error('clipping, nonfinite data, silence or abrupt boundary')
        return [peak, Math.sqrt(sum/data.length)]
      })
      // Find pulse starts from nonzero waveform sections, ignoring zero crossings.
      const pointers=signals.slice(0,3).map((a,level)=>{
        let last=-500
        const onsets=[]
        for (let i=0;i<a.length;i++){
          if(Math.abs(a[i])<.0001)continue
          if(i-last>48)onsets.push(Math.round(i/48))
          last=i
        }
        // Measure the actual steady part of one pulse at 25 Hz resolution.
        const from=[16,42,140][level]*48
        const n=40*48
        const spectrum=[]
        for(let hz=150;hz<=4000;hz+=25){
          let re=0, im=0
          for(let i=0;i<n;i++){
            const theta=2*Math.PI*hz*i/48000
            re+=a[from+i]*Math.cos(theta)
            im+=a[from+i]*Math.sin(theta)
          }
          spectrum.push({hz,amp:Math.hypot(re,im)})
        }
        spectrum.sort((x,y)=>y.amp-x.amp)
        const peaks=spectrum.slice(0,5)
        // Divide by a phase-matched steady cycle to locate the actual 10% and 90% crossings.
        const period=48000/peaks[0].hz
        const steady=Math.ceil(from/period)*period
        const limit=onsets[1]*48 || a.length
        const above=[[],[]]
        for(let i=0;i<limit;i++){
          const carrier=Math.abs(a[steady+i%period])
          if(carrier<1e-5)continue
          const envelope=Math.abs(a[i])/carrier
          if(envelope>=.1-1e-6)above[0].push(i)
          if(envelope>=.9-1e-6)above[1].push(i)
        }
        const [low,high]=above
        const td=(high.at(-1)-high[0])/48, rise=(high[0]-low[0])/48, fall=(low.at(-1)-high.at(-1))/48
        return {onsets,td,rise,fall,frequencies:peaks.map(p=>p.hz),spread:20*Math.log10(peaks[0].amp/peaks[4].amp)}
      })
      // Each combination must contain the requested icon and pointer, including their tails.
      for(let i=0;i<7;i++){
        const cue=signals[3+i]
        for(let priority=0;priority<2;priority++){
          const mix=signals[10+2*i+priority], pointer=signals[priority]
          if(mix.length!==Math.max(pointer.length,cue.length))throw Error('truncated mix')
          for(let j=0;j<mix.length;j++) {
            const residual=mix[j]-.6*(pointer[j]||0)-.64*(cue[j]||0)
            if(Math.abs(residual)>1e-6)throw Error('wrong mix')
          }
        }
      }
      return {levels,pointers}
    }""")
    assert len(stats['levels']) == 24
    assert len({(round(p, 5),round(r, 5)) for p,r in stats['levels'][3:10]}) == 7
    for level, (pointer, starts) in enumerate(zip(stats['pointers'], [
            [0, 80, 160, 380, 460, 910, 990, 1070, 1290, 1370], [0, 225, 450], [0]])):
        assert pointer['onsets'] == starts, pointer
        td = [50, 150, 500][level]
        for key, value in [('td', td), ('rise', .2*td), ('fall', 5)]:
            assert abs(pointer[key] - value) < .05, pointer
        assert pointer['frequencies'] == [(250 if level else 500) * k for k in range(1, 6)], pointer
        assert pointer['spread'] < 15
    peak = max(pair[0] for pair in stats['levels'])
    print(f'PASS 24 synthesized outputs, G timing and edges, five components per pointer, 14 full mixes, peak {peak:.3f}',flush=True)


def check_live_lab(page):
    # Start with a table 3/4 burst, then vary the Annex G settings via the real controls.
    page.click('[data-mode="experiment"]')
    assert page.inner_text('#soundReference').startswith('YY')
    assert '150 ms' in page.inner_text('#soundFilename')
    page.click('#soundPlay')
    page.wait_for_function('played.length === 25 && audible()')
    assert page.evaluate('played.at(-1)[0]') == 48*(3400+1.125*(30+15))+1
    page.keyboard.press('Escape')
    page.select_option('#std', 'iec22')
    page.click('#settings [data-key="program"][data-value="1"]')
    page.click('#depth button:nth-child(3)')
    for key, value in [('ms', 60), ('gap', 35), ('base', 600), ('harmonics', 6), ('rise', 30), ('fall', 10)]:
        page.fill(f'input[data-key="{key}"]', str(value))
    page.click('#listenBurst span')
    assert page.input_value('#soundVolume') == '15'
    assert 'G.1' in page.inner_text('#soundReference')
    assert '60 ms' in page.inner_text('#soundFilename') and '35 ms' in page.inner_text('#soundFilename')
    assert '600 Hz' in page.inner_text('#soundTip') and '18.0 ms' in page.inner_text('#soundTip')
    page.wait_for_function('played.length === 26 && audible()')
    assert page.evaluate('played.at(-1)[0]') == 48*(1610+1.125*(18+10))+1
    assert page.evaluate('pulses.at(-1)[1]') == 1610
    page.keyboard.press('Escape')
    page.click('#settings [data-key="level"][data-value="2"]')
    page.click('#settings [data-key="lowIndex"][data-value="1"]')
    page.click('#lang')
    page.click('#listen')
    assert '2 pulses' in page.inner_text('#soundFilename')
    page.click('#soundPlay')
    page.wait_for_function('played.length === 27 && audible()')
    assert page.evaluate('played.at(-1)[0]') == 48*(1075+1.125*(100+5))+1
    page.click('[data-mode="synth"]')
    assert page.input_value('#soundSeek') == '0'
    assert page.get_attribute('#soundPlay', 'aria-pressed') == 'false'
    assert page.evaluate('played.length===27 && edition==="iec22" && state.level===2 && depth===2')
    print('PASS YY and Annex G parameter playback, graphic alignment, custom edges, English, no autoplay',flush=True)


def verify_synth(browser, target):
    page, errors, _ = page_for(browser, target)
    assert page.is_visible('#soundControls') and not page.is_visible('#soundImport')
    assert page.get_attribute('[data-mode="synth"]', 'aria-pressed') == 'true'
    assert_groups(page, generated=True)
    page.evaluate('window.generated=[]')

    def listen():
        before = page.evaluate('played.length')
        page.click('#soundPlay')
        page.wait_for_function('n=>played.length===n+1 && audible()', arg=before)
        assert page.evaluate('played.at(-1)[1]===48000')
        page.click('#soundStop')

    for level in range(3):
        page.click(f'[data-priority="{level}"]')
        listen()
    for group in ['icon','combined']:
        page.click(f'[data-group="{group}"]')
        for category in CATEGORIES:
            page.select_option('#soundCategory',category)
            if group == 'icon':
                listen()
            else:
                assert page.locator('[data-priority="2"]').count() == 0
                for level in range(2):
                    page.click(f'[data-priority="{level}"]')
                    listen()
    check_digital_signals(page)
    check_live_lab(page)
    assert not errors, errors
    page.close()


def verify_public(browser, target):
    verify_synth(browser, target)
    page, errors, check_request = page_for(browser, target)
    page.click('[data-mode="files"]')
    assert page.is_visible('#soundEmpty')
    storage = page.evaluate('JSON.stringify([localStorage, sessionStorage])')
    put(page, ('local-only.zip', fixture_zip()))
    assert_groups(page)
    play_test(page)
    bad_inputs(page)
    stored = page.evaluate('JSON.stringify([localStorage, sessionStorage])')
    assert 'local-only' not in stored and 'ventilation' not in stored and '.wav' not in stored
    assert len(stored) < len(storage) + 64
    assert not errors, errors
    page.keyboard.press('Escape')
    page.click('#listen')
    page.click('#soundPlay')
    page.wait_for_function('window.audible()')
    page.evaluate("""() => {
        Object.defineProperty(document, 'hidden', {value: true, configurable: true})
        document.dispatchEvent(new Event('visibilitychange'))
        delete document.hidden
    }""")
    assert page.input_value('#soundSeek') == '0'
    assert page.get_attribute('#soundPlay', 'aria-pressed') == 'false'
    assert not errors, errors
    page.remove_listener('request', check_request)
    page.reload()
    page.click('#listen')
    assert page.is_visible('#soundControls') and not page.is_visible('#soundImport')
    page.click('[data-mode="files"]')
    assert page.is_visible('#soundEmpty') and not page.is_visible('#soundControls')
    page.close()
    print('PASS offline privacy, visibility stop, reload without files', flush=True)


def verify_private(browser):
    # Optional local-only path. Never supply a personal file to a hosted page.
    library = ROOT.with_name(ROOT.name+' 本机资料')
    archive = library / '报警音' / 'IEC 60601-1-8 auditory alarm signal files.zip'
    expected = {}
    with ZipFile(archive) as local:
        for path in local.namelist():
            with wave.open(BytesIO(local.read(path))) as wav:
                expected[path.split('/')[-1]] = [wav.getnframes(), wav.getframerate(), 0]
    assert len(expected) == 24
    page, errors, _ = page_for(browser, (library/'Alarm-Atlas-local.html').as_uri(), private=True)
    assert_groups(page, generated=True)
    page.click('[data-mode="files"]')
    page.wait_for_selector('#soundImport.loaded')
    assert_groups(page)
    seen = set()

    def check_current():
        name = page.inner_text('#soundFilename')
        assert name in expected and name not in seen
        seen.add(name)
        page.click('#soundPlay')
        page.wait_for_function('window.audible()')
        assert page.evaluate('played.at(-1)') == expected[name], name
        page.click('#soundStop')
        assert page.input_value('#soundSeek') == '0'

    for level in range(3):
        page.click(f'[data-priority="{level}"]')
        check_current()
    for group in ['icon', 'combined']:
        page.click(f'[data-group="{group}"]')
        for category in CATEGORIES:
            page.select_option('#soundCategory', category)
            for level in range(2 if group == 'combined' else 1):
                if group == 'combined':
                    page.click(f'[data-priority="{level}"]')
                check_current()
    assert seen == set(expected)
    page.click('[data-mode="synth"]')
    assert page.input_value('#soundCategory') == 'failure'
    assert page.get_attribute('[data-priority="1"]','aria-pressed') == 'true'
    page.click('[data-mode="files"]')
    assert page.inner_text('#soundFilename') == 'MP-failure.wav'
    assert page.evaluate('played.length') == 24
    assert not errors, errors
    page.close()
    print('PASS 24 unique local clips, source lengths, sample rates, nonzero output and zero network requests', flush=True)


if __name__ == '__main__':
    online = '--online' in sys.argv
    private = '--private' in sys.argv
    if online and private:
        raise SystemExit('Run public and private tests separately')
    site = nullcontext((PUBLIC,None)) if online or private else local_site()
    with site as (base,_), sync_playwright() as pw:
        engine = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio'])
        if private:
            verify_private(engine)
        else:
            verify_public(engine, base)
            if not online:
                verify_public(engine, (ROOT/'Alarm-Atlas.html').as_uri())
        engine.close()
