/* Explain the distinction between the test clause and the teaching geometry.
   No user record values or source documents are needed by these views. */
const fullIds = (g) => g.points.map((p) => p.id).join(tr('、', ', '))
const boxSize = (g) => [g.box.w, g.box.d, g.box.h].map((v) => v.toFixed(3)).join(' × ') + ' m'
function datumName(g) {
  if (g.surfaceRule) return tr('S 外廓面', 'S envelope')
  if (g.b) return tr('O 传达部件几何中心', 'O communicator centre')
  return g.portable
    ? tr('O 设备几何中心', 'O equipment centre')
    : tr('O 中心轴与测量平面交点', 'O axis at 1.5 m')
}
function distanceRule(g) {
  if (g.b)
    return tr(
      '设备放在地面上。以报警传达部件（COMMUNICATOR）的几何中心 O 为球心，量至话筒参考点 P。通常 R = 1 m。大型部件另选半径，确保处处净距至少 0.5 m。',
      'Place the equipment on the floor. Measure from the geometric centre O of the COMMUNICATOR to microphone reference point P. Normally R = 1 m. For a large communicator choose a radius that leaves at least 0.5 m clearance everywhere.'
    )
  if (g.portable)
    return tr(
      'O 是设备几何中心。O 到话筒参考点 P 的空间直线长为 1 m。上层测点的水平投影小于 1 m。支架高度单独记录。',
      'O is the geometric centre of the equipment. The straight line from O to the microphone reference P is 1 m. Upper positions project to a shorter horizontal distance. Record the support height separately.'
    )
  if (g.surfaceRule)
    return tr(
      '话筒参考点 P 离地 1.5 m。圆心 O 在设备几何中心的垂直轴上。选取圆半径，使各点到设备表面的距离平均为 1 m。S 标出模型用来估算表面的位置。',
      'P is 1.5 m above the floor. The circle is centred on the vertical axis through the equipment centre. Choose its radius for a mean distance of 1 m from the equipment surfaces. S marks the surface estimate in this example.'
    )
  return tr(
    '把话筒参考点 P 调到离地 1.5 m。在同一高度，从设备几何中心的垂直轴 O 水平量出 1 m。外壳和扬声器开孔都不作为该半径起点。',
    'Set the microphone reference P to 1.5 m above the floor. Measure 1 m horizontally from the vertical centreline at O. Ignore the position of the grille and the cabinet edge when setting this radius.'
  )
}
function sizeNote(g) {
  if (g.b) {
    const equipment = tr(
      '本例假设整机为传达部件，按外接长方体估算。实测先确定传达部件及其边界。',
      'This example treats the entire unit as the communicator and uses its bounding box. Identify the actual communicator and its limits first.'
    )
    const calc = ' d₀ = √[(W/2)² + (D/2)² + H²] = ' + metres(g.d0)
    return (
      equipment +
      calc +
      (g.large
        ? tr(
            ' > 0.5 m。以地面投影中心计算 d₀，仅用来判断是否为大型部件。模型从 O 到最远外廓角为 ' +
              metres(g.corner) +
              '，按 1.5、2、2.5、3、3.5、4 m 顺序选满足净距的半径。本例 R = ' +
              metres(g.radius) +
              '，最小净距约 ' +
              metres(g.radius - g.corner) +
              '。',
            ' > 0.5 m. The floor-based d₀ determines size class. From O the furthest box corner is ' +
              metres(g.corner) +
              ' away. Check 1.5, 2, 2.5, 3, 3.5 and 4 m in order. Here R = ' +
              metres(g.radius) +
              ' gives about ' +
              metres(g.radius - g.corner) +
              ' minimum clearance.'
          )
        : tr(
            ' ≤ 0.5 m。采用 R = 1 m，设备放在地面，球心在离地 ' + metres(g.originHeight) + ' 处。',
            ' ≤ 0.5 m. Use R = 1 m. The unit sits on the floor and the centre is ' +
              metres(g.originHeight) +
              ' above it.'
          ))
    )
  }
  if (g.portable)
    return tr(
      'F.1 的低位点给出 z = 1.5 m，但 F.2 的系数 a 从 4 m 半径起列，没有 1 m 档。此处用几何演示衔接两者。低位点保持离地 1.5 m，用球面投影推算水平距离。10、12 号按 z/r ≈ 0.71 从 O 向上量。实测须确认适用方法、中心高度和支撑条件。',
      'F.1 gives z = 1.5 m for the lower positions. F.2 starts at a radius of 4 m and gives no factor a for 1 m. For this illustration we hold the lower points at 1.5 m above the floor and project them onto the sphere. P10 and P12 rise about 0.71R from O. Confirm the approved method, centre height and mounting before testing.'
    )
  if (g.surfaceRule)
    return tr(
      '本例以整机矩形外廓的四个面估算。圆半径 R = 1 m + (宽 + 深)/4 = ' +
        metres(g.radius, 4) +
        '。横向与纵向的净距分别为 ' +
        metres(g.points[0].distance, 4) +
        ' 和 ' +
        metres(g.points[1].distance, 4) +
        '，四点平均 1 m。此估算只用于演示，实测按真实外形核定。',
      'The example uses four faces of a rectangular envelope. R = 1 m + (width + depth)/4 = ' +
        metres(g.radius, 4) +
        '. The two axial gaps are ' +
        metres(g.points[0].distance, 4) +
        ' and ' +
        metres(g.points[1].distance, 4) +
        '. Their four-position mean is 1 m. Check actual surfaces when setting up a test.'
    )
  return tr(
    '1、3、5、7 号分别位于 +X、+Y、−X、−Y。四点同高。1 m 是中心轴到话筒的水平半径，1.5 m 是地面到话筒的高度。',
    'P1, P3, P5 and P7 lie on +X, +Y, −X and −Y. All four are 1.5 m above the floor and 1 m horizontally from the centreline.'
  )
}
function heightNote(g, p) {
  if (!g.hemisphere)
    return tr('H 从地面量到话筒参考点。', 'Measure H from the floor to the microphone reference.')
  const sum = 'H = ' + metres(g.originHeight) + ' + ' + metres(p.dz) + ' = ' + metres(p.height)
  const ratio = p.ratio
  const ref = ratio ? 'B.1 · P' + p.id + ' · (x/R, y/R, z/R) = (' + ratio.join(', ') + '). ' : ''
  return (
    ref +
    sum +
    tr('。ρ 为到中心轴的水平距离。', ' above the floor. ρ is the horizontal distance to the axis.')
  )
}
function angleNote(g) {
  return (
    tr(
      '俯视图向右为 +X，向上为 +Y，设备正面朝 −Y。H 为离地高度，Δz 从 O 向上量，ρ 从轴线水平量。P 为话筒参考点。',
      'In plan, +X points right, +Y points up. The front faces −Y. H is height above the floor, Δz is the rise from O, and ρ is horizontal range. P is the microphone reference point.'
    ) +
    (g.hemisphere
      ? tr(
          ' 表中方向系数有舍入，模型保留方位和高度比，水平投影按球面半径计算。',
          ' Rounded direction ratios define azimuth and rise. The drawing projects the horizontal component to the nominal sphere.'
        )
      : '')
  )
}
function positionButtons(g) {
  return (
    '<div class="points">' +
    g.points
      .map(
        (p) =>
          `<button type="button" data-point="${p.id}" aria-pressed="${p.id === state.point}" class="${state.point === p.id ? 'on' : ''}">${p.id}</button>`
      )
      .join('') +
    '</div>'
  )
}
function datumPanel(g) {
  const p = selectedPoint(g)
  const distance = g.surfaceRule ? tr('平均净距 1 m', 'Mean gap 1 m') : 'R = ' + metres(g.radius)
  return `<div class="datumPanel">
    <div class="datumLine"><b>${pointName(p.id)} · ${distance}</b>
    <button type="button" data-coordinates>${tr('全部测点与起算依据', 'All points & method')} ↗</button></div>
    <div class="spanLine"><span class="cross">${datumName(g)}</span>
      <span class="measured">${metres(p.distance, 4)}</span><span class="mic">P ${tr('话筒', 'mic')}</span>
      <span class="floor">↥ ${tr('离地', 'Floor')} ${metres(p.height)}</span></div>
    <div class="smallPrint">${editionRef()} · ${g.b ? 'L<sub>AFmax</sub>' : g.portable ? tr('高度为演算示例', 'Illustrative heights') : g.surfaceRule ? tr('矩形外廓估算', 'Box estimate') : tr('水平半径', 'Horizontal radius')}</div>
  </div>`
}
function pointReadout(g) {
  const p = selectedPoint(g)
  return `<section class="positionBox">
    <div class="row"><b>${pointName(p.id)} · ${tr('话筒定位', 'Mic location')}</b>
    <button data-coordinates>${tr('坐标表', 'Positions')} ↗</button></div>
    ${positionButtons(g)}
    <div class="metrics"><span>ρ &nbsp;${metres(p.horizontal, g.surfaceRule ? 4 : 3)}</span><span>H &nbsp;${metres(p.height)}</span></div>
    <p>${heightNote(g, p)}</p>
    ${g.surfaceRule ? '<p>O–P = ' + metres(g.radius, 4) + '　S–P = ' + metres(p.distance, 4) + '</p>' : ''}
    ${g.hemisphere ? '<small>' + tr('按演示外廓和安装条件计算。', 'Computed from the illustrated mounting and dimensions.') + '</small>' : ''}
  </section>`
}
function positionTable(g) {
  const headers = [
    tr('点号', 'Point'),
    'X',
    'Y',
    'ρ',
    'Δz',
    tr('离地 H', 'Floor H'),
    g.surfaceRule ? 'S–P' : 'O–P'
  ]
  if (g.b) headers.push('z/R')
  return `<div class="scrollTable"><table class="coords"><thead><tr>${headers.map((v) => '<th>' + v + '</th>').join('')}</tr></thead><tbody>${g.points
    .map((p) => {
      const values = [p.x, p.y, p.horizontal, p.dz, p.height, p.distance]
      return `<tr class="${p.id === state.point ? 'chosen' : ''}"><th><button data-point="${p.id}">P${p.id}</button></th>${values.map((v) => '<td>' + coord(v, g.surfaceRule ? 4 : 3) + '</td>').join('')}${p.ratio ? '<td>' + p.ratio[2] + '</td>' : ''}</tr>`
    })
    .join('')}</tbody></table></div>`
}
function planDrawing(g) {
  const p = selectedPoint(g),
    s = 110 / g.radius
  const device = g.portable
    ? '<rect x="-19" y="-11" width="38" height="22" rx="5" fill="#c7dce9"/><path d="M-14 10H14" stroke="#173e6a" stroke-width="4"/>'
    : '<rect x="-23" y="-30" width="46" height="60" rx="6" fill="#c8d9ea"/><path d="M-21 -21H21M-23 18H23" stroke="#365f86" stroke-width="7"/>'
  const toX = p.x * s,
    toY = -p.y * s
  const sx = p.from[0] * s,
    sy = p.from[2] * s
  const box = g.surfaceRule
    ? `<rect x="${(-g.box.w * s) / 2}" y="${(-g.box.d * s) / 2}" width="${g.box.w * s}" height="${g.box.d * s}" fill="none" stroke="#9e5500" stroke-dasharray="4 2"/>`
    : ''
  const text = g.surfaceRule ? 'S–P ' + metres(p.distance, 4) : 'O–P ' + metres(g.radius)
  const top = Math.max(g.hemisphere ? g.originHeight + g.radius : 1.8, g.centreHeight + g.box.h / 2)
  const f = Math.min(200 / top, 182 / g.radius),
    ox = 349,
    base = 257
  const h0 = base - g.originHeight * f,
    px = ox + p.horizontal * f,
    py = base - p.height * f
  const halfWidth = Math.min(g.box.w / Math.abs(Math.cos(p.angle)), g.box.d / Math.abs(Math.sin(p.angle))) / 2
  const left = ox - halfWidth * f,
    right = ox + halfWidth * f
  const low = base - (g.centreHeight - g.box.h / 2) * f,
    high = base - (g.centreHeight + g.box.h / 2) * f
  const endpoint = ox + (g.radius - p.distance) * f
  const arc = g.hemisphere
    ? `<path d="M${ox} ${h0 - g.radius * f} A${g.radius * f} ${g.radius * f} 0 0 1 ${ox + g.radius * f} ${h0}" fill="none" stroke="#98b2cf" stroke-dasharray="4 3"/>`
    : ''
  const title = surfaceName(g) + (g.hemisphere ? '' : tr('测量面', '')) + ' · ' + modelWords()[+g.portable]
  return `<svg viewBox="0 0 618 319" role="img" aria-label="${title}" fill="#214561" font-size="14" text-anchor="middle">
    <title>${title}</title><text x="309" y="20" font-size="16" font-weight="bold">${title}</text>
    <g transform="translate(146 161)">
    <circle r="110" stroke="#74a4db" stroke-width="1.6" fill="#eaf4ff"/>
    <path d="M-130 0H132M0 126V-125" stroke="#7ea1c0" stroke-dasharray="4 3"/>
    <text x="134" y="-10">+X</text><text x="25" y="-119">+Y</text>
    ${device}${box}
    <path d="M${sx} ${sy}L${toX} ${toY}" stroke="#008475" stroke-width="3"/>
    ${g.surfaceRule ? `<circle cx="${sx}" cy="${sy}" r="4" fill="#008475"/><text x="${sx + 10}" y="${sy - 6}" font-size="13" fill="#005851">S</text>` : ''}
    <circle r="4" fill="#008475"/><text x="-11" y="5" font-size="12">O</text>
    ${g.points.map((q) => `<g data-point="${q.id}" transform="translate(${q.x * s} ${-q.y * s})" style="cursor:pointer"><circle r="12" fill="${q === p ? '#0064cc' : 'white'}" stroke="#3174bd"/><text y="5" fill="${q === p ? 'white' : '#05508a'}">${q.id}</text></g>`).join('')}
    </g>
    <text x="146" y="307">${tr('俯视 · 设备正面朝下', 'Plan · front faces −Y')}</text>
    <path d="M305 ${base}H598 M${ox} ${base}V42 M${ox} ${h0}H575" fill="none" stroke="#879fb2" stroke-dasharray="4 3"/>
    <rect x="${left}" y="${high}" width="${right - left}" height="${low - high}" rx="5" fill="#cedfee" stroke="#7394b0"/>
    ${low < base - 1 ? `<path d="M${ox} ${low}V${base}m-23 0h46" stroke-width="5" stroke="#637e98"/>` : ''}
    ${arc}
    <path d="M${endpoint} ${h0}L${px} ${py}" fill="none" stroke="#008475" stroke-width="3"/>
    <circle cx="${ox}" cy="${h0}" r="5" fill="#008475"/><text x="${ox - 11}" y="${h0 - 8}">O</text>
    ${g.surfaceRule ? `<circle cx="${endpoint}" cy="${h0}" r="4" fill="#008475"/><text x="${endpoint}" y="${h0 - 8}">S</text>` : ''}
    <path d="M${px} ${py}H577M572 ${py}V${base}m-6 0h12" stroke="#bb6b0a" stroke-width="1.8" fill="none"/>
    ${
      g.hemisphere && p.dz > 0.01
        ? `<path d="M${px} ${py}V${h0}H${ox}" fill="none" stroke="#4979ac" stroke-dasharray="4 3"/>
    <text x="${(ox + px) / 2}" y="${h0 + 16}" font-size="13" fill="#225981">ρ</text>`
        : ''
    }
    <circle cx="${px}" cy="${py}" r="5" fill="#0064cc"/>
    <text fill="#0064cc" x="${px}" y="${py - 10}" font-size="15" font-weight="bold">P${p.id}</text>
    <text transform="translate(591 ${Math.min(209, (base + py) / 2)}) rotate(-90)" fill="#925100">H ${metres(p.height)}</text>
    <text x="453" y="281" font-weight="bold" fill="#006a61">${text}</text>
    <text x="453" y="307">${tr('径向剖面 · 地面为零', 'Radial section · floor = 0')}</text></svg>`
}
function selectDrawing(view) {
  const dialog = $('coordinates')
  dialog.dataset.drawing = view
  const svg = dialog.querySelector('.diagram svg')
  if (!svg) return
  const small = innerWidth < 560
  const box = view === 'side' ? '295 29 320 291' : '0 29 295 291'
  svg.setAttribute('viewBox', small ? box : '0 0 618 319')
  for (const button of dialog.querySelectorAll('[data-projection]')) {
    button.classList.toggle('on', button.dataset.projection === view)
    button.setAttribute('aria-pressed', button.dataset.projection === view)
  }
}
function showCoordinates() {
  const g = layoutNow(),
    p = selectedPoint(g),
    dialog = $('coordinates')
  const prev = dialog.scrollTop
  dialog.innerHTML = `<form method="dialog"><button>${tr('关闭', 'Close')} ×</button></form>
    <small>${editionName()} · 6.3.3.2</small>
    <h2 id="coordinateTitle">${tr('测距基准和逐点高度', 'Distance and height by position')}</h2>
    <p>${distanceRule(g)}</p>
    <div class="choices drawingTabs"><button data-projection="plan">${tr('俯视与点号', 'Plan & points')}</button><button data-projection="side">${tr('测距与高度', 'Range & height')}</button></div>
    <div class="diagram">${planDrawing(g)}</div>
    <div class="row"><b>${editionRef()}</b><small>${tr('模型坐标，单位 m', 'Model coordinates in m')}</small></div>
    ${positionTable(g)}
    <p>${angleNote(g)} ${heightNote(g, p)}</p>
    <h3>${tr('演示条件', 'Example assumptions')}</h3>
    <p>${tr('设备外廓宽 × 深 × 高约 ', 'Approximate W × D × H ')}${boxSize(g)}. ${sizeNote(g)}</p>
    <p>${tr('点号可切换模型。坐标用于布置教学，正式试验按适用版本、专用标准和已确认方案执行。', 'Choose a point to move the microphone. Use the applicable edition, particular standard and verified test plan for testing.')}</p>`
  selectDrawing(dialog.dataset.drawing || 'side')
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = prev
}
function choosePosition(id) {
  if (lesson !== 6 || !pointIds().includes(id)) return
  state.point = id
  activePart = 1
  refreshStudy()
}
function installPositionControls() {
  window.addEventListener('resize', () => {
    if ($('coordinates').open) selectDrawing($('coordinates').dataset.drawing)
  })
  for (const id of ['plot', 'measurement', 'coordinates'])
    $(id).onclick = (event) => {
      if (event.target.dataset.projection) return selectDrawing(event.target.dataset.projection)
      const target = event.target.closest('[data-point],[data-coordinates]')
      if (!target) return
      if (target.hasAttribute('data-coordinates')) return showCoordinates()
      choosePosition(Number(target.dataset.point))
      if (id === 'coordinates') showCoordinates()
    }
}
