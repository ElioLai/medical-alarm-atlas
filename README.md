# <img alt="" src="icons/alarm.svg" width="42" height="42" align="absmiddle"> Alarm Atlas

> [!IMPORTANT]
> **[MIT + Commons Clause 1.0](LICENSE)**
>
> 个人和企业均可免费使用、修改和分享。**禁止直接转售或换名出售**，也不得对价值全部或主要来自本软件功能的产品或服务收费。可以集成到有独立价值的商业产品中，前提是其价值并非全部或主要来自本软件。分发副本或实质性部分时，请保留版权声明和完整许可（含 Commons Clause）。
>
> Free to use, modify and share, including for internal business use. **No direct resale or rebranding for sale.** You may integrate this software into commercial products, but you may not charge for products or services whose value derives entirely or substantially from its functionality. Include the copyright and full license notices, including the Commons Clause, in copies or substantial portions.

中英双语医用报警系统实验室。页头可独立选择语言和试验依据。初次打开使用 YY 9706.108—2021，切换 English 保留当前设备、方法、点号和本页练习。

**离线下载 · Offline downloads**　[网页分享包 ZIP · 推荐转发](https://github.com/ElioLai/medical-alarm-atlas/releases/latest/download/Alarm-Atlas-HTML.zip) · [Windows EXE](https://github.com/ElioLai/medical-alarm-atlas/releases/latest/download/Alarm-Atlas.exe) · [单文件 HTML](https://github.com/ElioLai/medical-alarm-atlas/releases/latest/download/Alarm-Atlas.html) · [版本说明 · Release notes](https://github.com/ElioLai/medical-alarm-atlas/releases/latest)

[安装应用](https://eliolai.github.io/medical-alarm-atlas/?install=1) · [Install the app](https://eliolai.github.io/medical-alarm-atlas/?lang=en&install=1) · [中文首页](https://eliolai.github.io/medical-alarm-atlas/) · [English · IEC 2.2](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22) · [声压级测点](https://eliolai.github.io/medical-alarm-atlas/?spl=cart) · [使用方法](#从现场布置开始)

Open [the ten-position cart setup](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&spl=cart) or [the portable setup](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&spl=portable). Choose a numbered microphone to see its distance and floor height. Select **All points & method** for a plan, a radial section and the assumptions. The language switch preserves the test edition. Examples are for training.

- 互动实验室提供视觉报警、听觉脉冲群、优先级分配、报警延迟、信号非激活、栓锁与复位、声压级测点、预置与设置八个实验。灯光播放时会闪烁。演示动画默认静音，点「报警试听」可播放浏览器生成的教学示例，无需下载声音包。
- 规则对照支持按关键词和条款号查找学习摘要。标准全景提供版本关系和主题导航。
- 资料检索可查中英文课程、仪器、记录字段和条款。源码和单文件均不含标准原件、课件、客户记录或其全文索引。

示例仅供培训。实际检验须核对标准原文、适用专用标准和产品风险管理文件。

## 从实验进入概念辨析 · Case studies

保留 L1 入门、L2 布置、L3 原理、L4 整改。点讲解栏的「概念辨析」打开当前主题，顶部可换案例、切换语言。关闭后继续原实验。也可从规则对照、标准全景和资料检索进入。原有实验编号不变。

Open **Case study** in the lab guide. Change the topic or language inside the dialog and close it to continue at the same level. The four levels cover basics, setup, theory and corrective action.

| 实验与案例 · Direct links | 试一试 · Try this |
| --- | --- |
| [视觉报警](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=0&multi=1) · [Concurrent alarms](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=yy&lab=0&multi=1) | 在 1 m 逐条读三项状态，切到 4 m 撤去最高级，观察顶灯变化。<br>Read each condition at 1 m. At 4 m clear the highest priority and watch the light. |
| [报警、信息与提示](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=0&case=signals) · [Signal types](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=0&case=signals) | 切换电池显示的用途，比较报警、信息、提示和 Advisory。<br>Compare battery status, an alarm, a reminder and an advisory. |
| [预置与设置](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=7) · [Presets and settings](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=yy&lab=7) | 重置实验，将上限从 80 调至 85，模拟断电 30 s，再调用 A。<br>Reset the lab, change 80 to 85, simulate a 30 s interruption and recall A. |
| [信号非激活与复位](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=4) · [Acknowledgement and reset](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=yy&lab=4) | 确认 A 后触发 B，继续到复位实验。撤去 A 并复位，检查 B。<br>Acknowledge A and trigger B. Continue to reset, clear A, reset A and recheck B. |
| [洪泛与疲劳](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=2&case=fatigue) · [Flood and fatigue](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=2&case=fatigue) | 分别改变处理能力和操作者反应证据。<br>Vary handling capacity and evidence of desensitization independently. |
| [真假报警与行动时限](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=2&case=validity) · [Validity and action](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=2&case=validity) | 先判断有效触发，再判断行动时限和信号利弊。<br>Check the trigger, timing of clinical action and harm versus benefit. |
| [技术送达与接责](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=3&case=delivery) · [Delivery and responsibility](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=3&case=delivery) | 先模拟送达，再比较接责、拒绝、超时和断链。<br>Deliver a message and compare acceptance, rejection, timeout and link failure. |

[4 m 适用条件与 1 m 识别](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=0&case=distance) · [预置豁免与单套权限](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=7&case=preset) · [复位前提](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=5&case=reset)。规则依据随版本切换。IEC 2.2 增加的定义和案例在该版本下展开，旧版检索中的切换按钮会标明目标版本。

The control labs display output **states**. Use Visual alarms for light timing and Sounds for audible examples. Numeric examples use simulated inputs. They are not clinical settings or acceptance thresholds. Definitions from the 2020 amendment are identified under IEC Ed. 2.2.

## 报警声试听

[打开中文播放器](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=1&listen=1) · [Listen in English](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=1&listen=1)

打开「报警试听」即可使用「教学合成」。浏览器按需生成当前信号，网页、已安装应用和单文件版均可离线试听。请在非临床环境低音量播放。切换声音、关闭窗口或把页面切到后台会停止播放。

1. **听觉指针**　对比三种优先级的节奏。高优先级分为两轮，每轮先三声再两声。中优先级三声。低优先级示例用一个长脉冲。[逐声慢听高优先级](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=iec22&lab=1&listen=1&count=1) 保留每声的音高和脉宽，只延长停顿。编号随播放依次点亮。请切回「原速」核对示例时序。
2. **听觉图标**　听心跳、气泡、呼吸等七种类别线索。切到「组合音」保留当前类别，用高、中两种指针做对比，共 14 种组合。
3. **[表 3 演示](https://eliolai.github.io/medical-alarm-atlas/?lang=zh&std=yy&lab=1&listen=1&burst=2)**　参见 YY 9706.108—2021 第 6.3.3.1 条，正文第 10 页表 3「听觉报警信号的脉冲群的特征」、第 11 页表 4 及图 1。表 3 高优先级每群 10 声，第 5、6 声之间的群内间隔为 0.35–1.30 s。两群之间的 tb 为 2.5–15.0 s，从上一群末声的下降沿 90% 点量至下一群首声的上升沿 90% 点。中优先级每群 3 声，tb 为 2.5–30.0 s。低优先级每群 1 或 2 声，tb 大于 15 s 或不重复。选用时还需核对具体版本、脚注与适用专用标准。

   表 3 演示采用一组教学选值。高优先级默认 td 为 150 ms，x 为 100 ms，第 3、8 声后各停 350 ms，第 5 声后停 600 ms。每群有效跨度 3.40 s，默认群间期 2.5 s。播放总时长包含首尾包络。可选择不同 tb，波形的黄色区间会显示倒计时。中优先级预设 tb 为 5 s，低优先级示例不重复。
4. **实验参数**　在「听觉脉冲群」调整脉宽和间隔，或在 L3 调整边沿、基频与分量数。点「试听本组」以 15% 初始音量播放当前实验的一组脉冲。播放器和时序图共用脉冲起止点。波形还包含首尾起落沿，单群试听不演示群间期。

**依据与范围**　「教学合成」参考 [IEC 60601-1-8 Ed. 2.2](https://webstore.iec.ch/en/publication/67388) 附录 G 的时序、类别线索和组合方式。根据本机参考样音调整了指针基频、包络、脉冲起点、类别音的频谱和混音。附录 G 试听只播放单段，原速指参考样音的节奏，未包含 tb。示例基频约为 440 Hz（高）、216.7 Hz（中）、220 Hz（低），各有 5 个分量（含基频）。高优先级示例全长约 1.13 秒，普通短间隙约 20 ms。上述数值仅描述示例，实验参数独立按所选条款设置。图标由算法模拟，未做临床识别验证。波形纵轴按当前声音的峰值缩放。试听不改变课程所选依据，不能用于声压级测量或合规判定。

**耳机与同步**　播放无需麦克风。无声时请检查系统媒体输出、耳机音量和浏览器静音。播放器优先按浏览器输出时间戳更新波形与计数。若耳机出声偏晚，可在「耳机与音画同步」增加画面延时再重播。此设置只影响显示，刷新页面后恢复为零。

**原音出处与可选对照**　[ISO/TC 121/SC 3 公开资料目录](https://www.iso.org/committee/52012.html?view=documents)列出 **IEC 60601-1-8 auditory alarm signal files**。使用原始资料请遵循目录所列条件。本站合成音由代码生成，ISO 录音不随项目分发。本项目许可不覆盖外部资料。

「文件对照」可选择或拖入有权使用的 ZIP 声音包或 16 位 PCM WAV。切换音源时尽量保持同一类别和优先级。文件按名称分组，需自行核对来源。只在当前页面读取，不上传、不缓存。若使用项目外的资料库，可将同名 ZIP 放在「本机资料」下的「报警音」文件夹并运行 `python -B index_sources.py --reuse`。本机资料版的「本机原音」会直接读取该副本，仅供本机使用。

**Listening guide**　Open **Sounds → Synthesized** to hear three priority pointers, seven category cues and fourteen combinations, including offline. The examples are generated in the browser for teaching. [Count the ten high-priority pulses](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&lab=1&listen=1&count=1) with longer gaps at the original pitch. Switch to **Original** for the example timing. **Headphones and sync** lets you delay the cursor if the sound is late. [Table 3](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec21&lab=1&listen=1&burst=2) plays two high or medium bursts with a selectable interburst interval. Low plays once. See Tables 3 and 4 and Figure 1 in the selected edition. The Annex G examples play a single excerpt. In the pulse lab, **Play this burst** uses the current diagram and spectrum settings. The original recordings are listed in the [ISO catalogue](https://www.iso.org/committee/52012.html?view=documents). To compare, open **Your files** and choose an authorized ZIP or 16-bit PCM WAV. Files stay in memory in the tab. Listen at low volume outside clinical areas. Playback cannot establish sound pressure level or compliance.

## 离线使用与转发 · Offline copies

从上方任选一个文件下载即可。同事无法访问 GitHub 时，可把下载好的网页分享包直接发给对方。首次使用即可断网，外部标准网站需要联网。

- **转发给同事**　解压 `Alarm-Atlas-HTML.zip`，双击 `Alarm-Atlas.html` 或拖到 Edge、Chrome 中。压缩包只有网页和双语说明。也可以直接分享这个 HTML。
- **Windows 独立窗口**　将 `Alarm-Atlas.exe` 保存在本机，双击运行。它使用 .NET Framework 4.6.2 或更高版本和 [Microsoft Edge WebView2](https://learn.microsoft.com/zh-cn/microsoft-edge/webview2/concepts/distribution)。WebView2 无法启动时可选择在浏览器中打开。默认构建没有代码签名，单位限制运行时请用网页包。
- **分享与更新**　桌面版右上角「离线版」→「另存单文件网页」可生成干净的课程副本。更新前导出练习 CSV，关闭后替换文件。学习进度按 Windows 用户或浏览器本地保存，不与在线应用同步。网页换路径后可能需要重新选择。

For offline training, extract `Alarm-Atlas-HTML.zip` and open `Alarm-Atlas.html` in a desktop browser. Windows users with .NET Framework 4.6.2+ and WebView2 can also open the unsigned `Alarm-Atlas.exe`. Select **Offline → Save HTML copy** to share the course without personal data. Export worksheets before closing. Replace the file to update it. Progress stays local to each app or browser.

## 安装与离线使用

打开[应用与离线管理](https://eliolai.github.io/medical-alarm-atlas/?install=1)，或点右上角「安装应用」。从主屏幕或应用列表打开后，同一位置显示「应用」。小屏幕可能只显示图标。首次安装后，在应用内联网打开一次，等面板显示「离线可用」再去没有网络的场地。

| 平台 | 安装入口 |
| --- | --- |
| Windows、Linux、ChromeOS 等桌面系统 | 在支持安装的 Chrome 或 Edge 中点击「安装应用」，也可用地址栏安装图标或浏览器菜单。 |
| Android | Chrome 菜单中的「安装应用」或「添加到主屏幕」。 |
| iPhone、iPad | 建议在 Safari 中点「共享」→「添加到主屏幕」。如有「作为网页 App 打开」，请开启后点「添加」。 |
| macOS | Safari 在 macOS Sonoma 或更新版本可通过「文件」→「添加到程序坞」安装，也可使用 Chrome 或 Edge。 |

### 断网与更新

- 「在线」和「离线」表示当前连接状态。「离线可用」表示八个实验、三维模型及中英文课程已经通过本机校验。缓存不完整时，联网后会自动修复，也可以点「检查并修复」。外部标准网站仍需网络。
- 启动、恢复联网或距上次检查超过一小时后回到前台，应用会检查更新。面板显示版本标识和本次打开期间的检查时间，也可以手动点「检查更新」。
- 新版完整下载后，演示可继续。点「启用新版」刷新当前窗口，其他窗口会提示自行刷新。也可以先导出练习，再关闭所有 Alarm Atlas 窗口，重新打开即可使用已下载的新版。若首次从旧版过渡时仍是旧界面，请联网重新打开。

### 继续上次的学习

- 从普通首页或应用图标进入可继续上次实验。按标准和实验分别记住 L1–L4、当前组件、演示参数及答题选择。辨析题只保留预设选项和演示数值。点「重做本题」可单独清除该题的选择。模拟授权身份不会随进度恢复。声压级实验还会区分台车与便携设备的测点，保留适用的中心高度。重新进入时演示暂停。
- 有效的链接参数优先，方便分享指定的语言、标准、实验、设备、测点和高度。点「重置实验」可恢复本次实验的默认设置。切换浏览器、设备或独立存储空间时进度不会自动同步。清除网站数据会移除进度和离线文件。存储受限时仅在本页保留选择。
- 手填读数、备注和检索词不写入学习进度。关闭或刷新页面前请导出练习 CSV。主动启用新版时若有未导出的练习，可点「先查看练习」返回原表单。

Open the [app panel](https://eliolai.github.io/medical-alarm-atlas/?lang=en&install=1) and wait for **Ready offline** before disconnecting. **Check for updates** checks the release and repairs missing files when online. Select **Update now** when the lesson is finished. Other windows remain open. Your last lab, level and setup are saved in this browser, with separate choices for each edition. Shared links override saved settings. Export worksheets as CSV before you close or reload the page.

## 从现场布置开始

1. 在「视觉报警」中选择「观察视角」，切换 1 m 和 4 m。观察镜头沿显示面法线移动，窗口不变时视场角固定。点「返回全景」后，分别聚焦光电探测器和示波器，看感光面、线缆和 CH1 波形。观察距离与光电探头间距分别表示。
2. 在「听觉脉冲群」左上方切换驱动法与声学法。驱动法展示差分采集和示波器，声学法展示消声室、测量话筒和波形输出。声学采集图中的 1 m 为布置示例。接线、仪器和工装仅帮助理解采集路径。
3. 在「声压级测点」切换设备和版本，点测点编号移动声级计。选择「阵列示意」查看多话筒工装，黄色套环标出当前测点。用「俯视」查看方向，用「全部测点与起算依据」核对坐标与剖面。点号随依据变化。
4. 「记录练习」提供逐脉冲、逐间隔和逐点输入。声压级页按优先级与音量分组。等权演算没有环境和背景等修正，不能作为正式结果。数据只在当前页面内保留，导出 CSV 会标记为教学练习。

L1 介绍组件作用，L2 讲布置与记录，L3 用图形解释原理，L4 根据现象选择排查方向并查看复测步骤。点击模型、标注或组件名称可以选择组件。场景右下角的「聚焦」在四层教学和放大场景内都可使用。

拖动旋转，右键或按住 Shift 拖动平移，滚轮和双指捏合缩放。「标注」控制引线与尺寸。「俯视」使用正交投影。键盘焦点在画布内时，方向键旋转，+ 和 − 缩放，Home 复位。固定观察视角下先返回全景再自由调整。

## 测量依据与模型假设

培训课件第 33–36 页用于理解场地、设备及方位。记录字段以对应版次的英文 TRF 为依据。课程为教学摘要，未覆盖并列标准和专用标准的全部要求。

| 依据 | 非移动 / 移动设备 | 可携带设备 |
| --- | --- | --- |
| [YY 9706.108—2021](https://std.samr.gov.cn/hb/search/stdHBDetailedCNF?id=BFEAFC933D045285E05397BE0A0A7BFB) 6.3.3.2 | 1、3、5、7。话筒离地 1.5 m，从设备几何中心的垂直轴水平量 1 m | 2、4、6、8、10、12。以设备几何中心为球心，空间半径 1 m |
| [IEC 60601-1-8 Ed. 2.1](https://webstore.iec.ch/en/publication/2597) 6.3.3.2 | 同四点和高度，圆半径按距设备表面平均 1 m 确定 | 同六点和 1 m 球面半径 |
| [IEC 60601-1-8 Ed. 2.2](https://webstore.iec.ch/en/publication/67388) 6.3.3.2 与 [TRF H](https://webstore.iec.ch/en/publication/68242) | 含传达部件的设备落地。B.1 至少 1–10 号，按传达部件的几何中心定位。大型部件需检查净距并选半径 | 同样核对十点、传达部件、半径和 A 计权、F 时间计权的最大声级 |

- **F.1 便携设备。** [GB/T 3767—2016](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=222720EC99E89B1D613B25594D6AB0E5) 和 [ISO 3744:2010](https://www.iso.org/standard/52055.html) 的测量面背景见各自的附录 F。ISO 表 F.2 不列 r = 1 m 的系数。示例将低四点放在离地 1.5 m 处，10、12 号相对球心上升约 0.71 m，以球面关系推算水平距离。球心默认离地 1.5 m，可切换 1.00 m 或 0.82 m 观察变化。此处是几何演算，不能作为标准给定的固定支架高度或原表坐标。
- **IEC 2.1 台车。** 本模型用矩形外廓的四个轴向间隙估算均值。圆半径为 1 m 加上宽深之和的四分之一。实物需核对真实表面。
- **IEC 2.2。** 教学示例将整机视为传达部件。单反射面下 d₀ 按 ISO 3744:2010 图 1 a) 从地面投影中心计算。d₀ 大于 0.5 m 时，本例用传达部件几何中心到外廓角的距离估算净距，按规定系列选择能保证至少 0.5 m 净距的半径。台车示例 2 m，监护仪示例 1 m。先界定实物边界再定半径。B.1 系数有舍入，模型保留方位和高度比，将水平投影调整到名义球面。
- 点 P 对应话筒参考点，O 为圆心或球心，S 为矩形外廓的表面示意。俯视图向右 +X、向上 +Y，设备正面朝 −Y。H 是离地高度，ρ 是水平投影长度。CSV 的演示坐标与手填读数分开。
- 2020 版的听觉信号实验区分表 3、4 路径和附录 G 的听觉指针。声学频谱验证的 1 m 或预期操作者位置与声压级测面分开解释。

## 离线运行与本机查阅

三维场景使用随附的 Three.js 0.160.1（见 vendor/three.LICENSE.txt）。没有 WebGL 时可用面板和测面简图。运行 `python -B build_offline.py` 生成独立的 `Alarm-Atlas.html`，只包含课程和教学检索，不携带本地资料。直接打开 `index.html` 可运行源码版。

另需全文检索时，请在项目目录以外保管授权副本。默认资料目录为项目的同级目录“项目名 本机资料”下的“资料”。本地安装 PyMuPDF 后，首次运行 `python -B index_sources.py --sources <YY文件名> <IEC2.1文件名> <培训课件文件名> <IEC2006文件名>`，按顺序传入目录内的文件名。已有索引时，直接运行 `python -B index_sources.py` 沿用本机文件顺序重新索引，或加 `--reuse` 只更新查阅页面。原件、索引和 `Alarm-Atlas-local.html` 都留在项目外。

GitHub Pages 使用 `gh-pages` 分支根目录。运行 `python -B build_offline.py` 同时生成单文件和 `dist/` 发布目录。只将 `dist/` 的内容完整发布到该分支根目录，包含安装清单、图标、安装截图、`sw.js` 和 `.nojekyll`。原始标准、课件、记录和全文索引只在项目外的本机资料目录使用。

本机预览安装流程可运行 `python -B -m http.server 8080 --bind 127.0.0.1 --directory dist`，再访问 `http://127.0.0.1:8080/?install=1`。直接打开本地 HTML 只运行课程。修改白底矢量图标后，使用装有 ImageMagick 7 的 PowerShell 执行 `.\tools\export-icons.ps1`，再重新打包。

发布前先暂存要提交的源码与安装预览，再执行 `python -B verify_public.py`。它检查暂存区的实际内容、14 个公开文件和 9 个离线文件的校验值。安装预览不占用课程缓存。离线缓存和清理操作仅限本应用目录。

## 模型与资产

工作台、设备外壳、心电屏幕、仪表面板绘制、线缆表面、金属板、吸声材料纹理和照明复用了 [Medical EMC Atlas 的实验室代码](https://github.com/ElioLai/medical-emc-atlas/tree/949a87e29259a1c9e5bf2ca5e97e0b5057fcabd5/web/src/components/labs)。其 MIT 许可见 [vendor/emc-atlas.LICENSE.txt](vendor/emc-atlas.LICENSE.txt)。单文件版随附本项目的[完整许可](LICENSE)以及 Three.js 和 Medical EMC Atlas 的许可。

报警实验专用模型位于 `models/`。光电探测器、示波器、声级计、话筒阵列、支架、交错吸声尖劈和格栅地板根据培训示例重新建模。台车式超声仪参照课件第 35 页的外形独立建模，双屏扇形图由程序模拟。场景用米作内部单位。外壳尺寸、接线位置和仪器显示均为教学示意，不能据图复刻真实设备或出具检验结果。

日常运行和打包使用仓库内的 `vendor/emc-atlas.js`。仅在维护上游适配代码时，需要 Node.js 22.13 或更高版本和含固定提交的本地 EMC Atlas 仓库。执行 `node tools/import-emc.mjs "本地 medical-emc-atlas 仓库路径"` 重新提取资产。脚本读取固定提交，转换 TypeScript 并替换两个 Three.js 着色器标识符。

### 生成离线分发文件 · Packaging

在安装了 .NET Framework 的 Windows 开发机上运行 `python -X utf8 -B tools/build_portable.py`。首次打包从 NuGet 获取指定版本的 Microsoft WebView2 SDK 并核对摘要。保留 SDK 缓存后，追加 `--offline` 即可离线重建。无需在接收者电脑上安装 Python 或 SDK。

`离线分发/` 仅生成 EXE、单文件网页和网页压缩包，不入库。打包使用公开课件，不读取本机资料目录。请勿分发开发目录、资料库或全文索引。

运行 `python -X utf8 -B tools/verify_portable.py` 可在临时配置中验证网页包与实机程序，需 Edge、WebView2、Playwright 和 pywin32。加 `--chrome` 可在 Chrome 中复查网页包。仅检查打包内容时加 `--files-only`。

## 验证

安装 Python Playwright 并确保本机有 Edge，执行 `python -B verify.py` 检查三个窗口宽度的页面和交互。同时检查常规页面无需本机原件即可使用。

先生成单文件，再用 `python -B verify_study.py` 验证 WebGL、八课四层教学、测点切换、导出和单文件运行。

用 `python -B verify_models.py` 检查两种入口的镜头距离和投影比例、话筒位置、标尺、俯视、标注避让、场景资源释放与无 WebGL 兼容模式。

用 `python -B verify_editions.py` 检查三个版本的点号、三维话筒和标尺端点、语言切换、表格隔离与 CSV 导出。

用 `python -B verify_sounds.py` 验证 24 种合成输出、脉冲起点、频率分量、组合音、原速与逐声慢听的十声输出、表 3 双群间期和 90% 交点、显示延迟、实验参数联动、ZIP / WAV 对照、双语播放控制和离线隐私。加 `--online` 使用内存测试信号检查线上播放器。加 `--private` 单独在本机资料版核对 24 段音频，不连接网站。

用 `python -B verify_pwa.py` 在临时 Edge 配置中检查安装条件、离线重启、损坏修复、下载失败与重试，以及两个窗口切换版本时的练习保护。测试不会在系统安装应用。

用 `python -B verify_progress.py` 验证原有实验的参数、标准切换、链接优先级、练习隐私及存储受限时的恢复。两个脚本均支持 `--online`，仅对本地测试站模拟发布故障和版本切换。

用 `python -B verify_concepts.py` 检查并发报警、非激活作用范围、混合栓锁、断电与调用、权限、七个辨析案例和窄屏显示。加 `--online` 检查已发布的同版页面和离线深链接。
