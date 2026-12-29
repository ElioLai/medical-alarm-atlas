/* The EUT, acquisition and test instruments all face local +Z.
 * Screens are drawn in local pixel coordinates, independently of camera zoom.
 */
function createInstruments(kit, live) {
  const {
    T,
    assets,
    group,
    place,
    block,
    roundEdges,
    bar,
    jack,
    panel,
    texture,
    paint,
    contact,
    rubber,
    alloy,
    ink,
    white,
    teal,
    black,
    steel,
    gold
  } = kit
  const keyColors = [0xf3b52c, 0x169daf, 0xc34889, 0x506dbe]

  function knob(unit, x, y, z, r, length, color, mark = true) {
    const shaft = (a, b, radius, mat) => bar(unit, [x, y, z + a], [x, y, z + b], radius, mat, radius, 24)
    shaft(0, 0.003, r * 1.15, ink)
    shaft(0.003, length * 0.58, r, color)
    shaft(length * 0.58, length, r * 0.91, white)
    if (mark) block(unit, [x, y + r * 0.51, z + length], [r * 0.15, r * 0.62, 0.0015], ink)
  }

  function feet(parent, x, z, floor, h, r) {
    for (const a of [-x, x])
      for (const b of [-z, z]) {
        bar(parent, [a, floor, b], [a, floor + h, b], r, rubber, r * 1.08)
        contact(parent, [a, floor + 0.001, b], r * 5, r * 5)
      }
  }

  function monitor(parent, xyz, { remote = false, desk = true } = {}) {
    const unit = group(parent, remote ? 'remote-monitor' : 'patient-monitor', xyz, remote ? 3 : 0)
    const body = assets.housing('display', [0.44, 0.33, 0.17], [0, 0, 0])
    body.name = 'EMC Atlas · display'
    // Keep the original EMC casing artwork under the new physical controls.
    body.material.map.anisotropy = 4
    body.material.bumpScale = 0.002
    unit.add(roundEdges(body, 0.022, 4))
    if (desk) {
      feet(unit, 0.16, 0.053, -0.185, 0.022, 0.019)
      contact(unit, [0, -0.184, 0], 0.65, 0.33, 0.38)
    }
    const rim = block(unit, [-0.01, 0.018, 0.085], [0.357, 0.251, 0.012], 0x132636, 0.005)
    rim.receiveShadow = false
    const trace = EMCLab.createEcgScreenTexture()
    const map = texture(960, 660)
    const ctx = map.image.getContext('2d')
    panel(unit, [-0.01, 0.018, 0.0915], [0.338, 0.234], map, true)
    // The EUT's own ECG is a teaching example. The alarm text is live.
    // Scale row labels independently of the lamp. A retained text can outlive the light.
    function displayRows(rows) {
      ctx.fillStyle = '#091d2c'
      ctx.fillRect(0, 57, 960, 557)
      rows.forEach((row, i) => {
        const y = 107 + i * 160
        const tone = row.style.getPropertyValue('--tone')
        ctx.fillStyle = '#153249'
        ctx.fillRect(29, y, 902, 134)
        ctx.fillStyle = tone
        ctx.fillRect(29, y, 12, 134)
        ctx.font = 'bold 52px "Microsoft YaHei UI",sans-serif'
        ctx.fillStyle = '#f7fcff'
        ctx.fillText(row.firstElementChild.textContent, 76, y + 86, 558)
        ctx.textAlign = 'right'
        ctx.fillStyle = tone
        ctx.fillText(row.lastElementChild.textContent, 894, y + 86, 228)
        ctx.textAlign = 'left'
      })
    }
    let screenKey = ''
    const update = () => {
      const banner = $('banner').textContent
      const status = $('output').textContent
      const color = $('lamp').hidden ? '#bccbda' : $('unit').style.getPropertyValue('--alarm')
      const rows = $('signalScreen').children
      const key = [banner, status, color, $('signalScreen').textContent].join('/')
      if (screenKey === key) return false
      screenKey = key
      if (rows.length && !remote) displayRows(Array.from(rows))
      else ctx.drawImage(trace.image, 0, 57, 960, 557)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 960, 61)
      ctx.font = 'bold 35px "Microsoft YaHei UI",sans-serif'
      ctx.fillStyle = '#0b1d2c'
      ctx.fillText(banner, 23, 44, 710)
      ctx.font = 'bold 27px monospace'
      ctx.fillText(remote ? 'REMOTE' : 'BED 08', 794, 41)
      ctx.fillStyle = '#173346'
      ctx.fillRect(0, 614, 960, 46)
      ctx.font = '24px "Microsoft YaHei UI",sans-serif'
      ctx.fillStyle = '#d8eff5'
      ctx.fillText(
        remote ? tr('远端显示   /   示意', 'REMOTE  /  DEMO') : tr('成人    /    模拟', 'ADULT  /  DEMO'),
        19,
        646
      )
      ctx.textAlign = 'right'
      ctx.fillText(remote ? tr('网络节点 B', 'NODE B') : status, 935, 646, 540)
      ctx.textAlign = 'left'
      map.needsUpdate = true
      return true
    }
    live.change.push(update)
    if (lesson === 1 || lesson === 3) live.frame.push(update)
    const controlLesson = !remote && alarmLab.operatorLab()
    const keys = []
    block(unit, [0.183, 0.043, 0.085], [0.03, 0.143, 0.005], 0x14293c, 0.002)
    for (let i = 0; i < 4; i++) {
      const y = 0.094 - i * 0.033
      const key = block(unit, [0.183, y, 0.087], [0.021, 0.022, 0.009], i ? 0x688397 : teal, 0.004)
      if (controlLesson) key.userData.part = 2
      keys.push(key)
    }
    if (controlLesson) {
      const legend = texture(320, 88)
      const panelText = panel(unit, [-0.011, -0.131, 0.093], [0.122, 0.032], legend, true)
      panelText.userData.part = 2
      const words =
        lesson === 4
          ? tr(['正常', '暂停', '关闭', '确认'], ['ON', 'PAUSE', 'OFF', 'ACK'])
          : lesson === 7
            ? tr(['调整', '调用', '保存', '默认'], ['SET', 'LOAD', 'SAVE', 'DEF'])
            : tr(['菜单', '记录', '复位', '设置'], ['MENU', 'LOG', 'RESET', 'SET'])
      for (let i = 0; i < 4; i++) {
        const label = texture(96, 92, (ctx, p) => p.label(words[i], 6, 61, 41, 'white'))
        const face = panel(unit, [0.183, 0.094 - i * 0.033, 0.092], [0.019, 0.018], label)
        face.material.transparent = true
        face.userData.part = 2
      }
      live.change.push(() => {
        let index, text
        if (lesson === 7) {
          index = [1, 0, -1, 1, 1, -1, 2, 3, 3, 1, -1][state.action]
          text = tr('当前上限 ', 'LIMIT ') + alarmLab.limits[state.limit]
        } else if (lesson === 4) {
          index = [0, 1, 2, 3, -1, -1, 3][state.mode]
          text = tr(
            ['正常输出', '声音暂停', '声音关闭', '确认 A', '报警暂停', '报警关闭', '定时确认'],
            ['ACTIVE', 'SILENT', 'MUTED', 'ACK A', 'PAUSED', 'OFF', 'ACK T']
          )[state.mode]
        } else {
          index = state.event === 2 ? 2 : -1
          text = tr(['事件存在', '事件消失', '复位操作'], ['EVENT', 'CLEAR', 'RESET'])[state.event]
        }
        keys.forEach((mesh, i) => (mesh.material = paint(index === i ? (i ? 0xc66c13 : 0x00817e) : 0x49627c)))
        const ctx = legend.image.getContext('2d')
        const p = EMCLab.panelTools(ctx)
        p.round(0, 0, 320, 88, 12, '#253c52')
        p.disc(36, 44, 11, index > 0 ? '#f7b234' : '#68ecce')
        p.label(text, 61, 57, lesson === 7 ? 33 : 39)
        legend.needsUpdate = true
      })
    }
    knob(unit, 0.171, -0.133, 0.085, 0.017, 0.016, teal)
    if (!controlLesson)
      for (let i = 0; i < 4; i++)
        block(
          unit,
          [-0.104 + i * 0.044, -0.132, 0.087],
          [0.034, 0.015, 0.009],
          i === 0 ? teal : 0x8198ad,
          0.004
        )
    // The centre of the visible sound outlet is also the origin for the
    // separate acoustic capture illustration. Surface tests use the EUT centre.
    const sx = 0.188,
      sy = -0.062
    unit.userData.speaker = [sx, sy, 0.09]
    bar(unit, [sx, sy, 0.084], [sx, sy, 0.088], 0.019, steel, 0.018, 36)
    bar(unit, [sx, sy, 0.088], [sx, sy, 0.0894], 0.016, rubber, 0.016, 36)
    const grille = texture(180, 180, (ctx, p) => {
      for (let r = -6; r <= 6; r++)
        for (let c = -6; c <= 6; c++) {
          const x = c * 15 + (r % 2) * 7.5,
            y = r * 13
          if (Math.hypot(x, y) > 82) continue
          p.disc(90 + x, 90 + y, 6.2, '#4e647d')
          p.disc(90 + x, 89 + y, 5, '#09151e')
        }
    })
    const holes = panel(unit, unit.userData.speaker, [0.031, 0.031], grille)
    holes.material.transparent = true
    // Ports are centred on the sockets painted by devicePanels.ts.
    for (let i = 0; i < 4; i++) {
      const z = 0.085 - (0.17 * (59 + 39 * i)) / 256
      bar(unit, [0.218, -0.104, z], [0.224, -0.104, z], 0.01, steel)
      bar(unit, [0.224, -0.104, z], [0.225, -0.104, z], 0.007, black)
    }
    block(unit, [0, 0.164, 0.05], [0.238, 0.015, 0.047], ink, 0.007)
    const diffuser = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.29, emissiveIntensity: 0.62 })
    const lamp = block(unit, [0, 0.179, 0.05], [0.221, 0.024, 0.038], diffuser, 0.011, 'alarm diffuser')
    lamp.castShadow = false
    const glow = new T.SpriteMaterial({
      map: texture(192, 64, (ctx) => {
        ctx.scale(3, 1)
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
        g.addColorStop(0, 'rgba(255,255,255,.65)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 64, 64)
      }),
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
      blending: T.NormalBlending
    })
    const halo = place(unit, new T.Sprite(glow), [0, 0.184, 0.07])
    halo.scale.set(0.32, 0.105, 1)
    halo.userData.overlay = true
    let last = ''
    live.frame.push(() => {
      const lit = !$('lamp').hidden && Number($('lamp').style.opacity) > 0.5
      const next = lit ? $('unit').style.getPropertyValue('--alarm') : '#adbdcb'
      if (last === next) return false
      last = next
      diffuser.color.set(next)
      diffuser.emissive.set(lit ? next : 0)
      halo.visible = lit
      glow.color.set(next)
      return true
    })
    return unit
  }

  function scopeSkin(unit) {
    const { coat, tile, rect, round, cover, vent, label, screw, dial, socket, disc, badge } = EMCLab.atlas(
      1536,
      1024
    )
    const front = tile([0, 0, 1024, 576], () => {
      cover(1024, 576)
      round(26, 19, 970, 536, 23, '#fdfefe', '#e3eaf3', '#c2cfdc')
      badge('ATLAS', 54, 32, 99, 29)
      label('DS-04    DIGITAL OSCILLOSCOPE', 166, 55, 19, '#304f6e')
      round(49, 72, 516, 336, 12, '#677f92', '#ffffff')
      round(54, 77, 506, 326, 9, '#0c2637')
      for (let y = 96; y < 408; y += 43) {
        for (const x of [29, 589]) round(x - 14, y - 12, 29, 24, 6, '#688399', '#354a61')
      }
      for (let x = 72; x < 550; x += 64) round(x, 423, 47, 18, 5, '#f5f7f8', '#587593')
      round(44, 477, 277, 51, 7, '#bccad9', '#e1ebf8')
      badge('⏻', 60, 482, 45, 39, '#128e86')
      rect(142, 492, 62, 23, '#253444')
      rect(150, 497, 45, 4, '#f8f8fc')
      badge('USB', 221, 489, 58, 26, '#607386')
      round(623, 68, 343, 165, 8, '#b5c5d7', '#e3ecf6')
      label('TRIGGER', 660, 96, 16, '#345575')
      label('HORIZONTAL', 797, 96, 16, '#345575')
      for (const x of [644, 699, 754, 809, 864, 919]) {
        round(x, 189, 34, 24, 5, 'white', '#a0afbf')
        rect(x + 6, 200, 22, 2, '#4b6174')
      }
      for (let i = 0; i < 4; i++) {
        const x = 644 + 87 * i
        const c = ['#ffc33b', '#18a5bd', '#d64c94', '#5d65c6'][i]
        round(x - 24, 252, 80, 180, 8, '#f5f9fd', '#aebfd0')
        badge('CH' + (i + 1), x - 15, 335, 62, 22, c)
        dial(x + 16, 296, 26, c)
        dial(x + 16, 397, 26, c)
        round(x - 26, 459, 79, 70, 11, c)
        socket(x + 14, 495, 27)
      }
      for (let i = 0; i < 4; i++) disc(804 + 43 * i, 44, 9, i === 0 ? '#239b80' : '#70869f')
      for (const x of [18, 1004]) for (const y of [18, 555]) screw(x, y, 6)
    })
    const side = tile([1024, 0, 512, 576], () => {
      cover(512, 576)
      rect(40, 42, 27, 493, '#7891ad')
      for (let x = 113; x < 455; x += 17) {
        vent(x, 122, 9, 122)
        vent(x, 280, 9, 127)
      }
      badge('DS-04', 340, 458, 115, 42)
    })
    const top = tile([0, 576, 1024, 448], () => {
      cover(1024, 448)
      for (let x = 56; x < 978; x += 17) vent(x, 44, 9, 110)
      rect(28, 393, 970, 4, '#8597a8')
      round(248, 182, 528, 138, 16, '#9eafc0', '#d2dce9')
    })
    const rear = tile([1024, 576, 512, 448], () => {
      cover(512, 448)
      for (let i = 0; i < 17; i++) vent(53, 62 + i * 13, 152, 7)
      round(252, 72, 188, 211, 8, '#314960')
      socket(292, 141, 25)
      socket(393, 141, 25)
      badge('SYNC', 285, 209, 117, 37)
      rect(58, 335, 59, 46, '#102331')
      badge('OSCILLOSCOPE', 267, 353, 169, 26)
    })
    const shell = block(unit, [0, 0.153, 0], [0.49, 0.276, 0.211], new T.MeshStandardMaterial())
    coat(shell, [side, side, top, top, front, rear], 'case')
    roundEdges(shell, 0.019, 4)
  }

  function scope(parent, xyz) {
    const unit = group(parent, 'digital-oscilloscope', xyz, 2)
    scopeSkin(unit)
    feet(unit, 0.178, 0.071, 0, 0.017, 0.019)
    contact(unit, [0, 0.001, 0], 0.68, 0.37)
    for (const x of [-0.117, 0.117]) block(unit, [x, 0.298, 0.003], [0.026, 0.025, 0.048], steel, 0.006)
    block(unit, [0, 0.316, 0.004], [0.259, 0.026, 0.041], ink, 0.01)
    for (const x of [0.087, 0.159]) knob(unit, x, 0.224, 0.105, 0.02, 0.027, steel)
    const channels = []
    for (let i = 0; i < 4; i++) {
      const x = 0.49 * ((658 + 87 * i) / 1024 - 0.5)
      knob(unit, x, 0.149, 0.105, 0.012, 0.021, keyColors[i])
      knob(unit, x, 0.101, 0.105, 0.012, 0.019, keyColors[i])
      channels.push(jack(unit, [x, 0.054, 0.105], [0, 0, 1], keyColors[i], i === 0))
    }
    const map = texture(960, 600),
      ctx = map.image.getContext('2d')
    panel(unit, [-0.098, 0.176, 0.107], [0.231, 0.149], map, true)
    const cursor = block(
      unit,
      [-0.098, 0.177, 0.108],
      [0.0008, 0.112, 0.0005],
      new T.MeshBasicMaterial({ color: 0xe9f8ff, toneMapped: false })
    )
    cursor.castShadow = false
    cursor.userData.overlay = true
    live.change.push(() => {
      const optical = lesson === 0
      const dark = alarmLab.lightOff()
      ctx.fillStyle = '#071424'
      ctx.fillRect(0, 0, 960, 600)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#1e3c52'
      for (let x = 30; x <= 930; x += 75) for (let y = 70; y < 534; y += 58) ctx.strokeRect(x, y, 75, 58)
      ctx.fillStyle = '#36e0b3'
      ctx.font = 'bold 29px monospace'
      ctx.fillText('RUN    CH1   /   ' + (optical ? 'LIGHT' : state.route ? 'ACOUSTIC' : 'DRIVE'), 25, 43)
      ctx.fillStyle = '#f8d05b'
      ctx.fillText(
        optical
          ? dark ? 'OFF' : state.level === 2
            ? 'DC'
            : state.hz.toFixed(1) + ' Hz'
          : (duration * 1000).toFixed(0) + ' ms',
        718,
        43
      )
      ctx.strokeStyle = '#ffda42'
      ctx.lineWidth = 5
      ctx.beginPath()
      for (let i = 0; i <= 900; i++) {
        const t = (i * duration) / 900
        const on = optical
          ? !dark && (state.level === 2 || (t * state.hz) % 1 < state.duty / 100)
          : pulses.some(([a, b]) => t * 1000 >= a && t * 1000 < b)
        const y = optical ? (on ? 160 : 433) : on ? 299 + 151 * Math.sin(i * 1.7) : 299
        ctx.lineTo(30 + i, y)
      }
      ctx.stroke()
      ctx.fillText(
        optical
          ? dark ? '0%' : state.level === 2
            ? '100%'
            : state.duty + '%   DUTY'
          : 'td  ' + state.ms + ' ms     ' + pulses.length + ' PULSES',
        27,
        579
      )
      ctx.fillStyle = '#65ccff'
      ctx.fillText('TRIG   ↑', 760, 579)
      map.needsUpdate = true
    })
    live.frame.push(() => {
      const offset = -0.206 + 0.216 * Math.min(1, clock / duration)
      const visible = clock > 0 && clock < duration
      const dirty = cursor.visible !== visible || Math.abs(cursor.position.x - offset) > 0.0005
      cursor.visible = visible
      if (dirty) cursor.position.x = offset
      return dirty
    })
    return { unit, input: channels[0] }
  }

  function tripod(parent, xyz, height, spread, part) {
    const stand = group(parent, 'telescoping tripod', xyz, part)
    const hub = Math.min(0.43, height * 0.49)
    const lock = hub + (height - hub) * 0.48
    bar(stand, [0, 0.11, 0], [0, hub + 0.04, 0], 0.014, steel)
    bar(stand, [0, hub, 0], [0, lock, 0], 0.017, ink)
    bar(stand, [0, lock, 0], [0, height, 0], 0.0115, alloy)
    for (const y of [hub, lock, height - 0.027]) {
      bar(stand, [0, y - 0.022, 0], [0, y + 0.009, 0], 0.025, rubber)
      bar(stand, [0, y + 0.004, 0], [0, y + 0.009, 0], 0.026, teal)
      bar(stand, [0.02, y, 0], [0.049, y, 0], 0.007, steel)
      bar(stand, [0.04, y, 0], [0.054, y, 0], 0.014, rubber)
    }
    for (let i = 0; i < 3; i++) {
      const a = 0.38 + (i * Math.PI * 2) / 3
      const x = spread * Math.sin(a),
        z = spread * Math.cos(a)
      const foot = [x, 0.019, z]
      bar(stand, [0, hub, 0], foot, 0.016, ink, 0.011)
      bar(stand, [0, 0.126, 0], [x * 0.65, 0.35 * hub + 0.012, z * 0.65], 0.006, steel)
      bar(stand, [x, 0.001, z], [x, 0.028, z], 0.022, rubber, 0.017)
      contact(stand, [x, 0.001, z], 0.14, 0.11)
    }
    contact(stand, [0, 0.001, 0], spread * 2.5, spread * 2.2, 0.21)
    return stand
  }

  function photoHead(parent, xyz, target) {
    const head = group(parent, 'photodetector', xyz, 1)
    head.lookAt(...target)
    block(head, [0, 0, -0.052], [0.093, 0.113, 0.046], black, 0.012)
    block(head, [0, 0, -0.028], [0.083, 0.098, 0.004], steel, 0.002)
    block(head, [0, 0, -0.025], [0.077, 0.091, 0.004], ink, 0.002)
    const front = texture(294, 360, (ctx, p) => {
      p.round(0, 0, 294, 360, 24, '#95a8b9')
      p.round(5, 5, 284, 350, 21, '#172330', '#0f1723')
      p.badge('PHOTO   /   01', 23, 9, 248, 35, '#50687c')
      p.label('OPTICAL INPUT', 64, 72, 22)
      p.label('SIGNAL', 97, 337, 24, '#83ccca')
    })
    const plateFront = panel(head, [0, 0, -0.0228], [0.077, 0.091], front)
    plateFront.material.transparent = true
    bar(head, [0, 0, -0.023], [0, 0, -0.019], 0.029, black, 0.029, 36)
    const ring = (inside, outside, z, material) => {
      const rim = new T.Mesh(new T.RingGeometry(inside, outside, 48), paint(material))
      return place(head, rim, [0, 0, z])
    }
    const hood = new T.Mesh(new T.CylinderGeometry(0.027, 0.029, 0.019, 48, 1, true), rubber)
    hood.rotation.x = Math.PI / 2
    place(head, hood, [0, 0, -0.0095])
    const barrel = new T.Mesh(new T.CylinderGeometry(0.023, 0.019, 0.019, 48, 1, true), paint(0x303946))
    barrel.material.side = T.DoubleSide
    barrel.rotation.x = Math.PI / 2
    place(head, barrel, [0, 0, -0.0095])
    ring(0.023, 0.027, 0, ink)
    ring(0.022, 0.023, 0.0002, steel)
    bar(head, [0, 0, -0.019], [0, 0, -0.014], 0.012, gold, 0.012, 32)
    bar(head, [0, 0, -0.014], [0, 0, -0.013], 0.009, 0x173662, 0.009, 32)
    bar(head, [0, 0, -0.013], [0, 0, -0.012], 0.005, 0x6cc8bc, 0.005, 32)
    bar(head, [-0.017, 0.054, -0.055], [-0.017, 0.073, -0.055], 0.013, steel, 0.01, 28)
    for (let i = 0; i < 16; i++) {
      const t = (i * Math.PI) / 8
      bar(
        head,
        [-0.017 + 0.013 * Math.cos(t), 0.057, -0.055 + 0.013 * Math.sin(t)],
        [-0.017 + 0.01 * Math.cos(t), 0.073, -0.055 + 0.01 * Math.sin(t)],
        0.0007,
        alloy,
        0.0007,
        6
      )
    }
    const bnc = jack(head, [0.018, 0.053, -0.05], [0, 1, 0], alloy)
    const plate = texture(256, 300, (ctx, p) => {
      p.cover(256, 300)
      p.rect(8, 8, 240, 284, '#192736')
      p.badge('OPTICAL', 29, 30, 199, 49)
      p.label('DETECTOR', 39, 118, 28)
      for (let i = 0; i < 8; i++) p.vent(37, 146 + i * 11, 180, 5)
      p.label('OUT', 45, 273, 24, '#66decc')
    })
    const back = panel(head, [0, 0, -0.0755], [0.086, 0.1], plate)
    back.rotation.y = Math.PI
    return { head, bnc }
  }

  return { monitor, scope, feet, knob, tripod, photoHead }
}
