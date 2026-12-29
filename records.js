/* Only practice values entered in this tab. Never prefill real records. */
const drafts=new Map()
const commonFields=['样品代号及模式','检验日期','温度 / ℃','湿度 / %RH','仪器及编号','测量量程','上次校准日期','校准到期日','依据版本与适用性','结果、备注及证据编号']
const enHints={
 1:'IEC 60601-1-8H 英文 TRF（2020）将各个 td 和相邻 ts 分列，另有附录 G 的 auditory pointer 表。这里只借用逐项记录方式，未将 G.1、G.2 的参数用于 YY 表 3、4。',
 6:'英文表要求关联报警状态、音量档位、测点、逐点读数、测面平均和备注。2012 表指向 ISO 3744 表 F.1；2020 H 版 TRF 指向图及表 B.1，脚注列 1–10。部分已填报告却使用 2、4、6、8、10、12。应回查适用版本、设备类别及原文，不能直接套用。2020 背景条件也要另核 ISO 3744:2010 §4.2。'
}
function recordFields(){
 const fields=courses[lesson].fields
 if(lesson===1){
  const durations=pulses.map((_,i)=>'脉冲 '+(i+1)+' · td / ms')
  const gaps=pulses.slice(1).map((_,i)=>'间隔 '+(i+1)+'–'+(i+2)+' · ts / ms')
  return ['报警事件、档位与优先级',...fields.slice(0,3),...durations,...gaps,...fields.slice(4,10),...fields.slice(11)]
 }
 if(lesson===6)return ['设备类别及几何基准','安装姿态、测距和高度','话筒与声级计类别','报警事件及档位','脉冲示值处理','随附文件声明范围及测量半径','背景与环境修正依据','不确定度（适用时）']
 return fields
}
function draft(){
 const k=lesson===6?'spl'+state.kind:lesson===1?'pulse'+state.level+'-'+pulses.length+'-'+state.route:lesson
 if(!drafts.has(k))drafts.set(k,new Map())
 return drafts.get(k)
}
function levelTable(){
 return '<h3>逐点记录 · A 计权声压级 / dB</h3><p>各档按实际能力选用，空白代表未录。测面平均栏留给按适用方法处理后的结果。右侧演算仅供练习。</p><div class="scrollTable"><table><thead><tr><th>优先级 / 档位</th>'+
 pointIds().map(i=>'<th>'+i+' 号</th>').join('')+'<th>背景</th><th>测面平均</th><th>等权演算</th></tr></thead><tbody>'+
 levels.flatMap(l=>['最大','最小'].map(v=>{
  const row=l+' · '+v
  return '<tr><th>'+row+'</th>'+[...pointIds().map(i=>i+' 号'),'背景','测面平均'].map(k=>'<td><input type="number" step="any" aria-label="'+row+' '+k+'" data-field="'+row+' '+k+'"></td>').join('')+'<td class="mean">—</td></tr>'
 })).join('')+'</tbody></table></div><p>演算用 10 log₁₀(Σ10^(Lᵢ/10) / n)，假设等权、未作校正。最小差为各点与该行背景差的最小值，便于排查噪声。此处不生成合规结论。</p>'
}
function computeMeans(){
 for(const row of $('rows').querySelectorAll('tbody tr')){
  const v=[...row.querySelectorAll('input')].map(x=>x.valueAsNumber)
  v.pop()
  const bg=v.pop()
  const mean=10*Math.log10(v.reduce((sum,x)=>sum+10**(x/10),0)/v.length)
  row.lastElementChild.textContent=Number.isFinite(mean)?mean.toFixed(1)+(Number.isFinite(bg)?' / 最小差 '+(Math.min(...v)-bg).toFixed(1):''):'—'
 }
}
function showSheet(){
 running=false;renderTime()
 const c=courses[lesson]
 const variant=lesson===6?(state.kind?'可携带 · 半球':'非移动 / 移动 · 圆周'):lesson===1?levels[state.level]+'优先级 · '+pulses.length+' 脉冲 · '+(state.route?'声学':'驱动'):''
 $('rows').innerHTML='<h2>'+lessons[lesson][0]+' · 记录练习</h2><b>YY '+c.table+'　'+variant+'</b><p>仅供教学，刷新后清空。请勿输入客户信息。模拟参数不会自动填入记录。</p>'+
 (enHints[lesson]?'<details open><summary>英文记录对照</summary><p>'+enHints[lesson]+'</p></details>':'')+
 '<div class="fields">'+[...commonFields,...recordFields()].map(k=>'<label>'+k+'<input data-field="'+k+'"></label>').join('')+'</div>'+
 (lesson===6?levelTable():'')+'<button class="primary" id="exportPractice">导出本页练习 CSV</button>'
 for(const el of $('rows').querySelectorAll('input'))el.value=draft().get(el.dataset.field)||''
 computeMeans()
 $('exportPractice').onclick=()=>{
  const rows=[['教学练习，非检验记录',lessons[lesson][0]+' '+variant],...Array.from($('rows').querySelectorAll('input'),el=>[el.dataset.field,el.value])]
  const quote=v=>'"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'
  const csv=rows.map(r=>r.map(quote).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.download='教学练习-'+lessons[lesson][0]+'.csv'
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('sheet').showModal()
 $('sheet').scrollTop=0
}
$('rows').oninput=e=>{
 draft().set(e.target.dataset.field,e.target.value)
 computeMeans()
}
$('record').onclick=showSheet
