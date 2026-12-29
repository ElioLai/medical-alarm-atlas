/* One renderer for the whole lesson. Rebuild a rig only when its topology
 * changes. Light, acquisition cursors and readouts update in place. */
function createLabScene() {
  const T = window.THREE
  if (!T || !window.EMCLab) return null
  const host = $('world')
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.domElement.setAttribute('aria-label', '三维实验场景。拖动旋转，滚轮缩放，方向键旋转，Home 复位。')
  renderer.domElement.tabIndex = 0
  host.append(renderer.domElement)
  const scene = new T.Scene()
  const root = new T.Group()
  scene.add(root)
  const perspective = new T.PerspectiveCamera(29, 1, 0.012, 60)
  const observer = new T.PerspectiveCamera(29, 1, 0.012, 60)
  const overhead = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 60)
  const ray = new T.Raycaster()
  const clamp = T.MathUtils.clamp
  const target = new T.Vector3()
  let kit,
    marks,
    live,
    releaseLight,
    rigKey = '',
    lastPoint
  let camera = perspective,
    view,
    pitch,
    yaw,
    zoom,
    focused = null
  let width = 0,
    height = 0,
    showLabels = $('labels').getAttribute('aria-pressed') !== 'false',
    requested = 0
  const pointers = new Map()
  let hand = null

  function pick(part, point) {
    if (point != null) state.point = point
    if (focused !== null && focused !== part) home()
    choosePart(part)
  }

  // Perspective fit uses the near and far ends of the setup separately. A
  // world-space bounding sphere gives too much space to a 4 m sight line.
  function subjectCorners() {
    const result = []
    function visit(object) {
      if (object.userData.overlay || object.userData.environment) return
      if (object.isMesh) {
        const geometry = object.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        const { min, max } = geometry.boundingBox
        for (const x of [min.x, max.x])
          for (const y of [min.y, max.y])
            for (const z of [min.z, max.z]) {
              result.push(new T.Vector3(x, y, z).applyMatrix4(object.matrixWorld))
            }
      } else object.children.forEach(visit)
    }
    visit(root)
    return result
  }
  function fitted(preset, w, h) {
    if (!preset.corners) return preset
    if (!w || !h) return { ...preset, height: 2.6, width: 2.8 }
    const { yaw: a, pitch: b, corners } = preset
    const eye = new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
    const right = new T.Vector3(Math.cos(a), 0, -Math.sin(a))
    const up = eye.clone().cross(right)
    const f = h / (2 * Math.tan(T.MathUtils.degToRad(perspective.fov / 2)))
    // For each axis, find where the outermost projection rays meet. A point
    // at depth z can occupy [centre - left*(D-z), centre + right*(D-z)].
    function limits(axis, lo, hi) {
      let min = Infinity,
        max = -Infinity
      for (const p of corners) {
        const z = p.dot(eye),
          x = p.dot(axis)
        min = Math.min(min, x - (z * lo) / f)
        max = Math.max(max, x + (z * hi) / f)
      }
      const distance = ((max - min) * f) / (lo + hi)
      return { distance, centre: min + (distance * lo) / f }
    }
    const x = limits(right, w * 0.45, w * 0.45)
    const y = limits(up, h * 0.5 - 28, h * 0.5 - Math.min(h * 0.25, 73))
    const distance = Math.max(x.distance, y.distance)
    const centre = right.multiplyScalar(x.centre).addScaledVector(up, y.centre)
    const depth = new T.Vector3(...preset.target).dot(eye)
    centre.addScaledVector(eye, depth)
    return { ...preset, target: centre.toArray(), height: ((distance - depth) * h) / f, width: 0 }
  }
  function frame(v, id = null) {
    camera = v.eye ? observer : perspective
    view = fitted(v, host.clientWidth, host.clientHeight)
    focused = id
    updateFocusLabel()
    target.set(...view.target)
    yaw = v.yaw || 0
    pitch = v.pitch || 0
    zoom = 1
  }

  function rebuild(acoustic) {
    releaseLight?.()
    kit?.detach(root)
    kit = createModelKit(root)
    marks = createLabMarkers(kit, pick)
    marks.setVisible(showLabels)
    live = { change: [], frame: [], camera: [] }
    const instruments = createInstruments(kit, live)
    if (acoustic) buildAcousticLab(kit, live, instruments, marks)
    else buildAlarmBench(kit, live, instruments, marks)
    kit.prepareShadows()
    scene.updateMatrixWorld(true)
    if (lesson !== 6) marks.overview.corners = subjectCorners()
    releaseLight = EMCLab.lightLab(scene, acoustic)
    if (!view) frame(marks.overview)
  }

  function draw(reposition = true) {
    if (!view || host.hidden || $('lab').hidden) return
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    if (w !== width || h !== height) {
      width = w
      height = h
      renderer.setSize(w, h)
      if (view.corners && camera === perspective) {
        const next = fitted(view, w, h)
        target.add(new T.Vector3(...next.target).sub(new T.Vector3(...view.target)))
        view = next
      }
      reposition = true
    }
    if (reposition) {
      const aspect = w / h
      if (camera === observer) {
        camera.position.set(...view.eye)
        camera.aspect = aspect
        const halfFov = T.MathUtils.degToRad(perspective.fov / 2)
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / Math.min(1, aspect)))
      } else if (camera === overhead) {
        const fullHeight = Math.max(view.height, view.width / aspect) / zoom
        camera.position.copy(target).add(new T.Vector3(0, 9, 0))
        camera.up.set(0, 0, -1)
        camera.left = (-fullHeight * aspect) / 2
        camera.right = -camera.left
        camera.top = fullHeight / 2
        camera.bottom = -fullHeight / 2
      } else {
        perspective.aspect = aspect
        const fullHeight = Math.max(view.height, view.width / aspect) / zoom
        const distance = fullHeight / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
        camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
        camera.position.multiplyScalar(distance).add(target)
      }
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      for (const f of live.camera) f(camera, target, focused)
      marks.showGuides(focused)
    }
    renderer.render(scene, camera)
    if (reposition) marks.project(camera, w, h, focused)
  }

  function schedule() {
    if (!requested)
      requested = requestAnimationFrame(() => {
        requested = 0
        draw()
      })
  }
  function light(force = false) {
    if (!live || host.hidden || $('lab').hidden) return
    let dirty = force
    for (const f of live.frame) if (f()) dirty = true
    if (dirty) draw(force)
  }
  function sync() {
    const acoustic = lesson === 6 || (lesson === 1 && state.route === 1)
    const layout = [lesson, state.dist, state.route, isEn, edition]
    if (lesson === 6) layout.push(state.kind, state.hc)
    const key = [...layout, !!state.array].join('/')
    const layoutChanged = rigKey.split('/').slice(0, -1).join('/') !== layout.join('/')
    if (key !== rigKey) {
      rebuild(acoustic)
      rigKey = key
      if (lesson === 0 && camera === observer && activePart === 3) frame(marks.views.get(3), 3)
      else if (layoutChanged || focused !== null) frame(marks.overview)
    }
    if (focused !== null && focused !== activePart) frame(marks.overview)
    for (const f of live.change) f()
    if (lesson === 6 && focused === 1 && state.point !== lastPoint) frame(marks.views.get(1), 1)
    lastPoint = state.point
    light(true)
  }
  function home() {
    if (marks) frame(marks.overview)
    draw()
  }
  function scale(factor) {
    if (camera === observer) return
    zoom = clamp(zoom * factor, 0.51, focused === null ? 4 : 2.2)
    schedule()
  }
  function orbit(x, y) {
    if (camera === observer) return
    if (camera === overhead) {
      camera = perspective
      pitch = 1.51
      yaw = 0
    }
    yaw -= x
    pitch = clamp(pitch + y, 0.025, 1.54)
    schedule()
  }
  function pickAt(e) {
    const rect = host.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height
      },
      camera
    )
    for (const hit of ray.intersectObject(root, true)) {
      let part = null,
        point = null,
        ignore = false
      for (let o = hit.object; o; o = o.parent) {
        part ??= o.userData.part
        point ??= o.userData.point
        if (!o.visible || (o.userData.overlay && point == null)) ignore = true
      }
      if (ignore) continue
      if (point != null) pick(1, point)
      else if (part != null) pick(part)
      else continue
      break
    }
  }
  function pan(dx, dy) {
    if (camera === observer) return
    const step = Math.max(view.height, (view.width * height) / width) / zoom / height
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), -dx * step)
    target.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * step)
    schedule()
  }
  const fingers = () => {
    const [a, b] = [...pointers.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  host.addEventListener(
    'wheel',
    (e) => {
      if (camera === observer) return
      e.preventDefault()
      scale(Math.exp(-clamp(e.deltaY, -125, 125) * 0.0015))
    },
    { passive: false }
  )
  host.oncontextmenu = (e) => e.preventDefault()
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    hand = { moved: pointers.size > 1, pan: e.button !== 0 || e.shiftKey, total: 0 }
  }
  host.onpointermove = (e) => {
    const last = pointers.get(e.pointerId)
    if (!last || !hand) return
    const gap = fingers()
    const dx = e.clientX - last.x,
      dy = e.clientY - last.y
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (gap > 1) {
      scale(fingers() / gap)
      return
    }
    hand.total += Math.hypot(dx, dy)
    if (hand.total > 4) hand.moved = true
    if (hand.pan) pan(dx, dy)
    else orbit(dx * 0.008, dy * 0.008)
  }
  function release(e) {
    if (!pointers.delete(e.pointerId)) return
    if (!pointers.size) {
      if (e.type === 'pointerup' && hand && !hand.moved && !hand.pan) pickAt(e)
      hand = null
    }
  }
  host.onpointerup = host.onpointercancel = host.onlostpointercapture = release
  host.onkeydown = (e) => {
    const action = {
      ArrowLeft: () => orbit(-0.12, 0),
      ArrowRight: () => orbit(0.12, 0),
      ArrowUp: () => orbit(0, 0.12),
      ArrowDown: () => orbit(0, -0.12),
      Home: home,
      '+': () => scale(1.2),
      '-': () => scale(1 / 1.2)
    }[e.key]
    if (action) {
      e.preventDefault()
      action()
    }
  }
  new ResizeObserver(schedule).observe(host)
  renderer.domElement.addEventListener('webglcontextrestored', schedule)
  return {
    sync,
    light,
    home,
    scale,
    isFocused: () => focused !== null,
    observing: () => camera === observer,
    labels() {
      showLabels = !showLabels
      marks.setVisible(showLabels)
      draw()
      return showLabels
    },
    top() {
      frame(marks.overview)
      camera = overhead
      if (lesson === 6) {
        const r = layoutNow().radius
        view = { ...view, height: 3.45*r, width: 3.35*r }
      }
      else if (lesson === 0 && state.dist) view = { ...view, height: 5.83, width: 2.3, target: [0, 1, 1.9] }
      else if (lesson === 0) view = { ...view, height: 2.38, width: 2.2, target: [0, 0.78, 0.43] }
      else if (lesson === 1 && state.route)
        view = { ...view, height: 2.7, width: 2.35, target: [0.42, 1, 0.53] }
      else view = { ...view, height: 1.37, width: 2.07, target: [0, 0.78, 0] }
      target.set(...view.target)
      draw()
    },
    focus() {
      const preset = marks.views.get(activePart)
      if (!preset || focused === activePart) return home()
      frame(preset, activePart)
      draw()
    }
  }
}
