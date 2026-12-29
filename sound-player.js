// Infer boundaries only for isolated, clearly separated local pointers. A
// filename alone is no evidence that a user-supplied recording has ten pulses.
function detectPointer(audio, level) {
  const envelope = new Float32Array(Math.ceil(audio.duration * 1000))
  let peak = 0
  for (let ch = 0; ch < audio.numberOfChannels; ch++) {
    const samples = audio.getChannelData(ch)
    for (let i = 0; i < samples.length; i++) {
      const bin = Math.floor((1000 * i) / audio.sampleRate)
      const value = Math.abs(samples[i])
      peak = Math.max(peak, value)
      envelope[bin] = Math.max(envelope[bin], value)
    }
  }
  const windows = []
  for (let i = 0; i < envelope.length; i++) {
    if (envelope[i] <= peak * 0.06) continue
    const last = windows[windows.length - 1]
    if (!last || i - last[1] >= 8) windows.push([i, i + 1])
    else last[1] = i + 1
  }
  return windows.length === [10, 3, 1][level] && windows.every(([a, b]) => b - a >= 15) ? windows : []
}

// Keep every sample at its original rate. Only insert digital silence in
// the quiet gaps between adjacent pulses, in all channels at the same frame.
function separatePointer(audio, windows) {
  const { sampleRate, numberOfChannels } = audio
  const frame = (ms) => Math.round((ms * sampleRate) / 1000)
  let shift = 0
  const sections = []
  const shifted = windows.map(([start, end], i) => {
    const from = i ? frame((start + windows[i - 1][1]) / 2) : 0
    if (i) shift += signalSynth.extraGap(i, windows.length)
    sections.push({ from, at: from + frame(shift) })
    return [start + shift, end + shift]
  })
  const result = new AudioBuffer({ sampleRate, numberOfChannels, length: audio.length + frame(shift) })
  for (let ch = 0; ch < numberOfChannels; ch++) {
    const data = audio.getChannelData(ch)
    sections.forEach(({ from, at }, i) => {
      result.copyToChannel(data.subarray(from, sections[i + 1]?.from), ch, at)
    })
  }
  return { audio: result, windows: shifted }
}

// currentTime belongs to the render graph. Anchor the cursor to the sample
// estimated to be at the output device instead, including buffered tails.
function soundOutputTime(context) {
  const now = context.currentTime
  const stamp = context.getOutputTimestamp?.()
  if (stamp?.performanceTime > 0 && Number.isFinite(stamp.contextTime)) {
    const age = (performance.now() - stamp.performanceTime) / 1000
    if (age >= -0.5 && age <= 0.5) return Math.min(now, stamp.contextTime + age)
  }
  return now - (context.baseLatency || 0) - (context.outputLatency || 0)
}

// Only a deliberate Play gesture creates a live audio context. No file URLs or network requests.
function createSoundTransport(report) {
  let context, gain, node, track, frame
  let offset = 0
  let origin = 0
  let volume = 15
  let attempt = 0
  let extraDelay = 0
  let cursor = 0
  let endedAt = 0
  let cues = []
  let perBurst = 0
  let count = -1

  function position() {
    if (!node) return offset
    const elapsed = soundOutputTime(context) - origin - extraDelay
    cursor = Math.min(track.duration, Math.max(cursor, elapsed))
    return cursor
  }

  function markPulses(t) {
    if (!cues.length) return
    let passed = 0
    while (passed < cues.length && t > cues[passed][0]) passed++
    const two = perBurst > 0 && cues.length > perBurst
    if (two && t >= cues[perBurst - 1][1] && t < cues[perBurst][0]) {
      const remaining = (Math.ceil((cues[perBurst][0] - t) * 10) / 10).toFixed(1)
      $('pulseCurrent').textContent =
        tr('群间期 tb · 还剩 ', 'Interburst tb · ') + remaining + tr(' 秒', ' s left')
      count = -1
      return
    }
    if (passed === count) return
    count = passed
    const group = passed > perBurst ? 2 : 1
    const ordinal = two && group === 2 ? passed - perBurst : passed
    const prefix = two ? tr('第 ' + group + ' 群 · ', 'Burst ' + group + ' · ') : ''
    $('pulseCurrent').textContent =
      prefix + tr('脉冲 ', 'Pulse ') + ordinal + ' / ' + (perBurst || cues.length)
    for (const [index, label] of Array.from($('pulseNumbers').children).entries()) {
      label.classList.toggle('heard', index < count)
      label.classList.toggle('latest', index === count - 1)
    }
  }

  function draw() {
    if (!track) return
    const t = position()
    // The source can finish rendering several frames before audible playback
    // ends. Keep painting until the device drains, even for a short last pulse.
    if (node && endedAt && (t >= track.duration || performance.now() - endedAt > 2000)) {
      node = null
      offset = track.duration
      display()
      return
    }
    const fraction = t / track.duration
    $('waveProgress').setAttribute('width', String(640 * fraction))
    $('soundSeek').value = String(fraction * 1000)
    $('soundSeek').setAttribute('aria-valuetext', t.toFixed(2) + ' s')
    $('soundTime').textContent = t.toFixed(2) + ' / ' + track.duration.toFixed(2) + ' s'
    markPulses(t)
    if (node) frame = requestAnimationFrame(draw)
  }

  function display() {
    $('soundPlay').textContent = node ? tr('Ⅱ  暂停', 'Ⅱ  Pause') : tr('▶  播放', '▶  Play')
    $('soundPlay').setAttribute('aria-pressed', String(!!node))
    $('soundStop').disabled = !node && !offset
    cancelAnimationFrame(frame)
    draw()
  }

  function stop(at = 0) {
    attempt++
    if (node) {
      node.onended = null
      if (!endedAt) node.stop()
      node.disconnect()
      node = null
    }
    endedAt = 0
    cursor = offset = at
    display()
  }

  async function play() {
    const ticket = ++attempt
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContext()
        gain = context.createGain()
        gain.connect(context.destination)
      }
      if (context.state !== 'running') await context.resume()
      if (attempt !== ticket || !$('soundLab').open || document.hidden) return
      if (offset >= track.duration) offset = 0
      gain.gain.cancelScheduledValues(context.currentTime)
      gain.gain.value = volume / 100
      const next = context.createBufferSource()
      next.buffer = track
      next.connect(gain)
      next.onended = () => {
        if (node !== next) return
        next.disconnect()
        endedAt = performance.now()
      }
      // Queue the first pulse ahead of time so the output can start before it.
      const when = context.currentTime + (offset ? 0.015 : 0.12)
      endedAt = 0
      cursor = offset
      origin = when - offset
      next.start(when, offset)
      node = next
      report('')
      display()
    } catch {
      if (attempt !== ticket) return
      stop()
      report(tr('未能播放，请检查浏览器的声音权限。', 'Playback failed. Check browser audio permissions.'))
    }
  }

  function showTrack(signal) {
    stop()
    track = signal?.audio
    count = -1
    cues = (signal?.windows || []).map(([start, end]) => [
      (start + (signal.lead || 0)) / 1000,
      (end + (signal.lead || 0)) / 1000
    ])
    const numbers = $('pulseNumbers')
    numbers.replaceChildren()
    perBurst = signal?.perBurst || 0
    const two = perBurst > 0 && cues.length > perBurst
    numbers.hidden = !cues.length || two
    const gap = $('burstBand')
    gap.hidden = !two
    const fraction = (seconds) => (seconds / track.duration) * 100
    if (two) {
      const left = cues[perBurst - 1][1],
        right = cues[perBurst][0]
      gap.style.left = fraction(left) + '%'
      gap.style.width = fraction(right - left) + '%'
      gap.textContent = 'tb ' + (right - left).toFixed(1) + ' s'
    }
    if (!two)
      for (const [index, [start, end]] of cues.entries()) {
        const point = document.createElement('span')
        point.textContent = index + 1
        point.style.left = fraction((start + end) / 2) + '%'
        numbers.append(point)
      }
    if (!signal) {
      $('soundBars').removeAttribute('d')
      for (const id of ['soundName', 'soundFilename', 'soundFormat', 'soundTime', 'soundTip'])
        $(id).textContent = ''
      return
    }
    // The waveform is measured from the very same samples sent to the output.
    // Long interburst waits need enough bins to keep individual pulses distinct.
    const peaks = new Float32Array(two ? 960 : 320)
    for (let ch = 0; ch < track.numberOfChannels; ch++) {
      const samples = track.getChannelData(ch)
      for (let i = 0; i < samples.length; i++) {
        const bin = Math.floor((i * peaks.length) / samples.length)
        peaks[bin] = Math.max(peaks[bin], Math.abs(samples[i]))
      }
    }
    const scale = 40 / (Math.max(...peaks) || 1)
    const bars = Array.from(peaks, (amplitude, i) => {
      const h = Math.max(0.6, scale * amplitude)
      return (
        'M' +
        ((640 * (i + 0.5)) / peaks.length).toFixed(2) +
        ' ' +
        (44 - h).toFixed(1) +
        'v' +
        (2 * h).toFixed(1)
      )
    })
    $('soundBars').setAttribute('stroke-width', two ? '0.72' : '1.5')
    $('soundBars').setAttribute('d', bars.join(''))
    $('soundVolume').value = String(volume)
    $('volumeValue').textContent = volume + '%'
    display()
  }

  function select(signal, group, level) {
    const header = $('pulseReview')
    const toggles = $('pulseSpacing')
    const note = $('pulsePractice')
    header.hidden = note.hidden = true
    $('soundTip').hidden = false
    for (const btn of toggles.children) btn.onclick = null
    toggles.hidden = group === 'table'
    if (signal && group === 'table') {
      header.hidden = false
      showTrack(signal)
      return
    }
    if (!signal || (group !== 'pointer' && group !== 'experiment')) {
      showTrack(signal && { audio: signal.audio })
      return
    }
    const windows = signal.windows || detectPointer(signal.audio, level)
    const original = { ...signal, windows }
    if (windows.length < 2) {
      showTrack({ audio: signal.audio })
      return
    }
    header.hidden = false
    function chooseSpacing(spaced) {
      for (const btn of toggles.children)
        btn.setAttribute('aria-pressed', String((btn.dataset.spacing === 'slow') === spaced))
      note.hidden = !spaced
      $('soundTip').hidden = spaced
      if (!spaced) showTrack(original)
      else if (group === 'experiment') showTrack(signalSynth.render({ group, level }, true))
      else showTrack(separatePointer(signal.audio, windows))
    }
    for (const btn of toggles.children) btn.onclick = () => chooseSpacing(btn.dataset.spacing === 'slow')
    chooseSpacing(false)
  }

  function bind() {
    $('syncDelay').value = String(Math.round(extraDelay * 1000))
    $('syncValue').textContent = $('syncDelay').value + ' ms'
    $('syncDelay').oninput = (e) => {
      extraDelay = Number(e.target.value) / 1000
      $('syncValue').textContent = e.target.value + ' ms'
    }
    $('soundPlay').onclick = () => (node ? stop(position()) : play())
    $('soundStop').onclick = () => stop()
    $('soundSeek').oninput = (event) => {
      const resume = !!node
      stop((Number(event.target.value) * track.duration) / 1000)
      if (resume && offset < track.duration) void play()
    }
    $('soundVolume').oninput = (event) => {
      volume = Number(event.target.value)
      $('volumeValue').textContent = volume + '%'
      if (gain) gain.gain.setTargetAtTime(volume / 100, context.currentTime, 0.012)
    }
  }

  function close() {
    stop()
    if (context) {
      void context.close().catch(() => {})
      context = gain = null
    }
    volume = 15
  }
  return { bind, select, stop, close }
}

const alarmSounds = (() => {
  const catalogue = 'https://www.iso.org/committee/52012.html?view=documents'
  const title = 'IEC 60601-1-8 auditory alarm signal files'
  const dialog = $('soundLab')
  const player = createSoundTransport(report)
  const groups = {
    pointer: ['听觉指针', 'Pointers'],
    icon: ['听觉图标', 'Icons'],
    combined: ['组合音', 'Combined'],
    local: ['其他 WAV', 'Other WAV']
  }
  const priorities = () => tr(['高优先级', '中优先级', '低优先级'], ['High', 'Medium', 'Low'])
  const archive = location.protocol === 'file:' ? $('localAlarmArchive') : null
  const tableSignals = [2.5, 5, 0].map((tb, level) => ({ group: 'table', level, tb }))
  let mode = 'synth'
  let files = []
  let sounds = signalSynth.library
  let preferredGroup = 'pointer'
  let current
  let level = 0
  let category = 'cardiovascular'
  let fromLibrary = false
  let revision = 0

  function contents() {
    const close = tr('关闭', 'Close')
    return `<div class="soundHeader">
      <div><small id="soundReference"></small>
        <h2 id="soundTitle" tabindex="-1" autofocus>${tr('报警声试听', 'Alarm sounds')}</h2></div>
      <button id="soundClose" aria-label="${close}" title="${close}">×</button>
    </div>
    <div id="soundModes" role="group" aria-label="${tr('声音来源', 'Sound source')}">
      <button data-mode="synth">${tr('教学合成', 'Synthesized')}</button>
      <button data-mode="table">${tr('表 3 演示', 'Table 3')}</button>
      ${lesson === 1 ? '<button data-mode="experiment">' + tr('实验参数', 'Lab settings') + '</button>' : ''}
      <button data-mode="files">${archive ? tr('本机原音', 'Local library') : tr('文件对照', 'Your files')}</button>
    </div>
    <p id="soundIntro"></p>
    <div id="soundImport">
      <input hidden id="soundFiles" type="file" multiple accept="application/zip,application/x-zip-compressed,audio/wav,audio/x-wav,.wav">
      <div id="soundEmpty">
        <svg width="42" height="42" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12V8a4 4 0 0 1 4-4h11l9 9v4M23 4v9h9M7 31v1a4 4 0 0 0 4 4h17a4 4 0 0 0 4-4v-3M4 22v3m5-6v9m5-13v16m5-12v9m5-7v5m5-4v2m5-3v2"/></svg>
        <b>${tr('从本机载入报警声', 'Open sounds from your device')}</b>
        <p>${tr('选择或拖入 ZIP 声音包，也可以多选 16 位 PCM WAV。', 'Choose or drop the ZIP archive or one or more 16-bit PCM WAV files.')}</p>
      </div>
      <div id="soundLoaded" hidden><b id="soundCount"></b><small id="soundOrigin"></small></div>
      <div class="fileActions"><button id="chooseSounds"></button><button id="clearSounds" hidden>${tr('清空', 'Clear')}</button></div>
    </div>
    <div id="soundError" role="alert" hidden></div>
    <div id="soundControls" hidden>
      <div id="soundGroups" role="group" aria-label="${tr('声音类型', 'Sound type')}"></div>
      <div id="soundOptions">
        <div id="soundLevels" role="group" aria-label="${tr('报警优先级', 'Alarm priority')}"></div>
        <select id="soundCategory" aria-label="${tr('报警类别', 'Alarm category')}"></select>
      </div>
      <div id="burstSettings" hidden>
        <label for="burstInterval">${tr('群间期 tb', 'Interburst tb')}</label>
        <select id="burstInterval"></select><span id="burstRange"></span>
      </div>
      <div class="soundPlayer">
        <div class="trackLabel"><b id="soundName"></b><small id="soundTime"></small></div>
        <div id="pulseReview" hidden>
          <span id="pulseCurrent"></span>
          <div id="pulseSpacing" role="group" aria-label="${tr('听辨节奏', 'Listening tempo')}">
            <button data-spacing="normal">${tr('原速', 'Original')}</button>
            <button data-spacing="slow">${tr('逐声慢听', 'Space pulses')}</button>
          </div>
        </div>
        <div id="pulseNumbers" hidden aria-hidden="true"></div>
        <div class="trackWave">
          <svg viewBox="0 0 640 88" preserveAspectRatio="none" aria-hidden="true">
            <defs><path id="soundBars" fill="none" stroke-width="1.5"/><clipPath id="soundClip"><rect id="waveProgress" width="0" height="88"/></clipPath></defs>
            <path d="M0 44H640" stroke="#c6dcef"/>
            <use href="#soundBars" stroke="#82acd4"/>
            <use href="#soundBars" stroke="#0064cc" clip-path="url(#soundClip)"/>
          </svg>
          <span id="burstBand" hidden></span>
          <input id="soundSeek" type="range" min="0" max="1000" value="0" aria-label="${tr('试听进度', 'Playback position')}">
        </div>
        <div class="soundTransport">
          <button class="primary" id="soundPlay"></button>
          <button id="soundStop">${tr('■  停止', '■  Stop')}</button>
          <label for="soundVolume">${tr('音量', 'Volume')}</label>
          <input type="range" id="soundVolume" min="0" max="100" value="15">
          <output id="volumeValue" for="soundVolume">15%</output>
        </div>
        <div class="fileLabel"><span id="soundFilename"></span><span id="soundFormat"></span></div>
      </div>
      <p id="soundTip"></p>
      <p id="pulsePractice" hidden>${tr('数一数亮起的编号。仅拉长脉冲之间的停顿，音高和每声时长不变。切回原速可核对时序。', 'Count the highlighted pulses. Only the pauses are longer. Pitch and pulse lengths stay the same. Use Original to check the timing.')}</p>
      <details id="tableGuide" hidden>
        <summary>${tr('原表导读 · 表 3、表 4 与图 1', 'Timing guide · Tables 3, 4 and Figure 1')}</summary>
        <div id="tableNotes"></div>
      </details>
      <details id="soundHelp">
        <summary>${tr('耳机与音画同步', 'Headphones and sync')}</summary>
        <p>${tr('无需麦克风。若进度在走却无声，请检查系统选中的耳机、媒体音量和网页静音。', 'No microphone needed. If the cursor moves but you hear nothing, check your output device, media volume and tab mute settings.')}</p>
        <label for="syncDelay">${tr('画面延后', 'Delay cursor')}<input type="range" id="syncDelay" min="0" max="500" step="10" value="0"><output id="syncValue" for="syncDelay">0 ms</output></label>
        <small>${tr('若蓝牙耳机出声仍晚于光标，逐步增加延时再重播。只调整显示。', 'If Bluetooth audio still lags, increase the delay and replay. Only the display changes.')}</small>
      </details>
    </div>
    <div class="soundFooter">
      <span id="soundPrivacy"></span>
      <span>${tr(
        '请在非临床环境低音量试听。播放音量不能用于声压级或合规判定。',
        'Listen at low volume outside clinical areas. Playback cannot establish SPL or compliance.'
      )}</span>
    </div>
    <div id="soundSource">
      <div><b>${tr('原声出处', 'Reference recordings')}</b> <a href="${catalogue}" rel="noreferrer noopener" target="_blank">ISO/TC 121/SC 3 · ${tr('公开资料', 'Public material')} ↗</a></div>
      <div class="sourceName">${title}</div>
      <small id="soundTerms">${tr('在 ISO 目录中选择同名条目，遵循页面使用条件。', 'Find this title in the ISO catalogue and follow the terms on that page.')}</small>
    </div>`
  }

  function report(text) {
    $('soundError').hidden = !text
    $('soundError').textContent = text
  }

  function button(text, active, action) {
    const item = document.createElement('button')
    item.textContent = text
    item.setAttribute('aria-pressed', String(active))
    item.onclick = () => {
      const restoreFocus = document.activeElement === item
      const row = item.parentElement
      action()
      if (restoreFocus) row.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
    }
    return item
  }

  function choose(group) {
    const candidates = sounds.filter((s) => s.group === group)
    if (!candidates.length) return
    const match =
      candidates.find((s) => s.level === level && s.category === category) ||
      candidates.find((s) => s.category === category) ||
      candidates.find((s) => s.level === level) ||
      candidates[0]
    select(match)
  }

  function originalTables() {
    const url = {
      yy: 'https://std.samr.gov.cn/hb/search/stdHBDetailed?id=BFEAFC933D045285E05397BE0A0A7BFB',
      iec21: 'https://webstore.iec.ch/en/publication/2599',
      iec22: 'https://webstore.iec.ch/en/publication/67388'
    }[edition]
    const book =
      edition === 'yy'
        ? tr('正文第 10 页表 3，第 11 页表 4、图 1。', 'Printed pp. 10–11, Tables 3, 4 and Figure 1.')
        : edition === 'iec21'
          ? tr('英文正文第 20 页表 3、4，第 21 页图 1。', 'English pp. 20–21, Tables 3, 4 and Figure 1.')
          : tr(
              '参见 6.3.3.1 表 3、4 及图 1。TRF H 中表 3 与附录 G 分开记录。',
              'See 6.3.3.1, Tables 3 and 4 and Figure 1. TRF H records Annex G separately.'
            )
    const localPages =
      edition === 'yy'
        ? sourceLink(0, 14, tr('查看表 3', 'Table 3')) +
          ' ' +
          sourceLink(0, 15, tr('查看表 4 和图 1', 'Table 4 and Figure 1'))
        : edition === 'iec21'
          ? sourceLink(1, 22, 'Tables 3 & 4') + ' ' + sourceLink(1, 23, 'Figure 1')
          : ''
    return `<p><b>${tr('表 3 · 听觉报警信号的脉冲群的特征', 'Table 3 · Burst timing')}</b><br>
        ${tr('每群高优先级 10 声、中优先级 3 声、低优先级 1 或 2 声。群间期 tb 分别为 ', 'Pulses per burst are 10, 3 and 1 or 2 for high, medium and low. The respective interburst intervals are ')}
        ${[0, 1, 2].map(interburstRange).join(tr('、', ', '))}${tr('。高、中、低的 tb 依次不减。', ' in nondecreasing order.')}</p>
      <p>${tr('高优先级群内短间隔 x 为 50–125 ms。第 3、8 声后为 2x + td，第 5 声后为 0.35–1.30 s。中、低优先级用 y，范围是 125–250 ms。', 'Within a high burst, x is 50–125 ms. Allow 2x + td after pulses 3 and 8 and 0.35–1.30 s after pulse 5. For medium and low, y is 125–250 ms.')}</p>
      <p><b>${tr('表 4 · 单脉冲与图 1 · 时间边界', 'Table 4 · Pulse shape and Figure 1 · Timing')}</b><br>
        ${tr('有效时长 td 在 90% 幅值处读数，高优先级为 75–200 ms，中、低为 125–250 ms。tb 从上一群末声下降到 90% 算至下一群首声上升到 90%。还需核对频率、谐波、起落沿及适用专用标准。', 'Read td at 90% amplitude. High uses 75–200 ms and medium or low uses 125–250 ms. Measure tb from the final falling 90% crossing to the next burst’s first rising 90% crossing. Also check frequency, harmonics, ramps and particular standards.')}</p>
      <p>${book} <a href="${url}" target="_blank" rel="noopener noreferrer">${editionName()} ↗</a> ${localPages}</p>`
  }

  function tableSettings(item) {
    const picker = $('burstInterval')
    picker.replaceChildren()
    const values = [[2.5, 5, 10, 15], [2.5, 5, 10, 15, 20, 30], [0]][item.level]
    for (const n of values) picker.add(new Option(n ? n.toFixed(1) + ' s' : tr('不重复', 'No repeat'), n))
    picker.value = String(item.tb)
    picker.disabled = !item.tb
    $('burstRange').textContent = tr('表 3 规定 ', 'Table 3 · ') + interburstRange(item.level)
    picker.onchange = () => {
      item.tb = Number(picker.value)
      // Preserve high <= medium across selections.
      tableSignals[0].tb = Math.min(tableSignals[0].tb, item.tb)
      tableSignals[1].tb = Math.max(tableSignals[1].tb, item.tb)
      present(item)
    }
  }

  function tableTip({ level, tb }, { windows, perBurst }) {
    const gap = (i) => windows[i][0] - windows[i - 1][1]
    const span = (windows[perBurst - 1][1] / 1000).toFixed(2)
    const within =
      level === 0
        ? tr(
            '第 3、8 声后停 ' + gap(3) + ' ms，第 5 声后停 ' + gap(5) + ' ms。',
            'Gaps after pulses 3 and 8 are ' + gap(3) + ' ms. After pulse 5 the gap is ' + gap(5) + ' ms.'
          )
        : tr('群内间隔 y 为 ' + gap(1) + ' ms。', 'The within-burst gap y is ' + gap(1) + ' ms.')
    const between = tb
      ? tr(
          ' 每群 ' +
            span +
            ' s。第 ' +
            perBurst +
            ' 声结束才开始算 tb，等 ' +
            tb.toFixed(1) +
            ' s 后再播一群。',
          ' Each burst spans ' +
            span +
            ' s. After pulse ' +
            perBurst +
            ', wait ' +
            tb.toFixed(1) +
            ' s for the next burst.'
        )
      : tr(' 本例选择低优先级不重复，只播一群。', ' This low-priority example plays once.')
    return within + between
  }

  function select(item) {
    current = item
    const { group } = item
    if (group !== 'local' && group !== 'table') preferredGroup = group
    if (group === 'table') tableSettings(item)
    if (item.level != null) level = item.level
    if (item.category) category = item.category
    report('')
    const groupButtons = $('soundGroups')
    groupButtons.replaceChildren()
    for (const [key, label] of Object.entries(groups)) {
      const count = sounds.filter((s) => s.group === key).length
      if (!count) continue
      const btn = button(tr(...label) + ' · ' + count, key === group, () => choose(key))
      btn.dataset.group = key
      groupButtons.append(btn)
    }

    const levels = $('soundLevels')
    levels.replaceChildren()
    levels.hidden = item.level == null
    if (!levels.hidden) {
      for (const [i, label] of priorities().entries()) {
        if (group === 'combined' && i === 2) continue
        const next = sounds.find((s) => s.group === group && s.level === i && s.category === item.category)
        const btn = button(label, level === i, () => select(next))
        btn.dataset.priority = String(i)
        btn.disabled = !next
        levels.append(btn)
      }
    }

    const picker = $('soundCategory')
    picker.replaceChildren()
    picker.hidden = group === 'pointer' || group === 'table'
    if (group === 'local') {
      for (const s of sounds.filter((s) => s.group === group)) picker.add(new Option(s.name, s.name))
      picker.setAttribute('aria-label', tr('本机文件', 'Local file'))
      picker.value = item.name
      picker.onchange = () => select(sounds.find((s) => s.group === group && s.name === picker.value))
    } else if (!picker.hidden) {
      for (const [id, label] of Object.entries(signalFiles.categories)) {
        if (sounds.some((s) => s.group === group && s.category === id))
          picker.add(new Option(tr(...label), id))
      }
      picker.setAttribute('aria-label', tr('报警类别', 'Alarm category'))
      picker.value = category
      picker.onchange = () => {
        category = picker.value
        choose(group)
      }
    }

    present(item)
  }

  function present(item) {
    player.stop()
    const { group } = item
    const lab = group === 'experiment'
    const generated = mode !== 'files'
    if (generated && (typeof AudioBuffer !== 'function' || typeof AudioContext !== 'function')) {
      player.select(null)
      $('soundControls').hidden = true
      report(tr('请在支持 Web Audio 的浏览器中试听。', 'Use a browser with Web Audio to listen.'))
      return
    }
    const signal = generated ? signalSynth.render(item) : item
    const { audio } = signal
    const label =
      group === 'local'
        ? tr('本机录音', 'Local recording')
        : [
            priorities()[item.level],
            item.category
              ? tr(...signalFiles.categories[item.category])
              : group === 'table' || (lab && !isPointer())
                ? tr('脉冲群', 'burst')
                : tr('听觉指针', 'pointer')
          ]
            .filter(Boolean)
            .join(' · ')
    $('soundName').textContent = label
    $('soundFilename').textContent = generated ? signalLabel(item, signal) : item.name
    $('soundFormat').textContent =
      audio.sampleRate / 1000 +
      (generated ? ' kHz · ' : ' kHz · 16 bit · ') +
      (audio.numberOfChannels === 1 ? tr('单声道', 'Mono') : tr('立体声', 'Stereo'))
    if (group === 'table') {
      $('soundFormat').textContent = item.tb
        ? tr('两群 · tb ', 'Two bursts · tb ') + item.tb.toFixed(1) + ' s'
        : tr('单群 · 不重复', 'One burst · no repeat')
    }
    if (mode === 'synth' && signal.settings) {
      const { base, harmonics } = signal.settings
      $('soundFormat').textContent =
        tr('指针 ', 'Pointer ') + base + ' Hz · ' + harmonics + tr(' 个分量', ' components')
    }
    const tips = {
      pointer: tr(
        '比较高、中、低优先级的节奏。这里显示的是所选文件的波形，时长包含文件内的静音。',
        'Compare the pulse rhythms. The waveform and duration include any silence in the file.'
      ),
      icon: tr(
        '先听类别的声音特征，再切换到组合音，比较加入优先级指针后的变化。',
        'Listen for the category cue, then switch to Combined to hear it with a priority pointer.'
      ),
      combined: tr(
        '保持类别不变，比较高、中优先级。这里直接播放组合文件，低优先级请听单独的指针。',
        'Compare high and medium priority in the same category. These are pre-mixed files. For low priority, select Pointers.'
      ),
      local: tr(
        '文件名不属于上述声音包的已知类别。仅按本机录音播放。',
        'This filename has no recognized category in the referenced set. It is played as a local recording.'
      )
    }
    $('soundTip').textContent = generated ? signalTip(item, signal) : tips[group]
    player.select(signal, group, item.level)
  }

  function signalLabel(item, { settings, windows, perBurst }) {
    if (item.group === 'table') {
      const gap = (item.level === 0 ? 'x ' : 'y ') + settings.gap + ' ms'
      return perBurst + tr(' 声/群', ' pulses/burst') + ' · td ' + settings.ms + ' ms · ' + gap
    }
    if (!settings) return tr('类别音 · 独立合成', 'Category cue · synthesized')
    const n = windows.length
    const count = n + tr(' 个脉冲', n === 1 ? ' pulse' : ' pulses')
    if (item.group !== 'experiment') {
      const rhythm = ['3 + 2 / 3 + 2', tr('间隔略有不同', 'uneven spacing'), tr('先强后弱', 'soft decay')]
      return count + ' · ' + rhythm[item.level]
    }
    const values = [count, 'td ' + settings.ms + ' ms']
    if (n > 1) values.push((item.level === 0 ? 'x ' : 'y ') + settings.gap + ' ms')
    return values.join(' · ')
  }

  function signalTip(item, { settings, windows, perBurst }) {
    if (item.group === 'table') return tableTip(item, { windows, perBurst })
    if (item.group === 'experiment') {
      const rise = (settings.rise * settings.ms) / 100
      const detail =
        settings.base +
        ' Hz · ' +
        settings.harmonics +
        tr(' 个分量', ' components') +
        ' · tr ' +
        rise.toFixed(1) +
        ' ms · tf ' +
        settings.fall +
        ' ms'
      const overlap = windows.length > 1 && (rise + settings.fall) * 1.125 > settings.gap
      return (
        detail +
        (overlap
          ? tr('。相邻包络有重叠，试着调短边沿。', '. Adjacent ramps overlap. Try shorter edges.')
          : tr(
              '。波形含起落沿，时长略长于时序图。',
              '. The waveform includes the outer ramps, extending beyond the diagram.'
            ))
      )
    }
    if (item.group === 'pointer') {
      if (item.level === 0) {
        const gapAfter = (i) => Math.round(windows[i][0] - windows[i - 1][1]) + ' ms'
        return tr(
          '每轮先三声再两声。短间隙约 ' +
            gapAfter(1) +
            '，第 3、8 声后停约 ' +
            gapAfter(3) +
            '，两轮之间停约 ' +
            gapAfter(5) +
            '。',
          'Listen for 3 + 2, twice. The short gaps are about ' +
            gapAfter(1) +
            ', with ' +
            gapAfter(3) +
            ' after pulses 3 and 8 and ' +
            gapAfter(5) +
            ' between sets.'
        )
      }
      if (item.level === 1) {
        const starts = windows.slice(1).map(([start], i) => Math.round(start - windows[i][0]) + ' ms')
        return tr(
          '听三声的起点。本例相邻起点相差约 ' + starts[0] + ' 和 ' + starts[1] + '，包含脉冲本身的时长。',
          'The onsets are about ' +
            starts[0] +
            ' and ' +
            starts[1] +
            ' apart. These times include the pulse itself.'
        )
      }
      return tr(
        '听一个长脉冲的音量变化。声音先增强，再减弱并短暂维持，最后淡出。',
        'Listen to one long pulse. The level rises, falls to a short sustain and then fades.'
      )
    }
    const cue = {
      cardiovascular: ['三组双声，模拟心跳。', 'Three pairs of thumps suggest a heartbeat.'],
      oxygenation: ['疏密不一的滴落声，夹着两处轻响。', 'Uneven droplets with two lighter splashes.'],
      ventilation: [
        '吸气后短暂停顿，再慢慢呼气，尾音逐渐减弱。',
        'An intake of air, a brief pause and a long, fading exhalation.'
      ],
      temperature: ['哨音逐渐升高，模拟水壶沸腾。', 'A rising whistle suggests a boiling kettle.'],
      drug_delivery: [
        '听两轮药瓶摇动中的轻响和密集碰撞。',
        'Hear the light taps and clusters of impacts in two pill-bottle shakes.'
      ],
      perfusion: [
        '两段连续翻涌的气泡声，中间有短暂停顿。',
        'Two bubbling surges with a short pause between them.'
      ],
      failure: [
        '电机加速后突然断电，一声撞击后还有低沉余振。',
        'A rising motor whine cuts off with a clunk and a low rumble.'
      ]
    }
    return (
      tr(...cue[item.category]) +
      (item.group === 'icon'
        ? tr('切到组合音，听同一类别加上优先级指针。', ' Select Combined to add an urgency cue.')
        : tr(
            '切换高、中优先级比较节奏。要分开数脉冲，请选「听觉指针」再点「逐声慢听」。',
            ' Compare High and Medium. To count the pulses separately, choose Pointers and then Space pulses.'
          ))
    )
  }

  function render() {
    const lab = mode === 'experiment'
    const local = mode === 'files'
    const table = mode === 'table'
    const tableLab = lab && !isPointer()
    sounds = local ? files : table ? tableSignals : signalSynth.library
    for (const btn of $('soundModes').children)
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode))
    $('soundReference').textContent = table
      ? editionName() + ' · 6.3.3.1 · ' + tr('表 3、4', 'Tables 3 & 4')
      : lab
        ? editionName() + ' · ' + pulseSpec(state.level).table
        : 'IEC 60601-1-8 Ed. 2.2  ·  ' + tr('附录 G', 'Annex G')
    $('soundIntro').textContent = table
      ? tr(
          '表 3 看群内节奏和群间期 tb，表 4 看单个脉冲。按图 1 计时，以下为一组教学选值。',
          'Table 3 covers burst timing and tb. Table 4 covers individual pulses. These example settings use the boundaries in Figure 1.'
        )
      : lab
        ? tr(
            '按当前实验参数只播一群，不含群间期 tb。切到「表 3 演示」可听两群之间的停顿。',
            'One burst from the lab settings, without the interburst interval. Select Table 3 to hear the pause between bursts.'
          )
        : local
          ? tr(
              '可选对照。选择与教学合成相同的类别和优先级，比较听感。',
              'Compare your recording with the same category and priority in Synthesized.'
            )
          : tr(
              '附录 G 单段听辨。原速按样音节奏播放，不含群间期 tb。要听两群之间的停顿，请选「表 3 演示」。',
              'Annex G examples play once at the reference tempo, without an interburst interval. Choose Table 3 to hear the pause between bursts.'
            )
    $('soundImport').hidden = !local
    $('soundTerms').hidden = !local
    $('burstSettings').hidden = !table
    $('tableGuide').hidden = !table && !tableLab
    $('tableGuide').open = false
    $('tableNotes').innerHTML = table || tableLab ? originalTables() : ''
    $('soundSource').hidden = table || tableLab
    $('soundGroups').hidden = lab || table
    $('soundOptions').hidden = lab
    $('soundControls').hidden = false
    if (!local) {
      $('soundPrivacy').textContent = table
        ? tr(
            '表 3 演示采用独立示例参数。切换到实验参数可听自定义脉冲。',
            'Table 3 uses example values. Open the pulse lab to change the pulse settings.'
          )
        : lab
          ? tr('按当前实验参数合成，音色仅供教学。', 'Synthesized from your lab settings for training.')
          : tr(
              '根据样音特征独立合成。所示数值供听辨练习，试验请核对适用条款。',
              'Synthesized examples for listening practice. Check the applicable requirements for testing.'
            )
      if (table) select(tableSignals[level])
      else if (lab) present({ group: 'experiment', level: state.level })
      else choose(preferredGroup)
      return
    }
    const ready = !!sounds.length
    $('soundImport').classList.toggle('loaded', ready)
    $('soundEmpty').hidden = ready
    $('soundLoaded').hidden = !ready
    $('clearSounds').hidden = !ready
    $('soundControls').hidden = !ready
    $('chooseSounds').classList.toggle('primary', !ready)
    $('chooseSounds').textContent = ready ? tr('更换', 'Replace') : tr('选择 ZIP 或 WAV', 'Choose ZIP or WAV')
    $('soundCount').textContent =
      (fromLibrary ? tr('本机资料库', 'Local library') : tr('本机选择', 'Local selection')) +
      ' · ' +
      sounds.length +
      tr(' 段', sounds.length === 1 ? ' clip' : ' clips')
    $('soundOrigin').textContent = tr(
      '按文件名分组，来源以所选文件为准。',
      'Groups use filenames. Check the source.'
    )
    $('soundPrivacy').textContent = fromLibrary
      ? tr('录音来自本机资料版，不会上传。', 'Audio is read from your private copy and never uploaded.')
      : tr(
          '文件仅在本页读取，不上传、不缓存，刷新后需重选。',
          'Files stay in this tab. No uploads or saved copies. Choose them again after reloading.'
        )
    if (ready) {
      if (current && sounds.includes(current)) select(current)
      else if (sounds.some((s) => s.group === preferredGroup)) choose(preferredGroup)
      else choose(sounds[0].group)
    } else {
      // Release per-track button closures, filenames and derived waveform data on Clear.
      for (const id of ['soundGroups', 'soundLevels', 'soundCategory']) $(id).replaceChildren()
      $('soundCategory').onchange = null
      player.select(null)
    }
  }

  function busy(loading) {
    $('chooseSounds').disabled = loading
    $('clearSounds').disabled = loading
    $('soundControls').inert = loading
    if (loading) $('chooseSounds').textContent = tr('正在读取…', 'Reading…')
  }

  async function loadFiles(selected, privateCopy = false) {
    if (!selected.length) return
    const ticket = ++revision
    player.stop()
    report('')
    busy(true)
    try {
      const next = await signalFiles.load(selected)
      if (ticket !== revision) return
      files = next
      current = null
      fromLibrary = privateCopy
      render()
    } catch (error) {
      if (ticket !== revision) return
      render()
      const errors = {
        limits: tr(
          '文件过大。请选择原始声音包或时长不超过 30 秒的短 WAV。',
          'Choose the original sound archive or short WAV files up to 30 seconds.'
        ),
        unzip: tr(
          '请先在本机解压，再多选其中的 WAV 文件。',
          'Extract the archive on your device, then select the WAV files.'
        ),
        empty: tr(
          '压缩包内没有识别到这套报警声。可解压后直接选择 WAV。',
          'No recognized alarm samples in this archive. Extract it and select WAV files instead.'
        ),
        type: tr('请单选一个 ZIP，或多选 WAV 文件。', 'Choose one ZIP or one or more WAV files.'),
        duplicate: tr('有重复的声音，请只选择一套文件。', 'Duplicate sounds found. Choose just one set.'),
        wav: tr('请使用完整的 16 位 PCM WAV 文件。', 'Choose intact 16-bit PCM WAV files.'),
        unsupported: tr('当前浏览器不支持所需的音频功能。', 'This browser lacks the required audio features.')
      }
      report(
        errors[error.message] ||
          tr(
            '不能读取该文件。请检查文件是否完整，或解压后选择 WAV。',
            'Unable to read the file. Check it or select extracted WAV files.'
          )
      )
    } finally {
      if (ticket === revision) busy(false)
    }
  }

  let lastPriority
  function switchMode(next, autoRead = true) {
    revision++
    player.stop()
    report('')
    busy(false)
    mode = next
    render()
    if (mode === 'files' && archive && !files.length && autoRead) {
      try {
        const bytes = Uint8Array.from(atob(archive.textContent.trim()), (c) => c.charCodeAt(0))
        void loadFiles([new File([bytes], title, { type: 'application/zip' })], true)
      } catch {
        report(
          tr('本机资料库读取失败，请手动选择文件。', 'Local library unavailable. Choose a file instead.')
        )
      }
    }
  }

  function open() {
    if (dialog.open) return
    running = false
    renderTime()
    dialog.innerHTML = contents()
    player.bind()
    const priority = lesson < 2 ? state.level : 0
    if (priority !== lastPriority) level = priority
    lastPriority = priority
    for (const btn of $('soundModes').children) btn.onclick = () => switchMode(btn.dataset.mode)
    const input = $('soundFiles')
    $('chooseSounds').onclick = () => {
      player.stop()
      input.click()
    }
    input.onchange = () => {
      const selected = Array.from(input.files)
      input.value = ''
      void loadFiles(selected)
    }
    $('clearSounds').onclick = () => {
      revision++
      player.close()
      files = []
      current = null
      fromLibrary = false
      report('')
      render()
      $('chooseSounds').focus()
    }
    $('soundClose').onclick = () => dialog.close()
    if ((mode === 'experiment' && lesson !== 1) || (mode === 'files' && !files.length)) mode = 'synth'
    switchMode(mode)
    dialog.showModal()
    dialog.scrollTop = 0
  }

  function init() {
    $('listen').onclick = open
    dialog.onclose = () => {
      if (dialog.open) return
      revision++
      player.close()
    }
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return
      const bounds = dialog.getBoundingClientRect()
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        dialog.close()
    })
    dialog.addEventListener('dragover', (event) => {
      if (event.dataTransfer.types.includes('Files')) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }
    })
    dialog.addEventListener('drop', (event) => {
      event.preventDefault()
      if (mode !== 'files') switchMode('files', false)
      void loadFiles(event.dataTransfer.files)
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && dialog.open) player.stop()
    })
    window.addEventListener('pagehide', () => {
      if (dialog.open) player.close()
    })
    if (query.get('listen') === '1' && query.get('install') !== '1') {
      const url = new URL(location.href)
      url.searchParams.delete('listen')
      url.searchParams.delete('count')
      url.searchParams.delete('burst')
      try {
        history.replaceState(history.state, '', url)
      } catch {
        /* File URLs can block history changes. */
      }
      open()
      if (query.get('burst') === '2') {
        level = 0
        switchMode('table')
      } else if (query.get('count') === '1') {
        select(signalSynth.library.find((item) => item.group === 'pointer' && item.level === 0))
        dialog.querySelector('[data-spacing="slow"]').click()
      }
    }
  }
  function playBurst() {
    if (lesson !== 1 || dialog.open) return
    mode = 'experiment'
    open()
    if (!$('soundControls').hidden) $('soundPlay').click()
  }
  return { init, catalogue, playBurst }
})()
