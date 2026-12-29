const ref=$('reference')
const norm=s=>s.toLowerCase().replace(/\s/g,'')
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function ruleCard(r){
 const idx=lessons.findIndex(l=>rules[l[1]]===r)
 return '<div class="hit"><div class="row"><h3>'+r[0]+'　'+r[1]+'</h3>'+
  (idx>=0?'<button data-lab="'+idx+'">进入实验 →</button>':'')+'</div><p>'+r[5]+'</p>'+links(r)+'</div>'
}
function matrix(q){
 ref.innerHTML='<h2>规则对照</h2><p>按 YY 条款整理的学习摘要。页码为 PDF 文件页，IEC 2.1 链接用于核对对应主题，具体差异以原文为准。课件链接打开整份 67 页版。</p><input id="query" placeholder="输入条款号、关键词，如 6.8、声音暂停、声压级"><div id="results"></div>'
 $('query').value=q
 $('query').oninput=()=>{
  const key=norm($('query').value)
  const matches=rules.filter(r=>/^6\.\d/.test(key)
    ? r[0]===key||r[0].startsWith(key+'.')||key.startsWith(r[0]+'.')
    : norm(r[0]+r[1]+r[5]).includes(key))
  $('results').innerHTML=matches.map(ruleCard).join('')||'<p>摘要中未找到，请到资料检索中查全文。</p>'
 }
 $('query').oninput()
}
function network(){
 const node=(id,label)=>'<button data-rule="'+id+'">'+label+'</button>'
 ref.innerHTML='<h2>标准全景</h2><section class="card"><h3>版本关系</h3><div class="flow">'+sourceLink(3,1,'IEC 60601-1-8:2006')+' ＋ A1:2012 → '+sourceLink(1,1,'IEC 2.1')+' → 修改采用 → '+sourceLink(0,3,'YY 9706.108—2021')+'</div><p>YY 取代 YY 0709—2009。前言列出规范性引用文件的替换、附录 A.3 的增加和索引的删除。IEC 2020 修订未纳入本次对照。</p></section>'+
 '<section class="card"><h3>从触发事件到响应</h3><div class="flow">'+[node('6.1','确定优先级'),node('6.2','智能处理'),node('6.3','声光信号'),node('6.4','延迟说明')].join(' → ')+'</div><div class="flow">'+[node('6.5','预置'),node('6.6','限值'),node('6.7','权限'),node('6.8','非激活'),node('6.9','复位'),node('6.10','栓锁')].join(' · ')+'</div><div class="flow">'+node('6.11','分布式传输')+' → '+node('6.12','报警日志')+'</div></section>'+
 '<section class="card"><h3>附录导航</h3><div class="flow">'+rules.slice(-6).map(r=>node(r[0],r[0]+'　'+r[1])).join('')+'</div></section>'
}
function library(){
 ref.innerHTML='<h2>资料检索</h2><p>本机检索三份标准、67 页课件的文字及讲者备注。图片和嵌入媒体不参与搜索。PDF 可定位到文件页，课件请按幻灯片编号查看。备注为培训解读，需与正文核对。</p>'
 if(!docs.length){
  ref.innerHTML='<h2>培训内容检索</h2><p>未加载资料原件。可查找七项实验中的仪器、方法、原理和记录字段。</p><input id="query" placeholder="搜索示波器、消声室、声压级等"><div id="results"></div>'
  $('query').oninput=()=>{
   const key=norm($('query').value)
   $('results').innerHTML=courses.map((c,i)=>{
    const paragraphs=[...c.parts.flat(),...c.setup,...c.why,...c.fields,...c.fault.flat(),enHints[i]||'']
    const hit=paragraphs.find(v=>typeof v==='string'&&norm(v).includes(key))
    return hit?'<div class="hit"><button data-lab="'+i+'">'+lessons[i][0]+' →</button><p>'+escapeText(key?hit:c.setup[0])+'</p></div>':''
   }).join('')||'<p>没有匹配的实验</p>'
  }
  $('query').oninput()
  return
 }
 ref.innerHTML+='<input id="query" placeholder="搜索中文或英文原文，如 已确认、ALARM RESET"><p><select id="scope" aria-label="检索范围"><option value="-1">全部索引</option>'+docs.slice(0,4).map((d,i)=>'<option value="'+i+'">'+d.name+'</option>').join('')+'</select></p><div id="results"></div>'
 function search(){
  const key=norm($('query').value)
  if(!key){
   $('results').innerHTML=docs.map((d,i)=>'<div class="hit row">'+sourceLink(i,0,d.name)+'<small>'+(d.pages.length||d.count)+' 页　'+(d.count?'存档':'已索引')+'</small></div>').join('')
   return
  }
  const hits=[]
  docs.forEach((d,i)=>{
   if(+$('scope').value!==-1&&+$('scope').value!==i)return
   d.pages.forEach((page,j)=>{
    const compact=page.replace(/\s/g,'')
    const k=norm(page).indexOf(key)
    if(k<0)return
    const end=k+key.length
    const snippet=escapeText(compact.slice(Math.max(0,k-38),k))+'<mark>'+escapeText(compact.slice(k,end))+'</mark>'+escapeText(compact.slice(end,end+65))
    const note=compact.indexOf('【讲者备注】')
    hits.push('<div class="hit">'+sourceLink(i,j+1,d.name+' · 第 '+(j+1)+' 页')+(note>=0&&k>=note?'　讲者备注':'')+'<p>'+snippet+'</p></div>')
   })
  })
  $('results').innerHTML='<b>找到 '+hits.length+' 页</b>'+hits.join('')
 }
 $('scope').onchange=$('query').oninput=search
 search()
}
function show(tab,q=''){
 running=false
 tabs.forEach((b,i)=>b.classList.toggle('on',i===tab))
 $('lab').hidden=tab!==0
 ref.hidden=tab===0
 if(!tab)renderTime()
 if(tab===1)matrix(q)
 if(tab===2)network()
 if(tab===3)library()
 scrollTo(0,0)
}
tabs.forEach((btn,i)=>btn.onclick=()=>show(i))
ref.onclick=e=>{
 const data=e.target.dataset
 if(data.lab!==undefined){show(0);start(+data.lab)}
 if(data.rule)show(1,data.rule)
}
$('jump').onclick=()=>show(1,rules[lessons[lesson][1]][0])
buildMonitor()
const initialDevice=new URLSearchParams(location.search).get('spl')
if(initialDevice==='cart'||initialDevice==='portable')start(6,initialDevice)
else start(0)
if(innerWidth<=850)$('workspace').classList.add('closed')
show(0)
