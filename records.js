/* Practice only. Keys distinguish methods and mounting, never display language. */
const drafts = new Map()
// Keep worksheets in memory only. A saved lesson never contains a measurement or note.
const pendingSheets = new Map()
let worksheetChanges = 0

function openPendingSheet() {
  if (!pendingSheets.size) return
  show(0)
  if (!pendingSheets.has(draft())) {
    const target = pendingSheets.values().next().value
    if (target.edition !== edition) applyOptions(target.edition, isEn)
    start(target.lesson)
    Object.assign(state, target.settings)
    controls()
  }
  showSheet()
}
function commonFields() {
  return tr(
    [
      '样品代号及模式',
      '检验日期',
      '温度 / ℃',
      '湿度 / %RH',
      '仪器及编号',
      '测量量程',
      '上次校准日期',
      '校准到期日',
      '依据版本与适用性',
      '结果、备注及证据编号'
    ],
    [
      'Sample code and mode',
      'Test date',
      'Temperature / °C',
      'Humidity / %RH',
      'Instrument and ID',
      'Range',
      'Last calibration',
      'Calibration due',
      'Edition and applicability',
      'Results, remarks and evidence ID'
    ]
  )
}
function recordFields() {
  const fields = currentCourse().fields
  if (lesson === 1) {
    const durations = pulses.map((_, i) => tr('脉冲 ', 'Pulse ') + (i + 1) + ' · td / ms')
    const gaps = pulses.slice(1).map((_, i) => tr('间隔 ', 'Gap ') + (i + 1) + '–' + (i + 2) + ' · ts / ms')
    const spectral = isH()
      ? tr(
          [
            '最强频率分量及声级',
            '150–1000 Hz 内分量',
            '150–4000 Hz 峰数',
            '上升沿噪声与脉冲重叠',
            '声学采集位置及证据编号'
          ],
          [
            'Strongest components and levels',
            'Component in 150–1,000 Hz',
            'Peak count in 150–4,000 Hz',
            'Rise noise and pulse overlap',
            'Acoustic position and evidence ID'
          ]
        )
      : fields.slice(7, 11)
    return [
      tr('报警事件、档位与优先级', 'Condition, setting and priority'),
      ...fields.slice(0, 3),
      ...durations,
      ...gaps,
      ...fields.slice(4, 7),
      ...spectral,
      ...fields.slice(12),
      ...(isPointer()
        ? tr(
            ['听觉指针来源与适用表', '配套文件及 tb 核对', '驱动削顶核对 / 证据'],
            ['Pointer source and table', 'Supplied file and tb check', 'Clipping check and evidence']
          )
        : [])
    ]
  }
  if (lesson !== 6) return fields
  const basics = tr(
    [
      '设备类别和测量基准',
      '放置方式与安装高度 / m',
      '实测半径 / m',
      '话筒与 1 类声级计',
      '频率及时间计权',
      '随附文件声级范围及半径',
      '背景、环境及修正依据',
      '不确定度（适用时）'
    ],
    [
      'Equipment type and datum',
      'Mounting and height / m',
      'Actual radius / m',
      'Microphone and class 1 meter',
      'Frequency and time weighting',
      'Declared range and radius',
      'Background, environment and corrections',
      'Uncertainty if applicable'
    ]
  )
  const extra = isH()
    ? tr(
        [
          '传达部件及基准体尺寸 / m',
          '特征尺寸 d₀ / m',
          '最小净距 / m',
          'LAFmax 和背景判据',
          '使用 G 时的驱动削顶证据'
        ],
        [
          'Communicator and box / m',
          'Characteristic dimension d₀ / m',
          'Minimum clearance / m',
          'LAFmax and background criterion',
          'Annex G drive clipping evidence'
        ]
      )
    : tr(
        ['脉冲示值处理方法', '中心轴或球心离地高度 / m', '表面净距或中心半径依据'],
        ['Burst treatment', 'Axis datum or centre height / m', 'Gap or radius basis']
      )
  return [...basics, ...extra]
}
function draft() {
  const variant =
    lesson === 6
      ? [state.kind, state.kind && !isH() ? state.hc : 'floor']
      : lesson === 1
        ? [state.level, pulses.length, state.route, state.program]
        : []
  const k = [edition, lesson, ...variant].join('-')
  if (!drafts.has(k)) drafts.set(k, new Map())
  return drafts.get(k)
}
function recordRows() {
  return levels.flatMap((l) => tr(['最大', '最小'], ['Max', 'Min']).map((v) => l + ' · ' + v))
}
function levelTable() {
  const ids = pointIds()
  const rows = recordRows()
  const headers = [
    ...ids.map((id) => tr(id + ' 号', 'P' + id)),
    tr('背景', 'Background'),
    tr('测面平均', 'Surface mean')
  ]
  const columnTitle = tr('优先级 / 档位', 'Priority / volume')
  const metric = isH() ? 'L<sub>AFmax</sub>' : tr('A 计权声压级', 'A-weighted SPL')
  return `<h3>${tr('逐点记录', 'Point readings')} · ${metric} / dB</h3>
    <p>${tr('仅填设备提供的优先级。空白表示未录入，测面平均栏填写按适用方法处理后的结果。', 'Use the available priorities. Blank fields have no readings. Enter the result calculated by the applicable method under Surface mean.')}</p>
    <div class="scrollTable"><table class="reading"><thead><tr><th>${columnTitle}</th>
      ${headers.map((v) => '<th>' + v + '</th>').join('')}<th>${tr('等权演算', 'Energy mean')}</th>
    </tr></thead><tbody>${rows
      .map(
        (row, i) => `<tr><th>${row}</th>
      ${headers.map((label, j) => `<td><input type="number" step="any" aria-label="${row} ${label}" data-key="read-${i}-${j}" data-field="${row} ${label}"></td>`).join('')}
      <td class="mean">—</td></tr>`
      )
      .join('')}</tbody></table></div>
    <p>${tr('等权演算采用 10 log₁₀(Σ10^(Lᵢ/10) / n)，未计入修正。', 'Equal weights use 10 log₁₀(Σ10^(Lᵢ/10) / n) without corrections. ')}
    ${isH() ? tr('按 ISO 3744 §4.2 核对背景，本页不做逐点 6 dB 判定。', 'Review ISO 3744 §4.2 for background. No per-position 6 dB verdict is made.') : tr('最小差仅用于排查各点与该行背景的差异。', 'Minimum margin is a diagnostic against the row background.')}</p>
    <h3>${tr('报警状态、实际档位与备注', 'Conditions, actual volume and remarks')}</h3>
    <div class="fields supplement">${rows
      .map((row, i) =>
        tr(['报警状态', '音量档位', '备注'], ['Condition', 'Actual volume', 'Remarks'])
          .map(
            (label, j) =>
              `<label>${row} · ${label}<input data-key="condition-${i}-${j}" data-field="${row} · ${label}"></label>`
          )
          .join('')
      )
      .join('')}</div>`
}
function computeMeans() {
  for (const row of $('rows').querySelectorAll('.reading tbody tr')) {
    const values = [...row.querySelectorAll('input')].map((x) => x.valueAsNumber)
    values.pop()
    const bg = values.pop(),
      peak = Math.max(...values)
    const mean =
      peak + 10 * Math.log10(values.reduce((sum, x) => sum + 10 ** ((x - peak) / 10), 0) / values.length)
    const margin =
      !isH() && Number.isFinite(bg)
        ? tr(' / 最小差 ', ' / Min margin ') + (Math.min(...values) - bg).toFixed(1)
        : ''
    row.lastElementChild.textContent = Number.isFinite(mean) ? mean.toFixed(1) + margin : '—'
  }
}
function practiceName() {
  if (lesson === 7) return tr('报警预置、限值与访问权限', 'Presets, limits and access control')
  if (lesson === 0 && state.multi) return tr('多条报警 · 远近观察', 'Concurrent conditions · Two viewing distances')
  if (lesson === 6) {
    const surface = layoutNow().hemisphere ? tr('半球', 'hemisphere') : tr('圆周', 'circle')
    return tr(['非移动 / 移动', '可携带'], ['Stationary / mobile', 'Portable'])[state.kind] + ' · ' + surface
  }
  if (lesson === 1)
    return (
      levels[state.level] +
      ' · ' +
      pulses.length +
      tr(' 脉冲 · ', ' pulses · ') +
      (state.route ? tr('声学', 'acoustic') : tr('驱动', 'drive')) +
      ' · ' +
      pulseSpec(state.level).table
    )
  return ''
}
function exportPractice() {
  const rows = [
    [tr('教学练习，非检验记录', 'Training only. No test verdict.'), lessons[lesson][0], practiceName()],
    [editionName(), currentCourse().table],
    ...Array.from($('rows').querySelectorAll('input'), (el) => [el.dataset.field, el.value])
  ]
  if (lesson === 6) {
    const g = layoutNow()
    rows.push(
      [],
      [tr('演示坐标，非实测值', 'Illustrative coordinates only'), editionRef(), tr('单位 m', 'Metres')],
      [datumName(g), metres(g.originHeight), 'R', g.radius],
      ['P', 'X', 'Y', 'ρ', 'Δz', 'H', g.surfaceRule ? 'S–P' : 'O–P']
    )
    for (const p of g.points)
      rows.push([p.id, ...[p.x, p.y, p.horizontal, p.dz, p.height, p.distance].map((x) => +x.toFixed(4))])
  }
  const quote = (v) =>
    typeof v === 'number'
      ? String(v)
      : '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
  const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.download =
    tr('教学练习-', 'Practice-') +
    edition +
    '-' +
    lessons[lesson][0] +
    (lesson === 6 ? (state.kind ? '-portable' : '-cart') : '') +
    '.csv'
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  a.click()
  pendingSheets.delete(draft())
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function showSheet() {
  running = false
  renderTime()
  const hint = recordHint(lesson)
  const setup =
    lesson === 6 ? '<p class="sheetHint">' + editionRef() + ' · ' + distanceRule(layoutNow()) + '</p>' : ''
  $('rows').innerHTML = `<h2>${lessons[lesson][0]} · ${tr('记录练习', 'Worksheet')}</h2>
    <b>${editionName()} · ${currentCourse().table}　${practiceName()}</b>
    <p>${tr('仅供教学，刷新后清空。请勿输入客户信息。示例数据不会填入实测栏。', 'Training only. Reloading clears these entries. Keep client details out. Measurement fields start empty.')}</p>
    ${hint ? '<details open><summary>' + tr('英文记录对照', 'TRF notes') + '</summary><p>' + hint + '</p></details>' : ''}
    ${setup}
    <div class="fields">${[...commonFields(), ...recordFields()].map((label, i) => `<label>${label}<input data-key="field-${i}" data-field="${label}"></label>`).join('')}</div>
    ${lesson === 6 ? levelTable() : ''}
    <button class="primary" id="exportPractice">${tr('导出本页练习 CSV', 'Export worksheet CSV')}</button>`
  const entries = draft()
  for (const el of $('rows').querySelectorAll('input')) el.value = entries.get(el.dataset.key) || ''
  computeMeans()
  $('exportPractice').onclick = exportPractice
  $('sheet').showModal()
  $('sheet').scrollTop = 0
}
$('rows').oninput = (e) => {
  const page = draft()
  worksheetChanges++
  if (e.target.value) page.set(e.target.dataset.key, e.target.value)
  else page.delete(e.target.dataset.key)
  if (page.size) pendingSheets.set(page, { lesson, edition, settings: { ...state } })
  else pendingSheets.delete(page)
  computeMeans()
}
$('record').onclick = showSheet
