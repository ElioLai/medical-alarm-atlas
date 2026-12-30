"""Release checks for the browser ZIP and the actual standalone Windows host.

Run from the project root after build_portable.py. The isolated desktop test
uses Playwright and pywin32. It never connects to the user's normal browser.
"""
from contextlib import contextmanager
from datetime import date
import gzip
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from urllib.request import urlopen
from zipfile import ZipFile

from build_portable import ROOT, OUTPUT, FILES, get_package, make_resources
from verify_public import check_file


def verify_files():
    assert {p.name for p in OUTPUT.iterdir()} == FILES
    course = (ROOT / 'Alarm-Atlas.html').read_bytes()
    assert (OUTPUT / 'Alarm-Atlas.html').read_bytes() == course
    check_file('Alarm-Atlas.html', course, public=True)
    with ZipFile(OUTPUT / 'Alarm-Atlas-HTML.zip') as z:
        assert sorted(z.namelist()) == ['Alarm-Atlas.html', 'README.txt']
        assert z.testzip() is None and z.read('Alarm-Atlas.html') == course
        notes = z.read('README.txt')
        check_file('README.txt', notes, public=True)
    version = date.fromisoformat(notes.decode('utf-8-sig').splitlines()[0][-10:])
    # Compare each embedded compressed resource to a fresh build from known inputs.
    exe = (OUTPUT / 'Alarm-Atlas.exe').read_bytes()
    assert exe.startswith(b'MZ')
    with get_package(offline=True) as sdk:
        resources = make_resources(sdk, course, version.isoformat())
    for name, data in resources.items():
        assert gzip.compress(data, compresslevel=9, mtime=0) in exe, name
    print('PASS public HTML matches browser ZIP and EXE, SDK files and notices verified', flush=True)


def verify_browser(pw, folder, channel='msedge'):
    with ZipFile(OUTPUT / 'Alarm-Atlas-HTML.zip') as z:
        html = Path(z.extract('Alarm-Atlas.html', folder))
    browser = pw.chromium.launch(channel=channel, headless=True, args=['--mute-audio'])
    try:
        p = browser.new_page(offline=True, viewport={'width': 1280, 'height': 800})
        requests = []
        p.on('request', lambda r: requests.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
        # First open the file exactly as a recipient would, with no query parameters.
        p.goto(html.as_uri())
        assert p.is_visible('#world canvas') and p.locator('#menu [data-lesson]').count() == 8
        p.click('#menu [data-lesson="6"]')
        assert p.locator('#depth button').count() == 4
        p.click('#depth button:nth-child(4)')
        p.reload()
        assert p.evaluate('[lesson, depth]') == [6, 3]
        p.goto(html.as_uri() + '?lang=en&std=iec22&lab=2&case=fatigue')
        assert p.is_visible('#caseLab[open]') and p.input_value('#casePicker') == 'fatigue'
        assert not p.locator('#portableButton, #localAlarmArchive').count()
        assert p.locator('#menu [data-lesson]').count() == 8 and p.is_visible('#world canvas')
        p.click('[data-case-lang]')
        assert '疲劳' in p.inner_text('#caseBody')
        assert not requests, requests
        print('PASS', channel, 'offline HTML, progress, bilingual cases, 3D, no web requests', flush=True)
    finally:
        browser.close()


def windows(pid):
    import win32gui
    import win32process
    found = []
    def visit(hwnd, _):
        if win32process.GetWindowThreadProcessId(hwnd)[1] == pid and win32gui.IsWindowVisible(hwnd):
            found.append((hwnd, win32gui.GetClassName(hwnd), win32gui.GetWindowText(hwnd)))
    win32gui.EnumWindows(visit, None)
    return found


def close_host(pid):
    import win32gui
    import win32con
    for hwnd, kind, title in windows(pid):
        if kind.startswith('WindowsForms10.Window') and title.startswith('Alarm Atlas'):
            # SC_CLOSE follows the same route as the title-bar X. A bare WM_CLOSE
            # is classified by WinForms as a task-manager termination request.
            win32gui.PostMessage(hwnd, win32con.WM_SYSCOMMAND, win32con.SC_CLOSE, 0)


@contextmanager
def host(pw, folder):
    import win32gui
    import win32con
    # Only this temporary copy has a loopback debugging endpoint and a disposable profile.
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    profile = folder.parent / 'Test profile'
    address = f'127.0.0.1:{port}'
    env = dict(os.environ, WEBVIEW2_USER_DATA_FOLDER=str(profile),
               WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=(
                   f'--remote-debugging-port={port} --remote-debugging-address=127.0.0.1 '
                   '--mute-audio --disable-background-networking '
                   '--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE localhost"'))
    proc = subprocess.Popen([str(folder / 'Alarm-Atlas.exe')], cwd=folder, env=env)
    try:
        deadline = time.monotonic() + 40
        while time.monotonic() < deadline and proc.poll() is None:
            if any(kind == '#32770' for _, kind, _ in windows(proc.pid)):
                raise RuntimeError('WebView2 host could not start')
            try:
                with urlopen(f'http://{address}/json/list', timeout=1) as res:
                    targets = json.load(res)
                if any(t.get('url','').startswith('https://alarm-atlas.invalid/') for t in targets):
                    break
            except OSError:
                pass
            time.sleep(.2)
        else:
            raise RuntimeError('Timed out waiting for the temporary desktop host')
        with urlopen(f'http://{address}/json/version', timeout=3) as res:
            ws = json.load(res)['webSocketDebuggerUrl']
        assert ws.startswith(f'ws://{address}/')
        browser = pw.chromium.connect_over_cdp(ws, timeout=20000)
        p = next(page for ctx in browser.contexts for page in ctx.pages
                 if page.url.startswith('https://alarm-atlas.invalid/'))
        p.set_default_timeout(15000)
        p.wait_for_selector('#portableButton')
        assert p.evaluate('window.sources == null && !document.getElementById("localAlarmArchive")')
        assert p.is_visible('#world canvas')
        yield p, proc
    finally:
        if proc.poll() is None:
            close_host(proc.pid)
            for _ in range(12):
                if proc.poll() is not None:
                    break
                for hwnd, kind, _ in windows(proc.pid):
                    if kind == '#32770':
                        win32gui.PostMessage(hwnd, win32con.WM_COMMAND, win32con.IDCANCEL, 0)
                time.sleep(.25)
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=10)
        # Let WebView2 finish flushing the disposable profile.
        time.sleep(.5)


def verify_worksheet(p, proc, folder):
    import win32con
    import win32gui
    p.click('#record')
    field = p.locator('#rows input').first
    field.fill('practice-test-428')
    p.click('#closeSheet')
    assert p.evaluate('pendingSheets.size') == 1
    close_host(proc.pid)
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline and proc.poll() is None:
        dialog = next((h for h, kind, title in windows(proc.pid)
                       if kind == '#32770' and title == 'Alarm Atlas'), None)
        if dialog and win32gui.GetDlgItem(dialog, win32con.IDNO):
            win32gui.PostMessage(dialog, win32con.WM_COMMAND, win32con.IDNO, 0)
            break
        time.sleep(.1)
    else:
        raise AssertionError('The window did not warn about the unsaved worksheet')
    p.click('#record')
    assert field.input_value() == 'practice-test-428'
    # Redirect this temporary WebView's download to the isolated test directory.
    downloads = folder / 'exports'
    downloads.mkdir()
    cdp = p.context.browser.new_browser_cdp_session()
    cdp.send('Browser.setDownloadBehavior', dict(behavior='allow', downloadPath=str(downloads)))
    p.click('#exportPractice')
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        csv = next(downloads.glob('*.csv'), None)
        if csv and 'practice-test-428' in csv.read_text('utf-8-sig'):
            break
        p.wait_for_timeout(100)
    else:
        raise AssertionError('The exported worksheet did not contain the practice entry')
    assert p.evaluate('pendingSheets.size') == 0
    p.click('#closeSheet')
    print('PASS cancel close preserves entries and CSV exports to a local file', flush=True)


def verify_desktop(pw, folder):
    from verify_concepts import visual, preset, event_paths, newer_terms, close
    from verify_sounds import PROBE, assert_groups
    base = 'https://alarm-atlas.invalid/'
    run = folder / '独立 运行 #8'
    run.mkdir()
    shutil.copyfile(OUTPUT / 'Alarm-Atlas.exe', run / 'Alarm-Atlas.exe')
    errors = []
    with host(pw, run) as (p, proc):
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:'))
             and not r.url.startswith(base) else None)
        p.context.set_offline(True)
        p.goto(base + '?lang=zh&std=yy&lab=0&multi=1')
        p.wait_for_selector('#portableButton')
        visual(p)
        preset(p, base, desktop=True)
        event_paths(p)
        newer_terms(p)
        close(p)
        p.click('#menu [data-lesson="6"]')
        assert p.is_visible('#world canvas')
        p.evaluate('(' + PROBE + ')()')
        p.click('#listen')
        assert_groups(p, generated=True)
        p.click('#soundPlay')
        # WebView2 disallows dynamic eval in the course, including Playwright's wait_for_function.
        deadline = time.monotonic() + 10
        while not p.evaluate('played.length === 1 && audible()'):
            if time.monotonic() >= deadline:
                raise AssertionError('No non-zero audio samples at the playback output')
            p.wait_for_timeout(40)
        p.click('#soundStop')
        p.keyboard.press('Escape')
        p.click('#menu [data-lesson="7"]')
        p.click('#reset')
        p.click('#play')
        p.click('#play')
        p.click('#depth button:nth-child(3)')
        assert p.evaluate('state.limit === 2 && state.saved === 1')
        p.click('#portableButton')
        assert p.inner_text('#saveOfflineHtml') == 'Save HTML copy'
        assert 'Microsoft.Web.WebView2' in p.text_content('#portableCard pre')
        p.click('#portableCard button')
        close_host(proc.pid)
        assert proc.wait(timeout=15) == 0
        assert not errors, errors
        assert [path.name for path in run.iterdir()] == ['Alarm-Atlas.exe']
        print('PASS Windows single EXE, isolated folder, four levels, tray-free exit, sound gain output', flush=True)

    with host(pw, run) as (p, proc):
        assert p.evaluate('[lesson, depth, edition, isEn, state.limit, state.saved]') == [
            7, 2, 'iec22', True, 2, 1]
        assert p.locator('#menu [data-lesson]').count() == 8
        verify_worksheet(p, proc, folder)
        close_host(proc.pid)
        assert proc.wait(timeout=15) == 0
        print('PASS second launch restores language, edition, lab, level and settings', flush=True)


if __name__ == '__main__':
    verify_files()
    if '--files-only' not in sys.argv:
        from playwright.sync_api import sync_playwright
        with TemporaryDirectory(prefix='atlas-test-', ignore_cleanup_errors=True) as temp:
            with sync_playwright() as pw:
                verify_browser(pw, Path(temp))
                if '--chrome' in sys.argv:
                    verify_browser(pw, Path(temp), 'chrome')
                verify_desktop(pw, Path(temp))
