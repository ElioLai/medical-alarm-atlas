/* Only the hosted build has this application panel. Keep it accessible after installation. */
;(() => {
  const mode = matchMedia(
    '(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)'
  )
  const trigger = document.createElement('button')
  trigger.id = 'installApp'
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.setAttribute('aria-controls', 'installGuide')
  $('options').append(trigger)
  const guide = document.createElement('dialog')
  guide.id = 'installGuide'
  guide.setAttribute('aria-labelledby', 'installTitle')
  document.body.append(guide)
  let promptEvent = null
  let installed = false
  let approvedChange = null
  const inApp = () => installed || navigator.standalone === true || mode.matches
  const isUpdate = (state) => ['waiting', 'reload', 'applying'].includes(state.phase)
  const title = () =>
    inApp() ? tr('应用与离线使用', 'App & offline access') : tr('安装与离线使用', 'Install & offline access')
  const manager = createOfflineManager(render, () => {
    if (approvedChange === worksheetChanges && guide.open) {
      progress.remember()
      location.reload()
    }
    approvedChange = null
  })

  function labelButton(state) {
    const update = isUpdate(state)
    const action = update ? 'update' : !state.online ? 'offline' : inApp() ? 'app' : 'install'
    const options = {
      update: [tr('更新', 'Update'), 'M20 10a8 8 0 1 0-2 7M20 4v6h-6'],
      offline: [tr('离线', 'Offline'), 'M3 3l18 18M8 8a5 5 0 0 0-2 9h10M11 5a6 6 0 0 1 7 5 4 4 0 0 1 3 6'],
      app: [tr('应用', 'App'), 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
      install: [
        tr('安装应用', 'Install app'),
        'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4'
      ]
    }
    const [label, path] = options[action]
    const name = action === 'install' ? label : label + ' · ' + title()
    trigger.dataset.mode = action
    trigger.title = title()
    trigger.setAttribute('aria-label', name)
    trigger.dataset.short = action === 'install' ? tr('安装', 'Install') : label
    trigger.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span>`
  }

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

  async function promptInstall() {
    const request = promptEvent
    promptEvent = null
    if (!request) return
    progress.remember()
    try {
      const choice = await request.prompt()
      if (choice?.outcome === 'accepted') guide.close()
    } catch {
      // If the browser prompt expires, keep manual steps within reach.
    }
    if (guide.open) installSection()
  }

  function installSection() {
    $('installTitle').textContent = title()
    const block = $('installSteps')
    block.hidden = inApp()
    if (block.hidden) return
    const [platform, ...steps] = instructions()
    block.innerHTML = `${promptEvent ? '<button class="primary" id="confirmInstall">' + tr('安装应用', 'Install app') + '</button>' : ''}
      <details ${promptEvent ? '' : 'open'}><summary>${tr('手动安装', 'Install manually')} · ${platform}</summary>
      <ol>${steps.map((step) => '<li>' + step + '</li>').join('')}</ol></details>`
    if (promptEvent) $('confirmInstall').onclick = promptInstall
  }

  function render(state) {
    labelButton(state)
    if (!guide.open) return
    const { online, phase, cache, missing, total } = state
    const update = isUpdate(state)
    const waiting = phase === 'waiting'
    const unsupported = phase === 'unsupported'
    const working = phase === 'applying'
    const unavailable = tr(
      '浏览器无法使用离线存储。请在允许存储的普通窗口中打开。',
      'Offline storage is unavailable. Open a regular browser window with site storage enabled.'
    )
    const cacheLabels = {
      pending: tr('正在核对离线内容…', 'Checking offline files…'),
      ready: tr('离线可用', 'Ready offline'),
      staged: tr('新版离线文件已备妥', 'Offline update ready'),
      failed: tr('离线内容未就绪', 'Offline files incomplete')
    }
    $('connection').textContent = online ? tr('在线', 'Online') : tr('离线', 'Offline')
    $('connection').dataset.online = String(online)
    $('offlineStatus').dataset.state = cache
    $('cacheTitle').textContent = cacheLabels[cache]
    const count =
      total && missing ? tr('缺少或需修复 ' + missing + ' 个文件。', missing + ' file(s) need repair. ') : ''
    $('cacheNote').textContent =
      cache === 'ready'
        ? tr(
            `已保存 ${lessons.length} 个实验、三维模型、中英文课程和辨析案例。`,
            `All ${lessons.length} labs, 3D models, bilingual lessons and cases are saved.`
          )
        : cache === 'staged'
          ? tr('启用新版后，即可离线使用当前课程。', 'Apply the update to use these lessons offline.')
          : cache === 'pending'
            ? tr('正在逐项检查课程和应用文件。', 'Checking lessons and app files on this device.')
            : unsupported
              ? unavailable
              : count +
                (online
                  ? tr('请重试检查，或确认已允许网站存储。', 'Try again or check storage permissions.')
                  : tr('联网后将自动补齐。', 'Reconnect to repair the cache.'))
    const messages = {
      checking: tr('正在检查更新…', 'Checking for updates…'),
      current: tr('已是最新版本', 'Up to date'),
      failed: tr('更新检查未完成，请重试。', 'Update check failed. Try again.'),
      unsupported: tr('当前环境不支持更新', 'Updates unavailable'),
      offline: tr('恢复联网后自动检查更新', 'Updates will be checked when online'),
      waiting: tr('新版已下载，可在演示结束后启用。', 'Update downloaded. Switch when ready.'),
      reload: tr('另一窗口已启用新版，请适时刷新。', 'Another window updated. Reload when ready.'),
      applying: tr('正在启用新版…', 'Applying update…')
    }
    $('updateState').textContent =
      state.applyError && update && !working
        ? tr('新版仍未就绪，请联网重试。', 'Update unavailable. Reconnect and retry.')
        : messages[phase]
    $('updateRow').dataset.phase = phase
    $('lastCheck').textContent =
      state.checked && !update
        ? tr('上次检查 ', 'Last checked ') +
          new Date(state.checked).toLocaleString(tr('zh-CN', 'en'), {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        : ''
    const action = $('checkUpdate')
    action.disabled = unsupported || working || phase === 'checking' || (!update && !online)
    action.classList.toggle('primary', update)
    action.textContent = update
      ? waiting || working
        ? tr('启用新版', 'Update now')
        : tr('刷新使用新版', 'Reload')
      : cache === 'failed' && !unsupported
        ? tr('检查并修复', 'Check & repair')
        : tr('检查更新', 'Check for updates')
    if (!update) $('draftGuard').hidden = true
  }

  function apply() {
    approvedChange = worksheetChanges
    $('draftGuard').hidden = true
    void manager.apply()
  }

  function checkOrUpdate() {
    if (!isUpdate(manager.state)) return manager.check()
    if (!pendingSheets.size) return apply()
    $('draftWarning').textContent = tr(
      '有 ' + pendingSheets.size + ' 份练习尚未导出。刷新会清空本窗口的所有练习输入。',
      'You have ' +
        pendingSheets.size +
        ' unexported worksheet(s). Reloading clears all entries in this window.'
    )
    $('draftGuard').hidden = false
    $('reviewDraft').focus()
  }

  function showGuide() {
    const close = tr('关闭', 'Close')
    const context = [
      editionName(),
      lessons[lesson][0],
      $('depth').children[depth].textContent,
      lesson === 6 ? modelWords()[state.kind] + ' · P' + state.point : scenePart(activePart)[0]
    ].join(' · ')
    guide.innerHTML = `<form method="dialog"><button title="${close}" aria-label="${close}">×</button></form>
    <div class="installBrand">
      <img src="icons/alarm.svg" alt="" width="50" height="50">
      <div><h2 id="installTitle"></h2><div class="installSubtitle">Alarm Atlas · ${manager.state.revision.slice(0, 8)}</div></div>
    </div>
    <div id="offlineStatus" role="status">
      <div><b id="cacheTitle"></b><span id="connection"></span></div><p id="cacheNote"></p>
    </div>
    <div id="updateRow"><div><b id="updateState" role="status"></b><small id="lastCheck"></small></div>
      <button id="checkUpdate"></button></div>
    <div id="draftGuard" hidden><p id="draftWarning" role="alert"></p>
      <button id="reviewDraft">${tr('先查看练习', 'Review worksheet')}</button>
      <button id="discardDraft">${tr('放弃并刷新', 'Discard and reload')}</button></div>
    <div id="studySummary"><b>${progress.persistent ? tr('已记住学习位置', 'Saved on this device') : tr('学习位置仅本次有效', 'Session only')}</b>
      <p>${escapeText(context)}</p>
      <small>${tr('练习输入只保留在本页，关闭前请导出。', 'Worksheet entries last only on this page. Export before closing.')}</small></div>
    <div id="installSteps"></div>`
    $('checkUpdate').onclick = checkOrUpdate
    $('reviewDraft').onclick = () => {
      guide.close()
      openPendingSheet()
    }
    $('discardDraft').onclick = apply
    installSection()
    guide.showModal()
    guide.scrollTop = 0
    render(manager.state)
  }

  function refreshInstall() {
    labelButton(manager.state)
    if (guide.open) installSection()
  }
  document.addEventListener('atlas-language-change', refreshInstall)
  mode.addEventListener('change', refreshInstall)
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    promptEvent = event
    refreshInstall()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    promptEvent = null
    refreshInstall()
    guide.close()
  })
  trigger.onclick = showGuide
  guide.addEventListener('close', () => {
    approvedChange = null
  })
  guide.addEventListener('click', (event) => {
    if (event.target !== guide) return
    const { left, right, top, bottom } = guide.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
      guide.close()
  })
  manager.start()
  if (query.get('install') === '1') {
    const url = new URL(location.href)
    url.searchParams.delete('install')
    history.replaceState(history.state, '', url)
    showGuide()
  }
})()
