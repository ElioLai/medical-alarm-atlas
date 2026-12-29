/* Notes are keyed to the selected test edition, independently of the UI locale. */
let courses, rules, levels
function refreshEdition() {
  levels = levelWords()
  courses = zhCourses.map((c, i) => ({ ...c, ...(isEn ? enCourses[i] : {}) }))
  rules = zhRules.map((row, i) => {
    const copy = [...row]
    if (isEn) [copy[1], copy[5]] = enRules[i]
    if (edition !== 'yy' && !isEn) {
      copy[5] = copy[5]
        .replace('表 1 在 YY PDF 第 11 页。', '')
        .replace('课件第 38 页编号与 YY 正文不同，此处按正文。', '')
    }
    return copy
  })
  courses[6] = pressureCourse()
  if (edition !== 'yy') {
    for (const i of [0, 2]) {
      courses[i].why = courses[i].why.map((s) => s.replace('YY 表', 'IEC 表'))
    }
  }
  const spl = rules[8]
  spl[5] += isH()
    ? tr(
        ' 使用 B.1 的 1–10 号点。记录实测半径和 LAFmax，背景按 ISO 3744:2010 §4.2 核查。',
        ' Use B.1 positions 1–10. Record radius and LAFmax. Review ISO 3744:2010 §4.2 for background.'
      )
    : tr(
        ' 台车类 1、3、5、7 号，离地 1.5 m。便携类 2、4、6、8、10、12 号，以设备几何中心为球心。',
        ' Use P1, 3, 5 and 7 at 1.5 m for stationary or mobile equipment. Portable units use P2, 4, 6, 8, 10 and 12 centred on the equipment.'
      ) +
      (edition === 'yy'
        ? tr(' 台车圆周从中心轴量 1 m。', ' The cart circle is 1 m from its axis.')
        : tr(' 台车圆周距表面平均 1 m。', ' For the cart use a mean distance of 1 m from the surfaces.'))
  if (!isH()) return
  courses[7].setup = [...courses[7].setup, tr(
    '选择保留原设置时，检查操作者能否辨认恢复的是哪些值（§6.5.4.2 注）。',
    'When retaining previous settings, check that the operator can tell which values are restored (note to 6.5.4.2).'
  )]
  courses[4].why = [...courses[4].why]
  courses[4].why[2] += tr(
    ' 报警关闭或报警暂停时可停止相关信号的处理，届时该状态无法记入日志。不要套用于仅声音暂停。',
    ' During alarm off or alarm paused, processing of the affected signals may stop, preventing those conditions from being logged. Audio pause alone does not imply this.'
  )
  const extra = (id, zh, en, bodyZh, bodyEn) => [id, tr(zh, en), null, null, '', tr(bodyZh, bodyEn)]
  rules[7] = extra(
    '6.3.3.1',
    '听觉报警信号',
    'Auditory signals',
    '检查优先级编码和紧迫性。区分附录 G、经验证的其他技术和表 3、4 信号。按所用路径检查时序、频谱及验证证据。',
    'Verify priority coding and urgency. Distinguish Annex G, validated alternative technology and Tables 3/4. Check timing, spectrum and validation for the selected route.'
  )
  rules[11][5] += tr(
    ' 分清 DIS 和 DAS，按预期最大负载核对节点传输、传达部件输出和技术报警延迟。',
    ' Distinguish a DIS from a DAS and verify node delays, communicator output and technical alarms at expected maximum load.'
  )
  rules[18] = extra(
    '6.11',
    '分布式报警与信息系统',
    'Distributed alarms and information',
    '区分 DAS 和 DIS，核对源、集成器、传达部件的连接、传递确认和通信失效时的行为。',
    'Classify the DAS or DIS and trace connections, delivery confirmation and failure behaviour across source, integrator and communicator.'
  )
  rules[19] = extra(
    '6.12',
    '报警系统日志',
    'Alarm system logs',
    '如配备日志，分别检查操作者日志和责任方日志。核对访问控制、事件和时间、容量、断电保留以及维护信息。',
    'Distinguish any operator and responsible organization logs. Review access, timestamps, capacity, power loss and service information.'
  )
  rules.splice(
    20,
    0,
    extra(
      '6.13',
      '报警系统功能',
      'System functions',
      '分别确定源、集成器和传达部件。同一设备可承担多个功能，声压测量前先界定传达部件。',
      'Identify source, integrator and communicator functions. A single unit can perform more than one. Identify the communicator before sound measurement.'
    )
  )
  rules.push(
    extra(
      'G',
      '听觉报警信号',
      'Auditory signals',
      'G.1、G.2 对应听觉指针的脉冲群和单脉冲。另查 G.3 的预设指针、听觉图标及组合方式。',
      'Tables G.1 and G.2 address pointer bursts and pulses. Check G.3 for supplied pointers, then the applicable icons and combinations.'
    ),
    extra(
      'H',
      '听觉图标验证',
      'Auditory icon validation',
      '资料性附录。了解听觉图标验证的受试者、情境和识别表现。',
      'Informative guidance on participants, use scenarios and identification performance in icon validation.'
    )
  )
  courses[0].setup = [...courses[0].setup]
  courses[0].setup[1] += tr(
    ' 结合条款核对操作者位置的替代条件。',
    ' Verify any applicable operator-position alternative.'
  )
  const priority = courses[2]
  priority.parts = priority.parts.map((part, i) => i ? part : [part[0], part[1] + tr(
    ' 计数、负荷和疲劳要分别观察。',
    ' Observe counts, workload and signs of fatigue separately.'
  )])
  priority.setup = [...priority.setup, tr(
    '补充情景练习。固定观察时段，记录有效触发、系统判定和操作者反应。保持信号数不变，改变假设处理能力，再比较疲劳证据。',
    'Case exercise. Fix the interval and record the trigger, detection and response. Keep the count fixed, vary assumed capacity, then compare evidence of fatigue.'
  )]
  priority.why = [...priority.why]
  priority.why[1] += tr(
    ' §3.40 关注收到的报警是否超过处理能力，§3.39 关注频繁信号导致的脱敏。两者都不能直接决定单条报警的优先级。',
    ' Clause 3.40 compares incoming signals with capacity. Clause 3.39 concerns desensitization from frequent signals. Neither determines the priority of a particular alarm.'
  )
  priority.fields = [...priority.fields, ...tr(
    ['情景练习 · 有效触发与系统判定', '情景练习 · 负荷、响应及证据'],
    ['Case study · Trigger validity and detection', 'Case study · Workload, response and evidence']
  )]
  const delay = courses[3]
  delay.parts = delay.parts.map((part, i) => i !== 3 ? part : [part[0], part[1] + tr(
    ' 留意技术送达和操作者响应的时刻。',
    ' Mark technical delivery and the operator response separately.'
  )])
  delay.setup = [...delay.setup, rules[11][5]]
  delay.fields = [...delay.fields, ...tr(
    ['情景练习 · 系统类型及源、集成器、传达部件', '情景练习 · 技术送达、接责响应或断链'],
    ['Case study · System type, source, integrator and communicator', 'Case study · Delivery, responsibility response or link loss']
  )]
}

function pressureCourse() {
  const h = isH(),
    yy = edition === 'yy'
  const meter = yy ? 'GB/T 3785.1—2010' : h ? 'IEC 61672-1:2013' : 'IEC 61672-1:2002'
  const basis = yy ? 'GB/T 3767—2016' : 'ISO 3744:2010'
  const bg = h
    ? tr(
        '按 ISO 3744:2010 §4.2 检查背景噪声，包含信息信号。相对法比较测面和时间平均后的未修正级与相应背景，确认适用的分频带或绝对准则。',
        'Use ISO 3744:2010 §4.2 including information signals. For the relative criterion compare the uncorrected time and surface average with the corresponding background. Check any applicable band or absolute criteria.'
      )
    : tr(
        '含信息信号的外部 A 计权背景噪声须比测试声级至少低 6 dB。',
        'Check that A-weighted extraneous noise, including information signals, is at least 6 dB below the test level.'
      )
  const setup = [
    tr(
      '核实试验场地、反射面、背景和仪器校准。培训使用消声室或半消声室。',
      'Verify the test environment, reflecting plane, background and calibration. The training examples use anechoic or hemi-anechoic rooms.'
    ),
    h
      ? tr(
          '确认传达部件，设备落地。两种设备均按 B.1 至少测 1–10 号点，确定 d₀、半径及最小净距。',
          'Identify the communicator. Set the equipment on the floor. Both devices use at least B.1 positions 1–10. Check d₀, radius and clearance.'
        )
      : tr(
          '按设备类别选 F.1。台车类取 1、3、5、7，便携类取 2、4、6、8、10、12。打开坐标表核对起算点与高度。',
          'Select F.1 by equipment type. Use 1, 3, 5, 7 for stationary or mobile and 2, 4, 6, 8, 10, 12 for portable. Open the coordinates for origin and height.'
        ),
    tr(
      '使用 ' + meter + ' 的 1 类声级计，最大档依次触发设备提供的高、中、低优先级，再在最小档重复。',
      'Use a class 1 sound level meter per ' +
        meter +
        '. At maximum volume trigger each available high, medium and low condition. Repeat at minimum volume.'
    ),
    h
      ? tr(
          '逐点记录 A 计权、F 时间计权的最大声级 LAFmax。使用附录 G 听觉指针时，还要用示波器等确认驱动信号没有削顶。',
          'Record LAFmax at each position using A frequency weighting and Fast time weighting. For Annex G pointers also check the drive signal for clipping with a scope or equivalent.'
        )
      : tr(
          '核实脉冲群读数的 C.3 修正，或记录连续试验脉冲、无间隔连续脉冲群的使用情况。',
          'Verify the C.3 correction for burst indications or document the use of a continuous pulse or continuous sequence with zero spacing.'
        ),
    bg,
    tr(
      '按 ' + basis + ' §8.2.2 处理测面平均，核对高、中优先级声明范围，记录信息信号区分方法。',
      'Apply ' +
        basis +
        ' §8.2.2 to the surface average. Compare declared high and medium ranges. Check that information signals can be distinguished.'
    )
  ]
  return {
    ...zhCourses[6],
    room: tr('声压级测量区', 'Sound level lab'),
    parts: [
      [
        tr('被测设备', 'Equipment'),
        tr(
          '台车式超声仪、便携监护仪。核对几何基准。',
          'Ultrasound cart and portable monitor. Identify the datum.'
        )
      ],
      [
        tr('1 类声级计', 'Class 1 meter'),
        tr(
          '话筒的参考点 P 对准测点。确认参考方向、量程和校准。图中以防风罩中心示意。',
          'Align microphone reference P with the selected point. Check orientation, range and calibration. The centre of the windscreen represents P.'
        ) + (h ? tr(' 使用 A、F，记录 LAFmax。', ' Use A and Fast and record LAFmax.') : '')
      ],
      [
        tr('测量面', 'Surface'),
        tr(
          '点编号查看逐点高度。俯视核对方位，再回斜视核对地面基准。',
          'Choose a number to read its height. Use Top for bearings and Home to check floor height.'
        )
      ]
    ],
    setup,
    why: [
      tr(
        '外壳、开孔和安装方向改变声辐射。一个方向的声级不能代表整个测面。',
        'Enclosure, openings and mounting affect radiation. A single direction cannot represent a surface.'
      ),
      tr(
        '声级以分贝表示。等权练习先将各点声级转成能量比，再求平均并取对数。正式处理还需按适用条件评价背景和环境。',
        'For equal weights convert dB to energy ratios, average, then return to dB. Apply required background and environment procedures separately.'
      ),
      bg
    ],
    fault: h
      ? [
          tr('把台车放在 1 m 半球内，外壳离测面很近。', 'A cart almost touches a 1 m hemisphere.'),
          tr('先查哪一项？', 'What comes first?'),
          tr(
            ['界定传达部件，计算 d₀ 和净距', '保留 1 m 并少测几个点'],
            ['Identify the communicator, d₀ and clearance', 'Keep 1 m and omit some points']
          ),
          0,
          tr(
            '大型传达部件要核对整个半球的净距。',
            'A large communicator needs a clearance check over the whole hemisphere.'
          ),
          tr(
            '按增大半径序列选合适档，重新定位全部十点，记录实际半径并复测。',
            'Choose the suitable larger radius, reposition all ten microphones, record the radius and repeat.'
          )
        ]
      : [
          tr('最小档测得声级只高于背景 4 dB。', 'Minimum volume is only 4 dB above background.'),
          tr('如何处理？', 'How do you proceed?'),
          tr(
            ['降低背景并复测', '沿用最大档的差值'],
            ['Reduce background and repeat', 'Use the maximum-volume margin']
          ),
          0,
          tr('信号越弱，背景影响越大。', 'Background contributes more as the signal falls.'),
          tr(
            '排查背景和信息信号，固定工况，记录背景并逐点重测。',
            'Check noise and information signals. Hold conditions fixed, document background and retest each position.'
          )
        ],
    fields: tr(
      ['报警状态', '实设档位', '点号', '逐点声级', '测面平均', '备注'],
      ['Alarm condition', 'Volume setting', 'Position', 'Point level', 'Surface average', 'Remarks']
    )
  }
}

const isPointer = () => isH() && lesson === 1 && state.program === 1
function pulseSpec(level, pointer = isPointer()) {
  if (pointer)
    return {
      td: [
        [25, 75],
        [90, 200],
        [400, 600]
      ][level],
      gap: level ? [50, 100] : [12, 50],
      factor: 4,
      middle: 400,
      peaks: 5,
      table: 'G.1 / G.2'
    }
  return {
    td: level ? [125, 250] : [75, 200],
    gap: level ? [125, 250] : [50, 125],
    factor: 2,
    middle: 600,
    peaks: 4,
    table: tr('表 3、4', 'Tables 3 & 4')
  }
}
// Priority order is high, medium, low. A low-priority example can be non-repeating.
function interburstRange(level) {
  return ['2.5–15.0 s', '2.5–30.0 s', tr('大于 15 s 或不重复', '>15 s or no repeat')][level]
}
// Shared timing for the lab diagram, custom audio and Table 3 examples.
function pulseDefaults(level, pointer) {
  return {
    ms: pointer ? [50, 150, 500][level] : 150,
    gap: pointer ? (level ? 75 : 30) : level ? 175 : 100,
    rise: 20,
    fall: pointer ? 5 : 15
  }
}
function resetPulse() {
  Object.assign(state, pulseDefaults(state.level, isPointer()))
}
function burstWindows({ level, ms, gap, lowIndex }, spec) {
  const count = [10, 3, lowIndex + 1][level]
  const windows = []
  let start = 0
  for (let i = 1; i <= count; i++) {
    const end = start + ms
    windows.push([start, end])
    if (level === 0 && i === 5) start = end + spec.middle
    else if (level === 0 && (i === 3 || i === 8)) start = end + spec.factor * gap + ms
    else start = end + gap
  }
  return windows
}
function burstCourse() {
  const c = courses[1]
  if (!isH()) return c
  const ptr = isPointer()
  const timing = ptr
    ? tr(
        'G.1 的高优先级 x 为 12–50 ms，3、8 后为 4x + td，5 后为 0.15–0.65 s 且须大于前述长间隔。中、低的 y 为 50–100 ms。核对群内变化、跨级 td 和群间期。',
        'In G.1, high priority x is 12–50 ms. After pulses 3 and 8 allow 4x + td. After 5 allow 0.15–0.65 s, longer than those gaps. Medium and low y is 50–100 ms. Compare durations across priorities and check variation and interburst intervals.'
      )
    : tr(
        '表 3 高优先级 10 个脉冲，x 为 50–125 ms，3、8 后为 2x + td，5 后为 0.35–1.30 s。中优先级 3 个，低优先级 1 或 2 个。y 为 125–250 ms，中 td+y ≥ 高 td+x。',
        'Table 3 uses 10 high pulses, x of 50–125 ms, 2x + td after 3 and 8 and 0.35–1.30 s after 5. Medium has 3 pulses, low 1 or 2. y is 125–250 ms. Check medium td+y ≥ high td+x.'
      )
  const n = ptr ? 5 : 4
  const freq = tr(
    '在 150–4000 Hz 找至少 ' +
      n +
      ' 个峰，最强的 ' +
      n +
      ' 个频率分量中至少一个位于 150–1000 Hz。检查上升沿机械噪声和下降沿重叠。最强四分量相差宜在 15 dB 内。',
    'Find at least ' +
      n +
      ' peaks in 150–4,000 Hz. At least one of the strongest ' +
      n +
      ' must lie in 150–1,000 Hz. Check mechanical noise and overlap. The four strongest should be within 15 dB of each other.'
  )
  return {
    ...c,
    table: ptr ? '6.3.3.1 · G.1 / G.2' : '6.3.3.1 · 3 / 4',
    setup: [
      tr(
        '确认传达部件和信号集，区分附录 G、已验证的其他技术与表 3、4。选择实际适用的路径。',
        'Identify the communicator and signal set. Distinguish Annex G, validated alternatives and Tables 3/4. Select the applicable route.'
      ),
      ...c.setup.slice(1, 3),
      tr(
        '在 1 m 或预期操作者位置核对声学频率分量，另记 tb。使用附录 G 原配声音文件时按条款核实时序测试范围，仍需检查适用的听觉指针声学要求。',
        'Check frequency components at 1 m or the intended operator position. Log tb separately. For supplied Annex G sound files, check the reduced timing scope and applicable pointer acoustics.'
      )
    ],
    why: [
      c.why[0],
      timing +
        tr(
          ' 核对 td、x、y 群内变化 ±20% 的限制。',
          ' Check the ±20% within-burst variation limits on td, x and y.'
        ),
      freq
    ]
  }
}
function currentCourse() {
  return lesson === 1 ? burstCourse() : courses[lesson]
}
function recordHint(i) {
  if (i === 7)
    return tr(
      '§6.5–6.7 分开记录断电前设置、复电后的自动恢复、手动调用以及保存权限。30 s 试验容差为 +0/−3 s。',
      'Separate pre-loss settings, automatic restoration, manual recall and write access under 6.5–6.7. The 30 s interruption test allows +0/−3 s.'
    )
  if (i === 6)
    return (
      (isH()
        ? tr(
            'TRF 60601-1-8H 的 6.3.3.2 指向 ISO 3744 图及表 B.1。两种设备均使用 1–10 号。',
            'TRF 60601-1-8H, 6.3.3.2 refers to ISO 3744 Figure and Table B.1. Both devices use positions 1–10.'
          )
        : tr(
            '2012 版英文记录按设备分类引用 ISO 3744 表 F.1。YY 和 IEC 2.1 的圆周测距起算方式不同。',
            'The 2012 worksheet selects F.1 positions by equipment type. YY and IEC 2.1 define the circular distance differently.'
          )) +
      tr(
        ' 关联报警状态、实际音量档位、点号、逐点测量值、测面平均及备注。',
        ' Link each condition to the actual setting, position, reading, surface average and remarks.'
      )
    )
  if (i === 1)
    return isH()
      ? tr(
          'TRF H 的表 3、4 路径与 G.1、G.2 听觉指针分别记录。采用 G.3 预设文件时另核适用测试范围。',
          'Keep the Tables 3/4 and G.1/G.2 pointer records separate. Confirm applicable tests for G.3 supplied files.'
        )
      : tr(
          '逐个记录 td 和相邻 ts，另列群间期与频谱证据。',
          'Record each td and adjacent ts, plus interburst timing and spectral evidence.'
        )
  return ''
}
