/* The interface language and the test method are independent choices. */
const query = new URLSearchParams(location.search)
const preferenceKey = 'alarm-atlas:display'
const appLaunch =
  query.get('launch') === 'app' || navigator.standalone || matchMedia('(display-mode: standalone)').matches
function displayPreferences() {
  if (!appLaunch) return {}
  try {
    return JSON.parse(localStorage.getItem(preferenceKey)) || {}
  } catch {
    return {}
  }
}
function saveDisplayPreferences() {
  if (!/^https?:$/.test(location.protocol)) return
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({ lang: tr('zh', 'en'), std: edition }))
  } catch {
    // A storage restriction must not prevent installation or changing language.
  }
}
const previousDisplay = displayPreferences()
let isEn = (query.get('lang') || previousDisplay.lang) === 'en'
const initialEdition = query.get('std') || previousDisplay.std
let edition = ['yy', 'iec21', 'iec22'].includes(initialEdition) ? initialEdition : 'yy'
const tr = (zh, en) => (isEn ? en : zh)
const isH = () => edition === 'iec22'
const editionName = () =>
  ({
    yy: 'YY 9706.108—2021',
    iec21: 'IEC 60601-1-8 Ed. 2.1',
    iec22: 'IEC 60601-1-8 Ed. 2.2'
  })[edition]
const editionRef = () =>
  ({
    yy: 'GB/T 3767—2016 · F.1',
    iec21: 'ISO 3744:2010 · F.1',
    iec22: 'TRF 60601-1-8H · ISO 3744:2010 · B.1'
  })[edition]
const levelWords = () => tr(['高', '中', '低'], ['High', 'Medium', 'Low'])
const timeWords = () => tr(['立即', '即时', '延迟'], ['Immediate', 'Prompt', 'Delayed'])
const modelWords = () => tr(['台车式超声仪', '便携监护仪'], ['Ultrasound cart', 'Portable monitor'])
const alarmWords = () =>
  tr(
    ['正常输出', '定时暂停期间', '无限期声音关闭期间', '已确认当前状态后'],
    [
      'Normal output',
      'Audio paused for a set time',
      'Audio off indefinitely',
      'Existing condition acknowledged'
    ]
  )

function localizeFrame() {
  document.documentElement.lang = tr('zh-CN', 'en')
  document.title = tr('Alarm Atlas · 医用报警系统', 'Alarm Atlas · Medical alarm systems')
  const text = {
    catalog: ['☰ 实验目录', '☰ Labs'],
    reset: ['↺ 重置实验', '↺ Reset'],
    labels: ['标注', 'Labels'],
    top: ['俯视', 'Top'],
    home: ['复位视角', 'Home'],
    observer: ['观察视角', 'Observer'],
    record: ['记录练习', 'Worksheet'],
    jump: ['查看条款', 'Clause'],
    toggleNotes: ['组件解说', 'Guide'],
    lang: ['English', '中文'],
    guideTitle: ['组件解说', 'Lab guide'],
    adult: ['成人　床位 08', 'Adult · Bed 08'],
    closeSheet: ['关闭 ×', 'Close ×']
  }
  for (const [id, labels] of Object.entries(text)) $(id).textContent = tr(...labels)
  const attrs = {
    std: ['测量依据版本', 'Test edition'],
    lang: ['切换至英文', 'Switch to Chinese'],
    expand: ['切换放大场景', 'Expand or restore scene'],
    dismiss: ['收起组件解说', 'Hide lab guide'],
    minus: ['缩小', 'Zoom out'],
    plus: ['放大', 'Zoom in'],
    speed: ['演示速度', 'Playback speed']
  }
  for (const [id, labels] of Object.entries(attrs)) $(id).setAttribute('aria-label', tr(...labels))
  $('expand').title = tr('放大场景', 'Expand scene')
  $('std').value = edition
  $('std').title = editionName()
  const headings = tr(
    ['互动实验室', '规则对照', '标准全景', '资料检索'],
    ['Labs', 'Clauses', 'Standards', 'Search']
  )
  const depthLabels = tr(['入门', '布置', '原理', '整改'], ['Basics', 'Setup', 'Theory', 'Fixes'])
  tabs.forEach((btn, i) => (btn.textContent = headings[i]))
  ;[...$('depth').children].forEach(
    (button, i) => (button.textContent = 'L' + (i + 1) + ' ' + depthLabels[i])
  )
  const select = $('std')
  select.options[0].textContent = 'YY 9706.108'
  select.options[1].textContent = 'IEC 2.1 · 2012'
  select.options[2].textContent = 'IEC 2.2 · TRF H'
  const canvas = $('world').querySelector('canvas')
  if (canvas)
    canvas.setAttribute(
      'aria-label',
      tr(
        '三维实验场景。拖动旋转，滚轮缩放，方向键旋转，Home 复位。',
        '3D lab. Drag or use arrow keys to orbit. Scroll to zoom. Home resets the view.'
      )
    )
}

function syncAddress() {
  const url = new URL(location.href)
  url.searchParams.set('lang', tr('zh', 'en'))
  url.searchParams.set('std', edition)
  if (lesson === 6) {
    url.searchParams.set('spl', state.kind ? 'portable' : 'cart')
    url.searchParams.set('point', state.point)
    if (state.kind && !isH()) url.searchParams.set('hc', state.hc)
    else url.searchParams.delete('hc')
    url.searchParams.delete('lab')
  } else {
    for (const key of ['spl', 'point', 'hc']) url.searchParams.delete(key)
    url.searchParams.set('lab', lesson)
  }
  if (url.href !== location.href) {
    try {
      history.replaceState(null, '', url)
    } catch {
      /* File URLs may block history changes. */
    }
  }
}
