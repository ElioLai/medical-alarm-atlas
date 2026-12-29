from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge', headless=True)
    for w, h in [(1440, 900), (390, 844), (880, 740)]:
        page = browser.new_page(viewport={'width':w, 'height':h})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(3000)
        page.goto(Path('index.html').resolve().as_uri())
        Path('检查').mkdir(exist_ok=True)
        page.screenshot(path=f'检查/check-{w}.png')
        def check_width():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), w
        check_width()
        for i in range(7):
            if not page.is_visible('#menu'):
                page.click('#catalog')
            page.locator('#menu button').nth(i).click()
            page.click('#play')
            if i==6:
                assert '半球' in page.inner_text('#measurement')
                assert '达到' in page.inner_text('#summary')
            if i==3:
                assert '未超过' in page.inner_text('#summary')
            check_width()
            if i < 2:
                page.locator('#settings button').nth(2).click()
            page.click('#jump')
            assert page.locator('.hit').count()
            page.locator('nav button').first.click()
        page.locator('nav button').nth(2).click()
        page.click('[data-rule="6.8"]')
        assert page.locator('.hit').count()
        page.locator('nav button').last.click()
        if not Path('资料/search.js').is_file():
            assert '未加载资料' in page.inner_text('#reference')
            assert not errors, errors
            print(w, 'passed without private documents')
            page.close()
            continue
        assert page.locator('.hit').count()>=4
        check_width()
        for q in ['已确认','ALARM RESET','6.3.2']:
            page.fill('#query',q)
            assert page.locator('mark').count()
            check_width()
        assert not errors, errors
        print(w,'passed')
        page.close()
    browser.close()
