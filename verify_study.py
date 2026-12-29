"""Exercise the lab independently of the local standards and PPT copies."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def verify(page, width, filename):
    def click(selector):
        page.locator(selector).first.click()

    def snap(name):
        page.screenshot(path=f'检查/{name}-{width}.png')

    page.goto(Path(filename).resolve().as_uri())
    page.set_default_timeout(4500)
    assert page.locator('#world canvas').is_visible()
    assert page.evaluate('world.clientWidth===world.firstChild.clientWidth')
    snap('bench')
    for lesson in range(7):
        if not page.is_visible('#menu'):
            click('#catalog')
        click(f'[data-lesson="{lesson}"]')
        if not page.is_visible('#notes'):
            click('#toggleNotes')
        click('#depth button:first-child')
        click('#parts button:nth-child(2)')
        assert page.locator('#reader h3').inner_text()
        click('#depth button:nth-child(2)')
        assert page.locator('#reader .step').count()>=3
        if lesson==6:
            click('#home')
            snap('circle')
            click('#play')
            click('#reader [data-point="12"]')
            assert '12 号' in page.inner_text('#room')
            click('#top')
            snap('hemisphere')
        if lesson==1:
            click('#settings [data-key="route"][data-value="1"]')
            assert '消声室' in page.inner_text('#room')
            snap('acoustic')
        click('#depth button:nth-child(3)')
        assert '标准依据' in page.inner_text('#reader')
        if lesson==1:
            page.locator('[data-key="base"]').fill('1000')
            assert '4 个分量' in page.inner_text('#spectrum')
            page.locator('[data-key="rise"]').fill('40')
            assert '60.0 ms' in page.inner_text('#envelope')
        click('#depth button:nth-child(4)')
        click('#reader .answer')
        if '整改与复测' not in page.inner_text('#reader'):
            click('#reader [data-answer="1"]')
        assert '整改与复测' in page.inner_text('#reader')
        click('#record')
        assert page.is_visible('#sheet')
        if lesson==1:
            assert page.locator('input[data-field*="· td"]').count()==10
            assert page.locator('input[data-field*="· ts"]').count()==9
        if lesson==6:
            inputs=page.locator('#rows tbody tr').first.locator('input')
            assert inputs.count()==8
            for j in range(6):
                inputs.nth(j).fill('60')
            inputs.nth(6).fill('54')
            assert '60.0 / 最小差 6.0' in page.locator('.mean').first.inner_text()
            with page.expect_download() as download:
                click('#exportPractice')
            assert '教学练习' in download.value.path().read_text('utf8')
        page.keyboard.press('Escape')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click('#view')
    assert page.is_visible('#measurement')
    click('#view')
    click('#expand')
    page.keyboard.press('Escape')
    assert not page.locator('.expanded').count()
    click('nav button:last-child')
    if filename=='Alarm-Atlas.html':
        assert not page.evaluate('Boolean(window.sources)')
        page.fill('#query','示波器')
        assert page.locator('[data-lab="1"]').count()==1
    elif page.evaluate('Boolean(window.sources)'):
        page.select_option('#scope','2')
        page.fill('#query','频率计权')
        assert '讲者备注' in page.inner_text('#results')


with sync_playwright() as pw:
    Path('检查').mkdir(exist_ok=True)
    browser=pw.chromium.launch(channel='msedge',headless=True)
    for w,h,filename in [(1440,900,'index.html'),(390,844,'index.html'),(1280,800,'Alarm-Atlas.html')]:
        tab=browser.new_page(viewport={'width':w,'height':h})
        errors=[]
        tab.on('pageerror',lambda e: errors.append(str(e)))
        verify(tab,w,filename)
        assert not errors,errors
        print(w,'study passed')
        tab.close()
    browser.close()
