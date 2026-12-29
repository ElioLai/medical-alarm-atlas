"""Exercise lesson restoration without saving searches or worksheet fields."""
from contextlib import nullcontext
import sys

from playwright.sync_api import sync_playwright
from verify_pwa import PUBLIC, ROOT, local_site


def select(p, n):
    p.click(f'#menu [data-lesson="{n}"]')


def choose(p, key, n):
    p.click(f'#settings button[data-key="{key}"][data-value="{n}"]')


def check_choices(p, base):
    p.goto(base+'?lang=zh&std=iec22&lab=1', timeout=35000)
    p.wait_for_selector('#world canvas')
    if base.startswith('http'):
        p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'", timeout=40000)
    choose(p, 'route', 1)
    choose(p, 'program', 1)
    choose(p, 'level', 2)
    p.click('#parts [data-part="2"]')
    p.click('#depth button:nth-child(3)')
    p.fill('#settings [data-key="ms"]', '510')
    p.fill('#reader [data-key="base"]','700')
    p.select_option('#speed', '2')
    p.click('#lang')
    p.click('#labels')
    p.click('#record')
    p.locator('#rows input').first.fill('never-store-my-worksheet')
    p.keyboard.press('Escape')
    p.locator('nav button').last.click()
    p.fill('#query','never-store-my-search')
    p.locator('nav button').first.click()
    assert 'never-store' not in p.evaluate('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)')
    p.goto(base, timeout=30000)
    assert p.evaluate('[isEn,edition,lesson,activePart,depth,running,clock]') == [True,'iec22',1,2,2,False,0]
    assert p.evaluate('[state.route,state.program,state.level,state.ms,state.base]') == [1,1,2,510,700]
    assert p.input_value('#speed') == '2' and not p.is_visible('#pins')
    p.click('#labels')
    p.click('#record')
    assert not p.locator('#rows input').first.input_value()
    p.keyboard.press('Escape')
    p.click('#depth button:nth-child(4)')
    p.locator('#reader .answer').first.click()
    select(p, 2)
    choose(p,'time',2)
    select(p, 3)
    choose(p,'kind',1)
    p.fill('#settings [data-key="a"]','8.5')
    select(p, 4)
    choose(p,'event',1)
    select(p, 5)
    choose(p,'latch',0)
    select(p, 0)
    choose(p,'dist',1)
    p.reload()
    assert p.evaluate('[lesson,state.dist]')==[0,1]
    for lab, field, expected in [(1,'verdict',0),(2,'state.time',2),(3,'state.a',8.5),(4,'state.event',1),(5,'state.latch',0)]:
        select(p,lab)
        assert p.evaluate(field)==expected, (lab,field)
        if lab==1:
            assert p.evaluate('depth===3 && activePart===2 && state.program===1')
            assert p.is_visible('.answer.on')
    print('PASS per-lesson state, L3/L4, language, controls and private inputs', flush=True)

    p.goto(base+'?lang=zh&std=yy&spl=portable&point=12&hc=0.82')
    assert p.evaluate('[isEn,edition,lesson,state.kind,state.point,state.hc]') == [False,'yy',6,1,12,.82]
    p.click('#depth button:nth-child(2)')
    p.click('#array')
    p.click('#reader [data-point="10"]')
    p.click('#method [data-value="0"]')
    p.click('#reader [data-point="7"]')
    p.click('#method [data-value="1"]')
    assert p.evaluate('[state.point,state.hc]') == [10,.82]
    p.select_option('#std','iec22')
    assert p.evaluate("state.kind===1 && state.point===1")
    p.click('#pins .number:text-is("9")')
    p.select_option('#std','yy')
    assert p.evaluate('[depth,activePart,state.kind,state.array,state.point,state.hc]') == [1,1,1,True,10,.82]
    p.goto(base+'?launch=app')
    assert p.evaluate('[isEn,edition,lesson,depth,activePart,state.kind,state.array,state.point,state.hc]') == [False,'yy',6,1,1,1,True,10,.82]
    p.click('#method [data-value="0"]')
    assert p.evaluate('state.point===7')
    p.goto(base+'?lang=en&std=iec22&spl=portable&point=4')
    assert p.evaluate('[isEn,edition,lesson,state.kind,state.point]') == [True,'iec22',6,1,4]
    p.click('#reset')
    assert p.evaluate('[state.kind,state.point,state.array,depth,activePart]') == [1,1,False,0,0]
    p.click('#jump')
    clause = p.input_value('#query')
    p.goto(base)
    assert p.is_visible('#lab')
    p.locator('nav button').nth(1).click()
    assert clause and p.input_value('#query') == clause
    p.fill('#query', 'never-store-my-search')
    p.reload()
    p.locator('nav button').nth(1).click()
    assert not p.input_value('#query')
    print('PASS equipment, point, centre height, array, editions, direct links, reset and clause',flush=True)


def check_fallback(browser, base):
    p=browser.new_page()
    p.goto(base)
    p.evaluate("""()=>{
       localStorage.setItem('alarm-atlas:display', JSON.stringify({std:'iec21',lang:'en'}))
       for (const k of Object.keys(localStorage))
         if (k.startsWith('alarm-atlas:study:')) localStorage.removeItem(k)
    }""")
    p.goto(base+'?launch=app')
    assert p.evaluate('isEn && edition==="iec21"')
    p.evaluate("""()=>{
      const last=Object.keys(localStorage).find(k=>k.endsWith(':last'))
      const prefix=last.slice(0,-4)
      localStorage.setItem(last,JSON.stringify({lang:'invalid',std:'unknown',lab:99,speed:'NaN'}))
      localStorage.setItem(prefix+'yy:0','{invalid')
      localStorage.setItem(prefix+'yy:6', JSON.stringify({depth:99,part:400,verdict:'bad',kind:-1,array:'true',a:9999}))
      localStorage.setItem(prefix+'yy:position:0', JSON.stringify({point:12,hc:0.12}))
    }""")
    p.goto(base)
    assert p.evaluate('!isEn && edition==="yy" && lesson===0 && depth===0')
    select(p,6)
    assert p.evaluate('[depth,activePart,verdict,state.kind,state.array,state.a,state.point,state.hc]') == [0,0,None,0,False,65,1,1.5]
    p.close()

    p=browser.new_page()
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    p.goto(base+'?lang=en&std=iec21&spl=portable&point=12',timeout=32000)
    p.click('#depth button:nth-child(2)')
    select(p, 0)
    select(p, 6)
    assert p.evaluate('!progress.persistent && state.point===12 && depth===1')
    if base.startswith('http'):
        p.click('#installApp')
        assert 'Session only' in p.inner_text('#studySummary')
    p.close()
    print('PASS preference migration, invalid data and memory-only storage',flush=True)


def run(url):
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(channel='msedge')
        for base in [url] if url==PUBLIC else [url, (ROOT/'Alarm-Atlas.html').as_uri()]:
            page=browser.new_page(viewport={'width': 1440,'height': 900})
            page.set_default_timeout(12000)
            errors=[]
            page.on('pageerror', lambda ex:errors.append(str(ex)))
            check_choices(page,base)
            assert not errors, errors
            page.close()
            check_fallback(browser,base)
        browser.close()


if __name__=='__main__':
    with (nullcontext((PUBLIC,None)) if '--online' in sys.argv else local_site()) as (url, _):
        run(url)
