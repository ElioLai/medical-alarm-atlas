const $ = (id) => document.getElementById(id)
const tabs = [...document.querySelectorAll('nav button')]
const docs = window.sources || []
const zhLessons = [
  ['视觉报警', 6, 'M2 12Q12 -4 22 12Q12 28 2 12 M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12'],
  ['听觉脉冲群', 7, 'M2 10V14M7 5V19M12 2V22M17 6V18M22 10V14'],
  ['优先级分配', 3, 'M4 20V15H8V20ZM10 20V10H14V20ZM16 20V4H20V20Z'],
  ['报警延迟', 11, 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14'],
  ['信号非激活', 15, 'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15'],
  ['栓锁与复位', 17, 'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17'],
  ['声压级测点', 8, 'M3 12H21M12 3V21M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12']
]
const colors = ['#ff5559', '#ffd034', '#46dccc', '#b9cad9']
let lessons = zhLessons
function refreshLabels() {
  lessons = zhLessons.map(([zh, rule, icon], i) => [tr(zh, englishTitles[i]), rule, icon])
  localizeFrame()
  refreshEdition()
}
function menuContent() {
  const title = tr('实验目录', 'EXPERIMENTS')
  const note = tr(
    '切换标准可比较测距和记录要求。模型与数据仅供教学，检验请核对适用标准和专用要求。',
    'Switch editions to compare setups and records. These models and values are for training. Check the applicable standards for testing.'
  )
  $('heading').textContent = lessons[lesson][0]
  $('menu').innerHTML =
    '<div class="meta">' +
    title +
    '　/　07</div>' +
    lessons
      .map(
        ([name, , icon], j) =>
          '<button data-lesson="' +
          j +
          '" class="' +
          (lesson === j ? 'on' : '') +
          '"><svg viewBox="0 0 24 24">' +
          path(icon, 'currentColor') +
          '</svg>' +
          name +
          '</button>'
      )
      .join('') +
    '<p class="note"><b>' +
    editionName() +
    '</b><br>' +
    note +
    '</p>'
}
let lesson = 0,
  state,
  running = false,
  clock = 0,
  last = 0,
  pulses = [],
  duration = 3
const svg = (content, w = 600) =>
  '<svg viewBox="0 0 ' + w + ' 64" preserveAspectRatio="none">' + content + '</svg>'
const path = (d, c) =>
  '<path fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" d="' + d + '"/>'
function buildMonitor() {
  let html = ''
  const traces = [
    ['ECG   II', '72', 'bpm', '#53edab', 'l8 0 q5 -8 10 0 l5 0 3 5 4 -34 4 42 4 -13 7 0 q7 -16 15 0 l6 0'],
    ['SpO₂', '98', '%', '#48d1ff', 'q5 0 10 -18 q6 -21 16 -6 l8 9 5 -4 q12 15 27 19'],
    ['RESP', '16', 'rpm', '#ffcd66', 'q10 0 16 -17 q13 -24 25 0 q10 17 25 17']
  ]
  traces.forEach(([label, value, unit, c, segment], i) => {
    const y = i * 73
    html +=
      '<g transform="translate(2 ' +
      y +
      ')" fill="' +
      c +
      '" font-family="Segoe UI"><text y="14" font-size="13">' +
      label +
      '</text>' +
      path('M0 52 ' + segment.repeat(4), c) +
      '<text x="405" y="59" text-anchor="end" font-size="59" font-weight="600">' +
      value +
      '</text><text x="410" y="19" font-size="11">' +
      unit +
      '</text></g>'
  })
  $('waves').innerHTML =
    html + '<path id="sweep" d="M0 17V70 M0 90V143 M0 163V219" stroke="#091927" stroke-width="9"/>'
}
function sourceLink(i, p, label) {
  if (!docs[i]) return ''
  return (
    '<a target="_blank" rel="noopener" href="资料/' +
    encodeURIComponent(docs[i].name) +
    (p && i !== 2 ? '#page=' + p : '') +
    '">' +
    escapeText(label) +
    ' ↗</a>'
  )
}
function links(rule) {
  const [, , yy, iec, ppt] = rule
  if (!docs.length || isH()) return ''
  return (
    '<div class="row">' +
    sourceLink(0, yy, 'YY · ' + yy) +
    sourceLink(1, iec, 'IEC 2.1 · ' + iec) +
    (ppt ? sourceLink(2, 0, tr('课件 ', 'Slides ') + ppt) : '') +
    '</div>'
  )
}
function choice(key, title, values) {
  return (
    '<label>' +
    title +
    '</label><div class="choices">' +
    values
      .map(
        (v, i) =>
          '<button data-key="' +
          key +
          '" data-value="' +
          i +
          '" class="' +
          (state[key] === i ? 'on' : '') +
          '">' +
          v +
          '</button>'
      )
      .join('') +
    '</div>'
  )
}
function labRanges() {
  if (lesson === 0 && state.level !== 2)
    return { hz: state.level ? [0.4, 0.8, 0.1] : [1.4, 2.8, 0.1], duty: [20, 60, 5] }
  if (lesson === 1) {
    const spec = pulseSpec(state.level)
    return {
      ms: [...spec.td, 5],
      gap: [...spec.gap, isPointer() ? 1 : 5],
      rise: isH() ? [2, 50, 2] : [10, 40, 5],
      fall: [5, 100, 5],
      base: [150, 1000, 50],
      harmonics: [1, 7, 1]
    }
  }
  if (lesson === 3) return { a: [0, 12, 0.5], b: [0, 12, 0.5] }
  if (lesson === 6) return { a: [40, 90, 1], b: [30, 85, 1] }
  return {}
}

function slider(key, title, unit) {
  const [min, max, step] = labRanges()[key]
  return (
    '<label>' +
    title +
    '<output id="' +
    key +
    'Value">' +
    state[key] +
    unit +
    '</output><input aria-label="' +
    title +
    '" data-key="' +
    key +
    '" data-unit="' +
    unit +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    state[key] +
    '"></label>'
  )
}
function select(key, title, values) {
  return (
    '<label>' +
    title +
    '</label><select aria-label="' +
    title +
    '" data-key="' +
    key +
    '">' +
    values
      .map(
        (v, i) => '<option ' + (state[key] === i ? 'selected' : '') + ' value="' + i + '">' + v + '</option>'
      )
      .join('') +
    '</select>'
  )
}
function start(i, options = {}) {
  lesson = i
  activePart = 0
  verdict = null
  $('notes').scrollTop = 0
  state = {
    level: 0,
    hz: 2,
    duty: 40,
    dist: 0,
    ms: 150,
    gap: 100,
    harm: 0,
    time: 1,
    kind: 0,
    a: 6,
    b: 4,
    mode: 0,
    latch: 1,
    event: 0
  }
  Object.assign(state, {
    route: 0,
    point: 1,
    harmonics: 5,
    base: 500,
    lowIndex: 1,
    rise: 20,
    fall: 15,
    program: 0,
    hc: 1.5
  })
  if (i === 6) Object.assign(state, { a: 65, b: 59, array: false })
  progress.restore(options)
  clock = 0
  running = false
  menuContent()
  controls()
}
function controls() {
  const s = state,
    high = s.level === 0
  let html = '<h3>' + tr('实验参数', 'Lab settings') + '</h3>'
  if (lesson < 2) html += choice('level', tr('报警优先级', 'Alarm priority'), levels)
  switch (lesson) {
    case 0:
      html += choice('dist', tr('观察位置', 'Viewing distance'), ['1 m', '4 m'])
      if (s.level !== 2)
        html +=
          slider('hz', tr('闪烁频率', 'Flash rate'), ' Hz') +
          slider('duty', tr('点亮占比', 'Duty cycle'), '%')
      break
    case 1: {
      if (isH())
        html += choice(
          'program',
          tr('听觉信号路径', 'Signal set'),
          tr(['表 3、4', 'G 听觉指针'], ['Tables 3/4', 'G · Pointer'])
        )
      html += choice(
        'route',
        tr('采集路径', 'Acquisition'),
        tr(['驱动信号', '消声室声学'], ['Drive signal', 'Acoustic'])
      )
      if (s.level === 2) html += choice('lowIndex', tr('低优先级脉冲数', 'Low priority pulses'), ['1', '2'])
      html += slider('ms', tr('有效持续时间 td', 'Pulse duration td'), ' ms')
      if (s.level !== 2 || s.lowIndex) html += slider('gap', tr('间隔 ', 'Gap ') + (high ? 'x' : 'y'), ' ms')
      html +=
        '<button id="listenBurst" aria-haspopup="dialog" aria-controls="soundLab">▶ ' +
        tr('试听本组', 'Play this burst') +
        '<span>' + tr('音量 15%', '15% volume') + '</span></button>'
      break
    }
    case 2:
      html +=
        select(
          'harm',
          tr('未响应的潜在结果', 'Potential harm without response'),
          tr(
            ['死亡或不可逆损伤', '可逆转损伤', '轻微损伤或不舒适'],
            ['Death or irreversible injury', 'Reversible injury', 'Minor injury or discomfort']
          )
        ) + choice('time', tr('潜在伤害出现时间', 'Onset of potential harm'), timeWords())
      break
    case 3:
      html +=
        choice('kind', tr('统计口径', 'Statistic'), tr(['最大值', '平均值'], ['Maximum', 'Mean'])) +
        slider('a', tr('报警状态延迟', 'Condition delay'), ' s') +
        slider('b', tr('报警信号产生延迟', 'Signal generation delay'), ' s')
      break
    case 4:
      html +=
        select(
          'mode',
          tr('当前操作', 'Operation'),
          tr(
            ['正常报警', '声音暂停', '声音关闭', '已确认'],
            ['Active', 'Audio paused', 'Audio off', 'Acknowledged']
          )
        ) +
        choice('event', tr('观察对象', 'Observe'), tr(['当前状态', '随后新发状态'], ['Current A', 'New B']))
      break
    case 5:
      html +=
        choice('latch', tr('信号类型', 'Signal type'), tr(['非栓锁', '栓锁'], ['Non-latching', 'Latching'])) +
        select(
          'event',
          tr('操作步骤', 'Sequence'),
          tr(
            ['① 触发事件发生', '② 触发事件消失', '③ 消失后执行复位'],
            ['1 · Trigger event', '2 · Remove cause', '3 · Reset after clearance']
          )
        )
      break
    case 6:
      html += choice(
        'kind',
        tr('设备类别', 'Equipment'),
        tr(['非移动 / 移动', '可携带'], ['Stationary / mobile', 'Portable'])
      )
      if (!isH() && s.kind)
        html +=
          '<label for="hc">' +
          tr('演示球心离地高度', 'Example centre height') +
          '</label><select id="hc" data-key="hc">' +
          [1.5, 1, 0.82]
            .map(
              (v) =>
                '<option value="' +
                v +
                '" ' +
                (v === s.hc ? 'selected' : '') +
                '>' +
                v.toFixed(2) +
                ' m</option>'
            )
            .join('') +
          '</select>'
      html +=
        slider('a', tr('测试声级示例', 'Test level example'), ' dB(A)') +
        slider('b', tr('背景声级示例', 'Background example'), ' dB(A)') +
        '<div id="bgPlot"></div>'
      break
  }
  const r = rules[lessons[lesson][1]]
  $('settings').innerHTML = html + '<p id="explain"></p>'
  $('citations').innerHTML =
    '<b>' +
    editionName() +
    ' · ' +
    r[0] +
    '</b><br>' +
    (lesson === 6 ? editionRef() + '<br>' : '') +
    (isH() ? 'IECEE TRF 60601-1-8H:2020' : tr('培训课件 ', 'Training slides ') + courses[lesson].pages) +
    links(r)
  update()
}
function update() {
  const s = state
  let level = s.level,
    signal = true,
    visual = true,
    description,
    summary,
    title,
    detail,
    graphic = '',
    name = tr('模拟事件 A', 'Simulated A')
  duration = 3
  if (lesson === 2)
    level = [
      [0, 0, 1],
      [0, 1, 2],
      [1, 2, 3]
    ][s.harm][s.time]
  const c = colors[level]
  const block = (x, w, color) =>
    '<rect x="' + x + '" y="12" width="' + w + '" height="40" rx="3" fill="' + color + '"/>'
  if (lesson === 0) {
    const steady = level === 2,
      period = 600 / s.hz / 3
    title = tr('指示灯时序', 'Light timing') + ' · 3 s'
    detail = steady ? tr('持续点亮', 'Steady') : Math.round(1000 / s.hz) + tr(' ms / 周期', ' ms / cycle')
    summary =
      tr(
        ['红色 · 1.4–2.8 Hz', '黄色 · 0.4–0.8 Hz', '蓝绿色或黄色 · 常亮'],
        ['Red · 1.4–2.8 Hz', 'Yellow · 0.4–0.8 Hz', 'Cyan or yellow · steady']
      )[level] + (steady ? '' : tr('　亮占比 20%–60%', ' · 20–60% duty'))
    description = s.dist
      ? tr(
          '需要靠视觉定位设备时，4 m 处应辨认最高优先级。选择“观察视角”比较显示大小，实际可察觉性需现场核查。',
          'If visual location is needed, identify the unit and highest priority at 4 m. Choose Observer to compare scale. Verify visibility in the actual environment.'
        )
      : tr(
          '在 1 m 处辨认具体报警状态及其优先级。切到 4 m 比较观察目标。表 2 适用于相应指示灯或模拟图像。',
          'At 1 m identify the specific condition and priority. Switch to 4 m to compare tasks. Table 2 applies to the relevant lights or simulations.'
        )
    if (s.dist) name = tr('设备 08', 'Unit 08')
    for (let x = 0; x < 600; x += period) graphic += block(x, Math.min(600 - x, (period * s.duty) / 100), c)
    if (steady) graphic = block(0, 600, c)
  } else if (lesson === 1) {
    const spec = pulseSpec(level)
    pulses = burstWindows(s, spec)
    const count = pulses.length
    const t = pulses[count - 1][1]
    duration = t / 1000
    title = tr(
      '单个脉冲群 · ' + count + ' 个脉冲',
      'One burst · ' + count + (count === 1 ? ' pulse' : ' pulses')
    )
    detail = t + ' ms'
    graphic = pulses.map(([a, b]) => block((600 * a) / t, (600 * (b - a)) / t, '#0874d4')).join('')
    const longGap = spec.factor + 'x + td'
    description = tr(
      [
        '第 3、8 个脉冲后留出 ' + longGap + '，第 5 个后示例取 ' + spec.middle + ' ms。',
        '相邻脉冲间隔用 y 表示。切换 L3 查看跨级比较。',
        '低优先级听觉信号可选。示例取 1 或 2 个脉冲。'
      ],
      [
        'Allow ' + longGap + ' after pulses 3 and 8. This example uses ' + spec.middle + ' ms after 5.',
        'Adjacent pulses use spacing y. Open L3 for the cross-priority check.',
        'Low priority sound is optional. This example uses one or two pulses.'
      ]
    )[level]
    summary =
      spec.table +
      ' · ' +
      tr('群间期 ', 'Interburst ') +
      ['2.5–15 s', '2.5–30 s', tr('大于 15 s 或不重复', '>15 s or no repeat')][level]
  } else if (lesson === 2) {
    title = tr('表 1 · 同一后果下的时间对照', 'Table 1 · Onset and priority')
    detail = timeWords()[s.time]
    graphic = [
      [0, 0, 1],
      [0, 1, 2],
      [1, 2, 3]
    ][s.harm]
      .map(
        (v, i) =>
          block(i * 200 + 2, 196, colors[v]) +
          '<text x="' +
          (100 + i * 200) +
          '" y="37" text-anchor="middle" font-weight="600">' +
          timeWords()[i] +
          ' · ' +
          (levels[v] || tr('多选', 'Review')) +
          '</text>'
      )
      .join('')
    description = courses[2].why[1]
    summary =
      level === 3
        ? tr(
            '可考虑低优先级、无报警状态或信息信号',
            'Consider low priority, no condition or an information signal'
          )
        : tr('表 1 对应' + levels[level] + '优先级', 'Table 1 · ' + levels[level] + ' priority')
    if (level === 3) {
      signal = visual = false
      name = tr('需评估', 'Review')
    }
  } else if (lesson === 3) {
    const sum = s.a + s.b,
      limit = s.kind ? 5 : 10
    title = tr('事件发生 → 状态判定 → 发出信号', 'Event → detection → signal')
    detail = sum + ' s'
    const x = sum ? (600 * s.a) / sum : 0
    if (sum) graphic = block(0, x, '#1275cc') + block(x, 600 - x, '#0c908b')
    description =
      tr(
        '蓝色为状态延迟，绿色为信号产生延迟。',
        'Blue shows detection delay. Green shows generation delay. '
      ) + courses[3].why[2]
    summary =
      sum +
      ' s ' +
      tr(
        (sum > limit ? '超过' : '未超过') +
          ' ' +
          limit +
          ' s，' +
          (sum > limit ? '触发' : '未触发') +
          '本项说明要求',
        (sum > limit ? '> ' : '≤ ') +
          limit +
          ' s · ' +
          (sum > limit ? 'Disclosure required' : 'Threshold not exceeded')
      )
    duration = sum || 1
  } else if (lesson === 6) {
    const diff = s.a - s.b
    const g = layoutNow()
    title = tr('背景噪声核对', 'Background check')
    detail = 'ΔL = ' + diff + ' dB'
    graphic =
      block(0, s.a * 6, '#0064cc').replace('height="40"', 'height="15"') +
      block(0, s.b * 6, '#0c908b')
        .replace('y="12"', 'y="36"')
        .replace('height="40"', 'height="15"')
    description = distanceRule(g) + ' ' + courses[6].why[2]
    summary = isH()
      ? tr(
          '背景示例 ΔL = ' + diff + ' dB · 按 ISO 3744 §4.2 核查',
          'ΔL = ' + diff + ' dB · Review ISO 3744 §4.2'
        )
      : tr(
          (diff >= 6 ? '达到' : '未达到') + '背景噪声至少低 6 dB 的条件，仅核对此项',
          'Background margin ' + diff + ' dB · ' + (diff >= 6 ? 'At least 6 dB' : 'Below 6 dB')
        )
  } else {
    if (lesson === 4) {
      signal = !s.mode || (s.mode === 3 && s.event)
      name = s.event ? tr('新发事件 B', 'New event B') : tr('当前事件 A', 'Current A')
      description = tr(
        '示例中声音暂停和声音关闭作用于整个系统，均保留 1 m 视觉报警。已确认只影响当前激活的状态，切换到随后新发状态观察差异。',
        'Pause and off apply system-wide in this example. Both retain close visual indications. Acknowledgement affects existing conditions. Switch to new B to compare.'
      )
      summary = alarmWords()[s.mode]
    } else {
      visual = signal = !s.event || (s.latch && s.event === 1)
      name = s.event ? tr('触发事件已消失', 'Cause cleared') : tr('事件存在', 'Event active')
      description = tr(
        '依次选择三个步骤，对比触发事件消失后信号是否保留。本例在事件消失后执行复位。',
        'Follow the three steps. Compare outputs after the trigger disappears and then operate reset.'
      )
      summary = signal
        ? s.event
          ? tr('事件已消失，栓锁信号保留', 'Cause gone · signal latched')
          : tr('当前触发事件存在', 'Cause present')
        : tr('信号已停止', 'Output stopped')
    }
    title = tr('输出状态', 'Outputs')
    detail = tr('1 m 观察位置', '1 m view')
    graphic = [visual, signal]
      .map(
        (v, i) =>
          block(i * 302, 296, v ? '#cbe6ff' : '#edf0f4') +
          '<text x="' +
          (148 + i * 302) +
          '" y="38" text-anchor="middle">' +
          tr(['视觉', '听觉'], ['Visual', 'Audio'])[i] +
          ' · ' +
          (v ? tr('激活', 'active') : tr('非激活', 'inactive')) +
          '</text>'
      )
      .join('')
  }
  $(lesson === 6 ? 'bgPlot' : 'plot').innerHTML =
    '<div class="row"><b>' +
    title +
    '</b><small>' +
    detail +
    '</small></div>' +
    svg(graphic + '<rect id="cursor" y="5" width="2" height="54" fill="#13263e"/>') +
    '<small id="timer"></small>'
  $('explain').textContent = description
  $('summary').textContent = summary
  $('banner').innerHTML =
    name +
    '<span>' +
    (visual
      ? levels[level] + tr('优先级', ' priority')
      : level === 3
        ? tr('待评估', 'Review')
        : tr('无报警', 'No alarm')) +
    '</span>'
  $('output').textContent =
    level === 3
      ? tr('依据风险判定', 'Review risk')
      : signal
        ? tr('听觉信号开启', 'Audio on')
        : tr('听觉信号停止', 'Audio off')
  $('unit').style.setProperty('--alarm', visual ? c : colors[3])
  $('lamp').hidden = !visual
  renderTime()
  refreshStudy()
}
function renderTime() {
  const ratio = Math.min(clock / duration, 1)
  $('sweep').setAttribute('transform', 'translate(' + ratio * 268 + ' 0)')
  $('sweep').style.display = clock > 0 && clock < duration ? '' : 'none'
  if (lesson === 3) {
    const waiting = clock < state.a + state.b
    $('lamp').hidden = waiting
    $('banner').style.background = waiting ? colors[3] : ''
    $('banner').textContent = waiting
      ? clock < state.a
        ? tr('事件发生 · 状态判定中', 'Detecting event')
        : tr('已判定 · 等待报警信号', 'Detected · waiting')
      : tr('模拟事件 A　高优先级', 'Event A · High priority')
    $('output').textContent = waiting ? tr('等待输出', 'Waiting') : tr('信号产生', 'Signal on')
  } else $('banner').style.background = ''
  if (lesson === 1) {
    $('output').textContent = pulses.some(([a, b]) => a <= clock * 1000 && clock * 1000 < b)
      ? tr('脉冲输出', 'Pulse')
      : tr('无脉冲', 'Gap')
  }
  $('cursor').setAttribute('x', ratio * 598)
  $('cursor').style.display = lesson === 2 || lesson > 3 ? 'none' : ''
  $('lamp').style.opacity =
    lesson === 0 && state.level !== 2 && (clock * state.hz) % 1 >= state.duty / 100 ? 0.14 : 1
  labScene?.light()
  $('timer').textContent = tr(
    [
      '',
      '',
      '从左至右，允许响应的时间逐渐增加',
      '',
      '此处显示听觉状态，点“报警试听”可单独听样音',
      '切换操作步骤，观察信号变化',
      '蓝色为测试声级，绿色为背景（含信息信号）'
    ],
    [
      '',
      '',
      'More response time from left to right',
      '',
      'Audio status only. Select Sounds to listen to samples.',
      'Change steps to compare outputs',
      'Blue · test level. Green · background including information signals.'
    ]
  )[lesson]
  if (lesson === 0 || lesson === 1 || lesson === 3)
    $('timer').textContent =
      clock.toFixed(2) +
      ' / ' +
      duration.toFixed(2) +
      ' s　' +
      (lesson === 3
        ? clock < state.a
          ? tr('状态判定中', 'Detecting')
          : clock < state.a + state.b
            ? tr('产生信号中', 'Generating')
            : tr('信号产生', 'Signal on')
        : lesson === 1
          ? tr('单群时序', 'Burst')
          : tr('指示灯示意', 'Light'))
  $('play').textContent =
    lesson === 6
      ? tr('切换类别', 'Switch unit')
      : lesson === 2 || lesson > 3
        ? tr('下一步 →', 'Next →')
        : running
          ? tr('Ⅱ　暂停', 'Ⅱ Pause')
          : tr('▶　播放', '▶ Play')
}
function tick(now) {
  if (!running) return
  clock += Math.min((now - last) / 1000, 0.1) * Number($('speed').value)
  last = now
  if (clock >= duration) {
    running = false
    clock = duration
  }
  renderTime()
  if (running) requestAnimationFrame(tick)
}
$('play').onclick = () => {
  if (lesson === 6) return change('kind', 1 - state.kind)
  if (lesson === 2 || lesson > 3) {
    const k = lesson === 2 ? 'time' : 'event'
    state[k] = (state[k] + 1) % (lesson === 4 ? 2 : 3)
    controls()
    return
  }
  if (clock >= duration) clock = 0
  running = !running
  last = performance.now()
  if (running) requestAnimationFrame(tick)
  renderTime()
}
$('catalog').onclick = () => {
  $('lab').classList.remove('expanded')
  $('workspace').classList.toggle('closed')
}
$('reset').onclick = () => {
  start(lesson, { device: state.kind ? 'portable' : 'cart', reset: true })
  labScene?.home()
}
$('menu').onclick = (e) => {
  const btn = e.target.closest('[data-lesson]')
  if (btn) {
    start(+btn.dataset.lesson)
    if (innerWidth <= 850) $('workspace').classList.add('closed')
  }
}
function change(key, value) {
  state[key] = value
  if (lesson === 6 && key === 'kind') progress.restorePoint()
  if (key === 'route') activePart = 1
  if (key === 'level') state.hz = value ? 0.6 : 2
  if (lesson === 1 && ['level', 'program'].includes(key)) resetPulse()
  clock = 0
  running = false
  controls()
}
$('settings').onclick = (e) => {
  if (e.target.closest('#listenBurst')) return alarmSounds.playBurst()
  if (e.target.matches('button[data-key]')) change(e.target.dataset.key, +e.target.dataset.value)
}
$('settings').oninput = (e) => {
  const el = e.target
  if (el.tagName === 'SELECT') return change(el.dataset.key, +el.value)
  state[el.dataset.key] = +el.value
  $(el.dataset.key + 'Value').textContent = el.value + el.dataset.unit
  clock = 0
  running = false
  update()
}
