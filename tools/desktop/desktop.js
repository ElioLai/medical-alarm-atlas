(() => {
  // This view is injected only in the desktop host. The shareable HTML is unchanged.
  if (document.getElementById('portableButton')) return true
  if (!document.querySelector('#menu [data-lesson]')) return false
  const notices = __NOTICES__
  const css = document.createElement('style')
  css.textContent = `
    #portableButton {
      color: #0758b2; background: #f1f7ff; border-color: #c9dfff; white-space: nowrap;
      font-size: 14px; font-weight: 600; display: flex; gap: 6px; align-items: center; padding: 7px 10px;
    }
    #portableButton span { font: inherit; color: inherit }
    #portableButton:hover { background: #e4f0ff; border-color: #8ebffa }
    #portableCard {
      width: min(466px,93vw); max-height: 89dvh; color: var(--ink); padding: 25px;
      background: white; border: 1px solid var(--line); border-radius: 17px;
      box-shadow: 0 20px 88px #102a4938; line-height: 1.6;
    }
    #portableCard::backdrop { background: #0d254a63 }
    #portableCard .portableHeader { display: flex; align-items: center; gap: 13px }
    #portableCard .portableHeader div { flex: 1 }
    #portableCard .portableHeader b { color: #112746; font-size: 20px }
    #portableCard .portableHeader small { display: block; color: #50647e }
    #portableCard button { font-size: 21px; border: 0; padding: 2px 10px; align-self: flex-start }
    #portableCard p { color: #46576e; line-height: 1.65; margin: 17px 0; font-size: 14px }
    #portableCard .transfer { border-radius: 12px; padding: 17px 18px; background: #f1f7ff }
    #portableCard .transfer p { margin: 5px 0 13px }
    #portableCard .transfer a {
      display: inline-flex; align-items: center; gap: 7px; border-radius: 8px; padding: 8px 15px;
      color: white; background: #0064cc; font-weight: 600; font-size: 14px; text-decoration: none;
    }
    #portableCard .transfer a:hover { background: #004caa }
    #portableCard details { margin: 0; background: transparent; padding: 0; font-size: 13px }
    #portableCard pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12px; line-height: 1.6 }
    @media (max-width: 1020px) {
      #portableButton { justify-content: center; width: 34px; height: 33px; padding: 0 }
      #portableButton span { display: none }
    }
    @media (max-width: 460px) {
      #options { gap: 4px }
      header strong { font-size: 16px; gap: 4px }
    }`
  document.head.append(css)
  const button = document.createElement('button')
  button.id = 'portableButton'
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-controls', 'portableCard')
  button.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
    <rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4M8 10l3 3 5-6"/>
    </svg><span></span>`
  $('options').append(button)
  const card = document.createElement('dialog')
  card.id = 'portableCard'
  card.setAttribute('aria-labelledby', 'portableTitle')
  document.body.append(card)
  const label = () => {
    const text = tr('离线版', 'Offline')
    button.querySelector('span').textContent = text
    button.title = tr('离线版与分享', 'Offline edition and sharing')
    button.setAttribute('aria-label', button.title)
  }
  document.addEventListener('atlas-language-change', label)
  label()
  button.onclick = () => {
    card.innerHTML = `<div class="portableHeader">
      <img alt="" width="52" height="52" src="${document.querySelector('.appLogo').src}">
      <div><b id="portableTitle">Alarm Atlas</b>
      <small>${tr('Windows 离线版', 'Windows offline edition')} · __VERSION__</small></div>
      <button aria-label="${tr('关闭','Close')}" autofocus>×</button>
      </div>
      <p>${tr(`已内置 ${lessons.length} 个实验、三维模型、中英文课程和合成报警音。只有主动打开外部资料链接时才需要联网。`,
        `All ${lessons.length} labs, 3D models, bilingual lessons and synthesized sounds are included. External references require an internet connection.`)}</p>
      <div class="transfer"><b>${tr('分享给同事', 'Share with a colleague')}</b>
      <p>${tr('另存一份可双击打开的单文件网页。副本不含你的进度、练习记录、导入的声音或资料原件。',
        'Save a standalone web page. The copy contains no progress, worksheet entries, imported audio or source documents.')}</p>
      <a id="saveOfflineHtml" href="/Alarm-Atlas.html" target="_blank" rel="noopener noreferrer">
        <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
        ${tr('另存单文件网页', 'Save HTML copy')}</a></div>
      <p>${tr('学习进度保存在当前 Windows 账户。换电脑前请导出练习。更新时关闭应用，换用新版 EXE 即可。',
        'Progress stays with this Windows account. Export your practice before changing computers. To update, close the app and replace the EXE.')}</p>
      <details><summary>${tr('许可和第三方声明', 'Licences and third-party notices')}</summary><pre></pre></details>`
    card.querySelector('pre').textContent = notices
    card.querySelector('button').onclick = () => card.close()
    card.showModal()
    card.scrollTop = 0
  }
  return true
})()
