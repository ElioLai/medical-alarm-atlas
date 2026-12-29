/* Cutaway acoustic room. The course photo shows alternating pairs of
 * sound-absorbing wedges, not the pyramidal RF absorbers in the EMC room. */
function acousticRoom(kit, live, wide = false) {
  const { T, group, block, bar, texture, panel, ink, alloy, steel, paint, assets } = kit
  const root = group(kit.root, 'room shell', [0, 0, 0])
  root.userData.environment = true
  const columns = wide ? 15 : 9
  const rows = wide ? 9 : 6
  const cell = 0.44
  const size = columns * cell
  const height = rows * cell
  const floor = assets.ground([size, 0.078, size], cell * 2)
  floor.position.y = -0.039
  floor.name = 'EMC Atlas · metal panels'
  root.add(floor)

  const grate = texture(1024, 1024, (ctx, p) => {
    p.rect(0, 0, 1024, 1024, '#abbcc8')
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        if (i > 1 && i < 4 && j > 1 && j < 4) continue
        ctx.save()
        ctx.translate((1024 * (i + 0.5)) / 6, (1024 * (j + 0.5)) / 6)
        if ((i + j) % 2) ctx.rotate(Math.PI / 2)
        p.rect(-85, -85, 170, 170, '#adb9c4', '#dee7ef', '#8e9da9')
        p.rect(-79, -79, 158, 158, '#7b91a4')
        for (let y = -78; y < 79; y += 7) p.rect(-78, y, 156, 4.4, '#edf5fa', '#c7d4df', '#889eae')
        for (let x = -54; x <= 54; x += 54) p.rect(x, -79, 2, 158, '#a8bbc7')
        for (let x of [-81, 81]) for (let y of [-81, 81]) p.screw(x, y, 2.4)
        ctx.restore()
      }
    p.rect(341, 341, 342, 342, '#acbdc9', '#e8eef1', '#b7c5d1')
    for (let i = 0; i < 20; i++) {
      const a = (2 * Math.PI * i) / 20
      p.screw(512 + 150 * Math.cos(a), 512 + 150 * Math.sin(a), 2.1)
    }
    for (let r of [140, 146]) {
      ctx.strokeStyle = '#8399aa'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(512, 512, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    p.badge('ACOUSTICS   01', 428, 627, 168, 24)
  })
  const inset = panel(root, [0, 0.0003, 0], [size - 0.05, size - 0.05], grate)
  inset.rotation.x = -Math.PI / 2
  inset.receiveShadow = true
  inset.material.roughness = 0.7
  for (let i = 0; i < 2; i++) {
    const trim = group(root, 'threshold', [0, 0, 0])
    trim.rotation.y = (i * Math.PI) / 2
    block(trim, [0, -0.018, size / 2], [size, 0.048, 0.043], steel)
    block(trim, [0, -0.03, size / 2 + 0.023], [size, 0.031, 0.01], ink)
  }

  // Local +Z faces into the room. Each wedge has a broad foot and a narrow ridge.
  const wedge = new T.BufferGeometry()
  const vertices = [],
    texcoords = []
  function face(a, b, c, d) {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d)
    texcoords.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
  }
  const a = cell * 0.236,
    b = cell * 0.479
  const l = [-a, -b, 0],
    r = [a, -b, 0],
    u = [a, b, 0],
    v = [-a, b, 0]
  const l2 = [-0.009, -b, 0.219],
    r2 = [0.009, -b, 0.219],
    u2 = [0.009, b, 0.219],
    v2 = [-0.009, b, 0.219]
  face(l, l2, v2, v)
  face(r, u, u2, r2)
  face(l2, r2, u2, v2)
  face(l, r, r2, l2)
  face(v, v2, u2, u)
  wedge.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  wedge.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2))
  wedge.computeVertexNormals()
  const foam = EMCLab.absorberMaterial()
  // Slate finish and open-cell grain, with less saturation than the RF chamber.
  const surface = foam.map.image.getContext('2d')
  surface.globalCompositeOperation = 'source-atop'
  const tint = surface.createLinearGradient(0, 0, 0, 128)
  tint.addColorStop(0, 'rgba(88,105,120,.88)')
  tint.addColorStop(1, 'rgba(165,181,192,.87)')
  surface.fillStyle = tint
  surface.fillRect(0, 0, 96, 128)
  const walls = []
  for (let side = 0; side < 2; side++) {
    const wall = group(root, side ? 'west acoustic wall' : 'rear acoustic wall', [0, 0, 0])
    wall.rotation.y = (side * Math.PI) / 2
    walls.push(wall)
    block(wall, [0, height / 2, -size / 2], [size, 0.001 + height, 0.072], 0x3e536c)
    const batch = new T.InstancedMesh(wedge, foam, columns * rows * 2)
    const dummy = new T.Object3D()
    let n = 0
    for (let col = 0; col < columns; col++)
      for (let row = 0; row < rows; row++) {
        if (!side && (col === 1 || col === 2) && row < 5) continue
        const horizontal = (col + row + side) % 2
        for (const sign of [-1, 1]) {
          const x = cell * (col - (columns - 1) / 2 + (horizontal ? 0 : sign * 0.244))
          const y = cell * (row + 0.5 + (horizontal ? sign * 0.244 : 0))
          dummy.position.set(x, y, -size / 2 + 0.036)
          dummy.rotation.z = horizontal ? Math.PI / 2 : 0
          dummy.updateMatrix()
          batch.setMatrixAt(n, dummy.matrix)
          batch.setColorAt(n, new T.Color().setScalar(0.86 + 0.09 * Math.sin(n * 35)))
          n++
        }
      }
    batch.count = n
    batch.name = 'paired acoustic wedges'
    batch.receiveShadow = true
    wall.add(batch)
    for (const h of [0.033, height - 0.025]) {
      block(wall, [0, h, -size / 2 + 0.13], [size, 0.048, 0.29], steel, 0.007)
      block(wall, [0, h, -size / 2 + 0.277], [size, 0.02, 0.012], ink)
    }
    for (const sign of [-1, 1])
      block(
        wall,
        [sign * (size / 2 - 0.017), height / 2, -size / 2 + 0.12],
        [0.041, height, 0.27],
        alloy,
        0.006
      )
    const strip = block(
      wall,
      [0, height - 0.064, -size / 2 + 0.278],
      [size - 0.093, 0.036, 0.024],
      new T.MeshBasicMaterial({ color: 0xeaffff, toneMapped: false })
    )
    strip.castShadow = false
    if (!side) {
      const door = group(wall, 'acoustic door', [2 * cell - size / 2, 0, -size / 2 + 0.136])
      block(door, [0, 1.09, 0], [cell * 2, 2.18, 0.142], ink, 0.011)
      block(door, [0, 1.09, 0.073], [0.797, 2.08, 0.044], paint(0xa7b7c3, 0.27, 0.54), 0.008)
      block(door, [0, 1.1, 0.096], [0.714, 1.965, 0.025], 0xd1dce2, 0.01)
      block(door, [0, 1.445, 0.114], [0.437, 0.585, 0.027], steel, 0.01)
      const glass = texture(192, 252, (ctx, p) => {
        p.rect(0, 0, 192, 252, '#6d9cba', '#374f61', '#1c354b')
        p.round(12, 12, 168, 228, 8, '#426881', '#20394a')
        p.rect(17, 21, 158, 3, '#bacad8')
        p.rect(99, 26, 16, 190, '#ffffff0c')
      })
      panel(door, [0, 1.445, 0.129], [0.413, 0.56], glass)
      for (const h of [0.55, 1.72]) block(door, [-0.346, h, 0.14], [0.089, 0.133, 0.036], steel, 0.01)
      bar(door, [0.256, 0.85, 0.163], [0.256, 1.113, 0.163], 0.016, ink)
      for (const h of [0.857, 1.105]) bar(door, [0.256, h, 0.106], [0.256, h, 0.163], 0.018, alloy)
      const sign = texture(384, 96, (_, p) => p.badge('LAB  01', 0, 0, 384, 96))
      panel(door, [0, 1.879, 0.112], [0.456, 0.114], sign)
    }
  }
  // The single entrance stays in the rear wall. The two other sides use
  // the same geometry and materials as the uninterrupted west wall.
  for (let i = 2; i < 4; i++) {
    const wall = walls[1].clone()
    wall.name = i === 2 ? 'front acoustic wall' : 'east acoustic wall'
    wall.rotation.y = (i * Math.PI) / 2
    walls.push(wall)
    root.add(wall)
  }
  live.camera.push((camera, target) => {
    // Always reveal the walls behind the subject, including reverse views.
    const v = camera.position.clone().sub(target).normalize()
    const sideView = v.y < 0.99
    walls[0].visible = v.z >= 0 && sideView
    walls[1].visible = v.x >= 0 && sideView
    walls[2].visible = v.z < 0 && sideView
    walls[3].visible = v.x < 0 && sideView
  })
}
