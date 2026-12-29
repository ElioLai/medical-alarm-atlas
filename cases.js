/* On-demand cases keep the four teaching levels and the current rig in place. */
const conceptCases = (() => {
  const dialog = $('caseLab')
  // Each topic has one home lab. Clause links and searches use the same index.
  const topics = [
    {
      id: 'distance',
      lab: 0,
      clauses: ['5', '6.3.2'],
      ref: '§5.1 · §6.3.2.2',
      name: ['4 m 定位与 1 m 识别', 'Locating at 4 m and reading at 1 m'],
      question: [
        '只剩低优先级，可以免做 4 m 检查吗？',
        'Only low priority remains. Can we skip the 4 m check?'
      ],
      aliases:
        'visual lights lamp display text table2 priority concurrent simultaneous conditions exemption worn 灯色 文字 并发 佩戴 豁免 表2 指示灯 6.3.2.2.1 6.3.2.2.2',
      draw: distance
    },
    {
      id: 'signals',
      lab: 0,
      clauses: ['3–4', '6.3.2', '6.8'],
      ref: '§3.9 · §3.23 · §3.34 · §6.8.2',
      name: ['报警、信息与提示', 'Alarms, information and reminders'],
      question: ['同样是电池图标，什么时候是报警？', 'When does a battery indicator convey an alarm?'],
      aliases:
        'information reminder signal battery text light 电量 信息信号 报警信号 提示信号 文字 6.8.2 6.8.3',
      terms: 'advisory|alert|咨询性通知|提示性通知|3.38|3.41',
      draw: signals
    },
    {
      id: 'preset',
      lab: 7,
      clauses: ['3–4', '6.5', '6.6', '6.7'],
      ref: '§3.3 · §3.6 · §3.8 · §3.16 · §6.5–6.7',
      name: ['报警预置与当前设置', 'Presets and current settings'],
      question: [
        '按键能看到限值，就满足预置豁免吗？',
        'Is showing the limit on demand enough for the exemption?'
      ],
      aliases:
        'preset settings alarm limit default factory restore power interruption 30s 断电 默认 缺省 限值 设置 预置 权限 预设 恢复出厂 无名 单套 多套 存储 保护 责任方 unnamed storage single multiple 6.5.1 6.5.2 6.5.3 6.5.3.1 6.5.3.2 6.5.4 6.5.4.1 6.5.4.2 6.5.5 6.6.2.1',
      draw: presets
    },
    {
      id: 'reset',
      lab: 4,
      clauses: ['3–4', '6.8', '6.9', '6.10'],
      ref: '§3.7 · §3.37 · §6.8–6.10',
      name: ['已确认、静音与复位', 'Acknowledge, silence and reset'],
      question: ['声音停了，报警状态还在吗？', 'The sound stopped. Is the condition still active?'],
      aliases:
        'alarm reset acknowledged acknowledgement mute pause off latching inactivation control table5 确认 复位 静音 声音暂停 报警关闭 栓锁 非激活 标记 表5 6.8.1 6.8.4 6.8.5',
      draw: reset
    },
    {
      id: 'fatigue',
      lab: 2,
      clauses: ['3–4', '6.1', '6.12'],
      ref: '§3.39 · §3.40',
      h: true,
      name: ['报警洪泛与报警疲劳', 'Alarm flood and alarm fatigue'],
      question: ['报警很多，能证明操作者已经疲劳吗？', 'Can the alarm count alone establish fatigue?'],
      aliases:
        'alarm fatigue flood overload desensitization desensitisation 报警疲劳 报警洪泛 泛滥 脱敏 过载',
      terms: 'alarm fatigue|alarm flood|fatigue|flood|疲劳|报警疲劳|报警洪泛|洪泛|报警泛滥|脱敏|3.39|3.40',
      draw: workload
    },
    {
      id: 'validity',
      lab: 2,
      clauses: ['3–4', '6.1', '6.2'],
      ref: '§3.20–3.21 · §3.44–3.45 · §3.50 · §3.56–3.57',
      h: true,
      name: ['真假报警与行动时限', 'Validity and clinical action'],
      question: [
        '触发真实，就一定要在所示时限内行动吗？',
        'Does a valid trigger always require action in the indicated time?'
      ],
      aliases:
        'false positive negative true positive negative clinically actionable nonactionable nuisance alarm signal 真阳性 假阳性 真阴性 假阴性 误报 漏报 临床可行动性 临床不可行动 滋扰 干扰',
      terms:
        'nuisance|nuisance alarm signal|clinically actionable|clinically nonactionable|true positive|true negative|临床可行动性|临床可行动|临床不可行动|滋扰|滋扰性报警信号|真阳性|真阴性|3.44|3.45|3.50|3.56|3.57',
      draw: validity
    },
    {
      id: 'delivery',
      lab: 3,
      clauses: ['6.4', '6.11', '6.12', '6.13'],
      ref: '§6.11.2.2',
      name: ['通信故障与传达确认', 'Delivery and link failure'],
      question: ['远端收到了消息，接下来要查什么？', 'The message arrived. What should you verify next?'],
      aliases:
        'communication technical confirmation source remote delivery distributed network transfer failure 通信 传达确认 分布式 故障 源设备 整体声音关闭 6.11.2.2.3',
      terms:
        'DIS|CDAS|responsibility|responsibility accepted|responsibility rejected|responsibility undefined|接责|接受责任|拒绝责任|责任未定|重定向|3.46|3.47|3.48|3.49|3.51|3.52|3.53|3.54|3.55|6.13',
      draw: delivery
    }
  ]
  const additional = {
    signals: ['§3.38 · §3.41', 'Advisory Alert 咨询性通知 提示性通知 告知'],
    reset: ['§6.8.1', 'logging 记录'],
    delivery: [
      '§3.17 · §3.46–3.49 · §3.51–3.55 · §6.13',
      'DAS DIS CDAS SRC INT COM source communicator integrator responsibility accepted rejected undefined redirection 接责 接受责任 拒绝责任 责任未定 重定向 集成器 传达部件'
    ]
  }
  const topicName = (t) =>
    isH() && t.id === 'delivery' ? tr('技术送达与操作者接责', 'Delivery and responsibility') : tr(...t.name)
  const references = (t) => [t.ref, isH() && additional[t.id]?.[0]].filter(Boolean).join(' · ')
  const available = () => topics.filter((t) => !t.h || isH())
  function entryId() {
    return ['distance', '', isH() ? 'fatigue' : '', 'delivery', 'reset', 'reset', '', 'preset'][lesson]
  }
  function updateEntry() {
    const id = entryId()
    $('caseEntry').hidden = !id
    if (!id) return
    const topic = topics.find((t) => t.id === id)
    $('caseEntry').textContent = tr('概念辨析 ↗', 'Case study ↗')
    $('caseEntry').title = topicName(topic)
    $('caseEntry').onclick = () => open(id)
  }
  let chosen = {}
  function saveAnswers() {
    progress.caseChoices(dialog.dataset.topic, chosen)
  }
  const value = (key, fallback = 0) => chosen[key] ?? fallback
  const option = (key, label, items, selected = value(key)) =>
    `<div class="caseChoice" role="group" aria-label="${label}">
      ${items.map((s, i) => `<button data-choice="${key}" data-index="${i}" aria-pressed="${i === selected}">${s}</button>`).join('')}
    </div>`
  const pair = (left, right) =>
    `<div class="casePair"><section>${left}</section><section>${right}</section></div>`
  const result = (heading, body) =>
    `<div class="caseResult" role="status"><b>${heading}</b><p>${body}</p></div>`
  const note = (heading, body) => `<div class="caseNote"><b>${heading}</b><p>${body}</p></div>`
  const fold = (title, html) => `<details><summary>${title}</summary>${html}</details>`
  const check = (key, label, initial = false) =>
    `<label class="caseCheck"><input type="checkbox" data-check="${key}" ${value(key, initial) ? 'checked' : ''}>${label}</label>`
  const stepButton = (key, title, disabled = false) =>
    `<button data-step="${key}" ${disabled ? 'disabled' : ''}>${title}</button>`
  const tagLine = (text, tone = '') => `<div class="caseScreen ${tone}">${text}</div>`
  const head = (title) => `<h3>${title}</h3>`

  function distance() {
    const needs = value('locate', true)
    const low = value('onlyLow')
    const distinct = value('distinct', true)
    const outcome = !needs
      ? tr(
          '先记录为何无需视觉定位。该 4 m 定位条件不成立。',
          'Document why visual location is unnecessary. This 4 m trigger is absent.'
        )
      : low && distinct
        ? tr('两项均成立，可按低优先级例外处理。', 'Both criteria hold. The low-only exemption applies.')
        : low
          ? tr(
              '仍可能与高、中级指示灯混淆，不能据此豁免。',
              'Confusion with high or medium lights is still possible. The exemption does not apply.'
            )
          : tr(
              '设备能产生高或中级报警。当前只剩低级也应核查定位和最高优先级。',
              'The system supports high or medium priority. Check location and highest priority even when only low is active now.'
            )
    const left =
      head(tr('4 m · 核对三项假设', '4 m · Check the assumptions')) +
      check(
        'locate',
        tr('需要通过视觉定位设备或部件', 'Visual location of the unit or part is needed'),
        true
      ) +
      check('onlyLow', tr('系统本身只支持低优先级', 'The system only supports low priority')) +
      check('distinct', tr('指示不会与高、中级灯混淆', 'No confusion with high or medium indicators'), true) +
      result(tr('4 m 判断', '4 m decision'), outcome)
    const right =
      head(tr('1 m · 还要能逐条辨认', '1 m · Identify each condition')) +
      tagLine(tr('<b>!!</b> 传感器 B 断开　·　中', '<b>!!</b> Sensor B off · Medium'), 'caseYellow') +
      tagLine(tr('<b>!</b> 电池电量低　·　低', '<b>!</b> Battery low · Low'), 'caseCyan') +
      `<p>${tr(
        '并发时可自动轮显或由操作者调出每条状态及其优先级。叹号只是示例。注 2 不推荐让文字闪烁。智能抑制另查 §6.2。',
        'Each condition and priority can be shown automatically or on demand. Exclamation marks are one example. Note 2 discourages flashing text. For intelligent suppression see 6.2.'
      )}</p>` +
      note(
        tr('佩戴设备', 'Worn systems'),
        tr(
          '佩戴式说明位于 4 m 条款注 2。1 m 及其他适用要求单独核对。',
          'The note on worn systems belongs to the 4 m clause. Check 1 m and other applicable requirements separately.'
        )
      )
    return (
      pair(left, right) +
      fold(
        tr('表 2 适用范围与现场验证', 'Table 2 and on-site checks'),
        note(
          tr('先看指示用途', 'Identify the indication'),
          tr(
            '点阵或字母数字显示只有在模拟指示灯时才按灯处理。高为红闪，中为黄闪，低可蓝绿色或黄色常亮。仅凭颜色无法判断豁免。',
            'A matrix or alphanumeric display counts as a light when it simulates one. High flashes red, medium flashes yellow and low may be steady blue-green or yellow. Colour alone cannot establish an exemption.'
          )
        ) +
          note(
            tr('实际观察', 'Observation'),
            tr(
              '标明设备、部件或操作者位置的参照点。记录校正后或正常视力（logMAR 0 或 6/6）、规定的 30° 视角范围及照度 100–1500 lx。屏幕示意不能代替现场检查。',
              'Identify the equipment, part or operator-position datum. Record acuity (logMAR 0 or 6/6, corrected if necessary), the specified 30° viewing range and 100–1,500 lx. Verify on the real device.'
            )
          )
      )
    )
  }

  function signals() {
    const items = tr(
      [
        [
          '电量 18%',
          '信息信号',
          '这里只报告剩余电量。信息信号排除报警和提示信号。在 1 m 核查能否正确识别并与高、中级报警区分。'
        ],
        [
          '电量低，需处理供电风险',
          '报警信号',
          '系统已经判定存在需要响应的供电风险。具体优先级由风险分析决定，不能按“电池”两个字定级。'
        ],
        [
          '声音关闭期间周期提醒',
          '提示信号',
          '在非激活期间周期提醒操作者。拍到一个常驻的静音标志只能说明此刻的指示，还应核查重复出现的间隔。'
        ]
      ],
      [
        [
          'Battery 18%',
          'Information signal',
          'This reading only reports charge. Information signals exclude alarms and reminders. Check legibility at 1 m and distinction from high and medium alarms.'
        ],
        [
          'Low battery, action needed',
          'Alarm signal',
          'The system has detected a supply risk requiring attention. Determine priority from risk analysis, not the word “battery”.'
        ],
        [
          'Recurring reminder during audio off',
          'Reminder signal',
          'A reminder recurs during inactivation. A persistent mute icon shows status at one moment. Check the actual repetition interval.'
        ]
      ]
    )
    if (isH())
      items.push(
        tr(
          [
            '明天安排更换电池',
            '咨询性通知 · Advisory',
            '用于安排工作，不承担风险控制。这是信息信号的一种。若通知本身承担紧急风险控制功能，应另按报警状态评估。'
          ],
          [
            'Plan a battery change tomorrow',
            'Advisory',
            'This information helps plan work without serving as risk control. An urgent notice intended to control a risk should be assessed as an alarm condition.'
          ]
        )
      )
    const i = Math.min(value('signalType'), items.length - 1)
    return (
      pair(
        head(tr('切换显示场景', 'Choose a display scenario')) +
          option(
            'signalType',
            tr('用途', 'Purpose'),
            items.map((r) => r[0]),
            i
          ),
        tagLine(items[i][0], ['', 'caseYellow', 'caseCyan', ''][i]) +
          result(items[i][1], items[i][2]) +
          (isH()
            ? note(
                tr('Alert 是统称', 'Alert is an umbrella term'),
                tr(
                  '涵盖生理报警状态、技术报警状态和 Advisory。优先级仍为高、中、低。相似画面用于不同含义时，要防止混淆。',
                  'It covers physiological and technical alarm conditions and advisories. Priorities remain high, medium and low. Guard against confusing similar displays with different purposes.'
                )
              )
            : '')
      ) +
      fold(
        tr('提示信号是否必需？', 'When is a reminder required?'),
        `<p>${tr('§6.8.2 一般允许提供提示信号。若提供整体无限期的报警关闭或声音关闭，§6.8.3 要另查风险评估、提示信号和责任方配置权限。另按表 5 检查非激活状态指示。', 'Reminders are generally optional under 6.8.2. Global alarm off or global audio off brings additional requirements for risk assessment, reminders and access by the responsible organization under 6.8.3. Check state indicators under Table 5 separately.')}</p>`
      )
    )
  }

  function presetAccessCase() {
    const cases = tr(
      [
        [
          '仅一套，菜单没有名称',
          '§6.5.3.1 · 单套预置',
          '先查是否存有可启用的一套报警配置。没有名称不能排除预置。若仅能存储一套，应防止操作者保存改动，存储改动限于责任方，并为责任方提供恢复厂设状态的方法。'
        ],
        [
          '另有责任方或个人预置',
          '§6.5.3.2 · 多套预置',
          '查操作者能否选择并识别在用预置。操作者不得覆盖制造商、责任方或其他操作者的预置。能否保存自己的方案取决于设计。分别尝试临时调值、保存和再次调用。'
        ],
        [
          '没有自动默认项',
          '§6.5.4.2 · 仍要检查选择路径',
          '在 §6.5 适用时，没有自动选择的默认项也要检查开机、换患者等触发情形。核对是否提供选择预置的途径，或可按设计选择保留先前使用的设置。'
        ]
      ],
      [
        [
          'One stored profile, no name',
          '6.5.3.1 · One preset',
          'Look for a stored alarm configuration that can be activated. A name is not required by the definition. For a single preset, prevent operators from saving changes, restrict storage of changes to the responsible organization and provide a way for it to restore factory values.'
        ],
        [
          'Additional organization or personal profiles',
          '6.5.3.2 · Multiple presets',
          'Verify selection and identification of the preset in use. An operator cannot overwrite manufacturer, organization or other operators’ presets. Saving a personal profile depends on the design. Test adjustment, saving and recall separately.'
        ],
        [
          'No automatic default',
          '6.5.4.2 · Check selection paths',
          'If 6.5 applies, check start-up, patient changes and other triggers even without automatic default selection. Verify preset selection or an option to retain the previous settings where offered.'
        ]
      ]
    )
    const row = cases[value('storage')]
    return fold(
      tr('没有名称，或只有一套，算预置吗？', 'What if there is just one unnamed profile?'),
      option(
        'storage',
        tr('产品特征', 'Product design'),
        cases.map((r) => r[0])
      ) + result(row[1], row[2])
    )
  }

  function presets() {
    const qualifies = value('retains', true) && value('one', true) && value('visible')
    const left =
      head(tr('另一台非机械调节设备', 'A separate, non-mechanical design')) +
      `<p>${tr('按正常使用情况选择。先假设按键才能调出可调限值。', 'Consider normal use. Start with a limit shown only on demand.')}</p>` +
      check('retains', tr('只能保持当前的报警设置', 'Retains only the current alarm settings'), true) +
      check('one', tr('不另外提供其他报警预置', 'Offers no other alarm presets'), true) +
      check('visible', tr('持续显示每个可调报警设置', 'Continuously displays every adjustable setting')) +
      result(
        qualifies
          ? tr('三项均满足', 'All three criteria met')
          : tr('不能按此分支豁免', 'Exemption not established'),
        qualifies
          ? tr(
              '可按 §6.5.1 的这一分支免用 §6.5。限值和访问权限仍需分别核对。',
              'This branch of 6.5.1 exempts the system from 6.5. Assess limits and access controls separately.'
            )
          : tr(
              '继续检查 §6.5 的适用要求。按键调出可满足 §6.6.2.1 的限值指示，却不能替代这里的持续显示。',
              'Continue with the applicable parts of 6.5. Calling up a limit can satisfy 6.6.2.1. This exemption calls for continuous indication.'
            )
      )
    const right =
      head(tr('一套预置可以包含很多设置', 'One preset can hold many settings')) +
      note(
        tr('报警预置 · 已存储', 'Preset · Stored'),
        tr(
          '一套可影响报警系统性能的存储配置就可能构成预置。§3.6 没有要求它必须命名。',
          'One stored set of parameters affecting alarm system performance may be a preset. Clause 3.6 does not require a name.'
        )
      ) +
      note(
        tr('报警设置 · 正在使用', 'Settings · In use'),
        tr(
          '当前配置还包括非激活特征和其他变量。限值是用于判定报警状态的阈值，临时调值和写回存档分别核查。',
          'The current configuration also includes inactivation characteristics and other variables. A limit is a threshold. Compare a temporary edit with saving the change.'
        )
      ) +
      note(
        tr('默认 · 可自动启用', 'Default · Can take effect automatically'),
        tr(
          '默认预置可能由责任方或制造商设置。若可偏离厂设，核查权限和恢复到厂设的方法。',
          'The responsible organization or manufacturer may define the default. If it can differ from factory values, check access and restoration.'
        )
      )
    return (
      pair(left, right) +
      presetAccessCase() +
      fold(
        tr('预置内容、换患者和失电', 'Preset contents, patient changes and power loss'),
        note(
          '§6.5.1 · §6.5.2',
          tr(
            '§6.5 适用时，至少提供一套制造商预置。查各状态对应的限值及优先级，或能否用当前患者信息确定。核对说明书中的限值、算法概述和不同预置混用的风险警告。',
            'Where 6.5 applies, check at least one manufacturer preset. Verify limits and priorities for each condition or determination from patient information. Review the instructions for limits, algorithms and warnings about different presets in one area.'
          )
        ) +
          note(
            '§6.5.4.2 · §6.5.5',
            tr(
              '区分自动选默认、提供预置选择和可提供保留原设置的选项。中断不超过 30 s 应自动恢复先前设置。超过 30 s 仍需核对说明书的恢复时限和超时行为。',
              'Distinguish automatic default selection, preset choice and the option to retain previous settings. For interruptions up to 30 s, restore the previous settings automatically. For longer outages check the declared recovery time and subsequent behaviour.'
            )
          )
      )
    )
  }

  function reset() {
    const options = tr(
      [
        [
          'A 仍在发生，确认 A',
          '已确认',
          '相关听觉信号停止，保留 1 m 视觉指示。随后新发的 B 不受这次确认影响。相关状态消失时该确认终止，定时型还可能到期。'
        ],
        [
          '暂停 A、B 的声音',
          '声音暂停',
          '在设定时间内，组内新增 B 的声音也可被暂停。1 m 的指示仍须保留。声音关闭则是无限期。'
        ],
        [
          '暂停 A、B 的报警',
          '报警暂停',
          '此时组内报警声和视觉报警都处于非激活，仍需识别非激活状况。报警关闭为无限期。'
        ],
        [
          'A 已消失，仍有文字',
          '报警复位',
          '操作者使相关状态已消失后的遗留信号停止。复位可以与其他动作合并，须验证受影响通道。不可推定复位解除全部静音或清空历史。'
        ]
      ],
      [
        [
          'A persists. Acknowledge A',
          'Acknowledged',
          'The affected audio stops. Keep the 1 m indication. A later B is unaffected. Acknowledgement ends when the condition clears or a timed acknowledgement expires.'
        ],
        [
          'Pause audio for A and B',
          'Audio paused',
          'A later B within the group may also be quiet for the interval. Keep the 1 m indication. Audio off is indefinite.'
        ],
        [
          'Pause alarms for A and B',
          'Alarm paused',
          'Both visual and auditory alarms within the group are inactive. The inactivation state still needs indication. Alarm off is indefinite.'
        ],
        [
          'A cleared. Its text remains',
          'Alarm reset',
          'The operator stops a residual signal once the relevant condition is gone. Reset can share a control with other actions. Verify its effect on each channel, other silences and the log separately.'
        ]
      ]
    )
    const i = value('operation')
    return (
      pair(
        head(tr('选择发生的事情', 'Choose what happened')) +
          option(
            'operation',
            tr('现象', 'Observation'),
            options.map((r) => r[0])
          ),
        result(options[i][1], options[i][2]) +
          note(
            tr('状态指示与控制器标记', 'State indication and control marking'),
            tr(
              '§6.8.5 依据表 5 核对状况指示及 1 m 可见性。进入该状况的控制器标记另查。§6.9 对复位方法的标记使用允许性表述。',
              'Check the Table 5 state indicator at 1 m under 6.8.5. Check the optional control markings separately. Marking the method of reset is optional under 6.9.'
            )
          )
      ) +
      fold(
        tr('一次实际复测', 'Try a retest'),
        '<p>' +
          tr(
            '先确认 A，再触发 B。保持 B，撤去 A。分别计时灯、文字和声音的停止时刻。若 A 的文字栓锁，复位 A，再检查 B。极短事件须先排除最低脉冲群的影响。',
            'Acknowledge A, then trigger B. Leave B active and remove A. Time each output separately. If the text latches, reset A and check B again. Account for minimum burst completion for very short events.'
          ) +
          '</p>' +
          (isH()
            ? note(
                'IEC 2.2 · §6.8.1',
                tr(
                  '报警关闭或报警暂停时可停止处理相关信号，届时相应状态无法记入日志。声音暂停不能直接作同样推断。已确认的图形符号按相应版本的表 5 核对。',
                  'Processing may stop during alarm off or alarm paused, preventing logging of those conditions. Audio pause alone does not justify that inference. Use the edition-specific symbols for acknowledgement in Table 5.'
                )
              )
            : '')
      )
    )
  }

  function loadResult() {
    const n = value('volume', 14),
      k = value('capacity', 8)
    const bars = Array.from(
      { length: 24 },
      (_, i) => `<span class="${i >= n ? 'empty' : i >= k ? 'excess' : 'within'}"></span>`
    ).join('')
    return (
      `<div class="loadBars" aria-hidden="true">${bars}</div>` +
      result(
        tr('§3.40　报警洪泛', '3.40 · Alarm flood'),
        n > k
          ? tr(
              `按情景假设，有 ${n - k} 条超出处理能力，符合洪泛情景。`,
              `Under these assumptions ${n - k} signals exceed capacity. This illustrates a flood.`
            )
          : tr(
              '本时段内没有超过假设的处理能力。',
              'The workload is within the assumed capacity for this interval.'
            )
      )
    )
  }
  function workload() {
    const range = (key, label, initial) => {
      const n = value(key, initial)
      return `<label for="case-${key}"><output id="count-${key}">${n}</output>${label}</label>
        <input id="case-${key}" type="range" data-count="${key}" min="1" max="24" value="${n}">`
    }
    const effects = tr(
      [
        '仅有数量证据不足以证明脱敏。洪泛可能引起疲劳。',
        '频繁报警已使操作者敏感度下降。即使调高处理能力，仍可能有疲劳。',
        '一次响应延迟原因不明。还要核实频繁信号与操作者敏感度下降的关系。'
      ],
      [
        'Counts alone do not establish desensitization. A flood can contribute to fatigue.',
        'Repeated signals have reduced sensitivity. Even if capacity is now sufficient, fatigue can still be present.',
        'A single delayed response has many possible causes. Look for desensitization associated with frequent signals.'
      ]
    )
    return (
      pair(
        head(tr('同一时段 · 调整负荷', 'Load in one time interval')) +
          range('volume', tr('收到的信号数', 'Signals received'), 14) +
          range('capacity', tr('假设能妥善处理的数量', 'Assumed handling capacity'), 8) +
          `<div id="loadResult">${loadResult()}</div>`,
        head(tr('操作者的反应', 'Operator response')) +
          option(
            'evidence',
            tr('观察证据', 'Evidence'),
            tr(
              ['只有信号数量', '频繁报警导致逐渐不敏感，常漏认信号', '仅观察到一次反应迟缓，原因未知'],
              [
                'Only the count is known',
                'Repeated alarms led to desensitization and missed signals',
                'One unexplained delay in responding'
              ]
            )
          ) +
          result(tr('§3.39　报警疲劳', '3.39 · Alarm fatigue'), effects[value('evidence')])
      ) +
      `<p class="caseFootnote">${tr(
        '这里只假设各信号负荷相同。数值为教学假设，定义没有给出统一的每分钟报警数限值。试着保持数量不变，单独改变处理能力和观察证据。',
        'This exercise assumes equal work per signal. The numbers are illustrative. The definitions set no universal alarms-per-minute threshold. Hold the count constant and change capacity and evidence independently.'
      )}</p>`
    )
  }
  function validity() {
    const i = value('truth')
    const valid = i < 2
    const present = i % 2 === 0
    const rows = tr(
      [
        ['真阳性', '有有效触发，系统判定存在报警状态。'],
        ['假阴性', '有效触发被漏掉，不能据此认定没有风险。'],
        ['假阳性', '没有有效触发，系统却判定存在报警状态。'],
        ['真阴性', '没有有效触发，系统也未判定存在报警状态。']
      ],
      [
        ['True positive', 'A valid trigger occurred and the system detected an alarm condition.'],
        ['False negative', 'A valid trigger was missed. Risk may still be present.'],
        ['False positive', 'The system detected an alarm condition without a valid trigger.'],
        ['True negative', 'There was no valid trigger and no detected condition.']
      ]
    )
    const matrix =
      `<div class="truthGrid"><small>${tr('触发事件', 'Trigger')}</small><b>${tr('判定有', 'Detected')}</b><b>${tr('判定无', 'Absent')}</b>` +
      rows
        .map(
          (
            [name],
            j
          ) => `${j % 2 ? '' : '<b>' + (j === 0 ? tr('有效', 'Valid') : tr('无有效事件', 'None')) + '</b>'}
      <button data-choice="truth" data-index="${j}" aria-pressed="${i === j}">${name}</button>`
        )
        .join('') +
      '</div>'
    const clinical = tr(
      [
        '临床可行动。为预防伤害而必须进行的评估也可以是行动。',
        '临床不可行动。事件真实，但专家认为在所示时限或更短时间内无需行动。另查优先级是否过高。',
        '缺少专家评价。不能仅按操作者是否按键分类。'
      ],
      [
        'Clinically actionable. A necessary assessment to prevent harm can itself be an action.',
        'Clinically nonactionable. The event is real, yet no action is expected within the indicated time or sooner. Check the assigned priority.',
        'Expert assessment is pending. A button press cannot settle this question.'
      ]
    )
    const judgement = tr(
      [
        '即使误报或无需立即行动，也须独立评估信号带来的伤害和后续行动的收益。',
        '符合滋扰性报警信号情景。这类信号可能加重报警疲劳。',
        '按给定专家评价，未达到伤害大于收益的条件。'
      ],
      [
        'Assess harm from the signal and benefit from the resulting action separately, even after a false positive or a clinically nonactionable condition.',
        'This illustrates a nuisance alarm signal. Such signals can contribute to alarm fatigue.',
        'In this assessment the harm does not exceed the benefit. The nuisance criterion is not met.'
      ]
    )
    return (
      pair(
        head(tr('1　参考事件与系统判定', '1 · Trigger and detection')) + matrix + result(...rows[i]),
        head(tr('2　专家如何判断行动时限？', '2 · Expert assessment of timing')) +
          (valid && present
            ? option(
                'clinical',
                tr('处置时限', 'Action timing'),
                tr(
                  ['须在该优先级时限内评估或处置', '在该时限内无需行动', '尚未评估'],
                  [
                    'Action required within the indicated time',
                    'No action required within that time',
                    'Not yet assessed'
                  ]
                ),
                value('clinical', 1)
              )
            : '') +
          result(
            '§3.44 · §3.45',
            !present
              ? tr(
                  '本例没有形成报警状态，第二问不适用。',
                  'No condition was detected. This question does not apply.'
                )
              : valid
                ? clinical[value('clinical', 1)]
                : tr(
                    '假阳性不属于临床可行动。排查误报原因是另一项任务。',
                    'False positives are not clinically actionable. Investigating the false positive is a separate task.'
                  )
          )
      ) +
      (present
        ? `<div class="caseBottom">` +
          head(
            tr(
              '3　专家如何权衡信号的伤害与行动的收益？',
              '3 · Expert assessment of signal harm and benefit from action'
            )
          ) +
          option(
            'harm',
            tr('专家组利弊评价', 'Expert panel assessment'),
            tr(
              ['未评估', '伤害大于收益', '不大于收益'],
              ['Not assessed', 'Harm exceeds benefit', 'Harm does not exceed benefit']
            )
          ) +
          result(tr('§3.50　滋扰性报警信号', '3.50 · Nuisance alarm signal'), judgement[value('harm')]) +
          '</div>'
        : '')
    )
  }

  function delivery() {
    if (!isH()) {
      const confirmed = !value('confirmation')
      return (
        pair(
          head(tr('床旁设备 → 中央站 → 接收端', 'Bedside → Central station → Receiver')) +
            `<p>${tr('床旁设备发起报警。现在模拟远程传输故障，先确认系统预期用途。', 'An alarm originates at the bedside. Before simulating a link failure, check the intended use.')}</p>` +
            option(
              'confirmation',
              tr('预期用途', 'Intended use'),
              tr(
                ['预期确认传达', '不预期确认传达'],
                ['Confirmed delivery expected', 'No delivery confirmation expected']
              )
            ),
          result(
            '§6.11.2.2',
            confirmed
              ? tr(
                  '检查受影响源设备和产生报警信号的受影响远程部件是否启动技术报警状态。故障位置不能直接决定谁是原报警的源。',
                  'Check for technical alarm conditions at affected source equipment and affected remote parts that generate signals. The failed device need not be the original source.'
                )
              : tr(
                  '除分布式功能丧失外，不应造成其他不利影响。核对不符合确认传达路径的远程部件是否标有不得依赖接收的警告。',
                  'Check for any adverse effects besides loss of distribution. Verify the warning against relying on reception at remote parts unable to meet the confirmed-delivery requirements.'
                )
          )
        ) + failureNote()
      )
    }
    const type = value('system', 2)
    const offline = value('offline')
    const delivered = value('delivered') && !offline
    const status = tr(
      ['等待响应', '已接受责任', '已拒绝责任', '责任未定'],
      ['Awaiting response', 'Accepted', 'Rejected', 'Undefined']
    )[value('response')]
    const chain = [
      [
        'SRC',
        tr('床旁 · 发起 A', 'Bedside · Source'),
        value('ack') ? tr('已确认声音', 'Audio acknowledged') : tr('声音开启', 'Audio active')
      ],
      [
        'INT',
        tr('中央站 · 集成器', 'Station · Integrator'),
        offline
          ? tr('链路中断', 'Link down')
          : type === 0
            ? tr('信息转发', 'For information')
            : delivered
              ? tr('技术送达已确认', 'Delivery confirmed')
              : tr('等待传达', 'Pending delivery')
      ],
      [
        'COM',
        tr('终端 · 传达部件', 'Endpoint · Communicator'),
        offline
          ? tr('本次未送达', 'Unavailable')
          : !type
            ? tr('无送达保证', 'No guarantee')
            : !delivered
              ? tr('尚未送达', 'Not yet delivered')
              : type === 1
                ? tr('已收到通知', 'Delivered')
                : status
      ]
    ]
    const explanation = tr(
      [
        '提供关于报警的信息，不保证送达。不能依赖其接收来完成风险控制所需的通知。',
        '逐段确认或保障传达。本例不接收操作者的责任响应。',
        '在技术确认的基础上，还具备接收操作者响应的能力。先模拟送达，再选择响应。'
      ],
      [
        'This information service does not guarantee delivery. Do not rely on it for risk-control notification.',
        'Delivery is confirmed or guaranteed at each step. This example does not collect an operator responsibility response.',
        'The system supports operator responses in addition to technical confirmation. Deliver the notification, then choose a response.'
      ]
    )[type]
    let noteText = tr(
      '源按发起原报警状态的功能判断。床旁确认声音、技术送达与接责分别记录。',
      'Identify the source by where the condition originates. Record audio acknowledgement, delivery and responsibility separately.'
    )
    if (offline)
      noteText = type
        ? tr(
            '核对相关传达部件的技术报警状态及其他功能是否受影响。这里是链路故障，不能记作操作者超时。',
            'Check technical alarms on affected communicators and the effect on other functions. A link failure is distinct from an operator timeout.'
          )
        : tr(
            '检查其他功能和适用的警告标记，不能假设信息送达。',
            'Check other functions and applicable warning markings. Delivery cannot be assumed.'
          )
    else if (delivered && type === 2)
      noteText = tr(
        [
          '技术送达已确认。床旁确认声音不会自动产生接责结果。',
          '已收到承担处理责任的响应。是否联动非激活取决于具体设计。',
          '已收到拒绝响应。可按设计升级或重定向给其他接收端。',
          '在规定时限内未收到接受或拒绝。不能据此判断通信中断。'
        ],
        [
          'Delivery was confirmed. A bedside audio acknowledgement does not establish responsibility.',
          'The operator has taken responsibility. Any linked inactivation depends on the design.',
          'The operator declined. Check any escalation or redirection to another communicator.',
          'No acceptance or rejection arrived by the deadline. This does not establish a communication failure.'
        ]
      )[value('response')]
    return (
      option('system', tr('系统类型', 'System'), ['DIS', 'DAS', 'CDAS'], type) +
      `<p>${explanation}</p><div class="caseChain">${chain.map(([tag, title, status]) => `<div><small>${tag}</small><b>${title}</b><span>${status}</span></div>`).join('')}</div>` +
      `<div class="caseControls">${stepButton('link', offline ? tr('恢复链路', 'Restore link') : tr('模拟断链', 'Break link'))}
       ${type ? stepButton('deliver', tr('模拟送达', 'Deliver'), offline || delivered) : ''}
       ${stepButton('ack', tr('床旁确认声音', 'Acknowledge at bedside'), value('ack'))}</div>` +
      (type === 2 && delivered
        ? option(
            'response',
            tr('责任响应', 'Responsibility'),
            tr(['等待', '接责', '拒绝', '超时未回应'], ['Waiting', 'Accept', 'Reject', 'No response in time'])
          )
        : '') +
      result(tr('实际要记录什么？', 'What should be recorded?'), noteText) +
      failureNote()
    )
  }
  function failureNote() {
    return fold(
      tr('链路故障时的整体声音关闭', 'Global audio off on link failure'),
      '<p>' +
        tr(
          '满足 §6.11.2.2.3 的前提时，受影响的源在通信故障后应结束已激活的整体声音关闭。若操作者随后再次执行声音关闭或整体声音关闭，链路故障持续不一定需要额外的听觉信号。记录先后次序。',
          'Where 6.11.2.2.3 applies, the affected source terminates an active global audio off on communication loss. If the operator subsequently turns audio off again, a continuing link fault need not generate additional audio. Record the sequence.'
        ) +
        '</p>'
    )
  }

  function caseButton(topic, detailed = false) {
    return `<button data-case="${topic.id}" class="caseLink" aria-haspopup="dialog">${detailed ? tr(...topic.question) : topicName(topic)} →</button>`
  }
  function related(id) {
    const links = available()
      .filter((t) => t.clauses.includes(id))
      .map((t) => caseButton(t))
      .join('')
    return links ? `<div class="caseRelated">${links}</div>` : ''
  }
  function switchButton(topic) {
    const title =
      topic.id === 'delivery' ? tr('技术送达与操作者接责', 'Delivery and responsibility') : topicName(topic)
    return `<button class="caseLink" data-case="${topic.id}" data-iec22 aria-haspopup="dialog">${tr('切至', 'Switch to')} IEC 2.2 · ${title} →</button>`
  }
  function followUp() {
    const id = lesson === 0 ? 'signals' : lesson === 2 ? (isH() ? 'validity' : 'fatigue') : ''
    if (!id) return ''
    const topic = topics.find((t) => t.id === id)
    const link = topic.h && !isH() ? switchButton(topic) : caseButton(topic, true)
    return `<div class="caseRelated">${link}</div>`
  }
  function retest() {
    const topic = available().find((t) => t.id === entryId())
    if (!topic) return ''
    return `<div class="caseRelated">${caseButton(topic, true)}</div>`
  }
  function openLink(button) {
    if ('iec22' in button.dataset && !isH()) applyOptions('iec22', isEn)
    open(button.dataset.case)
  }
  function matchesTopic(words, key) {
    if (!/^\d/.test(key)) return words.some((s) => norm(s).includes(key))
    return (words.join(' ').match(/\d+(?:\.\d+)+/g) || []).includes(key)
  }
  function search(key, linkedClauses = []) {
    if (!key) return ''
    const clean = key.replaceAll('§', '').replaceAll('–', '-')
    if (!clean) return ''
    const hits = available()
      .filter((t) => {
        if (t.clauses.some((id) => linkedClauses.includes(id))) return false
        const words = [t.aliases, ...t.name, ...t.question, references(t)]
        if (isH() && t.terms) words.push(t.terms)
        if (isH() && additional[t.id]) words.push(additional[t.id][1])
        return matchesTopic(words, clean)
      })
      .map(
        (t) => `<div class="hit caseHit"><small>${editionName()} · ${references(t)}</small>
      <h3>${topicName(t)}</h3>${caseButton(t, true)}</div>`
      )
      .join('')
    if (isH()) return hits
    // Provide an explicit switch without attributing later definitions to this edition.
    const next = topics.filter((t) => t.terms && t.terms.split('|').some((term) => norm(term) === clean))
    if (!next.length) return hits
    return (
      hits +
      `<div class="hit caseHit"><small>${tr('以下案例按 IEC 2020 年修订内容讲解。', 'These cases use the 2020 IEC amendment.')}</small>
      <div class="caseRelated">${next.map(switchButton).join('')}</div></div>`
    )
  }
  function map() {
    const common = available()
      .filter((t) => !t.h)
      .map((t) => caseButton(t))
      .join('')
    const more = isH()
      ? topics
          .filter((t) => t.h)
          .map((t) => caseButton(t))
          .join('')
      : switchButton(topics.find((t) => t.id === 'fatigue'))
    return `<section class="card"><h3>${tr('概念辨析', 'Case studies')}</h3>
      <div class="caseRelated">${common}${more}</div></section>`
  }

  function renderBody() {
    const topic = available().find((t) => t.id === dialog.dataset.topic)
    const body = $('caseBody')
    const expanded = Array.from(body.querySelectorAll('details'), (el) => el.open)
    body.innerHTML = topic.draw()
    body.querySelectorAll('details').forEach((el, i) => {
      el.open = Boolean(expanded[i])
    })
  }
  function renderDialog(topic) {
    dialog.dataset.topic = topic.id
    dialog.innerHTML = `<div class="caseTop">
      <h2 id="caseTitle">${tr('概念辨析', 'Case study')}</h2>
      <button data-case-lang>${tr('English', '中文')}</button>
      <button data-close aria-label="${tr('关闭', 'Close')}">×</button></div>
      <div class="caseHead"><select id="casePicker" aria-label="${tr('选择案例', 'Choose a case')}">
      ${available()
        .map((t) => `<option value="${t.id}"${t.id === topic.id ? ' selected' : ''}>${topicName(t)}</option>`)
        .join('')}
      </select><span>${editionName()} · ${references(topic)}</span></div>
      <h2 class="caseQuestion">${tr(...topic.question)}</h2>
      <div id="caseBody"></div>
      <div class="caseBar">
        <button data-restart>${tr('重做本题', 'Restart case')}</button>
        <button data-open-lab="${topic.lab}" class="primary">${tr('实验', 'Lab')} · ${lessons[topic.lab][0]} →</button>
      </div>`
    renderBody()
    dialog.scrollTop = 0
  }
  function open(id) {
    const topic = available().find((t) => t.id === id)
    if (!topic || (document.querySelector('dialog[open]') && !dialog.open)) return
    running = false
    if (!$('lab').hidden) renderTime()
    chosen = progress.caseChoices(id)
    renderDialog(topic)
    if (!dialog.open) dialog.showModal()
    $('casePicker').focus({ preventScroll: true })
    syncAddress()
  }
  function changeAnswer(b) {
    const key = b.dataset.choice
    if (key) {
      chosen[key] = Number(b.dataset.index)
      if (key === 'truth') Object.assign(chosen, { clinical: 2, harm: 0 })
      if (key === 'clinical') chosen.harm = 0
      if (key === 'system')
        Object.assign(chosen, { offline: false, delivered: false, ack: false, response: 0 })
    }
    if (b.dataset.step === 'link')
      Object.assign(chosen, { offline: !chosen.offline, delivered: false, response: 0 })
    if (b.dataset.step === 'deliver') chosen.delivered = true
    if (b.dataset.step === 'ack') chosen.ack = true
    saveAnswers()
    const selector = key
      ? `[data-choice="${key}"][data-index="${b.dataset.index}"]`
      : `[data-step="${b.dataset.step}"]`
    renderBody()
    const replacement = $('caseBody').querySelector(selector)
    if (replacement && !replacement.disabled) replacement.focus({ preventScroll: true })
  }
  dialog.addEventListener('change', (e) => {
    const el = e.target
    if (el.id === 'casePicker') return open(el.value)
    if (el.dataset.check) {
      chosen[el.dataset.check] = el.checked
      saveAnswers()
      renderBody()
      dialog.querySelector(`[data-check="${el.dataset.check}"]`).focus({ preventScroll: true })
    }
  })
  dialog.addEventListener('input', (e) => {
    const k = e.target.dataset.count
    if (!k) return
    chosen[k] = Number(e.target.value)
    saveAnswers()
    $('count-' + k).textContent = chosen[k]
    $('loadResult').innerHTML = loadResult()
  })
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const data = b.dataset
    if ('close' in data) return dialog.close()
    if ('caseLang' in data) {
      applyOptions(edition, !isEn)
      open(dialog.dataset.topic)
      return
    }
    if ('restart' in data) {
      progress.caseChoices(dialog.dataset.topic, {})
      return open(dialog.dataset.topic)
    }
    if ('openLab' in data) {
      const index = Number(data.openLab)
      dialog.close()
      show(0)
      if (lesson !== index) start(index)
      workspace.classList.remove('quiet')
      if (innerWidth <= 850) workspace.classList.add('closed')
      return
    }
    if (data.choice || data.step) changeAnswer(b)
  })
  dialog.addEventListener('close', syncAddress)
  return { updateEntry, related, map, search, open, followUp, retest, openLink }
})()
