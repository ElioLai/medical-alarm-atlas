// Original teaching signals. All times in the pulse model are milliseconds.
// Render one selection at a time. No prerecorded samples, downloads or live AudioContext.
const signalSynth = (() => {
  const rate = 48000
  const tau = 2 * Math.PI
  const frame = (seconds) => Math.round(seconds * rate)
  const sine = (cycles) => Math.sin(tau * cycles)
  const library = [0, 1, 2].map((level) => ({ group: 'pointer', level }))
  for (const category of Object.keys(signalFiles.categories)) {
    library.push({ group: 'icon', category })
    for (const level of [0, 1]) library.push({ group: 'combined', level, category })
  }

  // Rescale by the loudest 40 ms window, with extra peak headroom for transients.
  // This is relative digital gain only. It cannot set an acoustic sound pressure level.
  function balance(data) {
    const block = frame(0.04)
    let peak = 0,
      energy = 0
    for (let i = 0; i < data.length; i += block) {
      let sum = 0
      for (let j = i; j < Math.min(i + block, data.length); j++) {
        peak = Math.max(peak, Math.abs(data[j]))
        sum += data[j] * data[j]
      }
      energy = Math.max(energy, sum / block)
    }
    if (!peak) throw new Error('Empty teaching signal')
    const gain = Math.min(0.76 / peak, 0.16 / Math.sqrt(energy))
    for (let i = 0; i < data.length; i++) data[i] *= gain
    return data
  }

  function burst(settings, windows) {
    const { ms, rise, fall, base, harmonics } = settings
    const tr = (ms * rise) / 100
    // As in the L3 drawing, td is measured between 90% crossings. The
    // additional 1/8 of each 10–90% transition at both ends completes a ramp.
    const lead = 1.125 * tr
    const tail = 1.125 * fall
    const end = windows[windows.length - 1][1]
    const data = new Float32Array(frame((lead + end + tail) / 1000) + 1)
    const pulse = new Float32Array(frame((lead + ms + tail) / 1000) + 1)
    for (let k = 1; k <= harmonics; k++) {
      const phase = (k * (k - 1)) / (2 * harmonics)
      const amplitude = 0.82 ** (k - 1)
      for (let i = 0; i < pulse.length; i++) pulse[i] += amplitude * sine((i * base * k) / rate + phase)
    }
    for (let i = 0; i < pulse.length; i++) {
      const t = (i * 1000) / rate - lead
      const envelope = Math.min(1, 0.9 + (0.8 * t) / tr, 0.9 + (0.8 * (ms - t)) / fall)
      pulse[i] *= Math.max(0, envelope)
    }
    pulse[pulse.length - 1] = 0
    for (const [start] of windows) {
      const at = frame(start / 1000)
      for (let i = 0; i < pulse.length; i++) data[at + i] += pulse[i]
    }
    return balance(data)
  }

  // Audition presets follow measured characteristics of the example set. They
  // are independent of the user's experiment (including its 90% crossings).
  // Starts, widths and clip lengths are rounded teaching values in ms.
  const presets = [
    {
      base: 440,
      duration: 1134.6,
      starts: [0, 70, 140, 340, 410, 648.35, 718.35, 788.35, 988.35, 1058.35],
      widths: [50],
      rms: 0.248
    },
    { base: 216.7, duration: 615.3, starts: [0, 233, 444.8], widths: [157, 149, 149], rms: 0.13 },
    { base: 220, duration: 500, starts: [0], widths: [500], rms: 0.084 }
  ]

  // Piecewise linear motion or gain, evaluated in chronological order.
  function curve(...points) {
    let i = 0
    return (t) => {
      while (i + 1 < points.length && t >= points[i + 1][0]) i++
      const [start, a] = points[i]
      if (t < start || i + 1 === points.length) return a
      const [end, b] = points[i + 1]
      return a + ((b - a) * (t - start)) / (end - start)
    }
  }

  function layer(data, start, duration, sample) {
    const offset = frame(start)
    const n = Math.min(data.length - offset, frame(duration))
    for (let i = 0; i < n; i++) {
      // Short de-click at either boundary, including truncated tails.
      const fade = Math.min(1, i / 36, (n - 1 - i) / 48)
      data[offset + i] += fade * sample(i / rate, i / n)
    }
  }

  function setLevel(data, rms) {
    let sum = 0
    for (const x of data) sum += x * x
    if (!(sum > 0)) throw new Error('Empty teaching signal')
    const gain = rms * Math.sqrt(data.length / sum)
    for (let i = 0; i < data.length; i++) data[i] *= gain
    return data
  }

  function pointer(level) {
    const p = presets[level]
    const data = new Float32Array(frame(p.duration / 1000))
    const low = curve([0, 0], [0.09, 1], [0.18, 0.5], [0.352, 0.5], [0.5, 0])
    const windows = p.starts.map((at, i) => [at, at + (p.widths[i] ?? p.widths[0])])
    for (const [start, end] of windows) {
      const attack = level === 1 ? 0.009 : start === 0 ? 0.002 : 0.005
      layer(data, start / 1000, (end - start) / 1000, (t) => {
        const cycles = t * p.base
        let sample = 0
        for (let k = 1; k <= 5; k++) sample += sine(k * cycles)
        return sample * (level === 2 ? low(t) : Math.min(1, t / attack))
      })
    }
    return { data: setLevel(data, p.rms), settings: { base: p.base, harmonics: 5 }, windows }
  }

  // Noise and resonators provide repeatable textures without any sample library.
  function texture() {
    let seed = 2137
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const white = () => 2 * random() - 1
    function band(hz, width) {
      const omega = (tau * hz) / rate
      const alpha = (Math.sin(omega) * width) / (2 * hz)
      const a = (2 * Math.cos(omega)) / (1 + alpha),
        b = (1 - alpha) / (1 + alpha),
        g = alpha / (1 + alpha)
      let x1 = 0,
        x2 = 0,
        y1 = 0,
        y2 = 0
      return (x) => {
        const y = g * (x - x2) + a * y1 - b * y2
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
        return y
      }
    }
    function air(hz, width) {
      const first = band(hz, width),
        second = band(hz, width)
      const gain = Math.sqrt(rate / width)
      return () => gain * second(first(white()))
    }
    return { random, white, air }
  }

  function heart(data) {
    for (const start of [0, 0.69, 1.387]) {
      const first = curve(
        [0, 0],
        [0.009, 0.96],
        [0.055, 0.66],
        [0.13, 0.86],
        [0.18, 0.74],
        [0.23, 0.38],
        [0.26, 0.06],
        [0.3, 0]
      )
      const second = curve([0, 0], [0.008, 1], [0.052, 0.75], [0.09, 0.62], [0.142, 0])
      layer(data, start, 0.3, (t) => first(t) * Math.tanh(14 * sine(150 * t - 250 * t * t)))
      layer(data, start + 0.3, 0.142, (t) => second(t) * Math.tanh(12 * sine(182 * t - 625 * t * t)))
    }
  }

  function drops(data) {
    function drop(start, duration, hz, rise, gain, envelope) {
      layer(data, start, duration, (t, u) => gain * envelope(u) * sine(t * (hz + 0.5 * rise * u)))
    }
    const plop = () => curve([0, 0], [0.042, 1], [0.125, 0.92], [0.5, 0.43], [0.75, 0.18], [1, 0])
    for (const start of [0, 1.492]) {
      drop(start + 0.011, 0.068, 355, 29, 1.2, plop())
      drop(
        start + 0.075,
        0.519,
        200,
        72,
        0.96,
        curve(
          [0, 0],
          [0.013, 1.14],
          [0.116, 1],
          [0.176, 0.6],
          [0.21, 1],
          [0.447, 1],
          [0.6, 0.55],
          [0.75, 0.08],
          [1, 0]
        )
      )
      drop(start + 0.177, 0.082, 530, 76, 0.16, plop())
    }
    drop(
      0.68,
      0.187,
      285,
      46,
      1.13,
      curve([0, 0], [0.035, 1], [0.18, 0.78], [0.43, 0.69], [0.76, 0.23], [1, 0])
    )
    drop(
      0.852,
      0.381,
      221,
      66,
      0.86,
      curve([0, 0], [0.074, 0.46], [0.113, 0.98], [0.28, 0.82], [0.54, 0.62], [0.75, 0.09], [1, 0])
    )
    drop(0.849, 0.125, 323, 47, 1.09, plop())
    drop(0.984, 0.109, 415, 51, 0.84, plop())
    drop(1.085, 0.168, 411, 103, 0.9, plop())
  }

  function breath(data) {
    const { air } = texture()
    // The air jet spreads into the upper bands during inspiration. The
    // resonances move back down as expiration tails off.
    const throat = air(860, 500),
      low = air(1340, 880),
      mid = air(1850, 900),
      upper = air(2460, 1640)
    const fine = air(4200, 4600),
      bright = air(8850, 11000),
      high = air(16400, 29000)
    const hiss = () => 0.65 * fine() + 0.9 * bright() + high()
    const inhale = curve(
      [0, 0],
      [0.081, 0.22],
      [0.16, 1],
      [0.46, 1.02],
      [0.61, 0.82],
      [0.73, 1],
      [0.89, 0.79],
      [0.943, 0.02],
      [1, 0]
    )
    const exhale = curve(
      [0, 0],
      [0.035, 0.12],
      [0.102, 0.7],
      [0.19, 0.98],
      [0.87, 0.93],
      [1.09, 1.13],
      [1.27, 0.59],
      [1.46, 0.39],
      [1.66, 0.24],
      [1.82, 0.05]
    )
    layer(data, 0, 1, (t) => {
      const h = Math.max(0, Math.min(1, (t - 0.1) / 0.35))
      return (
        inhale(t) *
        ((0.64 - 0.17 * h) * low() +
          (0.95 - 0.61 * h) * mid() +
          (0.59 - 0.2 * h) * upper() +
          (0.13 + 0.9 * h) * hiss())
      )
    })
    layer(data, 1.124, 1.82, (t) => {
      const h = Math.max(0, Math.min(1, 1.92 - 1.32 * t))
      return (
        exhale(t) *
        ((0.54 - 0.22 * h) * throat() +
          (0.91 - 0.33 * h) * low() +
          0.32 * mid() +
          (0.5 - 0.17 * h) * upper() +
          (0.48 + 0.47 * h) * hiss())
      )
    })
  }

  function kettle(data) {
    const { white } = texture()
    const pitch = curve([0, 520], [0.22, 525], [1.1, 608], [1.4, 617], [1.864, 618])
    const power = curve(
      [0, 0],
      [0.019, 0.18],
      [0.032, 0.94],
      [0.62, 0.97],
      [1.05, 0.93],
      [1.155, 0.59],
      [1.25, 0.94],
      [1.61, 1],
      [1.76, 0.88],
      [1.864, 0.33]
    )
    let phase = 0,
      flutter = 0
    layer(data, 0, 1.864, (t) => {
      flutter = 0.981 * flutter + 3.25 * white()
      phase += (pitch(t) + flutter + 3 * sine(7 * t)) / rate
      const pressure = power(t) * (1 + 0.083 * sine(12 * t) + 0.06 * sine(23 * t) + 0.034 * sine(35 * t))
      return (
        pressure *
        (sine(phase) +
          0.68 * sine(2 * phase + 0.1 * sine(11 * t)) +
          (1.36 - 0.43 * Math.min(1, t * 2)) * sine(4 * phase + 0.13 * sine(19 * t)))
      )
    })
  }

  function pills(data) {
    // A short plastic tap leads each series of shakes. Individual pellets
    // excite both the hollow container and the higher resonances at its rim.
    for (const start of [0, 0.956]) {
      const { random, air } = texture()
      const body = air(1890, 570),
        shell = air(3670, 1130),
        rim = air(4930, 1810)
      const clicks = air(6440, 2700),
        dust = air(11000, 8200),
        mid = air(2500, 1100)
      function impact(at, weight, duration) {
        const turn = at / 0.76
        layer(data, start + at, duration, (t, u) => {
          const rattle =
            (0.31 + 0.39 * turn) * body() +
            0.3 * mid() +
            0.86 * shell() +
            (0.64 - 0.26 * turn) * rim() +
            0.65 * clicks() +
            0.26 * dust()
          return weight * Math.exp(-4.5 * u) * rattle
        })
      }
      function shake(at, span, gain) {
        for (let j = 0; j < 24; j++) {
          const u = (j + random()) / 24
          impact(
            at + span * u,
            gain * (0.16 + 0.84 * sine(0.5 * u)) * (1.46 - 0.82 * u) * (0.63 + 0.58 * random()),
            0.012
          )
        }
      }
      for (const tap of [0.02, 0.031, 0.043]) impact(tap, 1.18, 0.011)
      impact(0.045, 0.32, 0.064)
      impact(0.122, 1.34, 0.011)
      impact(0.143, 1.7, 0.017)
      impact(0.171, 2.39, 0.014)
      impact(0.183, 1.1, 0.014)
      impact(0.198, 1.63, 0.015)
      impact(0.21, 0.96, 0.011)
      shake(0.306, 0.11, 1.08)
      impact(0.46, 0.79, 0.012)
      shake(0.486, 0.085, 1.02)
      impact(0.625, 1.5, 0.012)
      impact(0.633, 1.96, 0.014)
      impact(0.644, 0.78, 0.021)
      impact(0.671, 1.94, 0.011)
      impact(0.638, 0.3, 0.122)
      impact(0.706, 0.16, 0.057)
      const trail = air(4060, 4300)
      layer(data, start + 0.674, 0.086, (t) => 0.18 * trail())
    }
  }

  function bubbles(data) {
    // The two surges contain different sizes of air pockets. Smaller ones
    // start higher and sweep faster. Each event gives onset in ms, resonance in Hz and gain.
    const pockets = [
      [22, 1055, 0.5],
      [43, 850, 1.1],
      [58, 890, 1.1],
      [71, 1045, 1.1],
      [91, 1235, 1.1],
      [102, 1070, 0.9],
      [115, 950, 1.2],
      [147, 945, 1.1],
      [171, 1010, 0.9],
      [191, 810, 1.1],
      [220, 1105, 0.9],
      [231, 940, 0.9],
      [264, 885, 1.0],
      [278, 955, 1.1],
      [314, 1130, 0.9],
      [340, 1155, 0.9],
      [383, 990, 1.2],
      [419, 1185, 0.9],
      [450, 940, 1.1],
      [469, 920, 1.0],
      [490, 840, 1.2],
      [530, 990, 1.0],
      [547, 950, 1.1],
      [611, 860, 1.1],
      [651, 885, 1.1],
      [665, 840, 1.1],
      [685, 1060, 1.0],
      [711, 965, 1.1],
      [753, 1005, 1.1],
      [798, 875, 1.1],
      [859, 950, 1.1],
      [872, 795, 1.1],
      [912, 960, 1.0],
      [932, 1075, 0.9],
      [960, 885, 1.1],
      [982, 1010, 1.3],
      [1021, 1015, 0.6],
      [1050, 820, 1.0],
      [1065, 880, 1.0]
    ]
    for (const start of [0, 1.631]) {
      const { air, random } = texture()
      const froth = air(1760, 1040)
      function bubble(at, hz, gain) {
        layer(data, start + at, (0.062 * 980) / hz, (t, u) => {
          const cycles = hz * t
          const phase = cycles * (1 + 0.00345 * cycles)
          const env = Math.min(1, t / 0.004) * Math.exp(-3.35 * u)
          return gain * env * (sine(phase) + 0.14 * sine(2 * phase) + 0.074 * sine(3 * phase))
        })
      }
      for (const [ms, hz, gain] of pockets) {
        const at = ms / 1000
        bubble(at, hz, gain)
        bubble(at + 0.011 * random(), 1150 + random() * 747, 0.31 + 0.265 * random())
      }
      const flow = curve([0, 0], [0.06, 1], [1.05, 1], [1.17, 0])
      layer(data, start, 1.17, (t) => flow(t) * 0.11 * froth())
    }
  }

  function motor(data) {
    const { air, white } = texture()
    const rotation = curve(
      [0, 46],
      [0.08, 73],
      [0.49, 403],
      [0.65, 622],
      [0.79, 769],
      [0.88, 851],
      [0.934, 882],
      [0.962, 863],
      [0.98, 823],
      [1.031, 582],
      [1.113, 188],
      [1.21, 127],
      [1.53, 51],
      [1.7, 28],
      [1.796, 10]
    )
    const power = curve(
      [0, 0.16],
      [0.024, 0.84],
      [0.253, 0.99],
      [0.99, 1],
      [1.11, 0.63],
      [1.186, 0.125],
      [1.248, 0.85],
      [1.472, 0.84],
      [1.64, 0.34],
      [1.735, 0.09],
      [1.796, 0]
    )
    const friction = air(3550, 4800),
      hum = air(640, 1700),
      whine = air(9100, 10700)
    let phase = 0,
      jitter = 0
    const weights = Array.from({ length: 24 }, (_, i) => 1 / (i + 1) ** 0.6)
    layer(data, 0, 1.796, (t) => {
      jitter = 0.925 * jitter + 12.5 * white()
      const freq = rotation(t)
      phase += (freq + jitter) / rate
      const speed = freq / 890
      // A rotating shaft drives a series of resonances. Use the sine
      // recurrence for higher harmonics and keep them below Nyquist.
      const step = 2 * Math.cos(tau * phase)
      let prev = 0,
        value = sine(phase)
      let engine = 0.34 * speed * sine(0.5 * phase)
      for (let i = 0; i < weights.length; i++) {
        engine += weights[i] * value
        const next = step * value - prev
        prev = value
        value = next
      }
      const noise =
        (0.86 - 0.62 * speed) * hum() + (0.31 + 0.29 * speed) * friction() + 0.73 * speed * whine()
      return power(t) * (engine + noise)
    })
    const crash = air(2170, 2220),
      clatter = air(535, 860)
    layer(
      data,
      1.12,
      0.09,
      (t) => 7.9 * Math.exp(-31 * t) * (crash() + 0.72 * clatter() + 0.24 * sine(50 * t))
    )
  }

  // Clip lengths (s), relative RMS targets and physical cues.
  const models = {
    cardiovascular: [1.8287, 0.33, heart],
    oxygenation: [2.0855, 0.339, drops],
    ventilation: [2.9444, 0.115, breath],
    temperature: [1.8643, 0.156, kettle],
    drug_delivery: [1.718, 0.07, pills],
    perfusion: [2.8081, 0.129, bubbles],
    failure: [1.7962, 0.13, motor]
  }

  function icon(category) {
    const [seconds, rms, model] = models[category]
    const data = new Float32Array(frame(seconds))
    model(data)
    return setLevel(data, rms)
  }

  function combine(item, pulse, cue) {
    const { category, level } = item
    const high = level === 0
    const shortTail = !high && category === 'drug_delivery'
    const count = shortTail ? frame(1.7108) : cue.length
    const mix = new Float32Array(count)
    // In these examples the category and pointer start together. Several
    // sources ease back during the burst and recover on the second gesture.
    for (let i = 0; i < count; i++) {
      const t = i / rate
      let a = 1,
        b = 1
      if (high) {
        if (category === 'temperature') {
          a = t < 0.5 ? 1 : 0.81
          b = t / 1.864
        } else if (category === 'oxygenation') {
          a = 0.6
          b = t < 0.62 ? 0.47 : t < 1.4 ? 0.5 : 0.6
        } else if (category === 'perfusion') {
          a = 0.82
          b = t < 1.44 ? 0.78 : 1
        }
      } else if (category === 'cardiovascular' || category === 'drug_delivery') a = 1.52
      else if (category === 'oxygenation' && t < 0.62) b = 0.79
      mix[i] = (a * (pulse[i] || 0) + b * cue[i]) * Math.min(1, (count - 1 - i) / 96)
    }
    return mix
  }

  // Separate the bursts for counting without pitching the sound down.
  // The larger gaps still distinguish 3+2 from the next set of 3+2.
  function extraGap(index, total) {
    if (total === 10 && index === 5) return 530
    if (total === 10 && (index === 3 || index === 8)) return 330
    return 220
  }

  // Table 3 uses a different rhythm from the Annex G listening examples.
  // Repeat the windows before rendering. tb runs between the last falling
  // 90% crossing and the next rising 90% crossing (Figure 1). This avoids
  // adding lead and tail padding twice when playing consecutive bursts.
  function tableExample({ level, tb }) {
    const settings = { level, lowIndex: 1, base: 500, harmonics: 5, ...pulseDefaults(level, false) }
    const first = burstWindows(settings, pulseSpec(level, false))
    const end = first[first.length - 1][1]
    const next = end + tb * 1000
    const windows = tb ? first.concat(first.map(([a, b]) => [next + a, next + b])) : first
    const lead = (1.125 * settings.ms * settings.rise) / 100
    return { data: burst(settings, windows), settings, windows, lead, perBurst: first.length }
  }

  function render(item, spaced = false) {
    let data, settings, windows, perBurst
    let lead = 0
    if (item.group === 'table') {
      ;({ data, settings, windows, lead, perBurst } = tableExample(item))
    } else if (item.group === 'experiment') {
      settings = state
      lead = (1.125 * settings.ms * settings.rise) / 100
      // Rebuild from individual pulses. Custom lab ramps may overlap, so
      // splitting a rendered lab signal could cut through an audible pulse.
      let shift = 0
      windows = pulses.map(([start, end], index) => {
        if (spaced && index) shift += extraGap(index, pulses.length)
        return [start + shift, end + shift]
      })
      data = burst(settings, windows)
    } else {
      if (item.level != null) ({ data, settings, windows } = pointer(item.level))
      if (item.category) {
        const cue = icon(item.category)
        data = data ? combine(item, data, cue) : cue
      }
      // Preserve pure pointer harmonics. Leave headroom for category transients.
      if (item.category) {
        for (let i = 0; i < data.length; i++) {
          const x = data[i]
          if (Math.abs(x) > 0.78)
            data[i] = Math.sign(x) * (0.78 + 0.105 * Math.tanh((Math.abs(x) - 0.78) / 0.105))
        }
      }
    }
    const audio = new AudioBuffer({ length: data.length, numberOfChannels: 1, sampleRate: rate })
    audio.copyToChannel(data, 0)
    return { audio, settings, windows, lead, perBurst }
  }
  return { library, render, extraGap }
})()
