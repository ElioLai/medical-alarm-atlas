const ref = $('reference')
const norm = (s) => s.toLowerCase().replace(/\s/g, '')
const escapeText = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function ruleCard(r) {
  const idx = ['6.6','6.7'].includes(r[0]) ? 7 : r[0] === '6.9' ? 5 :
    lessons.findIndex((l) => rules[l[1]] === r)
  return (
    '<div class="hit"><div class="row"><h3>' +
    r[0] +
    '　' +
    r[1] +
    '</h3>' +
    (idx >= 0 ? '<button data-lab="' + idx + '">' + tr('进入实验', 'Open lab') + ' →</button>' : '') +
    '</div><p>' +
    r[5] +
    '</p>' +
    links(r) + conceptCases.related(r[0]) +
    '</div>'
  )
}
function matrix(q) {
  ref.innerHTML = `<h2>${tr('规则对照', 'Clause guide')}</h2>
  <p>${editionName()} · ${tr('本页为教学摘要。切换版本查看对应的声级布置、听觉信号路径与条款索引。', 'These learning notes cover selected clauses. Change edition to compare measurement methods, signal sets and clause references.')}</p>
  <input id="query" placeholder="${tr('输入条款号或关键词，如 6.3.3.2、报警复位', 'Clause or keyword, e.g. 6.3.3.2, reset')}"><div id="results"></div>`
  $('query').value = q ?? progress.clause()
  $('query').oninput = (event) => {
    if (event) progress.clause('')
    const key = norm($('query').value)
    const matches = rules.filter((r) =>
      /^6\.\d/.test(key)
        ? r[0] === key || r[0].startsWith(key + '.') || key.startsWith(r[0] + '.')
        : norm(r[0] + r[1] + r[5]).includes(key)
    )
    $('results').innerHTML =
      matches.map(ruleCard).join('') + conceptCases.search(key, matches.map(r => r[0])) ||
      '<p>' + tr('试试其他关键词或条款号。', 'Try another keyword or clause number.') + '</p>'
  }
  $('query').oninput()
}
function network() {
  const node = (id, label) => '<button data-rule="' + id + '">' + label + '</button>'
  const chain = (ids) =>
    ids
      .map((id) => node(id, rules.find((r) => r[0] === id)?.[1] || tr('声光信号', 'Signal generation')))
      .join(' → ')
  const map = [
    [
      'yy',
      'YY 9706.108—2021',
      tr(
        '台车从几何中心轴量 1 m，话筒离地 1.5 m。便携设备以整机几何中心为球心，半径 1 m。',
        'On the cart, measure 1 m from the centreline at a height of 1.5 m. For portable equipment use a 1 m hemisphere about the geometric centre.'
      )
    ],
    [
      'iec21',
      'IEC 60601-1-8 · Ed. 2.1',
      tr(
        '2012 修订。台车圆周距设备表面平均 1 m，离地 1.5 m。便携设备仍以整机几何中心为球心。',
        '2012 amendment. Adjust the cart circle for a mean distance of 1 m from the surfaces at a height of 1.5 m. The portable hemisphere uses the equipment centre.'
      )
    ],
    [
      'iec22',
      'IEC 60601-1-8 · Ed. 2.2',
      tr(
        '2020 修订。TRF H 对两类设备均引用 B.1 的 1–10 号点。设备落地，从传达部件几何中心量半径，核对大型部件净距、LAFmax 及附录 G。',
        '2020 amendment. TRF H uses B.1 positions 1–10 for both units. Place the equipment on the floor and measure from the communicator centre. Check large-unit clearance, LAFmax and Annex G.'
      )
    ]
  ]
  ref.innerHTML = `<h2>${tr('标准全景', 'Standards map')}</h2>
 <section class="card"><h3>${tr('6.3.3.2 · 比较三种布置依据', '6.3.3.2 · Compare methods')}</h3>
 <p>${tr('YY 修改采用 IEC 2.1。界面语言与测量依据可以分别切换。点击下方设备打开对应布置。', 'YY is a modified adoption of IEC 2.1. Language and test edition are independent. Choose a device to open its setup.')}</p>
 <div class="editionGrid">${map
   .map(
     ([code, title, summary]) =>
       `<section class="${code === edition ? 'current' : ''}"><b>${title}</b><p>${summary}</p>${modelWords()
         .map((name, k) => `<button data-edition="${code}" data-device="${k}">${name} →</button>`)
         .join('')}</section>`
   )
   .join('')}</div></section>
 ${conceptCases.map()}
 <section class="card"><h3>${editionName()}</h3>
 <div class="flow">${chain(['6.1', '6.2', '6.3.1', '6.4'])}</div>
 <div class="flow">${chain(['6.5', '6.6', '6.7', '6.8', '6.9', '6.10'])}</div>
 <div class="flow">${chain(isH() ? ['6.11', '6.12', '6.13'] : ['6.11', '6.12'])}</div>
 <h3>${tr('附录导航', 'Annexes')}</h3>
 <div class="flow">${rules
   .filter((r) => /^[A-H]$/.test(r[0]))
   .map((r) => node(r[0], r[0] + ' · ' + r[1]))
   .join('')}</div></section>
 <section class="card"><h3>${tr('版本与依据', 'Edition references')}</h3>
 <p>${tr('教学模型采用相应条款所引用的版次。F.1 与 B.1 是不同阵列，实际检验还需核对专用标准和已批准方案。以下链接指向发布机构的目录。', 'The models use the editions cited by the selected clause. F.1 and B.1 use different arrays. Verify the particular standard and approved procedure for real testing. The links below open publisher catalogue entries.')}</p>
 <div class="flow">${sourceCatalogue()}</div></section>`
}
function sourceCatalogue() {
  const items = [
    [
      'YY 9706.108—2021',
      'https://std.samr.gov.cn/hb/search/stdHBDetailedCNF?id=BFEAFC933D045285E05397BE0A0A7BFB'
    ],
    [
      'GB/T 3767—2016',
      'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=222720EC99E89B1D613B25594D6AB0E5'
    ],
    ['ISO 3744:2010', 'https://www.iso.org/standard/52055.html'],
    ['IEC AMD1:2012', 'https://webstore.iec.ch/en/publication/2597'],
    ['IEC Ed. 2.2', 'https://webstore.iec.ch/en/publication/67388'],
    [tr('ISO/TC 121/SC 3 · 报警声文件', 'ISO/TC 121/SC 3 · Alarm sound files'), alarmSounds.catalogue],
    ['TRF 60601-1-8H:2020', 'https://webstore.iec.ch/en/publication/68242']
  ]
  return items
    .map(([label, url]) => `<a href="${url}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`)
    .join('')
}
function library() {
  if (!docs.length || isEn) {
    ref.innerHTML =
      '<h2>' +
      tr('培训内容检索', 'Search lessons') +
      '</h2><p>' +
      tr(
        '未加载资料原件。可查找实验、条款、仪器和记录字段。',
        'Search labs, clauses, instruments and recording fields. No source documents are included.'
      ) +
      '</p><input id="query" placeholder="' +
      tr('搜索示波器、消声室、声压级等', 'Try oscilloscope, LAFmax, communicator or alarm reset') +
      '"><div id="results"></div>'
    $('query').oninput = () => {
      const key = norm($('query').value)
      const hits = courses
        .map((c, i) => {
          const other = (isEn ? zhCourses : enCourses)[i]
          const lines = [
            lessons[i][0],
            c.table,
            ...c.parts.flat(),
            ...c.setup,
            ...c.why,
            ...c.fields,
            ...c.fault.flat(),
            recordHint(i)
          ]
          if (i === 6)
            lines.push(editionRef(), ...[0, 1].map((k) => distanceRule(SplGeometry.layout(edition, k))))
          if (i === 1 && isH()) lines.push(rules[7][5], rules.find((r) => r[0] === 'G')[5])
          const hit = lines.find((v) => typeof v === 'string' && norm(v).includes(key))
          const alias = [
            zhLessons[i][0],
            englishTitles[i],
            ...(other?.parts || []).flat(),
            i === 5 ? 'Alarm reset' : ''
          ].some((v) => norm(v).includes(key))
          if (!hit && !alias) return ''
          return (
            '<div class="hit"><button data-lab="' +
            i +
            '">' +
            lessons[i][0] +
            ' →</button><p>' +
            escapeText(key && hit ? hit : c.setup[0]) +
            '</p></div>'
          )
        })
        .join('')
      const clauseHits = key
        ? rules
            .filter((r) => norm(r[0] + r[1] + r[5]).includes(key))
            .map(
              (r) =>
                '<div class="hit"><button data-rule="' +
                r[0] +
                '">' +
                r[0] +
                ' · ' +
                r[1] +
                ' →</button><p>' +
                r[5] +
                '</p></div>'
            )
            .join('')
        : ''
      $('results').innerHTML = hits + clauseHits + conceptCases.search(key) || '<p>' + tr('没有匹配的内容', 'No matches') + '</p>'
    }
    $('query').oninput()
    return
  }
  ref.innerHTML = '<h2>资料检索</h2><p>本机资料检索包含标准、培训课件和讲者备注。只在本机资料版中可用。</p>'
  ref.innerHTML +=
    '<input id="query" placeholder="搜索中文或英文原文，如 已确认、ALARM RESET"><p><select id="scope" aria-label="检索范围"><option value="-1">全部索引</option>' +
    docs
      .slice(0, 4)
      .map((d, i) => '<option value="' + i + '">' + escapeText(d.name) + '</option>')
      .join('') +
    '</select></p><div id="results"></div>'
  function search() {
    const key = norm($('query').value)
    if (!key) {
      $('results').innerHTML = docs
        .map(
          (d, i) =>
            '<div class="hit row">' +
            sourceLink(i, 0, d.name) +
            '<small>' +
            (d.pages.length || d.count) +
            ' 页　' +
            (d.count ? '存档' : '已索引') +
            '</small></div>'
        )
        .join('')
      return
    }
    const hits = []
    docs.forEach((d, i) => {
      if (+$('scope').value !== -1 && +$('scope').value !== i) return
      d.pages.forEach((page, j) => {
        const compact = page.replace(/\s/g, '')
        const k = norm(page).indexOf(key)
        if (k < 0) return
        const end = k + key.length
        const snippet =
          escapeText(compact.slice(Math.max(0, k - 38), k)) +
          '<mark>' +
          escapeText(compact.slice(k, end)) +
          '</mark>' +
          escapeText(compact.slice(end, end + 65))
        const note = compact.indexOf('【讲者备注】')
        hits.push(
          '<div class="hit">' +
            sourceLink(i, j + 1, d.name + ' · 第 ' + (j + 1) + ' 页') +
            (note >= 0 && k >= note ? '　讲者备注' : '') +
            '<p>' +
            snippet +
            '</p></div>'
        )
      })
    })
    $('results').innerHTML = '<b>找到 ' + hits.length + ' 页</b>' + hits.join('')
  }
  $('scope').onchange = $('query').oninput = search
  search()
}
function show(tab, q) {
  running = false
  tabs.forEach((b, i) => b.classList.toggle('on', i === tab))
  $('lab').hidden = tab !== 0
  ref.hidden = tab === 0
  if (!tab) renderTime()
  if (tab === 1) {
    if (q !== undefined) progress.clause(q)
    matrix(q)
  }
  if (tab === 2) network()
  if (tab === 3) library()
  scrollTo(0, 0)
}
tabs.forEach((btn, i) => (btn.onclick = () => show(i)))
function applyOptions(nextEdition, nextEnglish) {
  const tab = tabs.findIndex((btn) => btn.classList.contains('on'))
  const text = $('query')?.value || ''
  const changed = edition !== nextEdition
  edition = nextEdition
  isEn = nextEnglish
  refreshLabels()
  if (changed) {
    start(lesson, { device: state.kind ? 'portable' : 'cart' })
  } else {
    running = false
    menuContent()
    controls()
  }
  if (tab > 0) {
    show(tab, tab === 1 ? text : '')
    if (tab === 3 && $('query')) {
      $('query').value = text
      $('query').oninput()
    }
  }
}
ref.onclick = (e) => {
  const data = e.target.dataset
  if (data.case) {
    conceptCases.openLink(e.target)
  } else if (data.edition) {
    applyOptions(data.edition, isEn)
    show(0)
    start(6, { device: data.device === '1' ? 'portable' : 'cart' })
  } else if (data.lab !== undefined) {
    show(0)
    start(+data.lab)
  } else if (data.rule) show(1, data.rule)
}
$('std').onchange = (e) => applyOptions(e.target.value, isEn)
$('lang').onclick = () => applyOptions(edition, !isEn)
$('jump').onclick = () => show(1, rules[lessons[lesson][1]][0])
installPositionControls()
refreshLabels()
buildMonitor()
progress.launch()
if (innerWidth <= 850) $('workspace').classList.add('closed')
show(0)
alarmSounds.init()
if (query.has('case') && query.get('listen') !== '1' && query.get('install') !== '1')
  conceptCases.open(query.get('case'))
