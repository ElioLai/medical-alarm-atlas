/* Cart-mounted ultrasound system for the horizontal sound-level measurement.
 * Axes are in metres, +Z faces the operator. All screen content is synthetic. */
function buildUltrasoundCart(kit) {
  const {
    T,
    root,
    vec,
    group,
    block,
    bar,
    ball,
    route,
    solid,
    paint,
    panel,
    texture,
    contact,
    ink,
    steel,
    alloy,
    teal,
    rubber
  } = kit
  const cart = group(root, 'ultrasound-cart', [0, 0, 0], 0)
  const body = group(cart, 'scanner assembly', [0, 0, 0])
  const ivory = paint(0xeff2f4, 0.09, 0.38)
  const light = paint(0xc3d0dd, 0.1, 0.46)
  const blue = paint(0x657c9d, 0.23, 0.32)
  const navy = paint(0x31465f, 0.21, 0.42)
  const glass = paint(0x101c2b, 0.14, 0.23)
  const lead = paint(0xdfebf0, 0.08, 0.5)

  // A swivel post, fork, tyre, wheel hubs and a brake tab on each front caster.
  function caster(x, z) {
    const pivot = group(body, 'swivel caster', [x, 0, z])
    pivot.rotation.y = (x > 0 ? 1 : -1) * (z > 0 ? 0.53 : -0.28)
    bar(pivot, [0, 0.085, 0], [0, 0.151, 0], 0.017, alloy)
    bar(pivot, [0, 0.111, 0], [0, 0.134, 0], 0.033, navy)
    block(pivot, [0, 0.105, -0.01], [0.063, 0.018, 0.054], steel, 0.006)
    const axle = -0.019
    bar(pivot, [-0.02, 0.049, axle], [0.02, 0.049, axle], 0.049, rubber, 0.049, 36).name = 'caster tyre'
    for (const side of [-1, 1]) {
      const at = (distance) => [side * distance, 0.049, axle]
      bar(pivot, at(0.019), at(0.023), 0.037, light, 0.037, 32)
      bar(pivot, at(0.023), at(0.025), 0.027, ivory, 0.027, 32)
      const arm = block(pivot, [side * 0.027, 0.077, -0.013], [0.008, 0.067, 0.025], alloy, 0.004)
      arm.rotation.x = 0.22
      bar(pivot, at(0.026), at(0.034), 0.012, steel)
      bar(pivot, at(0.033), at(0.036), 0.006, ink, 0.006, 6)
    }
    if (z > 0) {
      block(pivot, [0, 0.083, 0.029], [0.047, 0.012, 0.051], navy, 0.004).rotation.x = 0.31
      block(pivot, [0, 0.082, 0.046], [0.035, 0.008, 0.017], teal, 0.003).rotation.x = 0.31
    }
    contact(pivot, [0, 0.001, axle], 0.16, 0.177, 0.58)
  }

  // Extruded from above so the console can flare out over the cabinet.
  function mould(parent, shape, y, h, finish, bevel, name) {
    const mesh = solid(
      parent,
      new T.ExtrudeGeometry(shape, {
        depth: h - 2 * bevel,
        bevelSegments: 4,
        bevelThickness: bevel,
        bevelSize: bevel,
        curveSegments: 12
      }),
      finish,
      [0, y + bevel, 0],
      name
    )
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }

  function cabinet() {
    for (const x of [-0.251, 0.251]) for (const z of [-0.31, 0.29]) caster(x, z)
    contact(body, [0, 0.001, 0], 1.06, 1.23, 0.31)
    const foot = new T.Shape()
    foot.moveTo(-0.31, 0.3)
    foot.quadraticCurveTo(-0.31, 0.367, -0.25, 0.367)
    foot.lineTo(0.25, 0.367)
    foot.quadraticCurveTo(0.31, 0.367, 0.31, 0.3)
    foot.lineTo(0.31, -0.274)
    foot.bezierCurveTo(0.31, -0.39, 0.24, -0.399, 0, -0.399)
    foot.bezierCurveTo(-0.24, -0.399, -0.31, -0.39, -0.31, -0.274)
    foot.closePath()
    mould(body, foot, 0.122, 0.082, blue, 0.014, 'wraparound bumper')
    block(body, [0, 0.147, -0.009], [0.585, 0.063, 0.681], navy, 0.027)
    block(body, [0, 0.18, 0.318], [0.34, 0.054, 0.074], navy, 0.018)
    block(body, [0, 0.208, 0.324], [0.289, 0.008, 0.054], steel, 0.004)
    for (let k = -3; k <= 3; k++) block(body, [k * 0.035, 0.212, 0.324], [0.018, 0.003, 0.039], rubber, 0.001)
    block(body, [0, 0.453, -0.044], [0.605, 0.534, 0.603], ivory, 0.047, 'main cabinet')
    block(body, [0, 0.711, -0.045], [0.603, 0.024, 0.598], light, 0.011)
    block(body, [0, 0.724, -0.045], [0.605, 0.022, 0.602], ivory, 0.011)
    block(body, [0, 0.202, -0.061], [0.6, 0.032, 0.557], light, 0.015)

    // Recessed front bay with two probe couplings and a system column.
    block(body, [-0.175, 0.451, 0.252], [0.151, 0.425, 0.037], light, 0.017)
    block(body, [-0.175, 0.451, 0.271], [0.126, 0.403, 0.02], navy, 0.009)
    block(body, [-0.175, 0.451, 0.282], [0.112, 0.386, 0.008], glass, 0.004)
    const strip = texture(176, 600, (ctx, p) => {
      p.rect(0, 0, 176, 600, '#192537', '#0c1520')
      p.badge('ATLAS', 15, 25, 146, 42, '#233e5a')
      p.label('US   /   01', 26, 105, 24, '#b9dbe9')
      for (let j = 0; j < 20; j++) p.vent(20, 166 + j * 12, 136, 5)
      p.disc(48, 518, 10, '#33d5b7')
      p.label('ON', 78, 527, 26)
      p.rect(21, 572, 129, 3, '#409b9b')
    })
    panel(body, [-0.175, 0.451, 0.287], [0.101, 0.359], strip)
    block(body, [0.092, 0.451, 0.254], [0.319, 0.42, 0.032], light, 0.016)
    block(body, [0.092, 0.453, 0.27], [0.273, 0.35, 0.012], steel, 0.006)
    block(body, [0.092, 0.454, 0.277], [0.252, 0.334, 0.01], navy, 0.005)
    const sockets = []
    for (let i = 0; i < 2; i++) {
      const y = 0.527 - i * 0.139
      block(body, [0.081, y, 0.289], [0.185, 0.099, 0.029], light, 0.011)
      block(body, [0.081, y, 0.305], [0.167, 0.085, 0.012], ink, 0.006)
      block(body, [0.075, y, 0.334], [0.133, 0.072, 0.057], ivory, 0.012)
      block(body, [0.075, y, 0.363], [0.089, 0.043, 0.007], light, 0.003)
      block(body, [0.074, y, 0.368], [0.058, 0.011, 0.006], steel, 0.003)
      bar(body, [0.129, y, 0.332], [0.18, y, 0.332], 0.017, light, 0.009)
      bar(body, [0.17, y, 0.332], [0.186, y, 0.332], 0.01, blue, 0.008)
      sockets.push([0.186, y, 0.332])
    }
    // Service covers and exhaust louvers on both sides and the back.
    const vents = texture(560, 432, (ctx, p) => {
      p.round(0, 0, 560, 432, 26, '#d7e1e9', '#f2f6f9', '#e0e6ec')
      for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) p.vent(52 + j * 239, 129 + i * 11, 212, 5)
      for (const x of [30, 530]) for (const y of [29, 402]) p.screw(x, y, 7)
      p.badge('US', 50, 36, 68, 42, '#637e96')
      p.label('ATLAS  /  IMAGING', 140, 68, 26, '#5a728c')
      p.rect(54, 381, 454, 5, '#acbfcd')
    })
    for (const side of [-1, 1]) {
      const cover = panel(body, [side * 0.303, 0.428, -0.088], [0.404, 0.307], vents)
      cover.rotation.y = (side * Math.PI) / 2
      block(body, [side * 0.302, 0.617, -0.094], [0.006, 0.009, 0.353], light, 0.002)
    }
    panel(body, [0, 0.501, -0.3465], [0.405, 0.307], vents).rotation.y = Math.PI
    block(body, [0, 0.285, -0.349], [0.364, 0.075, 0.013], steel, 0.006)
    for (let i = 0; i < 4; i++)
      bar(body, [-0.128 + i * 0.084, 0.289, -0.353], [-0.128 + i * 0.084, 0.289, -0.362], 0.019, ink)
    return sockets
  }

  function upperHousing() {
    // Broad curved shoulder at the back and a raked face for the second display.
    const side = new T.Shape()
    side.moveTo(-0.11, 0.735)
    side.lineTo(0.303, 0.735)
    side.quadraticCurveTo(0.325, 0.735, 0.325, 0.77)
    side.lineTo(0.325, 1.07)
    side.quadraticCurveTo(0.317, 1.295, 0.24, 1.299)
    side.lineTo(0.122, 1.299)
    side.quadraticCurveTo(0.087, 1.299, 0.073, 1.27)
    side.lineTo(-0.042, 1.056)
    side.lineTo(-0.11, 0.96)
    side.closePath()
    const enclosure = new T.ExtrudeGeometry(side, {
      depth: 0.435,
      bevelSize: 0.019,
      bevelThickness: 0.019,
      bevelSegments: 5,
      curveSegments: 16
    })
    solid(body, enclosure, ivory, [-0.2175, 0, 0], 'upper housing').rotation.y = Math.PI / 2
    block(body, [0, 0.816, 0.062], [0.437, 0.163, 0.269], light, 0.026)
    block(body, [0, 0.827, 0.192], [0.398, 0.131, 0.042], blue, 0.017)
    block(body, [0, 0.825, 0.218], [0.35, 0.087, 0.024], navy, 0.011)
    block(body, [0, 0.81, 0.231], [0.298, 0.024, 0.006], glass, 0.003)
    block(body, [0, 0.785, 0.265], [0.331, 0.009, 0.104], alloy, 0.004)
    block(body, [0, 0.787, 0.318], [0.32, 0.015, 0.013], light, 0.004)
    for (const x of [-0.19, 0.19]) block(body, [x, 0.862, 0.135], [0.063, 0.216, 0.162], ivory, 0.024)
    for (let i = 0; i < 2; i++) {
      const sidePanel = group(body, 'upper vents', [(i ? 1 : -1) * 0.237, 1.013, -0.213])
      sidePanel.rotation.y = i ? Math.PI / 2 : -Math.PI / 2
      const grille = texture(220, 180, (_, p) => {
        p.rect(0, 0, 220, 180, '#ebf0f5')
        p.label('ATLAS', 23, 46, 35, '#007e82')
        for (let k = 0; k < 10; k++) p.vent(24 + 17 * k, 73, 7, 84)
      })
      panel(sidePanel, [0, 0, 0], [0.144, 0.123], grille)
    }
    const sub = group(body, 'auxiliary display', [0, 1.177, 0.002])
    sub.rotation.x = -0.49
    block(sub, [0, 0, -0.006], [0.325, 0.223, 0.029], light, 0.013)
    block(sub, [0, 0, 0.008], [0.308, 0.204, 0.018], ink, 0.008)
    panel(sub, [0, 0, 0.0175], [0.281, 0.181], ultrasoundDisplay(kit, false), true)
    for (const y of [-0.053, 0.053]) {
      bar(sub, [0.191, y, -0.011], [0.191, y, 0.004], 0.022, steel, 0.021, 24)
      bar(sub, [0.191, y, 0.004], [0.191, y, 0.017], 0.018, ivory, 0.016, 24)
      block(sub, [0.191, y + 0.011, 0.017], [0.002, 0.008, 0.001], teal)
    }
    // Short pivot column and monitor hinge. The screen and its rear shell
    // rotate together if the teaching model's viewing angle is adjusted.
    bar(body, [0, 1.307, -0.166], [0, 1.366, -0.166], 0.063, navy, 0.053, 28)
    bar(body, [0, 1.358, -0.166], [0, 1.371, -0.166], 0.057, alloy)
    block(body, [0, 1.423, -0.166], [0.084, 0.135, 0.068], steel, 0.018)
    bar(body, [-0.079, 1.459, -0.166], [0.079, 1.459, -0.166], 0.039, ink)
    route(
      body,
      [
        [-0.082, 1.307, -0.152],
        [-0.119, 1.345, -0.184],
        [-0.112, 1.449, -0.195],
        [-0.085, 1.47, -0.15]
      ],
      0.006,
      'signal'
    )
    const head = group(body, 'ultrasound display', [0, 1.541, -0.112])
    head.rotation.x = -0.093
    block(head, [0, 0, -0.021], [0.49, 0.338, 0.054], navy, 0.022)
    block(head, [0, 0, 0.004], [0.503, 0.349, 0.031], glass, 0.014)
    block(head, [0, 0.006, 0.02], [0.472, 0.31, 0.006], ink, 0.003)
    panel(head, [0, 0.006, 0.0235], [0.462, 0.3], ultrasoundDisplay(kit, true), true)
    block(head, [0, -0.023, -0.057], [0.277, 0.181, 0.044], blue, 0.021)
    block(head, [0, -0.146, -0.05], [0.207, 0.031, 0.017], light, 0.006)
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * 0.015
      block(head, [x, 0.115, -0.049], [0.006, 0.046, 0.002], ink, 0.001)
    }
    block(head, [0, -0.161, 0.02], [0.061, 0.004, 0.002], steel)
    block(head, [0.215, -0.161, 0.02], [0.011, 0.004, 0.002], 0x51e3b9)
  }

  function consoleDeck() {
    const deck = group(body, 'ultrasound control deck', [0, 1.017, 0.224])
    deck.rotation.x = 0.154
    const edge = new T.Shape()
    edge.moveTo(-0.261, 0.204)
    edge.lineTo(0.261, 0.204)
    edge.quadraticCurveTo(0.326, 0.202, 0.326, 0.128)
    edge.lineTo(0.326, -0.057)
    edge.bezierCurveTo(0.326, -0.186, 0.225, -0.209, 0, -0.209)
    edge.bezierCurveTo(-0.225, -0.209, -0.326, -0.186, -0.326, -0.057)
    edge.lineTo(-0.326, 0.128)
    edge.quadraticCurveTo(-0.326, 0.202, -0.261, 0.204)
    mould(deck, edge, -0.06, 0.064, blue, 0.009, 'console surround')
    block(deck, [0, -0.075, -0.014], [0.449, 0.049, 0.321], navy, 0.023)
    block(deck, [0, 0.005, -0.005], [0.462, 0.012, 0.351], ivory, 0.006)
    const keybed = texture(760, 600, (ctx, p) => {
      p.rect(0, 0, 760, 600, '#a7b8cb', '#c4d3de')
      p.round(18, 17, 724, 211, 18, '#506781', '#7d96b3')
      for (const [i, title] of ['GAIN', 'DEPTH', 'FOCUS', 'MODE', 'ZOOM', 'POWER'].entries()) {
        p.label(title, 37 + i * 119, 57, 19)
        p.disc(79 + i * 119, 129, 44, '#364862')
        p.disc(79 + i * 119, 129, 42, '#d1d9df')
      }
      p.round(18, 250, 395, 180, 12, '#536578')
      p.round(23, 456, 713, 111, 12, '#95adbc')
      p.label('B', 442, 310, 24, '#22374d')
      p.label('M', 442, 369, 24, '#22374d')
      p.label('FREEZE', 560, 441, 18, '#22374d')
    })
    panel(deck, [0, 0.0115, -0.005], [0.454, 0.34], keybed).rotation.x = -Math.PI / 2
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.071,
        z = -0.101
      bar(deck, [x, 0.012, z], [x, 0.018, z], 0.023, navy, 0.023, 20)
      bar(deck, [x, 0.018, z], [x, 0.039, z], 0.019, alloy, 0.018, 20)
      bar(deck, [x, 0.039, z], [x, 0.043, z], 0.018, i === 0 ? teal : ivory, 0.018, 20)
      block(deck, [x, 0.043, z - 0.011], [0.0025, 0.001, 0.012], ink)
    }
    // Three moulded rows and a row of shortcuts share the same panel.
    const amber = paint(0xf2d27b, 0.08, 0.33)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 7; col++) {
        block(
          deck,
          [-0.196 + col * 0.032, 0.016, -0.011 + row * 0.032],
          [0.026, 0.01, 0.024],
          col === 0 ? teal : col === 6 ? amber : ivory,
          0.004
        )
      }
    }
    for (let j = 0; j < 10; j++)
      block(
        deck,
        [(j - 4.5) * 0.04, 0.017, 0.117],
        [0.033, 0.012, 0.031],
        [0, 4, 9].includes(j) ? amber : ivory,
        0.004
      )
    bar(deck, [0.129, 0.012, 0.019], [0.129, 0.018, 0.019], 0.055, blue, 0.055, 32)
    bar(deck, [0.129, 0.018, 0.019], [0.129, 0.023, 0.019], 0.042, ink, 0.041, 32)
    ball(deck, [0.129, 0.025, 0.019], 0.034, paint(0x1d6179, 0.32, 0.23)).name = 'trackball'
    for (const x of [0.062, 0.195])
      for (const z of [0, 0.046]) block(deck, [x, 0.019, z], [0.028, 0.016, 0.034], z ? amber : navy, 0.005)
    // Front grab bar curves back to a mount at each corner.
    route(
      deck,
      [
        [-0.265, -0.024, 0.133],
        [-0.27, -0.018, 0.211],
        [-0.224, -0.016, 0.244],
        [0, -0.016, 0.253],
        [0.224, -0.016, 0.244],
        [0.27, -0.018, 0.211],
        [0.265, -0.024, 0.133]
      ],
      0.014,
      navy,
      'front handle'
    )
    for (const s of [-1, 1]) {
      bar(deck, [s * 0.265, -0.024, 0.121], [s * 0.265, -0.024, 0.167], 0.023, blue)
      bar(deck, [s * 0.265, -0.024, 0.163], [s * 0.265, -0.024, 0.176], 0.019, alloy)
    }
    return deck
  }

  function dockProbe(deck, side, socket) {
    const x = side * 0.286
    for (const z of [-0.102, 0.035]) {
      bar(deck, [x, -0.06, z], [x, 0.007, z], 0.038, light, 0.044, 32)
      bar(deck, [x, 0.007, z], [x, 0.009, z], 0.035, navy, 0.035, 32)
      bar(deck, [x, 0.009, z], [x, 0.01, z], 0.029, ink, 0.029, 32)
    }
    const probe = group(deck, 'ultrasound probe', [x, 0, -0.102])
    probe.rotation.z = -side * 0.19
    probe.rotation.x = -0.135
    bar(probe, [0, -0.006, 0], [0, 0.092, 0], 0.018, ivory, 0.024, 24)
    bar(probe, [0, 0.078, 0], [0, 0.086, 0], 0.024, teal, 0.024, 24)
    if (side < 0) {
      block(probe, [0, 0.106, 0], [0.083, 0.042, 0.04], ivory, 0.014)
      block(probe, [0, 0.126, 0], [0.079, 0.009, 0.036], steel, 0.004)
    } else {
      bar(probe, [0, 0.09, 0], [0, 0.119, 0], 0.024, ivory, 0.035, 24)
      const tip = ball(probe, [0, 0.119, 0], 0.035, light)
      tip.scale.y = 0.44
      bar(probe, [0, 0.118, 0], [0, 0.123, 0], 0.035, steel, 0.035, 24)
    }
    bar(deck, [x, -0.05, -0.102], [x, -0.104, -0.102], 0.017, ivory, 0.009)
    const end = deck.localToWorld(vec(x, -0.104, -0.102)).toArray()
    const h = socket[1]
    const loop =
      side === 1
        ? [
            [0.239, h - 0.004, 0.334],
            [0.274, 0.476, 0.348],
            [0.329, 0.441, 0.29],
            [0.375, 0.522, 0.227],
            [0.369, 0.73, 0.128],
            [0.32, 0.85, 0.105]
          ]
        : [
            [0.227, h - 0.028, 0.355],
            [0.181, 0.285, 0.414],
            [-0.041, 0.262, 0.426],
            [-0.243, 0.357, 0.382],
            [-0.342, 0.526, 0.29],
            [-0.371, 0.763, 0.143],
            [-0.313, 0.846, 0.108]
          ]
    route(body, [socket, ...loop, end], 0.008, lead, 'probe cable')
  }
  const sockets = cabinet()
  upperHousing()
  const deck = consoleDeck()
  dockProbe(deck, 1, sockets[0])
  dockProbe(deck, -1, sockets[1])

  // Put the vertical axis through the centre of the complete footprint.
  // The 1.5 m microphone plane is independent of the display mounting height.
  const bounds = new T.Box3()
  body.updateMatrixWorld(true)
  body.traverse((item) => {
    if (item.isMesh && !item.userData.overlay) bounds.expandByObject(item, true)
  })
  const centre = bounds.getCenter(new T.Vector3())
  body.position.set(-centre.x, 0, -centre.z)
  return cart
}

// Synthetic sector scan of a calibration phantom. No patient or slide imagery.
function ultrasoundDisplay(kit, colour) {
  return kit.texture(720, 468, (ctx, p) => {
    p.rect(0, 0, 720, 468, '#07131e', '#0a1726')
    p.rect(0, 0, 720, 49, '#173047')
    p.label('ATLAS    /    US', 19, 33, 24, '#deedf8')
    p.label('DEMO', 580, 32, 22, '#67ddda')
    let seed = 5809
    const random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const field = ctx.getImageData(0, 50, 548, 340)
    for (let j = 0; j < field.height; j++)
      for (let i = 0; i < field.width; i++) {
        const x = i - 274,
          y = j + 12
        const r = Math.hypot(x, y)
        if (r < 22 || r > 333 || Math.abs(Math.atan2(x, y)) > 0.934) continue
        const ripple = 8 * Math.sin(x / 34) + 2 * Math.sin((x + y) / 13)
        const layer = y + ripple + x * 0.32
        const inclusion = Math.hypot((x - 44) * 0.79, layer - 198)
        const depth = r + ripple - x * 0.06
        let echo = 0.16 + 0.055 * Math.cos(depth * 0.13) + 0.05 * Math.sin(layer * 0.19)
        echo += 0.85 * Math.exp(-Math.abs(layer - 146) * 0.17)
        echo += 0.71 * Math.exp(-Math.abs(inclusion - 39) * 0.22)
        echo += 0.53 * Math.exp(-Math.abs(depth - 257 + x * 0.16) * 0.11)
        echo += 0.44 * Math.exp(-Math.abs(depth - 91) * 0.23)
        echo += 0.39 * Math.exp(-Math.abs(layer - 232 + 0.003 * x * x) * 0.19)
        if (inclusion < 35) echo *= 0.23
        const scatter = 0.26 + 2.8 * random() * random()
        const value = scatter * Math.max(6, 266 * echo) * Math.min(1, (333 - r) / 53)
        const n = 4 * (j * field.width + i)
        field.data[n] = value * (colour ? 1.48 : 1)
        field.data[n + 1] = value * (colour ? 0.78 : 1.03)
        field.data[n + 2] = value * (colour ? 0.43 : 1.05)
        field.data[n + 3] = 255
      }
    ctx.putImageData(field, 0, 50)
    for (let i = 0; i <= 16; i++) {
      p.rect(32, 63 + i * 19, i % 4 ? 6 : 14, 2, '#a5c4d9')
      if (i % 4 === 0) p.label(String(i), 4, 68 + i * 19, 16, '#adc1d0')
    }
    for (const [i, tint] of ['#ee9b48', '#53cde1', '#ac9aec'].entries()) {
      const x = 617,
        y = 72 + 111 * i
      p.round(544, y - 10, 152, 102, 7, '#182c41')
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.arc(x, y, 78, 0.68, Math.PI - 0.68)
      ctx.closePath()
      ctx.fillStyle = tint + '52'
      ctx.fill()
      ctx.strokeStyle = tint
      ctx.lineWidth = 3
      for (let k = 0; k < 8; k++) {
        ctx.beginPath()
        ctx.arc(x, y, 17 + random() * 58, 0.73 + random() * 0.25, 2.4 - random() * 0.24)
        ctx.stroke()
      }
    }
    p.rect(0, 400, 720, 68, '#1b385d')
    for (const [i, label] of ['B-MODE', 'GAIN', 'DEPTH', 'FOCUS'].entries()) {
      p.badge(label, 17 + i * 175, 414, 153, 40, i ? '#274d78' : '#16787d')
    }
  })
}
