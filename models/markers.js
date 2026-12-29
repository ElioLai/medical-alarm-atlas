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
      if (pointId)
        element.setAttribute(
          'aria-label',
          tr('选择 ' + pointId + ' 号测点', 'Select microphone position ' + pointId)
        )
      element.onclick = () => onPick(part, pointId)
    }
    host.append(element)
    const entry = { element, anchor: vec(...pos), offset, part, pointId, type, connector, dot }
    entries.push(entry)
    return entry
  }
  function measure(a, b, text, offset, style) {
    const start = vec(...a),
      end = vec(...b),
      mid = start.clone().lerp(end, 0.5)
    const up = Math.abs(start.y - end.y) > 0.7 || style === 'height' ? [1, 0, 0] : [0, 1, 0]
    const guide = group(layer, 'dimension ' + text, [0, 0, 0])
    line([a, b], 0x08718d, 0, 0, guide)
    for (const p of [start, end]) {
      const d = vec(...up).multiplyScalar(0.039)
      line([p.clone().sub(d).toArray(), p.clone().add(d).toArray()], 0x08718d, 0, 0, guide)
    }
    const mark = makeLabel(text, mid.toArray(), offset, null, 'dimension')
    mark.guide = guide
    guide.setCaption = (caption) => {
      if (mark.element.textContent !== caption) {
        mark.element.textContent = caption
        mark.width = mark.height = 0
      }
    }
    if (style) {
      // A projected centreline remains visible through the case. End caps
      // coincide with the physical reference and the diaphragm, not the label.
      const group = document.createElementNS(ns, 'g')
      group.setAttribute('class', 'ruler ' + style)
      group.innerHTML = '<path class="halo"/><path/><circle r="5"/><circle r="4"/>'
      if (style === 'radius') {
        const drawOrigin = (point, letter) => {
          const badge = document.createElementNS(ns, 'g')
          badge.setAttribute('class', 'datumBadge')
          badge.innerHTML = '<circle r="9"/><text y="3.6">' + letter + '</text>'
          group.append(badge)
          return { point, badge }
        }
        const datum = text.startsWith('S') ? 'S' : 'O'
        mark.origins = [drawOrigin(start, datum)]
        if (datum === 'S') {
          const axis = vec(0, start.y, 0)
          mark.origins.push(drawOrigin(axis, 'O'))
          mark.extension = document.createElementNS(ns, 'path')
          mark.extension.setAttribute('class', 'extension')
          group.insertBefore(mark.extension, group.querySelector('.datumBadge'))
        }
      }
      leaders.prepend(group)
      mark.ruler = { group, start, end }
      mark.element.classList.add(style)
    }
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
    makeLabel(modelTerm(text), pos, offset, part, 'component')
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
      top = Math.max(41, $('sceneTools').offsetHeight + 10, $('method').offsetHeight + 10),
      bottom = Math.max(38, $('modelTools').offsetHeight + 9)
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
      if (mark.ruler) {
        const { group, start, end } = mark.ruler
        group.style.display = hidden ? 'none' : ''
        if (!hidden) {
          const xy = (v) => {
            const q = v.clone().project(camera)
            return [((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2]
          }
          const a = xy(start),
            b = xy(end)
          for (const part of group.querySelectorAll('path:not(.extension)'))
            part.setAttribute('d', 'M' + a + 'L' + b)
          for (const { point, badge } of mark.origins || []) {
            const [x, y] = xy(point)
            badge.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
          }
          if (mark.extension) {
            const o = xy(mark.origins[1].point)
            mark.extension.setAttribute('d', 'M' + o + 'L' + a)
            const crowded = Math.hypot(o[0] - a[0], o[1] - a[1]) < 21
            mark.origins[1].badge.style.display = crowded ? 'none' : ''
          }
          ;[a, b].forEach(([x, y], i) => {
            const circle = group.children[i + 2]
            circle.setAttribute('cx', x)
            circle.setAttribute('cy', y)
          })
        }
      }
      if (hidden) return
      if (type !== 'dimension') {
        if (element.classList.contains('active') !== selected) mark.width = mark.height = 0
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
    for (const e of projected)
      if (e.ruler) {
        for (const { point } of e.origins || [{ point: e.ruler.start }]) {
          const p = point.clone().project(camera)
          const x = ((1 + p.x) * w) / 2,
            y = ((1 - p.y) * h) / 2
          rects.push({ left: x - 10, top: y - 10, right: x + 10, bottom: y + 10 })
        }
      }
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
          shifts.push(
            [dx, dy + side * r * (sh + 4)],
            [side * (r * 23 + sw / 2), dy],
            [side * (r * 20 + sw / 2), 0],
            [side * r * 28, -dy]
          )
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
      // Near the apex, projected B.1 points cluster on narrow portrait screens.
      // If the short leader candidates collide, search the remaining openings.
      if (score > 99) {
        const options = [
          ...new Set([pad, w - pad - sw, ...rects.flatMap((q) => [q.left - 5 - sw, q.right + 5])])
        ]
        const rows = [
          ...new Set([top, h - bottom - sh, ...rects.flatMap((q) => [q.top - 5 - sh, q.bottom + 5])])
        ]
        for (const left of options) {
          if (left < pad || left + sw > w - pad) continue
          for (const t of rows) {
            if (t < top || t + sh > h - bottom) continue
            const cost = Math.hypot(left + sw / 2 - x - dx, t + sh / 2 - y - dy)
            if (cost >= score) continue
            if (
              rects.some(
                (q) => left < q.right + 3 && left + sw > q.left - 3 && t < q.bottom + 3 && t + sh > q.top - 3
              )
            )
              continue
            score = cost
            best = { left, top: t, right: left + sw, bottom: t + sh }
          }
        }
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
