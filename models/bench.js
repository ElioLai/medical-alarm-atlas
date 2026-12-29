/* Desktop setups share the EMC Atlas beech bench and EUT. Models in m. */
function buildAlarmBench(kit, live, instruments, marks) {
  const {
    T,
    root,
    assets,
    vec,
    group,
    block,
    bar,
    route,
    jack,
    panel,
    texture,
    contact,
    rubber,
    ink,
    white,
    teal,
    black,
    steel,
    alloy
  } = kit
  const { monitor, scope, feet, knob, tripod, photoHead } = instruments
  const { tag, measure, aim, dashed, frame } = marks
  const tableY = 0.78
  const x = -0.345,
    y = tableY + 0.185,
    z = -0.067
  const screenZ = z + 0.0915
  const lamp = [x, y + 0.179, z + 0.05]
  const table = assets.table({
    center: [0, tableY - 0.023, 0],
    size: [1.55, 0.046, 0.8],
    legSize: [0.066, tableY - 0.046, 0.066],
    legY: (tableY - 0.046) / 2,
    legX: [-0.689, 0.689],
    legZ: [-0.325, 0.325],
    wood: 'wood'
  })
  root.add(table)
  table.name = 'EMC Atlas · beech workbench'
  for (const side of [-1, 1]) {
    block(table, [0, tableY - 0.079, side * 0.325], [1.33, 0.062, 0.03], 0xbe8d5b, 0.004)
    block(table, [side * 0.689, tableY - 0.079, 0], [0.035, 0.062, 0.65], 0xc49767, 0.003)
    for (const leg of [-1, 1]) {
      const px = side * 0.689,
        pz = leg * 0.325
      block(table, [px, 0.023, pz], [0.07, 0.046, 0.07], ink, 0.004)
      contact(table, [px, 0.001, pz], 0.28, 0.25, 0.54)
      bar(table, [px, 0.677, pz + leg * 0.032], [px, 0.677, pz + leg * 0.035], 0.008, steel)
    }
  }
  const floor = new T.Mesh(new T.PlaneGeometry(18, 18), new T.ShadowMaterial({ opacity: 0.062 }))
  floor.userData.environment = true
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.001
  floor.receiveShadow = true
  root.add(floor)
  contact(root, [0, 0.0001, 0], 2.85, 1.57, 0.13)
  const eut = monitor(root, [x, y, z])
  const isLight = lesson === 0
  const isDrive = lesson === 1
  const isDelay = lesson === 3
  const far = isLight && state.dist === 1

  // Add a projected, fine reference grid only to the immediate work area.
  const floorLength = far ? 5.7 : isLight ? 2.8 : 2.1
  const grid = new T.GridHelper(1, 10, 0xc0cfde, 0xd6e1eb)
  grid.scale.set(2.8, 1, floorLength)
  grid.position.set(0, -0.0005, (floorLength - 1.8) / 2)
  grid.material.opacity = 0.48
  grid.material.transparent = true
  grid.material.depthWrite = false
  grid.userData.overlay = true
  root.add(grid)

  // All leads terminate in real jack origins. The mount can then move as a unit.
  function toWorld(unit, xyz) {
    return unit.localToWorld(vec(...xyz)).toArray()
  }

  function opticalSetup(input) {
    const target = [x + 0.092, lamp[1], lamp[2] + 0.009]
    const at = [-0.099, 1.194, 0.104]
    const fixture = group(root, 'optical-post', [0.032, tableY, 0.12], 1)
    block(fixture, [0, 0.013, 0], [0.117, 0.026, 0.146], ink, 0.008)
    block(fixture, [0, 0.029, 0], [0.094, 0.008, 0.12], steel, 0.003)
    contact(fixture, [0, 0.001, 0], 0.17, 0.21)
    bar(fixture, [0, 0.032, 0], [0, 0.486, 0], 0.009, alloy)
    bar(fixture, [0, 0.04, 0], [0, 0.091, 0], 0.019, rubber)
    const { head, bnc } = photoHead(root, at, target)
    const pivot = toWorld(head, [0, -0.055, -0.049])
    const arm = [0.032, pivot[1], 0.12]
    bar(fixture, [0, arm[1] - tableY - 0.024, 0], [0, arm[1] - tableY + 0.023, 0], 0.023, ink)
    bar(fixture, [0, arm[1] - tableY, 0.01], [0, arm[1] - tableY, 0.05], 0.009, teal)
    bar(fixture, [0, 0.48, 0], [0, 0.494, 0], 0.014, black)
    const optics = group(root, 'light path', [0, 0, 0], 1)
    bar(optics, pivot, arm, 0.009, alloy)
    bar(optics, pivot, [pivot[0], pivot[1] + 0.025, pivot[2]], 0.012, ink)
    const b = toWorld(head, bnc)
    route(
      optics,
      [
        b,
        toWorld(head, [0.018, 0.142, -0.05]),
        [0.066, 1.314, 0.192],
        [0.109, 1.193, 0.213],
        [0.144, 0.893, 0.273],
        [0.228, 0.789, 0.3],
        [0.36, 0.789, 0.285],
        [input[0], 0.813, 0.203],
        [input[0], input[1], input[2] + 0.035],
        input
      ],
      0.0065
    )
    dashed(at, target, 0xec9226, 0.015, 0.006)
    tag(1, '光电探测器', toWorld(head, [0, 0.018, -0.07]), [53, -49])
    aim(1, at, 0.442, -1.99, 0.41)
    aim(0, [x, 1.073, z + 0.03], 0.75, 0.36, 0.28)

    const distance = state.dist === 1 ? 4 : 1
    const observerZ = screenZ + distance
    const mount = tripod(root, [x, 0, observerZ + 0.077], y - 0.073, 0.22, 3)
    block(mount, [0, y - 0.061, 0], [0.106, 0.028, 0.1], ink, 0.006)
    const cam = group(root, 'video timing reference', [x, y, observerZ], 3)
    block(cam, [0, 0, 0.083], [0.174, 0.112, 0.067], black, 0.014)
    block(cam, [0.07, 0.005, 0.075], [0.041, 0.099, 0.079], rubber, 0.013)
    bar(cam, [0, 0, 0.061], [0, 0, 0.008], 0.042, ink)
    bar(cam, [0, 0, 0.016], [0, 0, 0.003], 0.044, steel)
    bar(cam, [0, 0, 0.003], [0, 0, 0], 0.036, black)
    bar(cam, [0, 0, 0], [0, 0, -0.001], 0.029, 0x204975)
    bar(cam, [0.055, 0.053, 0.081], [0.055, 0.062, 0.081], 0.014, 0xc4503b)
    const lcd = texture(320, 188, (ctx, p) => {
      ctx.drawImage(EMCLab.createEcgScreenTexture().image, 0, 0, 320, 188)
      p.badge('REC', 10, 12, 60, 22, '#bf343c')
    })
    panel(cam, [-0.012, 0, 0.117], [0.119, 0.079], lcd, true)
    for (let i = 0; i < 3; i++) knob(cam, 0.064, 0.029 - 0.028 * i, 0.116, 0.008, 0.005, steel, false)
    tag(3, '观察位置', [x, y - 0.045, observerZ + 0.095], [-28, 47])
    // The fixed camera sits at the lens. Its field of view stays the same
    // when switching between the two positions on the same screen.
    marks.views.set(3, { eye: [x, y, observerZ], target: [x, y, screenZ] })
    // The ruler is offset parallel to the viewing axis, not the photodetector wire.
    const edge = x - 0.308
    dashed([x - 0.22, y, screenZ], [edge, y, screenZ], 0x297fa1, 0.015, 0.009)
    dashed([x - 0.036, y, observerZ], [edge, y, observerZ], 0x297fa1, 0.015, 0.009)
    measure([edge, y, screenZ], [edge, y, observerZ], distance + ' m', [-19, -11])
  }

  function driveSetup(input) {
    // Isolated conceptual test interface on the side of the EUT, separate
    // from the patient connectors already drawn on the monitor's side.
    const sensor = group(root, 'differential pickup', [0, 0, 0], 1)
    block(sensor, [x + 0.223, y + 0.027, z], [0.008, 0.054, 0.114], ink, 0.003)
    const amplifier = group(sensor, 'probe preamplifier', [0.008, tableY, 0.135])
    feet(amplifier, 0.069, 0.037, 0, 0.009, 0.009)
    block(amplifier, [0, 0.044, 0], [0.192, 0.076, 0.112], ink, 0.011)
    block(amplifier, [0, 0.045, 0.055], [0.182, 0.064, 0.009], teal, 0.003)
    const face = texture(512, 160, (ctx, p) => {
      p.rect(0, 0, 512, 160, '#263f55', '#142839')
      p.label('DIFF', 24, 68, 42)
      p.label('ISOLATED  /  DEMO', 22, 122, 22, '#90d8da')
      p.disc(300, 60, 12, '#6ffadb')
      p.label('OUT', 325, 116, 24)
    })
    panel(amplifier, [0, 0.045, 0.06], [0.173, 0.056], face)
    const channelMap = texture(480, 190, (ctx, p) => {
      p.rect(0, 0, 480, 190, '#263c52')
      p.badge('+', 58, 6, 60, 40, '#bc4741')
      p.badge('−', 362, 6, 60, 40, '#0d1c2d')
      for (let j = 0; j < 9; j++) p.vent(184 + 14 * j, 4, 7, 53)
      p.label('DIFFERENTIAL', 49, 116, 41, '#e4f0f7')
      p.label('INPUT                         OUTPUT', 50, 163, 20, '#7ed3ce')
    })
    panel(amplifier, [0, 0.0825, 0], [0.152, 0.075], channelMap).rotation.x = -Math.PI / 2
    contact(amplifier, [0, 0.001, 0], 0.32, 0.18)
    for (const sign of [-1, 1]) {
      const jacket = sign < 0 ? 0xb9423c : 0x253347
      const from = jack(sensor, [x + 0.227, y + 0.027, z + 0.029 * sign], [1, 0, 0], jacket)
      const to = toWorld(amplifier, jack(amplifier, [0.044 * sign, 0.047, -0.056], [0, 0, -1], jacket))
      const bend = sign < 0 ? 0.005 : 0.087
      route(
        sensor,
        [
          from,
          [from[0] + 0.025, from[1], from[2]],
          [bend, y + 0.016, from[2] - 0.018],
          [bend + 0.007, 0.916, from[2] - 0.02],
          [to[0] + 0.018, 0.844, from[2]],
          [to[0], to[1], to[2] - 0.033],
          to
        ],
        0.005,
        jacket,
        'differential pair'
      )
    }
    const from = toWorld(amplifier, jack(amplifier, [0.059, 0.045, 0.06], [0, 0, 1], teal))
    route(
      sensor,
      [
        from,
        [from[0], from[1], 0.31],
        [0.156, 0.794, 0.354],
        [0.337, 0.79, 0.34],
        [input[0], 0.811, 0.231],
        [input[0], input[1], input[2] + 0.039],
        input
      ],
      0.0065
    )
    tag(1, '差分采集', [0.01, 0.878, 0.139], [12, 60])
    aim(1, [0.007, 0.88, 0.067], 0.58, 0.36, 0.54)
  }

  function eventSetup() {
    const sim = group(root, 'patient simulator', [0.306, tableY, 0.102], 1)
    const width = 0.33,
      height = 0.167
    feet(sim, 0.112, 0.068, 0, 0.018, 0.018)
    block(sim, [0, 0.094, 0], [width, height, 0.195], ink, 0.02)
    block(sim, [0, 0.097, 0.096], [0.321, 0.153, 0.013], white, 0.006)
    const face = texture(800, 362, (ctx, p) => {
      p.cover(800, 362)
      p.rect(31, 26, 738, 48, '#1b4055')
      p.label('PATIENT SIMULATOR', 52, 61, 30)
      p.badge('SIM', 654, 32, 86, 36, '#008982')
      p.round(42, 91, 438, 154, 10, '#0a2032')
      if (lesson === 7) {
        p.label('TEST INPUT    /    A', 58, 133, 24, '#58dfbd')
        p.label(String(alarmLab.input), 63, 219, 76, '#b7ffdd')
        p.label('HOLD', 340, 213, 32, '#58dfbd')
      } else {
        p.label(isDelay ? 'SYNC    T0' : 'ECG    /    EVENT', 58, 133, 24, '#58dfbd')
        ctx.drawImage(EMCLab.createEcgScreenTexture().image, 6, 24, 227, 81, 54, 140, 411, 94)
      }
      for (let i = 0; i < 5; i++) p.socket(93 + i * 80, 300, 27)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          p.round(510 + i * 46, 95 + j * 51, 36, 42, 6, '#455e73')
          p.label(String(j * 3 + i + 1), 521 + i * 46, 123 + j * 51, 22)
        }
      p.badge('RUN', 516, 275, 102, 46, '#047a73')
      p.label('SET', 674, 292, 27, '#395771')
    })
    panel(sim, [0, 0.096, 0.103], [0.317, 0.149], face)
    knob(sim, 0.12, 0.096, 0.102, 0.021, 0.027, teal)
    for (let i = 0; i < 5; i++)
      bar(
        sim,
        [-0.122 + i * 0.0317, 0.047, 0.103],
        [-0.122 + i * 0.0317, 0.047, 0.118],
        0.009,
        [0xcb5a48, 0xf3c036, 0x158f7f, 0x263845, 0xeceef0][i]
      )
    contact(sim, [0, 0.001, 0], 0.49, 0.27)
    const from = jack(sim, [-0.165, 0.088, 0], [-1, 0, 0], teal)
    const to = toWorld(eut, jack(eut, [0.224, -0.104, 0.046], [1, 0, 0], teal))
    route(
      sim,
      [
        from,
        [-0.26, 0.078, 0.01],
        [-0.309, 0.016, 0.098],
        [-0.361, 0.017, 0.094],
        [-0.35, 0.042, -0.062],
        [-0.331, 0.081, -0.123],
        [to[0] - 0.306, to[1] - tableY, to[2] - 0.102]
      ],
      0.0065,
      'signal'
    )
    tag(1, courses[lesson].parts[1][0], [0.306, 0.937, 0.197], [33, 56])
    aim(1, [0.306, 0.88, 0.111], 0.61, 0.26, 0.34)
    if (isDelay) {
      const remote = group(root, 'remote station', [0.411, tableY, -0.24], 3)
      block(remote, [0, 0.019, 0], [0.284, 0.038, 0.201], ink, 0.012)
      bar(remote, [0, 0.038, 0], [0, 0.44, 0], 0.026, alloy)
      monitor(remote, [0, 0.493, 0], { remote: true, desk: false })
      const sync = group(root, 'sync capture', [0.036, tableY, -0.174], 2)
      block(sync, [0, 0.073, 0], [0.204, 0.14, 0.148], steel, 0.011)
      const map = texture(384, 210, (ctx, p) => {
        p.cover(384, 210)
        p.badge('SYNC', 53, 26, 276, 56)
        p.socket(90, 146, 29)
        p.socket(280, 146, 29)
      })
      panel(sync, [0, 0.073, 0.075], [0.196, 0.128], map)
      const a = toWorld(sync, jack(sync, [0.046, 0.048, 0.075], [0, 0, 1], teal))
      const b = toWorld(remote, jack(remote, [-0.22, 0.386, 0.046], [-1, 0, 0], teal))
      const c = toWorld(sync, jack(sync, [-0.052, 0.048, 0.075], [0, 0, 1], teal))
      const d = toWorld(eut, jack(eut, [0.223, -0.104, -0.032], [1, 0, 0], teal))
      const leads = group(root, 'sync lines', [0, 0, 0], 2)
      route(
        leads,
        [
          a,
          [a[0], a[1], -0.008],
          [0.163, 0.856, -0.021],
          [0.15, 1.032, -0.15],
          [b[0] - 0.044, b[1], b[2]],
          b
        ],
        0.005,
        'coax'
      )
      route(
        leads,
        [
          c,
          [c[0], c[1], 0.013],
          [-0.018, 0.849, 0.052],
          [-0.025, 0.861, -0.061],
          [d[0] + 0.02, d[1], d[2]],
          d
        ],
        0.005,
        'signal'
      )
      tag(3, '远端显示', [0.411, 1.392, -0.191], [50, -43])
      tag(2, '同步采集', [0.036, 0.916, -0.175], [3, -72])
      aim(3, [0.411, 1.273, -0.24], 0.86, 0.3, 0.19)
      aim(2, [0.036, 0.87, -0.15], 0.51, 0.27, 0.39)
    } else if (lesson === 2) {
      const tilt = -1.11
      const lift = 0.146 * Math.cos(tilt) - 0.0055 * Math.sin(tilt)
      const clipboard = group(root, 'risk worksheet', [0.031, tableY + lift, -0.213], 2)
      clipboard.rotation.x = tilt
      block(clipboard, [0, 0, 0], [0.2, 0.292, 0.011], ink, 0.005)
      const map = texture(380, 548, (ctx, p) => {
        p.rect(0, 0, 380, 548, '#ffffff')
        p.badge('RISK     /     01', 32, 78, 316, 49)
        for (let i = 0; i < 9; i++)
          p.rect(
            49 + (i % 3) * 98,
            151 + Math.floor(i / 3) * 71,
            86,
            59,
            [
              '#f97066',
              '#f97066',
              '#ffcf59',
              '#f97066',
              '#ffcf59',
              '#62d1c3',
              '#ffcf59',
              '#62d1c3',
              '#bed3df'
            ][i]
          )
        for (let i = 0; i < 6; i++) p.rect(44, 389 + i * 22, 278 - (i % 3) * 30, 4, '#9db1c6')
      })
      panel(clipboard, [0, 0, 0.006], [0.186, 0.276], map)
      const highlight = texture(96, 66, (ctx) => {
        ctx.lineWidth = 6
        ctx.strokeStyle = '#132945'
        ctx.strokeRect(3, 3, 90, 60)
        ctx.lineWidth = 2
        ctx.strokeStyle = 'white'
        ctx.strokeRect(7, 7, 82, 52)
      })
      const choice = panel(clipboard, [0, 0, 0.0066], [0.047, 0.032], highlight, true)
      choice.material.transparent = true
      live.change.push(() => {
        choice.position.set(
          ((92 + state.time * 98 - 190) * 0.186) / 380,
          ((274 - 180 - state.harm * 71) * 0.276) / 548,
          0.0066
        )
      })
      block(clipboard, [0, 0.127, 0.009], [0.078, 0.036, 0.012], alloy, 0.004)
      block(clipboard, [0, 0.11, 0.015], [0.079, 0.007, 0.005], steel, 0.002)
      for (const s of [-1, 1])
        bar(clipboard, [0.027 * s, 0.135, 0.015], [0.027 * s, 0.135, 0.017], 0.0045, ink)
      const brace = group(root, 'folding stand', [0, 0, 0], 2)
      for (const s of [-1, 1]) {
        const hinge = toWorld(clipboard, [0.067 * s, 0.086, -0.005])
        const foot = [hinge[0], tableY + 0.006, -0.314]
        bar(brace, hinge, foot, 0.005, steel)
        block(brace, foot, [0.023, 0.012, 0.027], rubber, 0.003)
      }
      contact(brace, [0.03, tableY + 0.001, -0.205], 0.32, 0.4, 0.27)
      tag(2, '风险资料', toWorld(clipboard, [0, 0.126, 0.018]), [6, -57])
      aim(2, [0.03, 0.856, -0.213], 0.44, 0.04, 1.06)
    } else {
      tag(2, courses[lesson].parts[2][0], [x + 0.18, y + 0.089, screenZ], [44, -46])
      aim(2, [x + 0.085, y + 0.027, screenZ], 0.38, 0.25, 0.13)
    }
  }

  const source = isDrive ? toWorld(eut, eut.userData.speaker) : isLight ? lamp : [x, y + 0.149, z + 0.068]
  tag(0, courses[lesson].parts[0][0], source, isDrive ? [-25, 44] : [-52, -43])
  aim(0, [x, y, z + 0.04], 0.81, 0.32, 0.21)
  if (isLight || isDrive) {
    const osc = scope(root, [0.383, tableY, -0.034])
    const input = toWorld(osc.unit, osc.input)
    tag(2, '示波器', [0.44, 1.065, -0.006], [43, -44])
    aim(2, [0.383, 0.934, 0.018], 0.79, 0.18, 0.2)
    if (isLight) opticalSetup(input)
    else {
      driveSetup(input)
      aim(0, [source[0] - 0.053, source[1] + 0.04, source[2]], 0.393, 0.65, 0.15)
    }
  } else eventSetup()
  frame({
    target: [0, 0.8, far ? 1.82 : 0.17],
    yaw: far ? 1.12 : isLight ? 0.54 : 0.38,
    pitch: far ? 0.31 : isDelay ? 0.27 : 0.315
  })
}
