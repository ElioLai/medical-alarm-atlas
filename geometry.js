/* All dimensions are in metres. The drawing, rig, readout and worksheet share
   this calculation. Lab coordinates are X right, Y away from the viewer, Z up.
   The renderer uses [X, Z, -Y]. The models face -Y in plan view. */
const SplGeometry = (() => {
  const cart = { w: 0.774, d: 0.868, h: 1.71526 }
  const monitor = { w: 0.445, d: 0.18675, h: 0.376 }
  const volumes = [cart, monitor]
  // ISO 3744:2010 B.1. Rounded ratios are input data, not exact unit vectors.
  const bDirections = [
    [0.16, -0.96, 0.22],
    [0.78, -0.6, 0.2],
    [0.78, 0.55, 0.31],
    [0.16, 0.9, 0.41],
    [-0.83, 0.32, 0.45],
    [-0.83, -0.4, 0.38],
    [-0.26, -0.65, 0.71],
    [0.74, -0.07, 0.67],
    [-0.26, 0.5, 0.83],
    [0.1, -0.1, 0.99]
  ]
  const ids = (std, kind) =>
    std === 'iec22' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : kind ? [2, 4, 6, 8, 10, 12] : [1, 3, 5, 7]
  const largerRadii = [1.5, 2, 2.5, 3, 3.5, 4]
  function layout(std, kind, hc = 1.5) {
    const b = std === 'iec22'
    const portable = Boolean(kind)
    const hemisphere = b || portable
    const surfaceRule = std === 'iec21' && !portable
    const box = volumes[+portable]
    const { w, d, h } = box
    // F.1 / F.2 does not tabulate a for r=1 m. For the old portable
    // demonstration keep the lower four microphones at 1.5 m. The horizontal
    // component below is a geometric projection, never a tabulated factor.
    const mount = [0.82, 1, 1.5].includes(+hc) ? +hc : 1.5
    const centreHeight = portable && !b ? mount : h / 2
    const originHeight = hemisphere ? centreHeight : 1.5
    const origin = [0, originHeight, 0]
    // d0 uses the floor origin. The IEC hemisphere uses the COMMUNICATOR
    // centre. A centred enclosing box provides a conservative clearance check.
    const d0 = Math.hypot(w / 2, d / 2, h)
    const corner = Math.hypot(w / 2, d / 2, h / 2)
    const large = b && d0 > 0.5
    const radius = large ? largerRadii.find((r) => r - corner >= 0.5) : surfaceRule ? 1 + (w + d) / 4 : 1
    if (!radius) throw new RangeError('No example measurement radius fits the enclosure')
    const points = ids(std, kind).map((id) => {
      const ratio = b ? bDirections[id - 1] : null
      let angle = ((id - 1) * Math.PI) / 4
      let dz = 0
      if (b) {
        angle = Math.atan2(ratio[1], ratio[0])
        dz = ratio[2] * radius
      } else if (portable) {
        if (id === 10 || id === 12) {
          angle = Math.atan2(0.65, -0.27) + (id === 12 ? Math.PI : 0)
          dz = 0.71 * radius
        } else dz = 1.5 - centreHeight
      }
      // Hold the specified elevation and azimuth while drawing the sphere.
      const horizontal = Math.sqrt(Math.max(0, radius ** 2 - dz ** 2))
      const x = horizontal * Math.cos(angle),
        y = horizontal * Math.sin(angle)
      const height = originHeight + dz
      const edge = surfaceRule ? (id === 1 || id === 5 ? w : d) / 2 : 0
      const from = [edge * Math.cos(angle), originHeight, -edge * Math.sin(angle)]
      return {
        id,
        x,
        y,
        dz,
        height,
        horizontal,
        angle,
        ratio,
        from,
        elevation: Math.asin(dz / radius),
        pos: [x, height, -y],
        distance: radius - edge
      }
    })
    return {
      std,
      portable,
      hemisphere,
      b,
      surfaceRule,
      large,
      box,
      d0,
      corner,
      radius,
      origin,
      originHeight,
      centreHeight,
      points
    }
  }
  return { layout, ids }
})()

const pointIds = () => SplGeometry.ids(edition, state.kind)
const layoutNow = () => SplGeometry.layout(edition, state.kind, state.hc)
const selectedPoint = (g) => g.points.find((p) => p.id === state.point) || g.points[0]
const metres = (v, digits = 3) => Number(v.toFixed(digits)) + ' m'
const coord = (v, digits = 3) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits).replace('-', '−')
const pointName = (id) => tr(id + ' 号点', 'P' + id)
const surfaceName = (g) =>
  g.hemisphere ? tr('半球测量面', 'Hemisphere') : tr('水平圆周', 'Horizontal circle')
