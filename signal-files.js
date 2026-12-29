// An in-memory reader for the small WAV archive. Never extract paths or use the network.
const signalFiles = (() => {
  const MiB = 1024 * 1024
  const maxFile = 8 * MiB
  const maxTotal = 32 * MiB
  const categories = {
    cardiovascular: ['心血管', 'Cardiovascular'],
    oxygenation: ['氧合', 'Oxygenation'],
    ventilation: ['通气', 'Ventilation'],
    temperature: ['温度 / 能量传递', 'Temperature / energy delivery'],
    drug_delivery: ['药物输送', 'Drug delivery'],
    perfusion: ['人工灌注', 'Artificial perfusion'],
    failure: ['设备 / 供给故障', 'Equipment / supply failure']
  }
  const levels = ['high', 'medium', 'low']
  function describe(name) {
    // A distributed medium-priority sample spells ventilation with a transposition.
    const stem = name.slice(0, -4).toLowerCase().replace('ventliation', 'ventilation')
    if (levels.includes(stem)) return { group: 'pointer', level: levels.indexOf(stem) }
    const prefix = /^(hp|mp)[-_]/.exec(stem)
    const category = prefix ? stem.slice(prefix[0].length) : stem
    if (!Object.hasOwn(categories, category)) return { group: 'local' }
    if (!prefix) return { group: 'icon', category }
    return { group: 'combined', category, level: prefix[1] === 'hp' ? 0 : 1 }
  }

  const requireValid = (ok, reason = 'invalid') => {
    if (!ok) throw new Error(reason)
  }
  const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
    return value
  })
  function crc32(bytes) {
    let crc = 0xffffffff
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
    return (crc ^ 0xffffffff) >>> 0
  }

  async function expand(bytes, size) {
    let stream
    try {
      stream = new DecompressionStream('deflate-raw')
    } catch {
      throw new Error('unzip')
    }
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader()
    const result = new Uint8Array(size)
    let offset = 0
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        requireValid(value.length <= size - offset, 'limits')
        result.set(value, offset)
        offset += value.length
      }
      requireValid(offset === size)
      return result
    } finally {
      await reader.cancel().catch(() => {})
    }
  }

  // Standard ZIP central directory, single volume, stored or deflated members only.
  async function unpack(buffer) {
    const data = new DataView(buffer)
    const u16 = (pos) => data.getUint16(pos, true)
    const u32 = (pos) => data.getUint32(pos, true)
    let end = buffer.byteLength - 22
    const min = Math.max(0, end - 65535)
    while (end >= min && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== buffer.byteLength)) end--
    requireValid(end >= min && !u32(end + 4) && u16(end + 8) === u16(end + 10))
    const count = u16(end + 10)
    let offset = u32(end + 16)
    const start = offset
    requireValid(count <= 128 && offset + u32(end + 12) === end, 'limits')
    const files = []
    let total = 0
    for (let i = 0; i < count; i++) {
      requireValid(offset + 46 <= end && u32(offset) === 0x02014b50)
      const info = offset
      const length = u16(info + 28)
      offset += 46 + length + u16(info + 30) + u16(info + 32)
      requireValid(offset <= end)
      const path = new TextDecoder().decode(new Uint8Array(buffer, info + 46, length))
      const name = path.split(/[\\/]/).pop()
      if (!/\.wav$/i.test(name) || name.startsWith('.') || describe(name).group === 'local') continue
      const method = u16(info + 10)
      const compressed = u32(info + 20)
      const size = u32(info + 24)
      const header = u32(info + 42)
      total += size
      requireValid(size > 0 && size <= maxFile && total <= maxTotal && files.length < 24, 'limits')
      requireValid(!(u16(info + 8) & 1) && (method === 0 || method === 8), 'unzip')
      requireValid(header + 30 <= start && u32(header) === 0x04034b50 && u16(header + 8) === method)
      const body = header + 30 + u16(header + 26) + u16(header + 28)
      requireValid(body + compressed <= start)
      const bytes = new Uint8Array(buffer, body, compressed)
      const decoded = method === 0 ? bytes : await expand(bytes, size)
      requireValid(decoded.length === size && crc32(decoded) === u32(info + 16))
      files.push({ name, bytes: decoded })
    }
    requireValid(files.length, 'empty')
    return files
  }

  function readWave({ name, bytes }) {
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    requireValid(
      data.byteLength >= 44 && data.getUint32(0) === 0x52494646 && data.getUint32(8) === 0x57415645,
      'wav'
    )
    let format, sound, length
    const limit = data.getUint32(4, true) + 8
    requireValid(limit <= bytes.length, 'wav')
    for (let at = 12; at + 8 <= limit; ) {
      const tag = data.getUint32(at)
      const size = data.getUint32(at + 4, true)
      const start = at + 8
      requireValid(start + size <= limit, 'wav')
      if (tag === 0x666d7420 && size >= 16) format = start // fmt
      if (tag === 0x64617461) {
        sound = start
        length = size
      } // data
      at = start + size + (size % 2)
    }
    requireValid(format && sound && length, 'wav')
    const channels = data.getUint16(format + 2, true)
    const rate = data.getUint32(format + 4, true)
    const frames = length / (channels * 2)
    requireValid(
      data.getUint16(format, true) === 1 &&
        data.getUint16(format + 14, true) === 16 &&
        (channels === 1 || channels === 2) &&
        rate >= 8000 &&
        rate <= 96000 &&
        Number.isInteger(frames),
      'wav'
    )
    requireValid(frames <= rate * 30, 'limits')
    const audio = new AudioBuffer({ length: frames, numberOfChannels: channels, sampleRate: rate })
    const peaks = new Float32Array(320)
    for (let ch = 0; ch < channels; ch++) {
      const samples = audio.getChannelData(ch)
      for (let i = 0; i < frames; i++) {
        const value = data.getInt16(sound + 2 * (i * channels + ch), true) / 32768
        samples[i] = value
        const bin = Math.floor((i * peaks.length) / frames)
        peaks[bin] = Math.max(peaks[bin], Math.abs(value))
      }
    }
    return { name, ...describe(name), audio, peaks }
  }

  async function load(selection) {
    requireValid(typeof AudioBuffer === 'function' && typeof AudioContext === 'function', 'unsupported')
    const files = Array.from(selection)
    const extension = (file) => file.name.split('.').pop().toLowerCase()
    requireValid(
      files.length && files.length <= 32 && files.reduce((n, f) => n + f.size, 0) <= maxTotal,
      'limits'
    )
    let entries = []
    if (files.length === 1 && (files[0].type === 'application/zip' || extension(files[0]) === 'zip')) {
      entries = await unpack(await files[0].arrayBuffer())
    } else {
      for (const file of files) {
        requireValid(extension(file) === 'wav', 'type')
        requireValid(file.size <= maxFile, 'limits')
        entries.push({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })
      }
    }
    const signals = entries.map(readWave)
    const keys = signals.map((v) =>
      [v.group, v.level, v.category, v.group === 'local' ? v.name : ''].join('/')
    )
    requireValid(new Set(keys).size === keys.length, 'duplicate')
    return signals
  }
  return { load, categories }
})()
