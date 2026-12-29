// Labels stay in screen space. Anchors, handles and rulers stay in lab space.
function createLabMarkers(kit, onPick) {
  const { T, root, vec, group, place } = kit
  const host = $('pins')
  const layer = group(root, 'training geometry', [0, 0, 0])
  layer.userData.overlay = true
  const entries = []
  const views = new Map()
  let overview,
    enabled = true
  const ns = 'http://www.w3.org/2000/svg'
  const leaders = document.createElementNS(ns, 'svg')
  host.replaceChildren(leaders)
  let previousWidth = 0

  function line(coords, color, dash = 0, gap = 0, parent = layer) {
    const geometry = new T.BufferGeometry().setFromPoints(coords.map((point) => vec(...point)))
    const material = dash
      ? new T.LineDashedMaterial({ color, dashSize: dash, gapSize: gap, toneMapped: false })
      : new T.LineBasicMaterial({ color, toneMapped: false })
    const object = place(parent, new T.Line(geometry, material))
    if (dash) object.computeLineDistances()
    return object
  }
  function dashed(a, b, color = 0x157797, dash = 0.029, gap = 0.017) {
    return line([a, b], color, dash, gap)
  }
  function arc(path) {
    const points = Array.from({ length: 129 }, (_, i) => path(i / 128))
    const edge = line(points, 0x1876ac, 0.04, 0.025)
    edge.material.transparent = true
    edge.material.opacity = 0.81
  }
  function makeLabel(text, pos, offset, part, type, pointId) {
    const element = document.createElement(type === 'dimension' ? 'span' : 'button')
    element.className = 'pin ' + type
    element.textContent = text
    const connector = document.createElementNS(ns, 'path')
    const dot = document.createElementNS(ns, 'circle')
    dot.setAttribute('r', '2.65')
    leaders.append(connector, dot)
    if (type !== 'dimension') {
      element.type = 'button'
      if (pointId) element.setAttribute('aria-label', '选择 ' + pointId + ' 号测点')
      element.onclick = () => onPick(part, pointId)
    }
    host.append(element)
    const entry = { element, anchor: vec(...pos), offset, part, pointId, type, connector, dot }
    entries.push(entry)
    return entry
  }
  function measure(a, b, text, offset) {
    const start = vec(...a),
      end = vec(...b),
      mid = start.clone().lerp(end, 0.5)
    const up = Math.abs(start.y - end.y) > 0.7 ? [1, 0, 0] : [0, 1, 0]
    const guide = group(layer, 'dimension ' + text, [0, 0, 0])
    line([a, b], 0x08718d, 0, 0, guide)
    for (const p of [start, end]) {
      const d = vec(...up).multiplyScalar(0.039)
      line([p.clone().sub(d).toArray(), p.clone().add(d).toArray()], 0x08718d, 0, 0, guide)
    }
    makeLabel(text, mid.toArray(), offset, null, 'dimension').guide = guide
    return guide
  }
  function point(id, pos, showDot) {
    const offset = id === 7 ? [0, 31] : [0, -28]
    makeLabel(String(id), pos, offset, 1, 'number', id)
    if (!showDot) return
    const dot = kit.ball(layer, pos, 0.023, 0x0c7dcc)
    dot.userData.point = id
    dot.castShadow = false
    return dot
  }
  function tag(part, text, pos, offset) {
    makeLabel(text, pos, offset, part, 'component')
  }
  function aim(id, pos, height, yaw, pitch) {
    views.set(id, { target: pos, height, width: height * 1.24, yaw, pitch })
  }
  function frame(v) {
    overview = v
  }
  function setVisible(value) {
    enabled = value
    host.hidden = !enabled
    layer.visible = enabled
  }

  function project(camera, w, h, focused) {
    if (!enabled) return
    const small = w < 460 || h < 300
    const pad = 7,
      top = 41,
      bottom = 32
    const clamp = T.MathUtils.clamp
    const rects = []
    const projected = []
    entries.forEach((mark) => {
      const { anchor, element, pointId, connector, dot, part, type } = mark
      const p = anchor.clone().project(camera)
      const x = (p.x + 1) * w * 0.5,
        y = (1 - p.y) * h * 0.5
      const selected = pointId ? state.point === pointId : part === activePart
      const hidden =
        (mark.guide && !mark.guide.visible) ||
        (focused != null && !(focused === 2 && lesson === 6)) ||
        Math.abs(p.z) > 1 ||
        x < 0 ||
        x > w ||
        y < 0 ||
        y > h
      element.hidden = hidden
      connector.style.display = dot.style.display = hidden ? 'none' : ''
      if (hidden) return
      if (type !== 'dimension') {
        element.classList.toggle('active', selected)
        element.setAttribute('aria-pressed', String(selected))
      }
      connector.setAttribute('class', selected ? 'selected' : '')
      dot.setAttribute('class', selected ? 'selected' : '')
      mark.x = x
      mark.y = y
      projected.push(mark)
    })
    // Reserve exact screen positions of small physical pickups before laying out text.
    for (const e of projected)
      if (e.type !== 'dimension') rects.push({ left: e.x - 8, top: e.y - 8, right: e.x + 8, bottom: e.y + 8 })
    if (previousWidth !== w) {
      for (const mark of entries) {
        mark.width = mark.height = 0
      }
      previousWidth = w
    }
    for (const e of projected) {
      const { element, x, y, offset, connector, dot, type } = e
      const sw = (e.width ||= element.offsetWidth)
      const sh = (e.height ||= element.offsetHeight)
      const factor = small ? 0.71 : 1
      const dx = offset[0] * factor,
        dy = offset[1] * factor
      let score = Infinity,
        best
      const shifts = [
        [dx, dy],
        [dx, -dy],
        [-dx, dy],
        [0, dy - 34],
        [-dx, -dy]
      ]
      for (let r = 1; r <= 4; r++) {
        for (const side of [-1, 1])
          shifts.push([dx, dy + side * r * (sh + 4)], [side * (r * 23 + sw / 2), dy])
      }
      for (const [sx, sy] of shifts) {
        const left = clamp(x + sx - sw / 2, pad, w - pad - sw)
        const t = clamp(y + sy - sh / 2, top, h - bottom - sh)
        const right = left + sw,
          b = t + sh
        const overlap = rects.reduce((penalty, q) => {
          const width = Math.min(q.right + 4, right) - Math.max(q.left - 4, left)
          const height = Math.min(q.bottom + 4, b) - Math.max(q.top - 4, t)
          return penalty + Math.max(0, width) * Math.max(0, height)
        }, 0)
        const cost = overlap * 100 + Math.hypot(left + sw / 2 - x - dx, t + sh / 2 - y - dy)
        if (cost < score) {
          best = { left, top: t, right, bottom: b }
          score = cost
        }
        if (score < 0.1) break
      }
      rects.push(best)
      const tx = clamp(x, best.left + 6, best.right - 6)
      const ty = clamp(y, best.top + 5, best.bottom - 5)
      element.style.transform = 'translate(' + Math.round(best.left) + 'px,' + Math.round(best.top) + 'px)'
      dot.setAttribute('cx', x)
      dot.setAttribute('cy', y)
      if (type === 'dimension') dot.style.display = 'none'
      connector.setAttribute('d', 'M' + x + ' ' + y + ' L' + tx + ' ' + ty)
    }
  }
  function showGuides(focused) {
    layer.visible = enabled && (focused == null || (lesson === 6 && focused === 2))
  }
  return {
    tag,
    aim,
    point,
    frame,
    measure,
    arc,
    dashed,
    project,
    setVisible,
    showGuides,
    views,
    get overview() {
      return overview
    }
  }
}
