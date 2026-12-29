/* Only finite choices and bounded demonstration settings belong here.
   Worksheet values, searches, source text, playback and camera positions stay out. */
const progress = (() => {
  const path =
    location.protocol === 'file:' ? location.pathname.split('/').pop() : new URL('./', location.href).pathname
  const prefix = 'alarm-atlas:study:1:' + path + ':'
  const memory = new Map()
  let persistent = true

  function read(name) {
    let raw = memory.get(name)
    if (persistent) {
      try {
        raw = localStorage.getItem(prefix + name)
        if (name === 'last' && raw === null) raw = localStorage.getItem('alarm-atlas:display')
      } catch {
        persistent = false
      }
    }
    try {
      const value = JSON.parse(raw || '{}')
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
    } catch {
      return {}
    }
  }

  function write(name, value) {
    const text = JSON.stringify(value)
    memory.set(name, text)
    if (!persistent) return
    try {
      if (localStorage.getItem(prefix + name) !== text) localStorage.setItem(prefix + name, text)
    } catch {
      persistent = false
    }
  }

  const last = read('last')
  const validIndex = (value, count) => Number.isInteger(value) && value >= 0 && value < count
  const lessonKey = () => edition + ':' + lesson
  const pointKey = () => edition + ':position:' + state.kind
  const settings = [
    { level: 3, dist: 2 },
    { level: 3, route: 2, program: 2, lowIndex: 2 },
    { harm: 3, time: 3 },
    { kind: 2 },
    { mode: 4, event: 2 },
    { latch: 2, event: 3 },
    { kind: 2 }
  ]

  function remember() {
    const data = { depth, part: activePart, verdict }
    for (const key of [...Object.keys(settings[lesson]), ...Object.keys(labRanges())]) data[key] = state[key]
    if (lesson === 6) {
      data.array = state.array
      write(pointKey(), { point: state.point, hc: state.hc })
    }
    write(lessonKey(), data)
    write('last', {
      lang: tr('zh', 'en'),
      std: edition,
      lab: lesson,
      speed: $('speed').value,
      labels: $('labels').getAttribute('aria-pressed') === 'true'
    })
  }

  function restorePoint(link, reset = false) {
    const position = reset ? {} : read(pointKey())
    const ids = pointIds()
    const explicit = Number(link?.get('point'))
    state.point = ids.includes(explicit) ? explicit : ids.includes(position.point) ? position.point : ids[0]
    const heights = [0.82, 1, 1.5]
    const hc = Number(link?.get('hc'))
    state.hc =
      state.kind && !isH() && heights.includes(hc) ? hc : heights.includes(position.hc) ? position.hc : 1.5
  }

  function restore({ device, link, reset = false } = {}) {
    const data = reset ? {} : read(lessonKey())
    for (const [key, count] of Object.entries(settings[lesson])) {
      if (validIndex(data[key], count)) state[key] = data[key]
    }
    if (lesson === 0) state.hz = state.level ? 0.6 : 2
    if (lesson === 1) {
      if (!isH()) state.program = 0
      resetPulse()
    }
    if (lesson === 6) {
      if (device === 'portable' || device === 'cart') state.kind = device === 'portable' ? 1 : 0
      state.array = data.array === true
      restorePoint(link, reset)
    }
    for (const [key, [low, high, step]] of Object.entries(labRanges())) {
      const v = data[key]
      if (
        Number.isFinite(v) &&
        v >= low &&
        v <= high &&
        Math.abs((v - low) / step - Math.round((v - low) / step)) < 1e-6
      )
        state[key] = v
    }
    const course = currentCourse()
    depth = validIndex(data.depth, 4) ? data.depth : 0
    activePart = validIndex(data.part, course.parts.length) ? data.part : 0
    verdict = validIndex(data.verdict, course.fault[2].length) ? data.verdict : null
  }

  function launch() {
    const device = query.get('spl')
    const index =
      device === 'portable' || device === 'cart'
        ? 6
        : /^[0-6]$/.test(query.get('lab'))
          ? Number(query.get('lab'))
          : validIndex(last.lab, lessons.length)
            ? last.lab
            : 0
    if (Array.from($('speed').options).some((opt) => opt.value === last.speed)) $('speed').value = last.speed
    start(index, { device, link: query })
  }

  function clause(value) {
    if (value === undefined) value = read('clause:' + edition).id
    const id = rules.some((rule) => rule[0] === value) ? value : ''
    write('clause:' + edition, { id })
    return id
  }

  return {
    last,
    launch,
    remember,
    restore,
    restorePoint,
    clause,
    get persistent() {
      return persistent
    }
  }
})()
