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

  // Repeatable physical cues for teaching the seven categories in Annex G.
  function icon(category) {
    let seed = 2137
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    // Difference of two low-pass filters gives a soft band of turbulent noise.
    function noise(low, high) {
      let slow = 0,
        fast = 0
      const a = 1 - Math.exp((-tau * low) / rate),
        b = 1 - Math.exp((-tau * high) / rate)
      return () => {
        const x = 2 * random() - 1
        slow += a * (x - slow)
        fast += b * (x - fast)
        return fast - slow
      }
    }
    const lengths = {
      cardiovascular: 1.92,
      ventilation: 2.94,
      oxygenation: 2.12,
      temperature: 2.02,
      drug_delivery: 1.74,
      perfusion: 2.32,
      failure: 1.7
    }
    const data = new Float32Array(frame(lengths[category]))
    function add(start, duration, sample) {
      const offset = frame(start),
        n = Math.min(frame(duration), data.length - offset)
      for (let i = 0; i < n; i++) {
        const fade = Math.min(1, i / 72, (n - 1 - i) / 168)
        data[offset + i] += fade * sample(i / rate, i / n)
      }
    }
    function bubble(start, frequency, weight, duration) {
      const air = noise(300, 3600)
      add(start, duration, (t, u) => {
        const p = frequency * t * (1 + 0.44 * u)
        return (
          weight *
          (1 - Math.exp(-1100 * t)) *
          Math.exp(-6 * u) *
          (sine(p) + 0.21 * sine(2.13 * p) + 0.5 * air() * Math.exp(-50 * u))
        )
      })
    }
    switch (category) {
      case 'cardiovascular':
        for (let beat = 0; beat < 3; beat++) {
          for (const second of [false, true]) {
            const thud = noise(70, 560)
            add(0.02 + beat * 0.64 + (second ? 0.224 : 0), second ? 0.194 : 0.238, (t, u) => {
              const p = (second ? 114 : 86) * t + 0.82 * (1 - Math.exp(-65 * t))
              const body = sine(p) + 0.48 * sine(2.25 * p) + 0.29 * sine(3.6 * p)
              return (second ? 0.76 : 1) * Math.min(1, t / 0.012) * Math.exp(-5 * u) * (body + 2.1 * thud())
            })
          }
        }
        break
      case 'perfusion':
        for (const start of [0, 1.3]) {
          const flow = noise(100, 1100)
          add(start, 1, (t, u) => 0.55 * flow() * sine(0.5 * u))
          for (let i = 0; i < 40; i++)
            bubble(
              start + random() * 0.87,
              230 + 680 * random(),
              0.25 + 0.72 * random(),
              0.085 + random() * 0.045
            )
        }
        break
      case 'ventilation': {
        const inhale = noise(580, 5350),
          exhale = noise(160, 2050)
        add(0, 1, (t, u) => inhale() * Math.sin(Math.PI * u) ** 0.8 * (0.44 + u))
        add(1.5, 1.44, (t, u) => exhale() * (1 - Math.exp(-25 * t)) * Math.exp(-2.7 * u) * 1.9 * (1 - u ** 3))
        break
      }
      case 'oxygenation':
        // Uneven drops with occasional lighter splashes, distinct from continuous bubbling.
        for (const t of [0.02, 0.29, 0.68, 0.87, 1.21, 1.73]) {
          const f = 240 + 85 * random()
          const splash = noise(800, 6300)
          add(t, 0.32, (x, u) => {
            const phase = f * x - 0.85 * (1 - Math.exp(-105 * x))
            const ring = sine(phase) + 0.36 * sine(2.05 * phase) + 0.25 * sine(3.22 * phase)
            return Math.exp(-5 * u) * ring + 1.2 * Math.exp(-140 * x) * splash()
          })
        }
        for (const t of [0.36, 1.31]) bubble(t, 492 + 110 * random(), 0.7, 0.115)
        break
      case 'temperature': {
        const steam = noise(1200, 5400)
        add(0, 2, (t, u) => {
          const p = 638 * t + 80 * t * t + 0.21 * sine(5 * t) + 0.063 * sine(37 * t)
          const whistle = sine(p) + 0.42 * sine(2 * p) + 0.38 * sine(3 * p) + 0.26 * sine(4 * p)
          return (
            Math.min(1, 20 * (1 - u)) * (0.22 + 0.78 * u) * (1.2 * steam() + Math.min(1, 3 * u) * whistle)
          )
        })
        break
      }
      case 'drug_delivery':
        for (const start of [0.01, 0.91]) {
          for (let shake = 0; shake < 4; shake++) {
            const at = start + shake * 0.19 + 0.018 * random()
            for (let hit = 0; hit < 10; hit++) {
              const clack = noise(1100, 7200),
                f = 1500 + random() * 880
              const impact = (0.52 + 0.48 * random()) * (shake % 2 ? 0.77 : 1)
              add(
                at + 0.128 * random(),
                0.066,
                (t, u) =>
                  impact *
                  Math.exp(-6 * u) *
                  (1.32 * clack() + 0.29 * sine(f * t) + 0.24 * sine(1.92 * f * t) + 0.21 * sine(680 * t))
              )
            }
          }
        }
        break
      case 'failure': {
        const motor = noise(125, 3000)
        add(0, 1.7, (t, u) => {
          const coast = Math.max(0, t - 1.2)
          const p = 72 * t + 98 * t * t - 335 * coast * coast
          const rev = sine(p) + 0.7 * sine(3 * p) + 0.44 * sine(4 * p) + 0.24 * sine(7 * p) + 0.65 * motor()
          return Math.min(1, 12 * t) * (0.36 + u) * Math.exp(-11 * coast) * rev
        })
        break
      }
    }
    return balance(data)
  }

  function render(item) {
    const experiment = item.group === 'experiment'
    let data, settings, windows
    if (item.group !== 'icon') {
      const level = item.level
      // These are training timbres, not mandated pitches. The lab uses its own spectrum.
      settings = experiment
        ? state
        : { level, lowIndex: 0, base: level === 0 ? 500 : 250, harmonics: 5, ...pulseDefaults(level, true) }
      windows = experiment ? pulses : burstWindows(settings, pulseSpec(level, true))
      data = burst(settings, windows)
    }
    if (item.category) {
      const cue = icon(item.category)
      if (!data) data = cue
      else {
        const mix = new Float32Array(Math.max(data.length, cue.length))
        for (let i = 0; i < mix.length; i++) mix[i] = 0.6 * (data[i] || 0) + 0.64 * (cue[i] || 0)
        data = mix
      }
    }
    const audio = new AudioBuffer({ length: data.length, numberOfChannels: 1, sampleRate: rate })
    audio.copyToChannel(data, 0)
    return { audio, settings, windows }
  }
  return { library, render }
})()
