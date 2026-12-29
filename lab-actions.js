/* Signal behaviour shared by the lab controls, display and teaching notes. */
const alarmLab = (() => {
  // These are bounded teaching choices. Never store worksheet values or patient data here.
  const limits = [75, 80, 85, 90]
  const input = 82
  const modes = () =>
    tr(
      ['正常输出', '声音暂停', '声音关闭', '已确认 A', '报警暂停', '报警关闭', '定时已确认 A'],
      [
        'Normal output',
        'Audio paused',
        'Audio off',
        'A acknowledged',
        'Alarm paused',
        'Alarm off',
        'A acknowledged (timed)'
      ]
    )
  const acknowledged = () => state.mode === 3 || state.mode === 6
  const timed = () => [1, 4, 6].includes(state.mode)
  const levelNames = () =>
    tr(['参数 A 超限', '传感器 B 断开', '电池电量低'], ['A above limit', 'Sensor B off', 'Low battery'])
  const activeLevels = () => [0, 1, 2].filter((i) => state.mask & (1 << i))
  const lightOff = () => lesson === 0 && state.multi && !state.mask
  const operatorLab = () => [4, 5, 7].includes(lesson)
  const button = (id, text, accent = false, disabled = false) =>
    `<button type="button" data-op="${id}" class="${accent ? 'opAccent' : ''}"${disabled ? ' disabled' : ''}>${text}</button>`
  const buttons = (...items) => `<div class="opButtons">${items.join('')}</div>`
  const stat = (title, value, highlight = '') =>
    `<div class="opStat ${highlight}"><small>${title}</small><b>${value}</b></div>`

  function initial(i) {
    if (i === 0) return { multi: 0, mask: 7, page: 0 }
    if (i === 4 || i === 5) return { scope: 0, second: 0, silenced: 0, tried: false, latch: 2 }
    if (i === 7)
      return {
        limit: 1,
        saved: 1,
        profile: 0,
        factoryDefault: 0,
        action: 0,
        actor: 0,
        access: false,
        patient: false
      }
    return {}
  }
  function setPriority() {
    if (state.multi) {
      const active = activeLevels()
      state.level = active[0] ?? 0
      if (state.page > active.length) state.page = 0
    }
    state.hz = state.level === 1 ? 0.6 : 2
  }
  function clearAcknowledgement() {
    if (!state.event) state.silenced = 0
    if (state.event && state.mode) {
      if ([4, 5].includes(state.mode)) state.silenced = 2
      else if (!state.silenced) state.silenced = 1
      if (acknowledged()) state.mode = 0
    }
  }
  function changed(key) {
    if (lesson === 0 && ['multi', 'level', 'mask'].includes(key)) {
      state.page = 0
      if (key === 'multi' && state.multi) state.mask = 7
      setPriority()
    }
    if (lesson === 5) {
      state.tried = false
      clearAcknowledgement()
    }
    if (lesson === 7 && key === 'limit') state.action = 1
  }

  // Both the close-up and the WebGL texture use these rows.
  function screen(rows = []) {
    const target = $('signalScreen')
    target.hidden = !rows.length
    $('waves').toggleAttribute('hidden', rows.length > 0)
    target.innerHTML = rows
      .map(([text, label, tone]) => `<div style="--tone:${tone}"><span>${text}</span><b>${label}</b></div>`)
      .join('')
  }
  function showPanel(name, lamp, rows, output) {
    $('banner').textContent = name
    $('output').textContent = output
    $('lamp').hidden = lamp === null
    $('unit').style.setProperty('--alarm', colors[lamp ?? 3])
    screen(rows)
  }

  function visualSettings() {
    const s = state
    let html = choice('multi', tr('报警情景', 'Scenario'), tr(['单条', '多条并发'], ['Single', 'Concurrent']))
    if (!s.multi) return html + choice('level', tr('报警优先级', 'Alarm priority'), levels)
    html += `<label>${tr('触发或撤去状态', 'Trigger or clear a condition')}</label><div class="opLevels">`
    levelNames().forEach((label, i) => {
      const active = Boolean(s.mask & (1 << i))
      html += `<button data-key="mask" data-value="${s.mask ^ (1 << i)}" aria-pressed="${active}" class="priority${i}"><b>${levels[i]}</b>${label}<span>${active ? '✓' : '+'}</span></button>`
    })
    return (
      html +
      '</div>' +
      buttons(
        button('restoreAll', tr('全部触发', 'Trigger all')),
        button('clearAll', tr('全部撤去', 'Clear all'))
      )
    )
  }
  function visualHeader(detail) {
    const s = state
    if (!s.multi)
      return `<div class="row"><b>${tr('指示灯时序', 'Light timing')} · 3 s</b><small>${detail}</small>${button('multi', tr('多条并发', 'Compare alarms'))}</div>`
    const n = activeLevels().length
    const count = s.page ? `${s.page}/${n}` : tr(`${n} 条`, `${n} active`)
    const view = s.dist ? tr('4 m · 定位设备', '4 m · Locate') : tr('1 m · 辨认状态', '1 m · Identify')
    const next = s.page ? tr('下一条', 'Next') : tr('逐条看', 'One by one')
    return (
      `<div class="row opVisual"><b>${view} · ${n ? levels[s.level] : tr('无', 'None')}</b>` +
      buttons(
        !s.dist && n > 1 ? button('page', next + ' ' + count) : '',
        s.page && !s.dist ? button('allRows', tr('列表', 'List')) : '',
        button(
          n ? 'drop' : 'restoreAll',
          n ? tr('撤去最高级', 'Clear highest') : tr('全部触发', 'Trigger all'),
          true
        )
      ) +
      '</div>'
    )
  }
  function describeVisual() {
    if (lightOff())
      return tr(
        '本例不栓锁，所有事件撤去后灯灭。查栓锁行为请进入“栓锁与复位”。',
        'These signals are non-latching. Clear all conditions to turn the lamp off. Compare with Latch & reset.'
      )
    if (state.level === 2)
      return tr(
        '此刻只剩低级，设备仍支持高、中级。不能据此免做 4 m 检查。低级还可用黄色常亮。',
        'Only low remains. The system still supports high and medium conditions. The low-only exemption does not apply. Steady yellow is another low option.'
      )
    return state.dist
      ? tr(
          '需要视觉定位时，远处先找设备及最高级。撤去最高级后，观察灯色和时序，再回到 1 m 查看明细。',
          'Where visual location is needed, find the unit and highest priority. Clear it, compare the light, then return to 1 m.'
        )
      : tr(
          '1 m 要能辨认每一项及其优先级，可自动呈现或逐条调出。翻页时顶灯仍表示最高级。本例没有智能抑制。',
          'At 1 m identify every condition and its priority, automatically or on demand. Paging does not change the highest-priority light. No intelligent suppression is used here.'
        )
  }
  function visualPanel() {
    const ids = activeLevels()
    const shown = state.page && !state.dist ? ids.slice(state.page - 1, state.page) : ids
    const rows = shown.map((i) => [levelNames()[i], levels[i] + ' ' + '!'.repeat(3 - i), colors[i]])
    if (!rows.length) rows.push([tr('无当前报警', 'No active alarms'), '—', colors[3]])
    const title =
      tr('设备 08', 'Unit 08') +
      '  ·  ' +
      (ids.length ? tr('最高优先级 ', 'Highest priority · ') + levels[ids[0]] : tr('灯灭', 'Lamp off'))
    showPanel(title, ids[0] ?? null, rows, tr('信息 · 网络已连接', 'Info · Connected'))
  }
  function visualTimer() {
    const active = activeLevels()
    if (!active.length) return tr('无报警 · 顶灯熄灭', 'No active condition · Lamp off')
    if (state.dist)
      return (
        tr('4 m · 设备 08 · ', '4 m · Unit 08 · ') +
        levels[state.level] +
        (state.level === 2 ? tr(' · 常亮', ' · Steady') : ` · ${state.hz} Hz`)
      )
    const shown = state.page ? [active[state.page - 1]] : active
    return shown.map((i) => `${levels[i]} · ${levelNames()[i]}`).join('　/　')
  }

  const presetLabel = () => (state.profile ? 'F' : 'A')
  const defaultLabel = () => (state.factoryDefault ? 'F' : 'A')
  function presetSettings() {
    const s = state
    return (
      choice('limit', tr('临时调整当前上限', 'Adjust the live upper limit'), limits) +
      buttons(
        button('power', tr('断电 30 s 后恢复', '30 s outage'), true),
        button('recall', tr('调用 A', 'Recall A')),
        button('factory', tr('调用 F', 'Recall F'))
      ) +
      `<details id="presetAccess"${s.access ? ' open' : ''}>
      <summary>${tr('存储权限与默认预置', 'Access and default preset')} · ${defaultLabel()}</summary>
      ${choice('actor', tr('模拟身份', 'Simulated role'), tr(['操作者', '已授权责任方'], ['Operator', 'Organization']))}
      ${buttons(
        button('save', tr('保存到 A', 'Save to A')),
        button('default', tr('默认改为 ', 'Set default to ') + (s.factoryDefault ? 'A' : 'F'))
      )}
      <p>${tr(
        '本例 A 是责任方方案，F 是制造商方案（75）。操作者可调当前值，不能覆盖 A 或更改默认指向。',
        'A is protected by the responsible organization. F is the factory profile (75). An operator can adjust the live limit but cannot overwrite A or change the default.'
      )}</p>
      </details>
      <details id="patientPaths"${s.patient ? ' open' : ''}>
      <summary>${tr('换患者 · 三种选择路径', 'New patient · Three paths')}</summary>
      <p>${tr(
        '§6.5.4.2 e)–g) 的不同实现示例。分别试用默认预置、手动选择 F 或选择保留现值。',
        'Alternative designs under 6.5.4.2 e)–g). Try automatic default selection, choosing F, or retaining previous settings if offered.'
      )}</p>
      ${buttons(
        button('auto', tr('默认 ', 'Auto ') + defaultLabel()),
        button('pick', tr('选 F', 'Choose F')),
        button('keep', tr('保留现值', 'Retain'))
      )}
      </details>`
    )
  }

  function presetAction(op) {
    const s = state
    const recall = (profile, action) => {
      s.profile = profile
      s.limit = profile ? 0 : s.saved
      s.action = action
    }
    switch (op) {
      case 'power':
        // For a 30 s interruption the live settings are the restoration target.
        s.action = 2
        break
      case 'recall':
        recall(0, 3)
        break
      case 'factory':
        recall(1, 4)
        break
      case 'save':
        if (!s.actor) s.action = 5
        else {
          s.saved = s.limit
          s.profile = 0
          s.action = 6
        }
        break
      case 'default':
        if (!s.actor) s.action = 5
        else {
          s.factoryDefault = 1 - s.factoryDefault
          s.action = 7
        }
        break
      case 'auto':
        recall(s.factoryDefault, 8)
        break
      case 'pick':
        recall(1, 9)
        break
      case 'keep':
        s.action = 10
        break
      case 'adjust':
        s.limit = s.saved === 2 ? 1 : 2
        s.action = 1
        break
    }
  }

  function nextPreset() {
    if (state.action === 2) return ['recall', tr('调用 A', 'Recall A')]
    if (state.action === 1) return ['power', tr('断电 30 s', '30 s outage')]
    const target = state.saved === 2 ? 80 : 85
    return ['adjust', tr('调至 ', 'Set ') + target]
  }

  function presetOutput() {
    const s = state
    const current = limits[s.limit],
      stored = limits[s.saved]
    const active = input > current
    const id = presetLabel()
    const modified = s.limit !== (s.profile ? 0 : s.saved)
    const prefix = tr('当前上限', 'Live limit')
    const cause = active ? tr('参数 A 超限', 'A above limit') : tr('无当前报警', 'No active alarm')
    const message = [
      tr(
        '先把上限调到 85，观察当前设置和 A 存档。',
        'Set the limit to 85. Compare the live value with stored A.'
      ),
      tr('只调整了当前限值。试试断电 30 s。', 'Only the live limit changed. Try a 30 s interruption.'),
      tr(
        `复电后自动恢复 ${current}。重新调用 A 将得到 ${stored}。`,
        `Power restored at ${current}. Recalling A will load ${stored}.`
      ),
      tr(`已调用 A 的存档值 ${stored}。`, `Recalled the stored value of A (${stored}).`),
      tr('已调用制造商方案 F。默认指向未改变。', 'Loaded factory profile F. The default is unchanged.'),
      tr(
        '权限不足。操作者不能改写受保护的预置或默认指向。',
        'Access denied. The operator cannot overwrite protected presets or the default.'
      ),
      tr(`已保存到 A，下次调用得到 ${stored}。`, `Saved to A. Recall will load ${stored}.`),
      tr(
        `默认指向 ${defaultLabel()}，当前值未改变。`,
        `Default is now ${defaultLabel()}. The live limit is unchanged.`
      ),
      tr(`已自动选择默认预置 ${id}。`, `Default preset ${id} selected automatically.`),
      tr('操作者选择了 F。默认指向不变。', 'The operator chose F. The default is unchanged.'),
      tr(
        `选择保留原设置 ${current}。请核对是否适用。`,
        `Retained the previous limit of ${current}. Check suitability.`
      )
    ][s.action]
    showPanel(
      cause + (active ? ' · ' + levels[0] : ''),
      active ? 0 : null,
      [
        [tr('测试输入', 'Test input'), input, '#73e6c1'],
        [prefix + ` · ${id}${modified ? ' *' : ''}`, current, '#88caff'],
        [tr('预置 A 已存', 'Stored A'), stored, '#e1ebf7']
      ],
      tr('默认 ', 'Default ') + defaultLabel()
    )
    const relationship = `${input} ${active ? '>' : '≤'} ${current}`
    const plot =
      `<div class="opValues">` +
      stat(tr('已存预置 A', 'Stored A'), stored) +
      stat(prefix + ` · ${id}${modified ? ' *' : ''}`, current, 'liveValue') +
      stat(
        relationship,
        active ? tr('已触发', 'Active') : tr('未触发', 'Clear'),
        active ? 'overLimit' : 'normalLimit'
      ) +
      '</div>'
    const explanation = tr(
      '输入固定为 82，超过上限即触发。* 表示当前值与调用的预置不同。短时断电恢复断电前设置，重新调用才读取存档。',
      'Input 82 triggers an alarm above the limit. * marks a change from the selected preset. Short outages restore the live settings. Recall reads the stored profile.'
    )
    return { plot, message, explanation, summary: `${relationship} · ${cause}`, next: nextPreset()[1] }
  }

  function eventSettings() {
    const s = state
    if (lesson === 4)
      return (
        select('mode', tr('先对 A 操作', 'Act while A is active'), modes()) +
        (s.mode && !acknowledged()
          ? choice('scope', tr('作用范围', 'Scope'), tr(['A、B 一组', '仅 A'], ['A and B', 'A only']))
          : '') +
        choice(
          'event',
          tr('再引入状态 B', 'Then trigger B'),
          tr(['仅当前 A', '随后新增 B'], ['A only', 'A then B'])
        ) +
        buttons(
          s.mode
            ? button('resume', timed() ? tr('模拟到期', 'Let time expire') : tr('结束非激活', 'Reactivate'))
            : '',
          button('continue', tr('接着做复位 →', 'Continue to reset →'), true)
        )
      )
    return (
      choice(
        'latch',
        tr('对比设备设计', 'Compare designs'),
        tr(['非栓锁', '声光栓锁', '仅文字栓锁'], ['No latch', 'All latch', 'Text only'])
      ) +
      select(
        'event',
        tr('A 的状态', 'A sequence'),
        tr(
          ['① 触发事件发生', '② 触发事件消失', '③ 消失后执行复位'],
          ['1 · Trigger A', '2 · Cause cleared', '3 · Reset after clearance']
        )
      ) +
      buttons(
        button('ack', tr('已确认 A', 'Acknowledge A'), false, !!s.event || !!s.mode),
        button('second', s.second ? tr('撤去 B', 'Clear B') : tr('触发 B', 'Trigger B')),
        button('resetA', tr('复位 A', 'Reset A'), true)
      ) +
      buttons(
        s.mode
          ? button('resume', timed() ? tr('模拟到期', 'Let time expire') : tr('结束非激活', 'Reactivate'))
          : button('pause', tr('组内声音暂停', 'Pause group audio')),
        button(
          'returnA',
          tr('重新触发 A', 'Retrigger A'),
          false,
          !s.event || (s.event === 1 && s.latch && s.silenced !== 2)
        )
      )
    )
  }

  // A is present before the operator action. B always arrives afterwards.
  function eventOutputs() {
    const s = state
    const resetLab = lesson === 5
    const a = !resetLab || !s.event
    const b = Boolean(resetLab ? s.second : s.event)
    const group = !s.scope && !acknowledged()
    const allSignals = [4, 5].includes(s.mode)
    const held = resetLab && s.event === 1 && s.latch > 0 && s.silenced !== 2
    const full = held && s.latch === 1
    const aText = (a || held) && !allSignals
    const bText = b && !(group && allSignals)
    const aLight = (a || full) && !allSignals
    const aAudio = !s.mode && (a || (full && !s.silenced))
    const bAudio = b && (!s.mode || !group)
    const lamp = aLight ? 0 : bText ? 1 : null
    return { a, b, held, aText, bText, aAudio, bAudio, lamp }
  }
  function renderEvents() {
    const s = state
    const { a, b, held, aText, bText, aAudio, bAudio, lamp } = eventOutputs()
    const resetLab = lesson === 5
    const aTag = held ? tr('A 已恢复 · 保留', 'A cleared · Latched') : levelNames()[0]
    const rows = []
    if (aText) rows.push([aTag, levels[0], colors[0]])
    if (bText) rows.push([levelNames()[1], levels[1], colors[1]])
    if (!rows.length) rows.push([tr('无报警文字', 'No alarm text'), '—', colors[3]])
    const status = modes()[s.mode]
    const scope = s.mode && !acknowledged() ? (s.scope ? ' · A' : ' · A+B') : ''
    const signals = (aOn, bOn) => [aOn && 'A', bOn && 'B'].filter(Boolean).join(' + ') || '—'
    const voices = signals(aAudio, bAudio)
    const audio = tr('声音 ', 'Audio ') + voices
    showPanel(status + scope, lamp, rows, audio)
    const cells = [
      stat(tr('报警状态', 'Conditions'), signals(a, b)),
      stat(tr('听觉输出', 'Audio'), voices),
      stat(tr('顶灯', 'Light'), lamp === null ? '—' : levels[lamp]),
      stat(tr('1 m 文字', '1 m text'), signals(aText, bText) + (held && aText ? ' *' : ''))
    ]
    let message, explanation
    if (!resetLab) {
      if (!s.mode) message = tr('先选择操作，再触发 B。', 'Select an action, then trigger B.')
      else if (acknowledged())
        message = b
          ? tr(
              '确认只影响当时的 A。后来触发的 B 仍可发声。',
              'Acknowledgement applied to A. New B can still sound.'
            )
          : tr(
              'A 的声音停止，1 m 文字保留。试着触发 B。',
              'A is quiet. Its 1 m indication remains. Trigger B.'
            )
      else
        message =
          (s.scope ? tr('仅 A 受影响。', 'A only. ') : tr('本例覆盖 A、B。', 'Group A and B. ')) +
          ([4, 5].includes(s.mode)
            ? tr(
                '范围内声光均非激活，状态标记仍需可见。',
                'Audio and visual alarms are inactive in scope. Check the state indicator.'
              )
            : tr('只停声音，保留 1 m 指示。', 'Audio is inactive. Keep the 1 m indication.'))
      explanation = tr(
        '声音暂停、声音关闭和已确认均保留 1 m 视觉指示，4 m 顶灯允许受影响，本例保留。报警暂停和报警关闭还涉及视觉信号。此处显示输出状态，实机按表 5 核查符号和 1 m 可见性。',
        'Audio pause, audio off and acknowledgement preserve the 1 m indication. The 4 m light can be affected. Here it stays on. Alarm paused and alarm off affect visual signals too. This readout shows status. Verify actual symbols and legibility at 1 m against Table 5.'
      )
    } else {
      if (a)
        message = s.tried
          ? tr(
              'A 仍存在，未满足 §3.7 的复位前提。请先撤去 A。',
              'A is still active. Reset under 3.7 requires the cause to clear first.'
            )
          : tr('撤去 A 后，分别对比顶灯、声音和文字。', 'Clear A, then compare light, audio and text.')
      else if (s.event === 2)
        message =
          tr('复位只针对 A。', 'Reset targets A. ') +
          (s.mode
            ? tr('其他非激活状况保留。', 'Other inactivation states remain.')
            : b
              ? tr('B 仍存在。', 'B is still active.')
              : tr('遗留指示已清除。', 'Any remaining indication is cleared.'))
      else
        message =
          held && aText
            ? tr(
                '* A 已消失，文字仍保留。现在可以复位 A。',
                '* A has cleared. Its text remains. Reset A now.'
              )
            : tr('本例没有遗留的 A 信号。', 'No A signal remains in this example.')
      explanation = tr(
        '此处演示各路输出状态。只在相关状态已不存在时讨论复位。§6.9 允许标记复位方法。附录 A 说明它可与其他操作合并，不能推断会解除全部静音。设备设计对比仅供教学，实机选择栓锁方式的权限另查 §6.7。',
        'The readout shows output states. Reset addresses a past condition. Clause 6.9 allows marking the method. Annex A discusses combined controls. Check what happens to other silences separately. Access to real latch choices is restricted under 6.7.'
      )
    }
    const next = resetLab
      ? tr(['撤去 A', '复位 A', '再触发 A'], ['Clear A', 'Reset A', 'Trigger A'])[s.event]
      : s.event
        ? tr('撤去 B', 'Clear B')
        : tr('触发 B', 'Trigger B')
    const plot = `<div class="opValues opSignals">${cells.join('')}</div>`
    return { plot, message, explanation, summary: status + scope + ' · ' + audio, next }
  }

  function render() {
    const result = lesson === 7 ? presetOutput() : renderEvents()
    $('plot').innerHTML = result.plot + `<div class="opMessage" role="status">${result.message}</div>`
    $('opFeedback').textContent = result.summary + ' · ' + result.message
    $('summary').textContent = result.summary
    $('explain').textContent = result.explanation
    $('play').textContent = result.next + ' →'
    $('lamp').style.opacity = 1
    $('banner').style.background = ''
  }
  function act(op) {
    if (lesson === 0) {
      if (op === 'multi') return change('multi', 1)
      if (op === 'page') return change('page', (state.page % activeLevels().length) + 1)
      if (op === 'allRows') return change('page', 0)
      if (op === 'drop') return change('mask', state.mask & ~(1 << state.level))
      return change('mask', op === 'restoreAll' ? 7 : 0)
    }
    const s = state
    if (lesson === 7) presetAction(op)
    else if (op === 'continue') {
      start(5, { fromA: { mode: s.mode, scope: s.scope, second: s.event } })
      workspace.classList.remove('quiet')
      revealStage()
      return
    } else {
      s.tried = false
      if (op === 'resume') s.mode = 0
      if (op === 'ack' && !s.event && !s.mode) s.mode = 3
      if (op === 'pause') Object.assign(s, { mode: 1, scope: 0 })
      if (op === 'second') s.second = 1 - s.second
      if (op === 'returnA') return change('event', 0)
      if (op === 'resetA') {
        if (s.event) return change('event', 2)
        s.tried = true
      }
    }
    controls()
  }
  function next() {
    if (lesson === 7) act(nextPreset()[0])
    else change('event', (state.event + 1) % (lesson === 4 ? 2 : 3))
  }
  function onOperation(e) {
    const control = e.target.closest('[data-op]')
    if (control) act(control.dataset.op)
  }
  return {
    initial,
    setPriority,
    lightOff,
    operatorLab,
    screen,
    changed,
    clearAcknowledgement,
    visualSettings,
    visualHeader,
    visualPanel,
    visualTimer,
    describeVisual,
    render,
    next,
    onOperation,
    eventSettings,
    eventOutputs,
    presetSettings,
    limits,
    input,
    modes
  }
})()
