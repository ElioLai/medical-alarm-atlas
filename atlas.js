const $ = id => document.getElementById(id)
const tabs = [...document.querySelectorAll('nav button')]
const docs = window.sources || []
const lessons = [
 ['视觉报警',6,'M2 12Q12 -4 22 12Q12 28 2 12 M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12'],
 ['听觉脉冲群',7,'M2 10V14M7 5V19M12 2V22M17 6V18M22 10V14'],
 ['优先级分配',3,'M4 20V15H8V20ZM10 20V10H14V20ZM16 20V4H20V20Z'],
 ['报警延迟',11,'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14'],
 ['信号非激活',15,'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15'],
 ['栓锁与复位',17,'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17'],
 ['声压级测点',8,'M3 12H21M12 3V21M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12']
]
const colors=['#ff5559','#ffd034','#46dccc','#b9cad9']
const levels=['高','中','低']
let lesson=0, state, running=false, clock=0, last=0, pulses=[], duration=3
const svg=(content,w=600)=>'<svg viewBox="0 0 '+w+' 64" preserveAspectRatio="none">'+content+'</svg>'
const path=(d,c)=>'<path fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round" d="'+d+'"/>'
function buildMonitor(){
 let html=''
 const traces=[
  ['ECG   II','72','bpm','#53edab','l8 0 q5 -8 10 0 l5 0 3 5 4 -34 4 42 4 -13 7 0 q7 -16 15 0 l6 0'],
  ['SpO₂','98','%','#48d1ff','q5 0 10 -18 q6 -21 16 -6 l8 9 5 -4 q12 15 27 19'],
  ['RESP','16','rpm','#ffcd66','q10 0 16 -17 q13 -24 25 0 q10 17 25 17']
 ]
 traces.forEach(([label,value,unit,c,segment],i)=>{
  const y=i*73
  html+='<g transform="translate(2 '+y+')" fill="'+c+'" font-family="Segoe UI"><text y="14" font-size="13">'+label+'</text>'+
   path('M0 52 '+segment.repeat(4),c)+
   '<text x="405" y="59" text-anchor="end" font-size="59" font-weight="600">'+value+'</text><text x="410" y="19" font-size="11">'+unit+'</text></g>'
 })
 $('waves').innerHTML=html+'<path id="sweep" d="M0 17V70 M0 90V143 M0 163V219" stroke="#091927" stroke-width="9"/>'
}
function sourceLink(i,p,label){
 if(!docs[i])return ''
 return '<a target="_blank" rel="noopener" href="资料/'+encodeURIComponent(docs[i].name)+(p&&i!==2?'#page='+p:'')+'">'+label+' ↗</a>'
}
function links(rule){
 const [,,yy,iec,ppt]=rule
 return '<div class="row">'+sourceLink(0,yy,'YY 第 '+yy+' 页')+sourceLink(1,iec,'IEC 2.1 第 '+iec+' 页')+
 (ppt?sourceLink(2,0,'课件 '+ppt+' 页'):'')+'</div>'
}
function choice(key,title,values){
 return '<label>'+title+'</label><div class="choices">'+values.map((v,i)=>'<button data-key="'+key+'" data-value="'+i+'" class="'+(state[key]===i?'on':'')+'">'+v+'</button>').join('')+'</div>'
}
function slider(key,title,min,max,step,unit){
 return '<label>'+title+'<output id="'+key+'Value">'+state[key]+unit+'</output><input aria-label="'+title+'" data-key="'+key+'" data-unit="'+unit+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></label>'
}
function select(key,title,values){
 return '<label>'+title+'</label><select aria-label="'+title+'" data-key="'+key+'">'+values.map((v,i)=>'<option '+(state[key]===i?'selected':'')+' value="'+i+'">'+v+'</option>').join('')+'</select>'
}
function start(i,initialDevice='cart'){
 lesson=i
 activePart=0
 verdict=null
 $('notes').scrollTop=0
 state={level:0,hz:2,duty:40,dist:0,ms:150,gap:100,harm:0,time:1,kind:0,a:6,b:4,mode:0,latch:1,event:0}
 Object.assign(state,{route:0,point:1,harmonics:5,base:500,lowIndex:1,rise:20,fall:15})
 if(i===6){
  const portable=initialDevice==='portable'
  Object.assign(state,{a:65,b:59,array:false,kind:portable?1:0,point:portable?2:1})
 }
 clock=0
 running=false
 $('heading').textContent=lessons[i][0]
 $('menu').innerHTML='<div class="meta">实验目录　 /　07</div>'+lessons.map(([name,,icon],j)=>
 '<button data-lesson="'+j+'" class="'+(i===j?'on':'')+'"><svg viewBox="0 0 24 24">'+path(icon,'currentColor')+'</svg>'+name+'</button>').join('')+
 '<p class="note">以 YY 9706.108—2021 为主线。模拟参数仅供学习，实际检验还需核对原文和适用专用标准。</p>'
 controls()
}
function controls(){
 const s=state,high=s.level===0
 let html='<h3>实验参数</h3>'
 if(lesson<2)html+=choice('level','报警优先级',levels)
 switch(lesson){
 case 0:
  html+=choice('dist','观察位置',['1 m','4 m'])
  if(s.level!==2)html+=slider('hz','闪烁频率',high?1.4:0.4,high?2.8:0.8,0.1,' Hz')+slider('duty','点亮占比',20,60,5,'%')
  break
 case 1:
  html+=choice('route','采集路径',['驱动信号','消声室声学'])
  if(s.level===2)html+=choice('lowIndex','低优先级脉冲数',['1','2'])
  html+=slider('ms','有效持续时间 td',high?75:125,high?200:250,5,' ms')
  if(s.level!==2||s.lowIndex)html+=slider('gap',high?'间隔 x':'间隔 y',high?50:125,high?125:250,5,' ms')
  break
 case 2:
  html+=select('harm','未响应的潜在结果',['死亡或不可逆损伤','可逆转损伤','轻微损伤或不舒适'])+choice('time','潜在伤害出现时间',['立即','即时','延迟'])
  break
 case 3:
  html+=choice('kind','统计口径',['最大值','平均值'])+slider('a','报警状态延迟',0,12,0.5,' s')+slider('b','报警信号产生延迟',0,12,0.5,' s')
  break
 case 4:
  html+=select('mode','当前操作',['正常报警','声音暂停','声音关闭','已确认'])+choice('event','观察对象',['当前状态','随后新发状态'])
  break
 case 5:
  html+=choice('latch','信号类型',['非栓锁','栓锁'])+select('event','操作步骤',['① 触发事件发生','② 触发事件消失','③ 消失后执行复位'])
  break
 case 6:
  html+=choice('kind','设备类别',['非移动 / 移动','可携带'])+slider('a','测试声级示例',40,90,1,' dB(A)')+slider('b','背景声级示例',30,85,1,' dB(A)')
  break
 }
 const r=rules[lessons[lesson][1]]
 $('settings').innerHTML=html+'<p id="explain"></p>'
 $('citations').innerHTML='<b>YY § '+r[0]+' · 培训 '+courses[lesson].pages+' 页</b>'+links(r)
 update()
}
function update(){
 const s=state
 let level=s.level,signal=true,visual=true,description,summary,title,detail,graphic='',name='模拟事件 A'
 duration=3
 if(lesson===2)level=[[0,0,1],[0,1,2],[1,2,3]][s.harm][s.time]
 const c=colors[level]
 const block=(x,w,color)=>'<rect x="'+x+'" y="12" width="'+w+'" height="40" rx="3" fill="'+color+'"/>'
 if(lesson===0){
  const steady=level===2, period=600/s.hz/3
  title='指示灯时序　·　3 s'
  detail=steady?'持续点亮':Math.round(1000/s.hz)+' ms / 周期'
  summary=['红色 · 1.4–2.8 Hz','黄色 · 0.4–0.8 Hz','蓝绿色或黄色 · 常亮'][level]+(steady?'':'　亮占比 20%–60%')
  description=s.dist?'需要靠视觉定位设备时，4 m 处应辨认最高优先级。选择“观察视角”比较显示大小。此处简化事件文字，实际可察觉性需现场核查。':'在 1 m 处辨认具体报警状态及其优先级。切到 4 m 比较观察目标。表 2 适用于相应的指示灯或模拟图像。'
  if(s.dist)name='设备 08'
  for(let x=0;x<600;x+=period)graphic+=block(x,Math.min(600-x,period*s.duty/100),c)
  if(steady)graphic=block(0,600,c)
 }else if(lesson===1){
  const count=[10,3,s.lowIndex+1][level]
  let t=0
  pulses=[]
  for(let i=1;i<=count;i++){
   pulses.push([t,t+s.ms])
   t+=s.ms
   if(i<count)t+=level===0&&i===5?600:level===0&&[3,8].includes(i)?2*s.gap+s.ms:s.gap
  }
  duration=t/1000
  title='单个脉冲群　·　'+count+' 个脉冲'
  detail=t+' ms'
  graphic=pulses.map(([a,b])=>block(600*a/t,600*(b-a)/t,'#0874d4')).join('')
  description=['第 3、8 个脉冲后留出 2x + td，第 5 个后示例取 600 ms。','相邻脉冲间隔用 y 表示。跨优先级还需核对中优先级 td + y ≥ 高优先级 td + x。','低优先级听觉信号可选，表 3 可选 1 或 2 个脉冲。'][level]+' 下方时间轴仅显示单群。'
  summary='表 3、4 路径　·　群间期 '+['2.5–15 s','2.5–30 s','大于 15 s 或不重复'][level]
 }else if(lesson===2){
  title='表 1　·　同一后果下的时间对照'
  detail=['立即','即时','延迟'][s.time]
  graphic=[[0,0,1],[0,1,2],[1,2,3]][s.harm].map((v,i)=>block(i*200+2,196,colors[v])+'<text x="'+(100+i*200)+'" y="37" text-anchor="middle" font-weight="600">'+['立即','即时','延迟'][i]+' · '+(levels[v]||'多选')+'</text>').join('')
  description='“立即”通常来不及手动纠正，“即时”通常仍有时间采取手动纠正措施。“延迟”的时间更长。需结合风险管理和适用专用标准。'
  summary=level===3?'可考虑低优先级、无报警状态或信息信号':'表 1 对应'+levels[level]+'优先级'
  if(level===3){signal=visual=false;name='需评估'}
 }else if(lesson===3){
  const sum=s.a+s.b,limit=s.kind?5:10
  title='事件发生 → 状态判定 → 发出信号'
  detail=sum+' s'
  const x=sum?600*s.a/sum:0
  if(sum)graphic=block(0,x,'#1275cc')+block(x,600-x,'#0c908b')
  description='蓝色为状态延迟，绿色为信号产生延迟。'+(s.kind?'平均值之和超过 5 s，说明书应说明各延迟或两者之和。':'最大值之和超过 10 s，说明书应给出各自或合计的分散状况统计。')+' 这是披露条件。'
  summary=sum+' s '+(sum>limit?'超过':'未超过')+' '+limit+' s，'+(sum>limit?'触发':'未触发')+'本项说明要求'
  duration=sum||1
 }else if(lesson===6){
  const diff=s.a-s.b
  const portable=s.kind===1
  title='背景噪声核对'
  detail='差值 '+diff+' dB'
  graphic=block(0,s.a*6,'#0064cc').replace('height="40"','height="15"')+
   block(0,s.b*6,'#0c908b').replace('y="12"','y="36"').replace('height="40"','height="15"')
  description=(portable?'以设备几何中心为球心，在半径 1 m 的半球面上核对至少 2、4、6、8、10、12 号位置。':'距地面 1.5 m，以设备几何中心垂直轴为轴，在半径 1 m 的水平圆周上至少核对 1、3、5、7 号位置。')+' 点号取自 GB/T 3767—2016 表 F.1。图示仅表示测量面，精确坐标查原表。'
  summary=(diff>=6?'达到':'未达到')+'背景噪声至少低 6 dB 的条件，仅核对此项'
  $('measurement').innerHTML=surface(portable)
 }else{
  if(lesson===4){
   signal=!s.mode||s.mode===3&&s.event
   name=s.event?'新发事件 B':'当前事件 A'
   description='示例中声音暂停和声音关闭作用于整个系统，均保留 1 m 视觉报警。已确认只影响当前激活的状态，切换到随后新发状态观察差异。'
   summary=['正常输出','定时暂停期间','无限期声音关闭期间','已确认当前状态后'][s.mode]
  }else{
   visual=signal=!s.event||s.latch&&s.event===1
   name=s.event?'触发事件已消失':'事件存在'
   description='依次选择三个步骤，对比触发事件消失后信号是否保留。本例在事件消失后执行复位。'
   summary=signal?(s.event?'事件已消失，栓锁信号保留':'当前触发事件存在'):'信号已停止'
  }
  title='输出状态'
  detail='1 m 观察位置'
  graphic=[visual,signal].map((v,i)=>block(i*302,296,v?'#cbe6ff':'#edf0f4')+'<text x="'+(148+i*302)+'" y="38" text-anchor="middle">'+['视觉','听觉'][i]+' · '+(v?'激活':'非激活')+'</text>').join('')
 }
 $('plot').innerHTML='<div class="row"><b>'+title+'</b><small>'+detail+'</small></div>'+svg(graphic+'<rect id="cursor" y="5" width="2" height="54" fill="#13263e"/>')+'<small id="timer"></small>'
 $('explain').textContent=description
 $('summary').textContent=summary
 $('banner').innerHTML=name+'<span>'+(visual?levels[level]+'优先级':level===3?'待评估':'无报警')+'</span>'
 $('output').textContent=level===3?'依据风险判定':signal?'听觉信号开启':'听觉信号停止'
 $('unit').style.setProperty('--alarm',visual?c:colors[3])
 $('lamp').hidden=!visual
 renderTime()
 refreshStudy()
}
function renderTime(){
 const ratio=Math.min(clock/duration,1)
 $('sweep').setAttribute('transform','translate('+ratio*268+' 0)')
 $('sweep').style.display=clock>0&&clock<duration?'':'none'
 if(lesson===3){
  const waiting=clock<state.a+state.b
  $('lamp').hidden=waiting
  $('banner').style.background=waiting?colors[3]:''
  $('banner').textContent=waiting?(clock<state.a?'事件发生 · 状态判定中':'已判定 · 等待报警信号'):'模拟事件 A　高优先级'
  $('output').textContent=waiting?'等待输出':'信号产生'
 }else $('banner').style.background=''
 if(lesson===1){
  $('output').textContent=pulses.some(([a,b])=>a<=clock*1000&&clock*1000<b)?'脉冲输出':'无脉冲'
 }
 $('cursor').setAttribute('x',ratio*598)
 $('cursor').style.display=lesson===2||lesson>3?'none':''
 $('lamp').style.opacity=lesson===0&&state.level!==2&&clock*state.hz%1>=state.duty/100?0.14:1
 labScene?.light()
 $('timer').textContent=[
 '',
 '蓝色为脉冲有效持续时间，空白为间隔',
 '从左至右，允许响应的时间逐渐增加',
 '状态延迟 '+state.a+' s　＋　信号产生延迟 '+state.b+' s',
 '听觉状态由文字模拟，不播放实际声音',
 '切换操作步骤，观察信号变化',
 '蓝色为测试声级，绿色为背景声级（含信息信号）'
 ][lesson]
 if(lesson===0||lesson===1||lesson===3)$('timer').textContent=clock.toFixed(2)+' / '+duration.toFixed(2)+' s　'+(lesson===3?(clock<state.a?'状态判定中':clock<state.a+state.b?'产生信号中':'信号产生'):lesson===1?'单群时序':'指示灯示意')
 $('play').textContent=lesson===6?'切换类别':lesson===2||lesson>3?'下一步 →':running?'Ⅱ　暂停':'▶　播放'
}
function tick(now){
 if(!running)return
 clock+=Math.min((now-last)/1000,0.1)*Number($('speed').value)
 last=now
 if(clock>=duration){running=false;clock=duration}
 renderTime()
 if(running)requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(lesson===6)return change('kind',1-state.kind)
 if(lesson===2||lesson>3){
  const k=lesson===2?'time':'event'
  state[k]=(state[k]+1)%(lesson===4?2:3)
  controls()
  return
 }
 if(clock>=duration)clock=0
 running=!running
 last=performance.now()
 if(running)requestAnimationFrame(tick)
 renderTime()
}
$('catalog').onclick=()=>{
 $('lab').classList.remove('expanded')
 $('workspace').classList.toggle('closed')
}
$('reset').onclick=()=>{start(lesson,lesson===6&&state.kind?'portable':'cart');labScene?.home()}
$('menu').onclick=e=>{
 const btn=e.target.closest('[data-lesson]')
 if(btn){start(+btn.dataset.lesson);if(innerWidth<=850)$('workspace').classList.add('closed')}
}
function change(key,value){
 state[key]=value
 if(lesson===6&&key==='kind')state.point=value?2:1
 if(key==='route')activePart=1
 if(key==='level')Object.assign(state,{hz:value?0.6:2,ms:150,gap:value?175:100})
 clock=0
 running=false
 controls()
}
function surface(portable){
 const title=portable?'半球测量面 · 便携监护仪':'水平圆周测量面 · 台车式超声仪'
 const y=portable?225:111
 const radius=portable?152:122
 const outline=portable?`
   <path d="M78 225 A152 152 0 0 1 382 225" fill="#d4eaff88" stroke="#0064cc" stroke-width="2"/>
   <path d="M230 73 Q90 225 230 267 Q370 225 230 73" stroke="#6ba8e5" fill="none" stroke-dasharray="5 4"/>`:`
   <path d="M108 111H67V294 M59 111H75 M59 294H75 M45 294H415" fill="none" stroke="#537693" stroke-width="1.6"/>
   <text x="78" y="207">1.5 m</text>
   <text x="230" y="316" text-anchor="middle">地面</text>`
 const device=portable?`
   <rect x="-39" y="-30" width="78" height="60" rx="7" fill="white" stroke="#8397af"/>
   <rect x="-32" y="-23" width="64" height="43" rx="4" fill="#17354b"/>
   <path d="M-28 0H-16L-10 -7L-5 10L1 -14L7 0H27" fill="none" stroke="#47e3c1" stroke-width="2"/>
   <rect x="-20" y="-34" width="40" height="6" rx="3" fill="#f35b5e"/>`:`
   <g stroke="#708aa4" stroke-width="2" fill="#f6f9fd">
   <circle cx="-30" cy="176" r="7"/>
   <circle cx="30" cy="176" r="7"/>
   <rect x="-36" y="86" width="72" height="79" rx="6"/>
   <rect x="-41" y="159" width="82" height="12" rx="5" fill="#677e99"/>
   <rect x="-31" y="28" width="62" height="73" rx="8"/>
   <path d="M-38 62H38L47 81H-47Z" fill="#aec6dc"/>
   <rect x="-24" y="74" width="48" height="4" rx="2"/>
   <rect x="-19" y="35" width="38" height="23" rx="2" fill="#243d53"/>
   <path d="M0 16V30" stroke-width="10"/>
   <rect x="-32" y="-26" width="64" height="45" rx="4" fill="#142b41"/>
   <path d="M0 -20L-20 6Q0 18 20 6Z" fill="#e6a463" stroke="none"/>
   <rect x="-25" y="112" width="14" height="39" rx="3" fill="#334c68"/>
   <rect x="-4" y="112" width="28" height="39" rx="3" fill="#a5b4c6"/>
   <path d="M9 127Q55 160 39 80" fill="none"/></g>`
 return `<svg viewBox="0 0 460 340" width="100%" role="img" aria-label="${title}" fill="#29425d" font-size="15">
  <text x="230" y="32" text-anchor="middle" font-weight="bold">${title}</text>
  ${outline}
  <g transform="translate(230 ${y})">
   <ellipse rx="${radius}" ry="42" fill="#0064cc12" stroke="#0064cc" stroke-width="2"/>
   ${device}
   <path d="M0 0H${radius}" stroke="#0064cc" stroke-width="2"/>
   <circle r="4" fill="#0064cc"/>
   <text x="68" y="-9">1 m</text>
  </g>
 </svg>`
}
$('settings').onclick=e=>{
 if(e.target.matches('button'))change(e.target.dataset.key,+e.target.dataset.value)
}
$('settings').oninput=e=>{
 const el=e.target
 if(el.tagName==='SELECT')return change(el.dataset.key,+el.value)
 state[el.dataset.key]=+el.value
 $(el.dataset.key+'Value').textContent=el.value+el.dataset.unit
 clock=0
 running=false
 update()
}
