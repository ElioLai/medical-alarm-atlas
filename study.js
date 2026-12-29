let activePart = 0,
  depth = 0,
  verdict = null,
  labScene = null
try {
  labScene = createLabScene()
} catch (error) {
  console.warn('WebGL unavailable', error)
}
let spatial = !!labScene
const workspace = $('workspace')
const pointIds = () => (state.kind ? [2, 4, 6, 8, 10, 12] : [1, 3, 5, 7])
const step = (title, body) => '<div class="step"><b>' + title + '</b><p>' + body + '</p></div>'
function choosePart(i) {
  activePart = i
  workspace.classList.remove('quiet')
  refreshStudy()
  $('notes').scrollTop = 0
}
function envelope() {
  const s = state
  const tr = (s.ms * s.rise) / 100,
    tf = s.fall
  const hasGap = pulses.length > 1
  const scale = 268 / (1.25 * (tr + tf) + s.ms)
  const start = 24 + tr * 1.125 * scale,
    end = start + s.ms * scale
  const pts = [
    [24, 95],
    [start + tr * 0.125 * scale, 25],
    [end - tf * 0.125 * scale, 25],
    [end + tf * 1.125 * scale, 95]
  ]
  const message = !hasGap
    ? '单脉冲不展示群内间隔约束。'
    : tr + tf > s.gap
      ? 'tr + tf 超过首段 ts，试减小边沿时间。'
      : '首段 ts 剩余 ' + (s.gap - tr - tf).toFixed(1) + ' ms。'
  return (
    '<b>单脉冲包络 · 读图练习</b><svg viewBox="0 0 320 112" font-size="11">' +
    '<path d="M18 32H304 M18 88H304" stroke="#a0b6cb" stroke-dasharray="3 3"/><text y="35">90</text><text y="91">10</text>' +
    '<polyline points="' +
    pts.map((p) => p.join(',')).join(' ') +
    '" fill="none" stroke="#0572bc" stroke-width="2"/>' +
    '<path d="M' +
    start +
    ' 95V17H' +
    end +
    'V95" fill="none" stroke="#047d76"/><text x="' +
    (start + end) / 2 +
    '" y="12" text-anchor="middle">td ' +
    s.ms +
    ' ms</text></svg>' +
    slider('rise', 'tr 占 td', 10, 40, 5, '%') +
    slider('fall', 'tf', 5, 100, 5, ' ms') +
    '<p>上升 10%→90% 为 ' +
    tr.toFixed(1) +
    ' ms，下降 90%→10% 为 ' +
    tf +
    ' ms。两个 90% 交点之间为 td。' +
    message +
    ' 另查脉冲不得重叠。</p>'
  )
}
function spectrum() {
  const f = state.base
  const peaks = Array.from({ length: state.harmonics }, (_, i) => f * (i + 1))
  const bars = peaks
    .map((hz, i) => {
      const x = (hz / 4000) * 288 + 14
      return hz > 4000
        ? ''
        : '<path d="M' +
            x +
            ' 96V' +
            (18 + 12 * i) +
            '" stroke="#0079ac" stroke-width="5"/><text x="' +
            x +
            '" y="' +
            (13 + 12 * i) +
            '" text-anchor="middle">' +
            hz +
            '</text>'
    })
    .join('')
  return (
    '<div class="formula"><b>模拟线谱 · Hz</b><svg viewBox="0 0 322 118" font-size="10"><path d="M14 8V96H307" fill="none" stroke="#879bb1"/>' +
    bars +
    '<text x="12" y="112">0</text><text x="282" y="112">4000</text></svg>' +
    slider('base', '基频', 150, 1000, 50, ' Hz') +
    slider('harmonics', '模拟分量数（含基频）', 1, 7, 1, '') +
    '<p>300–4000 Hz 内 ' +
    peaks.filter((x) => x >= 300 && x <= 4000).length +
    ' 个分量。150–4000 Hz 内另有 ' +
    peaks.slice(1).filter((x) => x <= 4000).length +
    ' 个附加峰。示意峰高，无实测幅值。</p></div>'
  )
}
function principle() {
  const s = state
  const examples = [
    s.level === 2
      ? '常亮，亮占比 100%。'
      : 'T = ' + (1000 / s.hz).toFixed(1) + ' ms　亮 ' + ((10 * s.duty) / s.hz).toFixed(1) + ' ms',
    'td = ' + s.ms + ' ms　tr 范围 ' + (s.ms * 0.1).toFixed(1) + '–' + (s.ms * 0.4).toFixed(1) + ' ms。',
    '当前选择：' + ['立即', '即时', '延迟'][s.time] + '。' + $('summary').textContent,
    s.a + ' + ' + s.b + ' = ' + (s.a + s.b) + ' s。' + $('summary').textContent,
    '当前观察' + (s.event ? '新发 B' : '已有 A') + '，' + $('output').textContent + '。',
    $('summary').textContent,
    'ΔL = ' + s.a + ' − ' + s.b + ' = ' + (s.a - s.b) + ' dB。等权平均示例见记录练习。'
  ]
  return (
    '<div class="formula">' +
    examples[lesson] +
    '</div>' +
    (lesson === 1
      ? '<div id="envelope" class="formula">' +
        envelope() +
        '</div>' +
        step(
          '从时域到频域',
          '取同一脉冲的稳定段做 FFT，频率分辨率约为采样率除以采样点数。截取太短会让相邻峰难以分辨。移动基频，观察整数倍频率如何进出两个统计区间。'
        ) +
        '<div id="spectrum">' +
        spectrum() +
        '</div>'
      : '')
  )
}
function scenePart(i) {
  if (lesson === 1 && i === 1) {
    return state.route
      ? [
          '测量话筒',
          '将话筒对准出声口，利用仪表的波形输出送入示波器。图中 1 m 为本次布置示例，实际距离按试验方案确定。'
        ]
      : [
          '差分采集',
          '红黑两线接到示意测试接口，差分采集端的输出进入示波器 CH1。实际连接前须核实设备电路和测量方案。'
        ]
  }
  if (lesson === 6 && i === 0) {
    return state.kind
      ? [
          '便携监护仪',
          '可携带设备采用半球测量面。以设备几何中心为球心，在半径 1 m 的半球上选择测点，注意上方的 10、12 号点。'
        ]
      : [
          '台车式超声仪',
          '非移动和移动设备采用水平圆周测量面。这里以移动式超声台车为例，围绕整机几何中心的垂直轴布点，话筒中心距地 1.5 m。'
        ]
  }
  if (lesson === 6 && state.array) {
    if (i === 1)
      return [
        '阵列话筒',
        '点选测点编号，黄色套环标出当前话筒。编号对应的位置在防风罩中心，支架圆环位于测量面外侧。'
      ]
    if (i === 2)
      return [
        '阵列支架',
        '圆环、弧杆和夹具是一种示例工装。点“返回单点”可换成一台声级计逐点移动，比较两种布置。'
      ]
  }
  return courses[lesson].parts[i]
}
function updateFocusLabel() {
  const focused = labScene?.isFocused()
  const observing = spatial && labScene?.observing()
  $('observer').hidden = !(spatial && lesson === 0 && !observing && activePart !== 3)
  $('plus').disabled = $('minus').disabled = !!observing
  $('world').classList.toggle('fixed-eye', !!observing)
  const name = scenePart(activePart)[0]
  const action = focused ? '返回全景' : lesson === 0 && activePart === 3 ? '观察视角' : '聚焦'
  $('focusAction').textContent = action
  $('focusName').textContent = action === '聚焦' ? name : ''
  const showCloseUp = spatial && focused && !(lesson === 6 && activePart === 2)
  $('room').textContent = observing
    ? (state.dist ? '4 m' : '1 m') + ' 观察视角　/　固定镜头'
    : showCloseUp
      ? name + (lesson === 6 && activePart === 1 ? ' · ' + state.point + ' 号点' : '') + '　/　局部特写'
      : $('room').dataset.overview
  $('focusModel').setAttribute('aria-pressed', String(!!focused))
  $('focusModel').setAttribute('aria-label', focused ? action : action + name)
  if ($('focus')) $('focus').textContent = action
}
function renderReader() {
  const c = courses[lesson],
    part = scenePart(activePart),
    s = state
  let html = ''
  if (depth === 0) {
    html =
      '<div class="row"><h3>' +
      part[0] +
      '</h3>' +
      (spatial ? '<button id="focus">聚焦</button>' : '') +
      '</div><p>' +
      part[1] +
      '</p>'
  } else if (depth === 1) {
    html = '<b>' + part[0] + '</b><p>' + part[1] + '</p>'
    if (lesson === 6)
      html +=
        '<div class="points">' +
        pointIds()
          .map(
            (i) =>
              '<button data-point="' + i + '" class="' + (s.point === i ? 'on' : '') + '">' + i + '</button>'
          )
          .join('') +
        '</div>'
    html += c.setup.map((v, i) => step('0' + (i + 1), v)).join('') + step('记录字段', c.fields.join('、'))
  } else if (depth === 2) {
    html =
      step(part[0], part[1]) +
      step('通俗理解', c.why[0]) +
      principle() +
      step('机制与推导', c.why[1]) +
      step('标准依据', c.why[2])
  } else {
    const [caseName, q, answers, correct, reason, retest] = c.fault
    html =
      step('故障现象', caseName) +
      '<b>' +
      q +
      '</b>' +
      answers
        .map(
          (v, i) =>
            '<button class="answer ' +
            (verdict === i ? 'on' : '') +
            '" data-answer="' +
            i +
            '">' +
            v +
            '</button>'
        )
        .join('')
    if (verdict !== null)
      html +=
        step(verdict === correct ? '判断正确' : '再想一想', reason) +
        (verdict === correct ? step('整改与复测', retest) : '')
  }
  $('reader').innerHTML = html
  if (depth === 1 && enHints[lesson]) $('reader').innerHTML += step('英文记录对照', enHints[lesson])
  if (depth === 2 && lesson === 6)
    $('reader').innerHTML += step(
      '三种不同的处理',
      'A 计权改变不同频率的权重。时间计权影响仪表对短脉冲的响应。测面平均再把空间上各点结果合成。课件第 33 页备注可辅助理解前两项，测面平均另依条款计算。'
    )
  if (depth === 2 && lesson === 3)
    $('reader').innerHTML += step(
      '远端是否收到？',
      '传达确认关注另一端是否收到消息。操作者对当前报警执行“已确认”则是另一种动作。预期确认传达的系统还要断开链路，检查受影响源端和产生报警信号的受影响远端的技术报警。见 6.11.2.2。'
    )
  ;[...$('depth').children].forEach((b, i) => b.classList.toggle('on', depth === i))
  updateFocusLabel()
}
function refreshStudy() {
  const c = courses[lesson]
  const quick = { 0: ['dist', '1 m', '4 m'], 1: ['route', '驱动法', '声学法'], 6: ['kind', '圆周', '半球'] }[
    lesson
  ]
  $('method').innerHTML = quick
    ? quick
        .slice(1)
        .map(
          (name, i) =>
            '<button class="' +
            (state[quick[0]] === i ? 'on' : '') +
            '" data-key="' +
            quick[0] +
            '" data-value="' +
            i +
            '">' +
            name +
            '</button>'
        )
        .join('')
    : ''
  $('parts').innerHTML = c.parts
    .map(
      (_, i) =>
        '<button data-part="' +
        i +
        '" class="' +
        (activePart === i ? 'on' : '') +
        '">' +
        scenePart(i)[0] +
        '</button>'
    )
    .join('')
  $('room').dataset.overview =
    (lesson === 1
      ? state.route
        ? '消声室 · 声学采集'
        : '台架 · 驱动信号'
      : lesson === 6
        ? (state.kind ? '半球测量面' : '水平圆周') + ' · ' + state.point + ' 号点'
        : c.room) + '　/　教学示意 · 无声'
  $('view').textContent = !labScene
    ? '二维示意'
    : spatial
      ? lesson === 6
        ? '测面简图'
        : '面板特写'
      : '3D 布置'
  $('view').disabled = !labScene
  $('world').hidden = !spatial
  $('pins').hidden = !spatial || $('labels').getAttribute('aria-pressed') === 'false'
  $('array').hidden = lesson !== 6 || !spatial
  $('array').setAttribute('aria-pressed', String(!!state.array))
  $('array').textContent = state.array ? '返回单点' : '阵列示意'
  $('unit').hidden = spatial || lesson === 6
  $('measurement').hidden = spatial || lesson !== 6
  for (const id of ['home', 'top', 'minus', 'plus', 'labels', 'focusModel']) $(id).hidden = !spatial
  $('speed').hidden = lesson === 2 || lesson > 3
  renderReader()
  if (spatial) labScene.sync()
}
$('method').onclick = (e) => {
  if (e.target.matches('button')) change(e.target.dataset.key, +e.target.dataset.value)
}
$('view').onclick = () => {
  spatial = !spatial
  refreshStudy()
}
$('labels').onclick = () => $('labels').setAttribute('aria-pressed', String(labScene.labels()))
$('array').onclick = () => {
  state.array = !state.array
  activePart = state.array ? 2 : 1
  refreshStudy()
}
$('parts').onclick = (e) => {
  if (e.target.dataset.part != null) choosePart(+e.target.dataset.part)
}
$('depth').onclick = (e) => {
  if (!e.target.matches('button')) return
  depth = [...$('depth').children].indexOf(e.target)
  renderReader()
  $('notes').scrollTop = 0
}
function revealStage() {
  if (innerWidth > 950 || $('lab').classList.contains('expanded')) return
  const bounds = $('stage').getBoundingClientRect()
  const top = document.querySelector('header').getBoundingClientRect().bottom
  const bottom = document.querySelector('.bar').getBoundingClientRect().top
  if (bounds.top < top || bounds.bottom > bottom) {
    window.scrollBy({ top: bounds.top - top - 6, behavior: 'instant' })
  }
}
$('reader').onclick = (e) => {
  const el = e.target
  if (el.id === 'focus') {
    labScene.focus()
    revealStage()
  }
  if (el.dataset.answer != null) {
    verdict = +el.dataset.answer
    renderReader()
  }
  if (el.dataset.point) {
    state.point = +el.dataset.point
    activePart = 1
    refreshStudy()
    revealStage()
  }
}
$('reader').oninput = (e) => {
  const el = e.target
  state[el.dataset.key] = +el.value
  const template = document.createElement('template')
  const box = el.closest('.formula')
  template.innerHTML = box.id === 'envelope' ? envelope() : spectrum()
  box.querySelector('svg').innerHTML = template.content.querySelector('svg').innerHTML
  box.querySelector('p').textContent = template.content.querySelector('p').textContent
  $(el.dataset.key + 'Value').textContent = el.value + el.dataset.unit
}
$('top').onclick = () => labScene.top()
$('observer').onclick = () => {
  choosePart(3)
  labScene.focus()
}
$('focusModel').onclick = () => labScene.focus()
$('home').onclick = () => labScene.home()
$('plus').onclick = () => labScene.scale(1.2)
$('minus').onclick = () => labScene.scale(1 / 1.2)
$('dismiss').onclick = () => workspace.classList.add('quiet')
$('toggleNotes').onclick = () => {
  if ($('lab').classList.contains('expanded')) {
    $('lab').classList.remove('expanded')
    workspace.classList.remove('quiet')
  } else workspace.classList.toggle('quiet')
  if (innerWidth <= 950 && !workspace.classList.contains('quiet'))
    $('notes').scrollIntoView({ block: 'start' })
}
$('expand').onclick = () => $('lab').classList.toggle('expanded')
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || $('sheet').open || $('lab').hidden) return
  if (!$('lab').classList.contains('expanded')) workspace.classList.add('closed', 'quiet')
  $('lab').classList.remove('expanded')
})
