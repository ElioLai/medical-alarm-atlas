"""Exercise the bilingual concept cases and stateful lab controls on the actual viewer."""
from contextlib import nullcontext
import sys
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

from verify_editions import no_language_leaks, select_lab
from verify_pwa import PUBLIC, ROOT, local_site

COMMON = ['distance', 'signals', 'preset', 'reset', 'delivery']
ALL = COMMON + ['fatigue', 'validity']


def op(p, name):
    p.click(f'button[data-op="{name}"]:visible')


def choose(p, key, value):
    p.click(f'#settings [data-key="{key}"][data-value="{value}"]')


def answer(p, key, index):
    p.click(f'#caseBody [data-choice="{key}"][data-index="{index}"]')
    assert p.is_visible(f'#caseBody [data-choice="{key}"][data-index="{index}"][aria-pressed=true]')


def pick(p, topic):
    p.select_option('#casePicker', topic)
    assert p.input_value('#casePicker') == topic
    assert p.is_visible('#caseLab[open]')


def close(p):
    p.click('#caseLab [data-close]')
    assert not p.is_visible('#caseLab')
    if p.url.startswith('http'):
        p.wait_for_url(lambda url: 'case' not in parse_qs(urlsplit(url).query, keep_blank_values=True),
                       wait_until='commit')


def outputs(p):
    return p.locator('.opSignals b').all_inner_texts()


def visual(p):
    assert p.locator('#menu [data-lesson]').count() == 8
    assert p.locator('#signalScreen div').count() == 3
    assert p.evaluate("document.querySelector('#waves').hasAttribute('hidden')")
    op(p, 'page')
    op(p, 'page')
    assert '传感器 B' in p.inner_text('#timer') and '高' in p.inner_text('#banner')
    assert p.evaluate('state.page === 2 && state.level === 0')
    op(p, 'allRows')
    choose(p, 'dist', 1)
    assert not p.is_visible('[data-op=page]') and '4 m' in p.inner_text('#timer')
    for priority, hz in [(1, 0.6), (2, None)]:
        op(p, 'drop')
        assert p.evaluate('state.level') == priority
        if hz:
            assert p.evaluate('state.hz') == hz
        else:
            assert '常亮' in p.inner_text('#timer') and not p.is_visible('[data-key=hz]')
    op(p, 'drop')
    assert p.is_disabled('#play') and p.evaluate("document.getElementById('lamp').hidden")
    op(p, 'restoreAll')
    choose(p, 'dist', 0)
    for mask in [6, 4, 5, 1, 3, 2, 0, 4]:
        choose(p, 'mask', mask)
        assert p.evaluate('state.mask') == mask
        assert p.locator('#signalScreen div').count() == max(1, mask.bit_count())
        assert p.is_disabled('#play') == (mask == 0)
        if mask:
            assert p.evaluate('state.level') == (mask & -mask).bit_length() - 1
    p.click('#caseEntry')
    assert sorted(p.locator('#casePicker option').evaluate_all('els => els.map(e => e.value)')) == sorted(COMMON)
    p.check('[data-check=onlyLow]')
    assert '低优先级例外' in p.inner_text('.caseResult')
    p.uncheck('[data-check=distinct]')
    assert '仍可能' in p.inner_text('.caseResult')
    p.uncheck('[data-check=locate]')
    assert '无需视觉定位' in p.inner_text('.caseResult')
    pick(p, 'signals')
    assert p.locator('[data-choice=signalType]').count() == 3
    for i, kind in enumerate(['信息信号', '报警信号', '提示信号']):
        answer(p, 'signalType', i)
        assert p.inner_text('.caseResult b') == kind
    close(p)
    assert p.evaluate('state.mask === 4 && state.multi === 1')
    choose(p, 'multi', 0)
    assert not p.evaluate("document.querySelector('#waves').hasAttribute('hidden')")
    p.click('#depth button:nth-child(3)')
    p.click('#reader [data-case=signals]')
    close(p)
    print('PASS eight concurrent masks, 4 m/1 m, visual exception and signal types', flush=True)


def preset(p, base, *, desktop=False):
    select_lab(p, 7)
    p.click('#reset')
    def values(stored, live, status):
        assert p.locator('.opStat b').all_inner_texts() == [str(stored), str(live), status]
    values(80, 80, '已触发')
    p.click('#play')
    values(80, 85, '未触发')
    p.click('#play')
    values(80, 85, '未触发')
    assert '复电后' in p.inner_text('.opMessage')
    p.click('#play')
    values(80, 80, '已触发')
    choose(p, 'limit', 3)
    p.click('#presetAccess summary')
    op(p, 'save')
    values(80, 90, '未触发')
    assert '权限不足' in p.inner_text('.opMessage')
    op(p, 'default')
    assert p.evaluate('state.factoryDefault === 0')
    choose(p, 'actor', 1)
    op(p, 'save')
    assert p.evaluate("document.activeElement.dataset.op === 'save'")
    values(90, 90, '未触发')
    op(p, 'default')
    assert p.evaluate('state.factoryDefault === 1 && state.limit === 3')
    p.click('#patientPaths summary')
    op(p, 'auto')
    values(90, 75, '已触发')
    choose(p, 'limit', 2)
    op(p, 'keep')
    values(90, 85, '未触发')
    op(p, 'pick')
    values(90, 75, '已触发')
    op(p, 'recall')
    values(90, 90, '未触发')
    p.click('#depth button:nth-child(4)')
    p.click('#reader [data-answer="1"]')
    p.click('#caseEntry')
    p.check('[data-check=visible]')
    assert '三项均满足' in p.inner_text('.caseResult')
    for key in ['retains', 'one', 'visible']:
        p.uncheck(f'[data-check={key}]')
        assert '不能' in p.inner_text('.caseResult')
        p.check(f'[data-check={key}]')
    p.click('#caseBody details:first-of-type summary')
    for i, clause in enumerate(['6.5.3.1', '6.5.3.2', '6.5.4.2']):
        answer(p, 'storage', i)
        assert clause in p.inner_text('#caseBody details[open]')
    p.click('[data-case-lang]')
    assert p.is_checked('[data-check=visible]') and p.input_value('#casePicker') == 'preset'
    no_language_leaks(p)
    if desktop:
        assert p.inner_text('#portableButton') == 'Offline'
        assert not p.locator('#installApp').count()
    elif base.startswith('http'):
        assert p.get_attribute('#installApp', 'aria-label') == 'Install app'
    p.click('[data-restart]')
    assert not p.is_checked('[data-check=visible]')
    close(p)
    assert p.evaluate('state.saved === 3 && state.actor === 1 && depth === 3 && verdict === 1')
    p.click('#record')
    assert p.locator('#rows input').count() == 22
    p.locator('#rows input').last.fill('private practice value')
    p.click('#closeSheet')
    assert not p.evaluate("JSON.stringify(localStorage).includes('private practice value')")
    p.goto(base)
    assert p.evaluate('[isEn,lesson,state.saved,state.limit,state.factoryDefault,state.actor,depth,verdict]') == [
        True, 7, 3, 3, 1, 0, 3, 1]
    p.select_option('#std', 'iec21')
    assert p.evaluate('state.saved === 1 && state.factoryDefault === 0')
    p.select_option('#std', 'yy')
    assert p.evaluate('state.saved === 3 && state.factoryDefault === 1')
    print('PASS setup, power, recall, access, patient paths, exemption, worksheet and progress', flush=True)


def event_paths(p):
    select_lab(p, 4)
    p.click('#reset')
    choose(p, 'event', 1)
    for mode in range(7):
        p.select_option('select[data-key=mode]', str(mode))
        group = mode in (1, 2, 4, 5)
        if group:
            choose(p, 'scope', 0)
        muted = mode in (4, 5)
        sound = '—' if group else 'B' if mode else 'A + B'
        exp = ['A + B', sound, '—' if muted else 'High', '—' if muted else 'A + B']
        assert outputs(p) == exp, (mode, outputs(p))
        if group:
            choose(p, 'scope', 1)
            assert outputs(p) == ['A + B', 'B', 'Medium' if muted else 'High', 'B' if muted else 'A + B']
        if mode:
            op(p, 'resume')
            assert outputs(p) == ['A + B', 'A + B', 'High', 'A + B']
    p.select_option('select[data-key=mode]', '3')
    op(p, 'continue')
    assert p.evaluate('lesson === 5 && state.mode === 3 && state.second === 1 && state.event === 0')
    op(p, 'resetA')
    assert 'still active' in p.inner_text('.opMessage')
    p.click('#play')
    assert p.evaluate('state.mode === 0')
    assert outputs(p) == ['B', 'B', 'Medium', 'A + B *']
    op(p, 'resetA')
    assert outputs(p) == ['B', 'B', 'Medium', 'B']
    op(p, 'returnA')
    choose(p, 'latch', 1)
    p.click('#play')
    assert outputs(p) == ['B', 'A + B', 'High', 'A + B *']
    choose(p, 'latch', 0)
    assert outputs(p) == ['B', 'B', 'Medium', 'B']
    op(p, 'returnA')
    op(p, 'pause')
    p.click('#play')
    op(p, 'resetA')
    assert outputs(p) == ['B', '—', 'Medium', 'B']
    op(p, 'resume')
    assert outputs(p) == ['B', 'B', 'Medium', 'B']
    p.click('#caseEntry')
    for i in range(4):
        answer(p, 'operation', i)
        no_language_leaks(p)
    close(p)
    print('PASS all seven modes, scope, acknowledgement, mixed latches and independent B', flush=True)


def newer_terms(p):
    p.click('nav button:nth-child(2)')
    p.fill('#query', '6.5.3.1')
    assert p.locator('#results [data-case=preset]').count() == 1
    for query, topic in [('报警疲劳', 'fatigue'), ('3.40', 'fatigue'), ('Advisory', 'signals'),
                         ('CDAS', 'delivery'), ('nuisance', 'validity')]:
        p.fill('#query', query)
        assert p.is_visible(f'#results [data-case={topic}][data-iec22]'), query
        assert p.input_value('#std') == 'yy'
    p.click('nav button:nth-child(4)')
    p.fill('#query', 'alarm fatigue')
    p.click('#results [data-case=fatigue][data-iec22]')
    assert p.input_value('#std') == 'iec22'
    assert p.locator('#casePicker option').count() == 7
    assert p.locator('.loadBars .excess').count() == 6
    p.locator('[data-count=capacity]').fill('14')
    assert p.locator('.loadBars .excess').count() == 0
    answer(p, 'evidence', 1)
    assert 'reduced sensitivity' in p.inner_text('#caseBody')
    p.locator('[data-count=volume]').fill('19')
    assert p.locator('.loadBars .excess').count() == 5
    answer(p, 'evidence', 2)
    p.click('[data-open-lab]')
    assert p.evaluate('lesson === 2 && isH()')
    p.click('#record')
    assert 'Workload' in p.inner_text('#rows')
    p.click('#closeSheet')
    p.click('#depth button:nth-child(4)')
    p.click('#reader [data-answer="1"]')
    assert p.is_visible('#reader [data-case=fatigue]')
    p.click('#depth button:nth-child(3)')
    p.click('#reader [data-case=validity]')
    for i, name in enumerate(['True positive', 'False negative', 'False positive', 'True negative']):
        answer(p, 'truth', i)
        assert p.locator('.caseResult b').first.inner_text() == name
        assert p.is_visible('[data-choice=harm]') == (i % 2 == 0)
        assert p.is_visible('[data-choice=clinical]') == (i == 0)
    answer(p, 'truth', 0)
    answer(p, 'clinical', 1)
    answer(p, 'harm', 1)
    assert 'nuisance alarm signal' in p.inner_text('.caseBottom')
    pick(p, 'delivery')
    answer(p, 'system', 0)
    assert not p.is_visible('[data-step=deliver]')
    answer(p, 'system', 1)
    p.click('[data-step=deliver]')
    assert not p.is_visible('[data-choice=response]')
    answer(p, 'system', 2)
    p.click('[data-step=ack]')
    assert not p.is_visible('[data-choice=response]')
    p.click('[data-step=deliver]')
    for i in [1, 2, 3]:
        answer(p, 'response', i)
    assert 'deadline' in p.inner_text('.caseResult')
    p.click('[data-step=link]')
    assert 'Link down' in p.inner_text('.caseChain')
    assert p.is_disabled('[data-step=deliver]') and not p.is_visible('[data-choice=response]')
    p.click('[data-step=link]')
    assert not p.is_disabled('[data-step=deliver]')
    pick(p, 'signals')
    answer(p, 'signalType', 3)
    assert 'Advisory' in p.inner_text('.caseResult')
    print('PASS explicit switch, fatigue, flood, validity, response, failure and advisory', flush=True)


def layout(p):
    for width in (1440, 1024, 768, 390, 320):
        p.set_viewport_size(dict(width=width, height=844))
        for topic in ALL:
            pick(p, topic)
            p.locator('#caseBody details').evaluate_all('els => els.forEach(el => el.open=true)')
            no_language_leaks(p)
            excess = p.evaluate("""() => {
                const dialog = document.getElementById('caseLab')
                return [dialog.scrollWidth-dialog.clientWidth, document.documentElement.scrollWidth-innerWidth]
            }""")
            assert max(excess) <= 1, (topic, width, excess)
    close(p)
    for lab in (0, 4, 5, 7):
        select_lab(p, lab)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), lab
        if lab == 7:
            p.click('#presetAccess summary')
            op(p, 'save')
            assert p.is_visible('#opFeedback') and 'denied' in p.inner_text('#opFeedback')
    print('PASS desktop, tablet and phone dialogs down to 320 CSS px', flush=True)


def verify(browser, base):
    errors = []
    p = browser.new_page(viewport=dict(width=1440, height=900))
    p.set_default_timeout(9000)
    p.set_default_navigation_timeout(45000)
    p.on('pageerror', lambda err: errors.append(str(err)))
    response = p.goto(base + '?lang=zh&std=yy&lab=0&multi=1')
    if base.startswith('http'):
        assert response.ok and response.body() == (ROOT / 'dist' / 'index.html').read_bytes()
    assert not p.evaluate('!!window.sources || !!document.getElementById("localAlarmArchive")')
    visual(p)
    preset(p, base)
    event_paths(p)
    newer_terms(p)
    layout(p)
    if base.startswith('http'):
        p.wait_for_function("navigator.serviceWorker.controller !== null", timeout=35000)
    p.context.set_offline(True)
    p.goto(base + '?lang=zh&std=iec22&lab=2&case=fatigue')
    assert p.input_value('#casePicker') == 'fatigue' and '疲劳' in p.inner_text('#caseBody')
    assert p.input_value('[data-count=volume]') == '19'
    assert p.input_value('[data-count=capacity]') == '14'
    assert p.is_visible('[data-choice=evidence][data-index="2"][aria-pressed=true]')
    p.click('[data-restart]')
    assert p.input_value('[data-count=volume]') == '14'
    assert p.input_value('[data-count=capacity]') == '8'
    p.click('[data-case-lang]')
    assert p.is_visible('#caseLab[open]') and p.input_value('#casePicker') == 'fatigue'
    no_language_leaks(p)
    if base.startswith('http'):
        assert p.get_attribute('#installApp', 'data-mode') == 'offline'
        assert p.get_attribute('#installApp', 'aria-label') == 'Offline · Install & offline access'
    close(p)
    p.goto(base + '?lang=en&std=iec21&lab=3&case=delivery')
    assert p.is_visible('[data-choice=confirmation][data-index="0"][aria-pressed=true]')
    answer(p, 'confirmation', 1)
    assert not p.is_visible('[data-choice=system]')
    close(p)
    assert not errors, errors
    print('PASS offline links, no private payload or page exceptions,', urlsplit(base).scheme, flush=True)
    p.context.close()


if __name__ == '__main__':
    online = '--online' in sys.argv
    with (nullcontext((PUBLIC, None)) if online else local_site()) as (url, _), sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio'])
        verify(browser, url)
        if not online:
            verify(browser, (ROOT / 'Alarm-Atlas.html').as_uri())
        browser.close()
