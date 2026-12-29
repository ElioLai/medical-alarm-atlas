// Only a deliberate Play gesture creates a live audio context. No file URLs or network requests.
function createSoundTransport(report) {
  let context, gain, node, track, frame
  let offset = 0
  let origin = 0
  let volume = 15
  let attempt = 0

  function position() {
    return node ? Math.min(track.duration, context.currentTime - origin) : offset
  }

  function draw() {
    if (!track) return
    const t = position()
    const fraction = t / track.duration
    $('waveProgress').setAttribute('width', String(640 * fraction))
    $('soundSeek').value = String(fraction * 1000)
    $('soundSeek').setAttribute('aria-valuetext', t.toFixed(2) + ' s')
    $('soundTime').textContent = t.toFixed(2) + ' / ' + track.duration.toFixed(2) + ' s'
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
      node.stop()
      node.disconnect()
      node = null
    }
    offset = at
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
        node = null
        offset = track.duration
        display()
      }
      origin = context.currentTime - offset
      next.start(0, offset)
      node = next
      report('')
      display()
    } catch {
      if (attempt !== ticket) return
      stop()
      report(tr('未能播放，请检查浏览器的声音权限。', 'Playback failed. Check browser audio permissions.'))
    }
  }

  function select(signal) {
    stop()
    track = signal?.audio
    if (!signal) {
      $('soundBars').removeAttribute('d')
      for (const id of ['soundName', 'soundFilename', 'soundFormat', 'soundTime', 'soundTip'])
        $(id).textContent = ''
      return
    }
    // The waveform is measured from the very same samples sent to the output.
    const peaks = new Float32Array(320)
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
      return 'M' + (2 * i + 1) + ' ' + (44 - h).toFixed(1) + 'v' + (2 * h).toFixed(1)
    })
    $('soundBars').setAttribute('d', bars.join(''))
    $('soundVolume').value = String(volume)
    $('volumeValue').textContent = volume + '%'
    display()
  }

  function bind() {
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
      <div class="soundPlayer">
        <div class="trackLabel"><b id="soundName"></b><small id="soundTime"></small></div>
        <div class="trackWave">
          <svg viewBox="0 0 640 88" preserveAspectRatio="none" aria-hidden="true">
            <defs><path id="soundBars" fill="none" stroke-width="1.5"/><clipPath id="soundClip"><rect id="waveProgress" width="0" height="88"/></clipPath></defs>
            <path d="M0 44H640" stroke="#c6dcef"/>
            <use href="#soundBars" stroke="#82acd4"/>
            <use href="#soundBars" stroke="#0064cc" clip-path="url(#soundClip)"/>
          </svg>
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

  function select(item) {
    current = item
    const { group } = item
    if (group !== 'local') preferredGroup = group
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
    picker.hidden = group === 'pointer'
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
              : lab && !isPointer()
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
    if (mode === 'synth' && signal.settings) {
      const { base, harmonics } = signal.settings
      $('soundFormat').textContent =
        tr('基频 ', 'Base ') + base + ' Hz · ' + harmonics + tr(' 个分量', ' components')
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
    player.select(signal)
  }

  function signalLabel(item, { settings, windows }) {
    if (!settings) return tr('类别音 · 独立合成', 'Category cue · synthesized')
    const n = windows.length
    const values = [n + tr(' 个脉冲', n === 1 ? ' pulse' : ' pulses'), 'td ' + settings.ms + ' ms']
    if (n > 1) values.push((item.level === 0 ? 'x ' : 'y ') + settings.gap + ' ms')
    return values.join(' · ')
  }

  function signalTip(item, { settings, windows }) {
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
        const gapAfter = (i) => windows[i][0] - windows[i - 1][1] + ' ms'
        return tr(
          '听两轮「三短、两短」。第 3、8 个脉冲后间隔 ' +
            gapAfter(3) +
            '，两轮之间间隔 ' +
            gapAfter(5) +
            '。',
          'Listen for two sets of three plus two pulses. After pulses 3 and 8 the gap is ' +
            gapAfter(3) +
            '. Between sets it is ' +
            gapAfter(5) +
            '.'
        )
      }
      return item.level === 1
        ? tr(
            '三个等长脉冲，间隔相同。切到高优先级，比较节奏和脉宽。',
            'Three equal pulses with even spacing. Switch to High to compare pace and pulse width.'
          )
        : tr(
            '这里用一个较长的脉冲。可在听觉实验中切换到两个脉冲，比较差别。',
            'This example uses one long pulse. Try two in the pulse lab to hear the difference.'
          )
    }
    const cue = {
      cardiovascular: ['三组双声，模拟心跳。', 'Three pairs of thumps suggest a heartbeat.'],
      oxygenation: ['疏密不一的滴落声，夹着两处轻响。', 'Uneven droplets with two lighter splashes.'],
      ventilation: [
        '先吸气，停顿半秒，再慢慢呼气。',
        'An intake of air, a half-second pause, then a long exhalation.'
      ],
      temperature: ['哨音逐渐升高，模拟水壶沸腾。', 'A rising whistle suggests a boiling kettle.'],
      drug_delivery: ['听两轮药瓶摇动，每轮四次。', 'Listen for two sets of four pill-bottle shakes.'],
      perfusion: [
        '两段连续翻涌的气泡声，中间有短暂停顿。',
        'Two bubbling surges with a short pause between them.'
      ],
      failure: [
        '电机加速后突然断电，转动声迅速衰减。',
        'A motor accelerates, cuts out and quickly spins down.'
      ]
    }
    return (
      tr(...cue[item.category]) +
      (item.group === 'icon'
        ? tr('切到组合音，听同一类别加上优先级指针。', ' Select Combined to add an urgency cue.')
        : tr(
            '切换高、中优先级，听叠加的脉冲节奏。',
            ' Compare High and Medium to hear the change in rhythm.'
          ))
    )
  }

  function render() {
    const lab = mode === 'experiment'
    const local = mode === 'files'
    sounds = local ? files : signalSynth.library
    for (const btn of $('soundModes').children)
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode))
    $('soundReference').textContent = lab
      ? editionName() + ' · ' + pulseSpec(state.level).table
      : 'IEC 60601-1-8 Ed. 2.2  ·  ' + tr('附录 G', 'Annex G')
    $('soundIntro').textContent = lab
      ? tr(
          '按听觉实验当前设置合成一组脉冲。关闭试听后可调整参数。',
          'Hear one burst using your current lab settings. Close this panel to adjust them.'
        )
      : local
        ? tr(
            '可选对照。选择与教学合成相同的类别和优先级，比较听感。',
            'Compare your recording with the same category and priority in Synthesized.'
          )
        : tr(
            '听指针辨紧迫程度，听图标辨报警类别。',
            'Pointers convey urgency. Icons identify the alarm category.'
          )
    $('soundImport').hidden = !local
    $('soundTerms').hidden = !local
    $('soundGroups').hidden = lab
    $('soundOptions').hidden = lab
    $('soundControls').hidden = false
    if (!local) {
      $('soundPrivacy').textContent = tr(
        '音色和参数为教学示例，由浏览器实时合成。',
        'The browser synthesizes these examples for training. Tones and settings are illustrative.'
      )
      if (lab) present({ group: 'experiment', level: state.level })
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
      try {
        history.replaceState(history.state, '', url)
      } catch {
        /* File URLs can block history changes. */
      }
      open()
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
