/* This entry point is included only in the hosted build. */
;(() => {
  const mode = matchMedia(
    '(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)'
  )
  const trigger = document.createElement('button')
  trigger.id = 'installApp'
  trigger.innerHTML = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg><span></span>`
  $('options').append(trigger)
  const guide = document.createElement('dialog')
  guide.id = 'installGuide'
  guide.setAttribute('aria-labelledby', 'installTitle')
  document.body.append(guide)
  let promptEvent = null
  let installed = false
  let offline = 'pending'

  function labelButton() {
    const name = tr('安装应用', 'Install app')
    trigger.hidden = installed || navigator.standalone === true || mode.matches
    trigger.title = name
    trigger.setAttribute('aria-label', name)
    trigger.lastElementChild.textContent = name
    trigger.dataset.short = tr('安装', 'Install')
  }
  labelButton()
  $('lang').addEventListener('click', labelButton)
  mode.addEventListener('change', labelButton)
  window.addEventListener('appinstalled', () => {
    installed = true
    promptEvent = null
    saveDisplayPreferences()
    labelButton()
    guide.close()
  })
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    promptEvent = event
    if (guide.open) renderGuide()
  })

  function instructions() {
    const ua = navigator.userAgent
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 0))
      return [
        'iPhone · iPad',
        tr('用 Safari 打开本页，轻点“共享”。', 'Open this page in Safari and tap Share.'),
        tr(
          '选择“添加到主屏幕”。如有“作为网页 App 打开”，请将其打开。',
          'Choose Add to Home Screen. Turn on Open as Web App if shown.'
        ),
        tr('轻点“添加”，从主屏幕打开。', 'Tap Add, then launch from the Home Screen.')
      ]
    if (/Android/.test(ua))
      return [
        'Android',
        tr('用 Chrome 打开本页，轻点右上角菜单。', 'Open this page in Chrome and tap the menu.'),
        tr(
          '选择“安装应用”或“添加到主屏幕”，再确认安装。',
          'Choose Install app or Add to Home screen and confirm installation.'
        )
      ]
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua))
      return [
        'Safari · macOS',
        tr(
          '在 macOS Sonoma 或更新版本的 Safari 中打开本页。',
          'Open this page in Safari on macOS Sonoma or later.'
        ),
        tr('选择“文件” → “添加到程序坞”，然后点“添加”。', 'Choose File → Add to Dock, then click Add.')
      ]
    return [
      'Chrome · Edge',
      tr(
        '在 Chrome 或 Edge 中打开本页，点击地址栏右侧的安装图标。',
        'Open this page in Chrome or Edge and select the install icon in the address bar.'
      ),
      tr(
        '也可以在浏览器菜单中查找“安装”或“应用”。若已安装，请从系统应用列表打开。',
        'You can also look for Install or Apps in the browser menu. If already installed, open Alarm Atlas from your apps.'
      )
    ]
  }

  function refreshStatus() {
    const status = $('offlineStatus')
    if (!status) return
    const labels = {
      pending: tr('正在准备离线课程…', 'Preparing offline lessons…'),
      ready: tr('七个实验已可离线使用', 'All seven labs are available offline'),
      failed: tr(
        '离线课程尚未就绪。请联网刷新，或检查浏览器的存储权限。',
        'Offline lessons are unavailable. Reconnect and reload, or check browser storage settings.'
      )
    }
    status.dataset.state = offline
    status.textContent = labels[offline]
  }

  function renderGuide() {
    const [platform, ...steps] = instructions()
    const close = tr('关闭', 'Close')
    guide.innerHTML = `<form method="dialog"><button title="${close}" aria-label="${close}">×</button></form>
      <div class="installBrand"><img src="icons/alarm.svg" alt="" width="58" height="58">
        <div><h2 id="installTitle">${tr('安装 Alarm Atlas', 'Install Alarm Atlas')}</h2>
        <div class="installSubtitle">${tr('医用报警测试 · 中英双语', 'Bilingual medical alarm labs')}</div></div>
      </div>
      <div id="offlineStatus" role="status"></div>
      ${
        promptEvent
          ? `<button class="primary" id="confirmInstall">${tr('安装应用', 'Install app')}</button>`
          : `<h3>${platform}</h3><ol>${steps.map((step) => '<li>' + step + '</li>').join('')}</ol>`
      }
      <p>${tr('离线可用的内容包括三维模型、课程和记录练习。关闭前请导出练习数据。', 'Offline content includes 3D models, lessons and worksheets. Export your entries before closing.')}</p>`
    refreshStatus()
    if (promptEvent) $('confirmInstall').onclick = install
  }

  async function install() {
    saveDisplayPreferences()
    if (promptEvent) {
      const request = promptEvent
      promptEvent = null
      guide.close()
      try {
        await request.prompt()
        return
      } catch {
        // The prompt may have expired. Keep the browser-specific steps available.
      }
    }
    showGuide()
  }

  function showGuide() {
    renderGuide()
    if (!guide.open) guide.showModal()
  }

  trigger.onclick = install
  // Shareable setup links explain installation without displaying a system prompt on arrival.
  if (query.get('install') === '1') {
    const url = new URL(location.href)
    url.searchParams.delete('install')
    history.replaceState(history.state, '', url)
    if (!trigger.hidden) showGuide()
  }
  guide.addEventListener('click', (event) => {
    if (event.target !== guide) return
    const { left, right, top, bottom } = guide.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
      guide.close()
  })

  async function prepareOffline() {
    try {
      if (!('serviceWorker' in navigator)) throw new Error('Service worker unavailable')
      const registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none'
      })
      if (registration.scope !== new URL('./', location.href).href) throw new Error('Unexpected scope')
      // serviceWorker.ready never rejects when the first download fails.
      const worker = registration.installing || registration.waiting
      if (!registration.active && worker) {
        await new Promise((resolve, reject) => {
          function changed() {
            if (worker.state === 'activated') resolve()
            else if (worker.state === 'redundant') reject(new Error('Offline download failed'))
            else return
            worker.removeEventListener('statechange', changed)
          }
          worker.addEventListener('statechange', changed)
          changed()
        })
      }
      if (!registration.active || !(await caches.match(new URL('index.html', registration.scope)))) {
        throw new Error('Offline lessons missing')
      }
      offline = 'ready'
    } catch {
      offline = 'failed'
    }
    refreshStatus()
  }
  prepareOffline()
})()
