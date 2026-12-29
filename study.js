let activePart = 0,
  depth = 0,
  verdict = null,
  labScene = null
$('labels').setAttribute('aria-pressed', String(progress.last.labels !== false))
try {
  labScene = createLabScene()
} catch (error) {
  console.warn('WebGL unavailable', error)
}
let spatial = !!labScene
const workspace = $('workspace')
const step = (title, body) => '<div class="step"><b>' + title + '</b><p>' + body + '</p></div>'
function choosePart(i) {
  activePart = i
  workspace.classList.remove('quiet')
  refreshStudy()
  $('notes').scrollTop = 0
}
function envelope() {
  const s = state
  const riseMs = (s.ms * s.rise) / 100,
    tf = s.fall
  const hasGap = pulses.length > 1
  const scale = 268 / (1.25 * (riseMs + tf) + s.ms)
  const start = 24 + riseMs * 1.125 * scale,
    end = start + s.ms * scale
  const pts = [
    [24, 95],
    [start + riseMs * 0.125 * scale, 25],
    [end - tf * 0.125 * scale, 25],
    [end + tf * 1.125 * scale, 95]
  ]
  const message = isH()
    ? tr(
        '检查起始机械噪声及相邻脉冲重叠。此处边沿设置为示例。',
        'Check start noise and overlap. Edge settings are illustrative.'
      )
    : !hasGap
      ? tr('单脉冲不展示群内间隔约束。', 'There is no gap in a single pulse.')
      : riseMs + tf > s.gap
        ? tr('tr + tf 超过首段 ts，试减小边沿时间。', 'tr + tf exceeds the first gap. Shorten the edges.')
        : tr('首段 ts 剩余 ', 'First gap remaining ') +
          (riseMs + tf <= s.gap ? (s.gap - riseMs - tf).toFixed(1) : 0) +
          ' ms.'
  return (
    '<b>' +
    tr('单脉冲包络 · 读图练习', 'Reading a pulse envelope') +
    '</b><svg viewBox="0 0 320 112" font-size="11">' +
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
    slider('rise', tr('tr 占 td', 'Rise as % of td'), '%') +
    slider('fall', 'tf', ' ms') +
    '<p>' +
    tr('上升 10%→90% 为 ', 'Rise 10%→90% ') +
    riseMs.toFixed(1) +
    tr(' ms，下降 90%→10% 为 ', ' ms. Fall 90%→10% ') +
    tf +
    tr(' ms。两个 90% 交点之间为 td。', ' ms. td spans the two 90% crossings. ') +
    message +
    '</p>'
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
  const n = pulseSpec(state.level).peaks
  const audible = peaks.filter((hz) => hz <= 4000)
  const inBand = audible.filter((hz) => hz >= 300).length
  const detail = isH()
    ? tr(
        '150–4000 Hz 内 ' +
          audible.length +
          ' 个峰，目标至少 ' +
          n +
          ' 个。检查最强 ' +
          n +
          ' 个中是否有 150–1000 Hz 的分量。',
        audible.length +
          ' peaks in 150–4,000 Hz. Look for at least ' +
          n +
          '. Check for a 150–1,000 Hz component among the strongest ' +
          n +
          '.'
      )
    : tr(
        '300–4000 Hz 内 ' + inBand + ' 个分量。150–4000 Hz 内另有 ' + (audible.length - 1) + ' 个附加峰。',
        inBand + ' components in 300–4,000 Hz. ' + (audible.length - 1) + ' additional peaks in 150–4,000 Hz.'
      )
  return (
    '<div class="formula"><b>' +
    tr('模拟线谱 · Hz', 'Example spectrum · Hz') +
    '</b><svg viewBox="0 0 322 118" font-size="10"><path d="M14 8V96H307" fill="none" stroke="#879bb1"/>' +
    bars +
    '<text x="12" y="112">0</text><text x="282" y="112">4000</text></svg>' +
    slider('base', tr('模拟基频', 'Example fundamental'), ' Hz') +
    slider('harmonics', tr('模拟分量数（含基频）', 'Components incl. fundamental'), '') +
    '<p>' +
    detail +
    tr('峰高为示意。', ' Illustrative amplitudes.') +
    '</p></div>'
  )
}
function principle() {
  const s = state
  if (lesson === 7) {
    const current = alarmLab.limits[s.limit]
    return '<div class="formula">' + tr('已存 A ', 'Stored A ') + alarmLab.limits[s.saved] +
      tr(' · 当前 ', ' · Live ') + current + '<br>' +
      tr('输入 ', 'Input ') + alarmLab.input + (alarmLab.input > current ? ' > ' : ' ≤ ') + current +
      ' → ' + tr(alarmLab.input > current ? '触发 A' : '未触发', alarmLab.input > current ? 'Trigger A' : 'Clear') + '</div>'
  }
  if (lesson === 0 && alarmLab.lightOff())
    return step(tr('全部撤去', 'All clear'), tr('本例没有亮脉冲，不能从这段波形读取闪烁频率。','There are no light pulses here. No flash rate can be read.'))
  const examples = [
    s.level === 2
      ? tr('常亮，亮占比 100%。', 'Steady, 100% on.')
      : 'T = ' +
        (1000 / s.hz).toFixed(1) +
        ' ms · ' +
        tr('亮 ', 'On ') +
        ((10 * s.duty) / s.hz).toFixed(1) +
        ' ms',
    'td = ' +
      s.ms +
      ' ms · ' +
      (isH()
        ? pulseSpec(s.level).table
        : tr('tr 范围 ', 'tr range ') + (s.ms * 0.1).toFixed(1) + '–' + (s.ms * 0.4).toFixed(1) + ' ms'),
    timeWords()[s.time] + ' · ' + $('summary').textContent,
    s.a + ' + ' + s.b + ' = ' + (s.a + s.b) + ' s. ' + $('summary').textContent,
    (s.event ? tr('A 仍在，新发 B', 'A remains, B arrives') : tr('已有 A', 'Existing A')) + ' · ' + $('output').textContent,
    $('summary').textContent,
    'ΔL = ' +
      s.a +
      ' − ' +
      s.b +
      ' = ' +
      (s.a - s.b) +
      ' dB. ' +
      tr('等权平均见记录练习。', 'See the worksheet for an energy mean.')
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
          tr('从时域到频域', 'From time to frequency'),
          tr(
            '选取同一脉冲的稳定段做 FFT。频率分辨率约为采样率除以采样点数。截取太短会让相邻峰难以分辨。',
            'Take an FFT of a stable segment. Bin spacing equals sample rate divided by sample count. Short samples can hide adjacent peaks.'
          )
        ) +
        '<div id="spectrum">' +
        spectrum() +
        '</div>'
      : '')
  )
}
function scenePart(i) {
  if (lesson === 1 && i === 1)
    return state.route
      ? [
          tr('测量话筒', 'Microphone'),
          tr(
            '话筒采集声压波形，示波器接仪表波形输出。图中从出声口量出的 1 m 为采集示例，声压级测面另看 6.3.3.2。',
            'Feed the microphone waveform into the scope. The 1 m from the outlet illustrates capture. For the sound level surface see 6.3.3.2.'
          )
        ]
      : [
          tr('差分采集', 'Differential input'),
          tr(
            '差分输出进入示波器 CH1。实际连接前须核实设备电路和测量方案。',
            'Feed the differential output to CH1. Verify the actual circuit and approved measurement method first.'
          )
        ]
  if (lesson === 6) {
    if (i === 0) return [modelWords()[state.kind], distanceRule(layoutNow())]
    if (state.array && i === 1)
      return [
        tr('阵列话筒', 'Array microphone'),
        tr(
          '黄色套环标出所选话筒。测点在话筒参考点 P，支架位于测面之外。',
          'A yellow collar marks the selected microphone. P is its reference point. The frame lies outside the measurement surface.'
        )
      ]
    if (state.array && i === 2)
      return [
        tr('阵列支架', 'Array frame'),
        tr(
          '圆环和弧杆是示例工装。切回单点可比较逐点移动的声级计。',
          'The hoop and ribs illustrate a possible fixture. Return to single mode to move one meter from point to point.'
        )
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
  const action = focused
    ? tr('返回全景', 'Back')
    : lesson === 0 && activePart === 3
      ? tr('观察视角', 'Observer')
      : tr('聚焦', 'Focus')
  $('focusAction').textContent = action
  $('focusName').textContent = action === tr('聚焦', 'Focus') ? name : ''
  const showCloseUp = spatial && focused && !(lesson === 6 && activePart === 2)
  $('room').textContent = observing
    ? (state.dist ? '4 m' : '1 m') + tr(' 观察视角　/　固定镜头', ' · Fixed observer')
    : showCloseUp
      ? name +
        (lesson === 6 && activePart === 1 ? ' · ' + pointName(state.point) : '') +
        tr('　/　局部特写', ' · Detail')
      : !spatial && lesson === 0
        ? tr('面板特写　/　不按距离缩放', 'Panel detail · Not to scale')
        : $('room').dataset.overview
  $('focusModel').setAttribute('aria-pressed', String(!!focused))
  $('focusModel').setAttribute('aria-label', focused ? action : action + name)
  if ($('focus')) $('focus').textContent = action
}
function renderReader() {
  const c = currentCourse(),
    part = scenePart(activePart)
  const g = lesson === 6 ? layoutNow() : null
  const hint = recordHint(lesson)
  let html = ''
  if (depth === 0) {
    html =
      '<div class="row"><h3>' +
      part[0] +
      '</h3>' +
      (spatial ? '<button id="focus">' + tr('聚焦', 'Focus') + '</button>' : '') +
      '</div><p>' +
      part[1] +
      '</p>'
    if (g)
      html +=
        pointReadout(g) + step(tr('测距起点', 'Datum'), activePart === 0 ? sizeNote(g) : distanceRule(g))
  } else if (depth === 1) {
    html = '<b>' + part[0] + '</b><p>' + part[1] + '</p>'
    if (g)
      html +=
        pointReadout(g) +
        step(tr('坐标约定', 'Axes'), angleNote(g)) +
        step(tr('布置假设', 'Assumptions'), sizeNote(g))
    html +=
      c.setup.map((v, i) => step('0' + (i + 1), v)).join('') +
      step(tr('记录字段', 'Record'), c.fields.join(tr('、', ', ')))
    if (hint) html += step(tr('英文记录对照', 'TRF notes'), hint)
  } else if (depth === 2) {
    html =
      step(part[0], part[1]) +
      step(tr('通俗理解', 'Intuition'), c.why[0]) +
      principle() +
      step(tr('机制与推导', 'How it works'), c.why[1]) +
      step(tr('标准依据', 'Test basis'), c.why[2])
    if (lesson === 0)
      html += step(tr('灯还是文字？','Light or text?'), tr(
        '先看用途。模拟指示灯才按灯检查。文字、颜色、符号可配合识别，叹号是编码示例。多个状态可自动或经操作逐条呈现。智能抑制另查 §6.2。',
        'Check the intended use. Apply lamp criteria to simulated lights. Text, colour and symbols can work together. Exclamation marks are an example. Allow automatic or operator access to each alarm. See 6.2 for intelligent suppression.'
      ))
    if (lesson === 5)
      html += step(tr('复位的前提','When to reset'), tr(
        '§3.7 关注相关报警状态已不存在时停止遗留信号。附录 A 讨论了多种实现方式。另查控制器是否兼有声音暂停或重新激活功能。',
        'Under 3.7 reset stops residual signals after the relevant condition clears. Annex A discusses different implementations. Check any combined pause or reactivation action separately.'
      ))
    if (g)
      html +=
        step(tr('测距与高度', 'Range and height'), sizeNote(g)) +
        pointReadout(g) +
        step(
          tr('三种不同的处理', 'Three different operations'),
          tr(
            'A 计权调整频率响应，时间计权影响短脉冲读数。测面平均把不同空间位置的结果合成。',
            'A weighting changes the frequency response. Time weighting affects short pulses. Surface averaging combines results across positions.'
          )
        )
    if (lesson === 3)
      html += step(
        tr('远端是否收到？', 'Was it delivered?'),
        tr(
          '传达确认关注接收方是否收到消息。操作者确认当前报警是另一动作。查 6.11，按系统类型模拟链路中断，观察源端和远端。',
          'Delivery confirmation concerns receipt by the recipient. Operator acknowledgement concerns an active alarm. Review 6.11 and simulate communication loss as applicable.'
        )
      )
  } else {
    const [caseName, q, answers, correct, reason, retest] = c.fault
    html =
      step(tr('故障现象', 'Observation'), caseName) +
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
        step(verdict === correct ? tr('判断正确', 'Correct') : tr('再想一想', 'Try again'), reason) +
        (verdict === correct ? step(tr('整改与复测', 'Action and retest'), retest) : '')
  }
  if (depth === 2) html += conceptCases.followUp()
  if (depth === 3 && verdict !== null) html += conceptCases.retest()
  $('reader').innerHTML = html
  conceptCases.updateEntry()
  ;[...$('depth').children].forEach((b, i) => b.classList.toggle('on', depth === i))
  updateFocusLabel()
  progress.remember()
}
function refreshStudy() {
  const c = currentCourse()
  const quick = {
    0: ['dist', '1 m', '4 m'],
    1: ['route', ...tr(['驱动法', '声学法'], ['Drive', 'Mic'])],
    6: ['kind', ...tr(['台车', '便携'], ['Cart', 'Portable'])]
  }[lesson]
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
  const spl = lesson === 6
  $('plot').classList.toggle('isMeasurement', spl)
  if (spl) {
    const g = layoutNow()
    $('plot').innerHTML = datumPanel(g)
    $('measurement').innerHTML = planDrawing(g)
  }
  syncAddress()
  $('room').dataset.overview =
    lesson === 1
      ? state.route
        ? tr('消声室 · 声学采集', 'Anechoic · acoustic')
        : tr('台架 · 驱动信号', 'Bench · drive')
      : spl
        ? surfaceName(layoutNow()) + ' · ' + pointName(state.point)
        : c.room + tr('　/　教学示意', ' · Training view')
  $('view').textContent = !labScene
    ? tr('二维示意', '2D')
    : spatial
      ? spl
        ? tr('测面简图', 'Plan')
        : tr('面板特写', 'Panel')
      : tr('3D 布置', '3D')
  $('view').disabled = !labScene
  $('world').hidden = !spatial
  $('pins').hidden = !spatial || $('labels').getAttribute('aria-pressed') === 'false'
  $('array').hidden = !spl || !spatial
  $('array').setAttribute('aria-pressed', String(!!state.array))
  $('array').textContent = state.array ? tr('返回单点', 'Single') : tr('阵列示意', 'Array')
  $('unit').hidden = spatial || spl
  $('measurement').hidden = spatial || !spl
  for (const id of ['home', 'top', 'minus', 'plus', 'labels', 'focusModel']) $(id).hidden = !spatial
  $('speed').hidden = lesson === 2 || lesson > 3
  if (spatial) labScene.sync()
  renderReader()
}
$('method').onclick = (e) => {
  if (e.target.matches('button')) change(e.target.dataset.key, +e.target.dataset.value)
}
$('view').onclick = () => {
  spatial = !spatial
  refreshStudy()
}
$('labels').onclick = () => {
  $('labels').setAttribute('aria-pressed', String(labScene.labels()))
  progress.remember()
}
$('speed').onchange = progress.remember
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
  if (el.dataset.case) return conceptCases.openLink(el)
  if (el.id === 'focus') {
    labScene.focus()
    revealStage()
  }
  if (el.dataset.answer != null) {
    verdict = +el.dataset.answer
    renderReader()
  }
  if (el.hasAttribute('data-coordinates')) return showCoordinates()
  if (el.dataset.point) {
    choosePosition(+el.dataset.point)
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
  progress.remember()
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
  if (e.key !== 'Escape' || document.querySelector('dialog[open]') || $('lab').hidden) return
  if (!$('lab').classList.contains('expanded')) workspace.classList.add('closed', 'quiet')
  $('lab').classList.remove('expanded')
})
