/* Scene and worksheet use the same selected edition and datum. */
function buildAcousticLab(kit, live, instruments, marks) {
  const {
    T,
    root,
    group,
    block,
    bar,
    ball,
    route,
    solid,
    jack,
    panel,
    texture,
    paint,
    contact,
    vec,
    ink,
    teal,
    black,
    alloy,
    steel,
    rubber
  } = kit
  const { tripod, monitor, scope } = instruments
  const { tag, measure, aim, frame, arc, point } = marks
  const capture = lesson === 1
  const portable = !capture && state.kind === 1
  const array = !capture && state.array
  const layout = capture ? null : layoutNow()
  const y = layout?.originHeight ?? 1.5
  acousticRoom(kit, live, layout?.large)
  function mountedMonitor() {
    const pole = group(root, 'height-adjustable support', [0, 0, 0])
    const top = y - (capture ? 0.185 : layout.box.h / 2)
    // The reference origin stays at the EUT centre as the mount height changes.
    block(pole, [0, top - 0.021, 0], [0.521, 0.042, 0.299], ink, 0.008)
    block(pole, [0, top - 0.006, 0], [0.531, 0.012, 0.308], alloy, 0.005)
    bar(pole, [0, 0.048, 0], [0, top - 0.042, 0], 0.043, alloy)
    bar(pole, [0, 0.058, 0], [0, top * 0.61, 0], 0.052, steel)
    for (const h of [0.088, top * 0.61, top - 0.087]) {
      bar(pole, [0, h - 0.022, 0], [0, h + 0.026, 0], 0.071, ink)
      bar(pole, [0, h + 0.013, 0], [0, h + 0.022, 0], 0.072, teal)
    }
    block(pole, [0, 0.038, 0], [0.6, 0.072, 0.464], ink, 0.018)
    block(pole, [0, 0.071, 0], [0.563, 0.015, 0.429], steel, 0.007)
    for (const x of [-0.245, 0.245])
      for (const z of [-0.18, 0.18]) {
        bar(pole, [x, 0.078, z], [x, 0.086, z], 0.018, alloy, 0.018, 6)
      }
    contact(pole, [0, 0.002, 0], 1.06, 0.83, 0.48)
    return capture ? monitor(root, [0, y, 0]) : centredMonitor()
  }
  function centredMonitor() {
    // The bare unit includes knobs and feet. Exclude its stand and shadows.
    const centre = group(root, 'portable reference', [0, y, 0], 0)
    const device = monitor(centre, [0, 0, 0])
    const box = new T.Box3()
    device.updateWorldMatrix(true, true)
    device.traverse((item) => {
      if (item.isMesh && !item.userData.overlay) box.expandByObject(item, true)
    })
    const shift = box.getCenter(new T.Vector3()).sub(vec(0, y, 0))
    for (const child of device.children) child.position.sub(shift)
    return device
  }
  const cart = !portable && !capture
  const eut = cart ? buildUltrasoundCart(kit) : layout?.b ? centredMonitor() : mountedMonitor()
  if (cart) {
    tag(0, '台车式超声仪', [0, 1.7, -0.16], [-60, -43])
    marks.views.set(0, { target: [0, 0.88, 0], height: 2.14, width: 1.25, yaw: -0.55, pitch: 0.215 })
  } else if (portable) {
    tag(0, '便携监护仪', [0, y + 0.177, 0.05], [-52, -43])
    aim(0, [0, y, 0.02], 0.82, 0.35, 0.23)
  }

  // Reuse the porous surface of the EMC absorber, at the scale of a windscreen.
  const windscreen = EMCLab.absorberMaterial()
  windscreen.flatShading = false
  // Preserve the original pore texture while levelling its wall-height
  // colour gradient. Otherwise the tiled sphere shows an equatorial seam.
  const grain = windscreen.map.image
  const g = grain.getContext('2d')
  const pixels = g.getImageData(0, 0, grain.width, grain.height)
  for (let row = 0; row < grain.height; row++) {
    const start = row * grain.width * 4
    const end = start + grain.width * 4
    let average = 0
    for (let i = start; i < end; i += 4) average += pixels.data[i + 1] / grain.width
    for (let i = start; i < end; i += 4) {
      const pore = 170 + 3.4 * (pixels.data[i + 1] - average)
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = pore
    }
  }
  g.putImageData(pixels, 0, 0)
  windscreen.color.set(0x403f45)
  windscreen.map.wrapS = windscreen.map.wrapT = T.RepeatWrapping
  windscreen.map.repeat.set(3, 1)
  windscreen.bumpMap = windscreen.map
  windscreen.bumpScale = 0.0008

  function soundMeter(pos, parent = root, reach = 0) {
    const meter = group(parent, 'class 1 sound level meter', pos, 1)
    const unit = group(meter, 'offset grip', [-0.015, 0, 0])
    const low = pos[1] < 0.62
    const height = pos[1] - (low ? 0.062 : 0.459)
    const mountZ = pos[2] + (low ? 0.39 : reach)
    tripod(parent, [pos[0], 0, mountZ], height, Math.min(0.269, height * 0.55), 1)
    if (reach) {
      // Position 10 is nearly overhead. Keep the stand and its feet outside
      // the equipment footprint and reach inward with a counterweighted boom.
      const boom = group(parent, 'overhead microphone boom', [0, height, 0], 1)
      bar(boom, [0, 0, 0], [0, 0, reach + 0.21], 0.015, steel)
      bar(boom, [0, 0, reach + 0.14], [0, 0, reach + 0.29], 0.041, rubber)
      bar(boom, [-0.043, 0, reach], [0.043, 0, reach], 0.038, ink)
      bar(boom, [0, 0, reach * 0.48], [0, 0, reach * 0.54], 0.02, teal)
      bar(boom, [0, -0.23, reach], [0, 0, reach * 0.5], 0.009, alloy)
    }
    if (low) {
      // A short horizontal cradle keeps the casing clear of the floor.
      unit.rotation.x = -Math.PI / 2
      block(meter, [0, -0.046, 0.39], [0.118, 0.032, 0.093], rubber, 0.008)
    }
    bar(unit, [0, -0.46, 0], [0, -0.403, 0], 0.022, steel)
    block(unit, [0, -0.411, 0], [0.13, 0.034, 0.104], rubber, 0.009)
    const profile = new T.Shape()
    profile.moveTo(-0.066, -0.389)
    profile.lineTo(-0.067, -0.286)
    profile.quadraticCurveTo(-0.068, -0.263, -0.052, -0.22)
    profile.lineTo(-0.002, -0.131)
    profile.quadraticCurveTo(0.005, -0.109, 0.019, -0.109)
    profile.quadraticCurveTo(0.034, -0.109, 0.039, -0.13)
    profile.quadraticCurveTo(0.064, -0.226, 0.063, -0.34)
    profile.lineTo(0.063, -0.389)
    profile.closePath()
    const grip = new T.ExtrudeGeometry(profile, {
      depth: 0.054,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.008,
      bevelThickness: 0.009
    })
    solid(unit, grip, paint(0x263243, 0.12, 0.36), [0, 0, -0.027], 'meter case')
    bar(unit, [0.015, -0.128, 0], [0.015, -0.088, 0], 0.022, alloy, 0.013)
    bar(unit, [0.015, -0.09, 0], [0.015, -0.026, 0], 0.01, steel)
    bar(unit, [0.015, -0.071, 0], [0.015, -0.062, 0], 0.012, teal)
    const cover = ball(meter, [0, 0, 0], 0.057, windscreen)
    cover.name = 'microphone centre'
    const controls = texture(480, 720, (ctx, p) => {
      p.rect(0, 0, 480, 720, '#2d394a', '#172533')
      for (let i = 0; i < 6; i++) {
        const x = 88 + (i % 3) * 151,
          cy = 65 + Math.floor(i / 3) * 101
        p.round(x - 57, cy - 35, 117, 76, 32, '#0b141d', '#506071')
        p.round(x - 53, cy - 33, 109, 65, 28, '#39485b', '#15222e')
        p.label(
          ['A/C', '↗', 'HLD', 'SET', '▽', 'REC'][i],
          x - 31,
          cy + 8,
          26,
          i === 5 ? '#ff976f' : '#ebedf1'
        )
      }
      p.round(18, 245, 444, 365, 21, '#5f6b72', '#0d151b')
      p.badge('SLM    /    01', 51, 640, 378, 60, '#107676')
    })
    panel(unit, [0, -0.304, 0.0366], [0.112, 0.168], controls)
    block(unit, [0, -0.32, 0.039], [0.104, 0.085, 0.006], black, 0.002)
    const lcd = texture(420, 322)
    panel(unit, [0, -0.32, 0.0425], [0.095, 0.074], lcd, true)
    const ctx = lcd.image.getContext('2d')
    live.change.push(() => {
      const p = EMCLab.panelTools(ctx)
      p.rect(0, 0, 420, 322, '#e8f2d7', '#a8c6ac')
      p.label(capture ? 'AC OUT   /   DEMO' : 'A    SIM      P' + state.point, 18, 55, 37, '#152f35')
      p.label(capture ? 'WAVE' : state.a.toFixed(1), 19, 191, 116, '#102728')
      p.label(capture ? 'ACQUISITION' : 'dB(A)', 22, 263, 39, '#24393a')
      for (let i = 0; i < 24; i++)
        p.rect(18 + 16 * i, 284, 11, 19, capture || i < state.a / 4 ? '#243633' : '#7f9983')
      lcd.needsUpdate = true
    })
    bar(unit, [0.02, -0.166, 0.028], [0.02, -0.166, 0.038], 0.015, black)
    bar(unit, [0.02, -0.166, 0.038], [0.02, -0.166, 0.039], 0.009, teal)
    const output = jack(unit, [0.065, -0.362, 0], [1, 0, 0], teal, capture)
    return unit.localToWorld(vec(...output)).toArray()
  }

  function captureCart(out) {
    const cart = group(root, 'acquisition stand', [1.013, 0, 1.065], 2)
    block(cart, [0, 0.904, 0], [0.645, 0.046, 0.482], alloy, 0.009)
    block(cart, [0, 0.31, 0], [0.585, 0.031, 0.419], ink, 0.006)
    for (const x of [-0.273, 0.273])
      for (const z of [-0.19, 0.19]) {
        bar(cart, [x, 0.07, z], [x, 0.887, z], 0.019, steel)
        bar(cart, [x - 0.019, 0.043, z], [x + 0.019, 0.043, z], 0.042, black)
        contact(cart, [x, 0.002, z], 0.16, 0.16)
      }
    const instrument = scope(cart, [0, 0.927, -0.032])
    const input = instrument.unit.localToWorld(vec(...instrument.input)).toArray()
    const { x, y, z } = vec(...out)
    const cable = group(root, 'microphone output', [0, 0, 0], 1)
    route(
      cable,
      [
        out,
        [x + 0.041, y - 0.008, z + 0.01],
        [0.393, 1.001, 1.205],
        [0.439, 0.839, 1.338],
        [0.515, 0.721, 1.401],
        [0.61, 0.675, 1.418],
        [0.718, 0.708, 1.417],
        [0.828, 0.822, 1.407],
        [input[0] - 0.037, 0.949, 1.384],
        [input[0], input[1], input[2] + 0.046],
        input
      ],
      0.0065
    )
    tag(2, '示波器', [1.104, 1.197, 1.064], [43, -47])
    aim(2, [1.013, 1.08, 1.094], 0.855, 0.23, 0.22)
  }

  if (capture) {
    const source = eut.localToWorld(vec(...eut.userData.speaker)).toArray()
    tag(0, '换能器', source, [48, -38])
    const pos = [source[0], source[1], source[2] + 1]
    const output = soundMeter(pos)
    captureCart(output)
    measure(source, pos, tr('1 m 示意', '1 m example'), [28, 7])
    tag(1, '测量话筒', pos, [-49, -29])
    aim(0, [source[0] - 0.07, source[1] + 0.042, source[2]], 0.449, 0.46, 0.14)
    aim(1, [pos[0], pos[1] - 0.183, pos[2]], 0.67, 0.15, 0.14)
    frame({ target: [0.327, 1.04, 0.43], yaw: 0.68, pitch: 0.29 })
    return
  }

  const { radius: r, hemisphere, points: positions } = layout
  const bearing = (angle, elevation = 0) => [
    r * Math.cos(angle) * Math.cos(elevation),
    y + r * Math.sin(elevation),
    -r * Math.sin(angle) * Math.cos(elevation)
  ]
  const support = group(root, 'measurement structure', [0, 0, 0], 2)
  // Isolate the EUT only for the equipment close-up. Return the assembly
  // unchanged in the measurement view, including the selected microphone.
  live.camera.push((camera, target, focused) => {
    support.visible = focused !== 0
  })
  const collars = new Map()
  const rigs = new Map()
  const guides = new Map()
  const dots = new Map()
  arc((t) => bearing(2 * Math.PI * t))
  if (hemisphere) {
    for (let i = 0; i < 4; i++) arc((t) => bearing((Math.PI * i) / 4, t * Math.PI))
  }
  if (layout.surfaceRule) {
    const w = layout.box.w / 2,
      d = layout.box.d / 2
    const outline = [
      [-w, y, -d],
      [w, y, -d],
      [w, y, d],
      [-w, y, d],
      [-w, y, -d]
    ]
    for (let j = 1; j < outline.length; j++) marks.dashed(outline[j - 1], outline[j], 0x996300)
  }
  marks.dashed([0, 0, 0], [0, y + 0.22, 0], 0x095f83)
  const heights = new Map()
  const stubs = new Map()
  const ground = new Map()
  live.camera.push((camera) => {
    const p = positions.find((p) => p.id === state.point)
    if (hemisphere && p) {
      const caption = camera.isOrthographicCamera ? 'ρ ' + metres(p.horizontal) : 'O–P ' + metres(r)
      guides.get(p.id)?.setCaption(caption)
    }
    for (const [id, guide] of heights) {
      const visible = !camera.isOrthographicCamera && id === state.point
      guide.visible = visible
      ground.get(id).visible = visible
    }
  })

  // The optional frame is one possible fixture, not a mandated set of stands.
  function arrayFrame() {
    const radius = r + 0.174
    const rail = (angle, t) => [
      radius * Math.cos(angle) * Math.cos(t),
      y + radius * Math.sin(t),
      -radius * Math.sin(angle) * Math.cos(t)
    ]
    const hoop = Array.from({ length: 97 }, (_, i) => rail((i * Math.PI) / 48, 0))
    route(support, hoop, 0.01, steel, 'mounting hoop')
    if (hemisphere) {
      // Each non-equatorial receiver has its own rib.
      // The half ribs terminate in sockets on a single crown.
      const crown = y + radius
      bar(support, [0, crown - 0.023, 0], [0, crown + 0.015, 0], 0.074, ink, 0.074, 32)
      bar(support, [0, crown + 0.015, 0], [0, crown + 0.023, 0], 0.055, alloy, 0.055, 32)
      bar(support, [0, crown + 0.023, 0], [0, crown + 0.029, 0], 0.011, steel, 0.011, 6)
      const angles = new Set(positions.map((p) => p.angle))
      for (const angle of angles) {
        const arcPts = Array.from({ length: 29 }, (_, j) => rail(angle, ((Math.PI / 2 - 0.052) * j) / 28))
        route(support, arcPts, 0.008, alloy, 'microphone arc')
        ball(support, arcPts[0], 0.021, ink)
        bar(support, rail(angle, Math.PI / 2 - 0.092), arcPts[28], 0.013, ink)
      }
    }
    for (let i = 0; i < 4; i++) {
      const theta = Math.PI / 4 + (i * Math.PI) / 2
      const [x, , z] = rail(theta, 0)
      bar(support, [x, 0.037, z], [x, y, z], 0.012, alloy)
      bar(support, [x, y - 0.093, z], [x, y, z], 0.017, ink)
      block(support, [x, 0.026, z], [0.166, 0.046, 0.126], ink, 0.009)
      contact(support, [x, 0.002, z], 0.31, 0.27)
    }
    for (const { id, pos, angle, elevation } of positions) {
      const receiver = group(support, 'array microphone ' + id, [0, 0, 0], 1)
      const offset = vec(...pos)
        .sub(vec(0, y, 0))
        .normalize()
      const at = (r) =>
        offset
          .clone()
          .multiplyScalar(r)
          .add(vec(0, y, 0))
          .toArray()
      const joint = at(radius)
      bar(receiver, pos, joint, 0.012, steel)
      collars.set(id, bar(receiver, at(r + 0.06), at(r + 0.114), 0.016, teal))
      bar(receiver, at(r + 0.135), at(r + 0.2), 0.021, ink)
      bar(receiver, at(r + 0.2), at(r + 0.221), 0.012, steel, 0.008)
      ball(receiver, pos, 0.049, windscreen).name = 'microphone centre'
      receiver.userData.point = id
      // Strain relief and a short service loop into the tubular support.
      const along = (t) => (elevation > 0 ? rail(angle, elevation - t) : rail(angle + t, 0))
      const end = along(0.135)
      const normal = vec(...end)
        .sub(vec(0, y, 0))
        .normalize()
      const port = (d) =>
        vec(...end)
          .addScaledVector(normal, d)
          .toArray()
      bar(receiver, along(0.119), along(0.151), 0.017, ink)
      bar(receiver, port(0.012), port(0.031), 0.009, steel, 0.007)
      const mid = vec(...along(0.068))
        .addScaledVector(normal, 0.13)
        .toArray()
      route(
        receiver,
        [at(r + 0.218), at(r + 0.265), mid, port(0.087), port(0.05), port(0.03)],
        0.004,
        'signal'
      )
    }
  }

  if (array) arrayFrame()
  for (const { id, pos, from, distance, height, angle } of positions) {
    const dot = point(id, pos, !array)
    const ruler = layout.surfaceRule ? 'S–P ' + metres(distance, 4) : 'O–P ' + metres(r)
    guides.set(id, measure(from, pos, ruler, [0, 28], 'radius'))
    if (layout.surfaceRule) stubs.set(id, marks.dashed(layout.origin, from, 0x9a5700))
    const runout = layout.b && id === 10 ? (layout.large ? 0.71 : 0.34) : 0.19
    const a = pos[0] + runout * Math.cos(angle),
      b = pos[2] - runout * Math.sin(angle)
    const atHeight = [a, height, b]
    ground.set(id, marks.dashed(atHeight, pos, 0x905300))
    heights.set(id, measure([a, 0, b], atHeight, 'H ' + metres(height), [26, 0], 'height'))
    if (!array) {
      dots.set(id, dot)
      const h = pos[1]
      if (!rigs.has(h)) {
        const rig = group(support, 'mobile stand', [0, 0, 0], 1)
        const reach = layout.b && id === 10 ? (layout.large ? 1.13 : 0.68) : 0
        soundMeter([0, h, 0], rig, reach)
        rigs.set(h, rig)
      }
    }
  }
  live.change.push(() => {
    const selected = positions.find((p) => p.id === state.point)
    const [sx, sy, sz] = selected.pos
    const outside = Math.atan2(sx, sz)
    for (const [h, rig] of rigs) {
      rig.visible = h === sy
      if (rig.visible) {
        rig.position.set(sx, 0, sz)
        rig.rotation.y = outside
      }
    }
    for (const [id, dot] of dots) dot.visible = id !== selected.id
    for (const [id, guide] of guides) guide.visible = id === selected.id
    for (const [id, stub] of stubs) stub.visible = id === selected.id
    for (const [id, collar] of collars) collar.material = paint(id === selected.id ? 0xf8af26 : teal)
    // Read the sound meter from outside the circle, even at the far point.
    aim(
      1,
      [sx, sy - (array ? 0 : sy < 0.62 ? 0.025 : 0.194), sz],
      array ? 0.472 : 0.659,
      array ? outside - 0.96 : outside + 0.168,
      array ? 0.32 : sy < 0.62 ? 0.8 : 0.14
    )
  })
  const high = hemisphere ? y + r : 1.8
  const mid = high / 2
  aim(2, [0, hemisphere ? y + 0.3 * r : y, 0], 2.48 * r, 0.55, 0.82)
  frame({
    target: [0, mid, 0],
    yaw: portable ? 0.56 : -0.46,
    pitch: portable ? 0.44 : 0.35,
    height: Math.max(2.8, high * 1.37, r * 2.4),
    width: 3.4 * r
  })
}
