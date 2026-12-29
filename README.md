# <img alt="" src="icons/alarm.svg" width="42" height="42" align="absmiddle"> Alarm Atlas

> [!IMPORTANT]
> **[MIT + Commons Clause 1.0](LICENSE)**
>
> 个人和企业均可免费使用、修改和分享。**禁止直接转售或换名出售**，也不得对价值全部或主要来自本软件功能的产品或服务收费。可以集成到有独立价值的商业产品中，前提是其价值并非全部或主要来自本软件。分发副本或实质性部分时，请保留版权声明和完整许可（含 Commons Clause）。
>
> Free to use, modify and share, including for internal business use. **No direct resale or rebranding for sale.** You may integrate this software into commercial products, but you may not charge for products or services whose value derives entirely or substantially from its functionality. Include the copyright and full license notices, including the Commons Clause, in copies or substantial portions.

中英双语医用报警系统实验室。页头可独立选择语言和试验依据。初次打开使用 YY 9706.108—2021，切换 English 保留当前设备、方法、点号和本页练习。

[安装应用](https://eliolai.github.io/medical-alarm-atlas/?install=1) · [Install the app](https://eliolai.github.io/medical-alarm-atlas/?lang=en&install=1) · [中文首页](https://eliolai.github.io/medical-alarm-atlas/) · [English · IEC 2.2](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22) · [声压级测点](https://eliolai.github.io/medical-alarm-atlas/?spl=cart) · [使用方法](#从现场布置开始)

Open [the ten-position cart setup](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&spl=cart) or [the portable setup](https://eliolai.github.io/medical-alarm-atlas/?lang=en&std=iec22&spl=portable). Choose a numbered microphone to see its distance and floor height. Select **All points & method** for a plan, a radial section and the assumptions. The language switch preserves the test edition. Examples are for training.

- 互动实验室提供视觉报警、听觉脉冲群、优先级分配、报警延迟、信号非激活、栓锁与复位、声压级测点七个实验。灯光播放时会闪烁，听觉信号用时序、包络和示意线谱表示，无声。
- 规则对照支持按关键词和条款号查找学习摘要。标准全景提供版本关系和主题导航。
- 资料检索可查中英文课程、仪器、记录字段和条款。源码和单文件均不含标准原件、课件、客户记录或其全文索引。

示例仅供培训。实际检验须核对标准原文、适用专用标准和产品风险管理文件。

## 安装与离线使用

打开[安装页](https://eliolai.github.io/medical-alarm-atlas/?install=1)，或在网页右上角选择「安装应用」。小屏幕显示向下箭头。使用普通浏览窗口，在首次联网时等候离线课程准备完成。安装后从系统应用列表、主屏幕或程序坞打开，可在独立窗口使用七个实验。

| 平台 | 安装入口 |
| --- | --- |
| Windows、Linux、ChromeOS 等桌面系统 | 在支持安装的 Chrome 或 Edge 中点击「安装应用」，也可用地址栏安装图标或浏览器菜单。 |
| Android | Chrome 菜单中的「安装应用」或「添加到主屏幕」。 |
| iPhone、iPad | 建议在 Safari 中点「共享」→「添加到主屏幕」。如有「作为网页 App 打开」，请开启后点「添加」。 |
| macOS | Safari 在 macOS Sonoma 或更新版本可通过「文件」→「添加到程序坞」安装，也可使用 Chrome 或 Edge。 |

应用启动时优先使用链接中指定的语言和标准。无显式设置时，应用会读取此浏览器曾保存的选择。浏览器或设备间不会自动同步。练习数据只在本页保留，离开前请导出 CSV。初次安装后请在应用内联网打开一次，特别是使用独立存储的系统。清理网站数据后需重新联网加载。外部标准链接需要网络。

Use the [install page](https://eliolai.github.io/medical-alarm-atlas/?lang=en&install=1) in a regular browser window. Install from Chrome or Edge, use **Share → Add to Home Screen** on iPhone or iPad, or **File → Add to Dock** in Safari on macOS Sonoma or later. Open the installed app online once to cache all seven labs. Export your worksheet before leaving. Availability and menu wording depend on the browser.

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

另需全文检索时，在项目目录以外保管授权副本。默认资料路径为项目的同级目录“项目名 本机资料”下的“资料”。安装 PyMuPDF，运行 `python -B index_sources.py` 生成外部索引和 `Alarm-Atlas-local.html`。已有索引可加 `--reuse`。仅本机资料版的中文检索页读取本机原件及讲者备注。

GitHub Pages 使用 `gh-pages` 分支根目录。运行 `python -B build_offline.py` 同时生成单文件和 `dist/` 发布目录。只将 `dist/` 的内容完整发布到该分支根目录，包含安装清单、图标、安装截图、`sw.js` 和 `.nojekyll`。原始标准、课件、记录和全文索引只在项目外的本机资料目录使用。

本机预览安装流程可运行 `python -B -m http.server 8080 --bind 127.0.0.1 --directory dist`，再访问 `http://127.0.0.1:8080/?install=1`。直接打开本地 HTML 只运行课程。修改白底矢量图标后，使用装有 ImageMagick 7 的 PowerShell 执行 `.\tools\export-icons.ps1`，再重新打包。

离线缓存仅覆盖当前应用目录清单中的公开文件。安装预览图无需预缓存。更新会保留打开的练习页面，新版本在下次打开时加载。深链接的测点、设备、标准与语言均由页面地址解析。

## 模型与资产

工作台、设备外壳、心电屏幕、仪表面板绘制、线缆表面、金属板、吸声材料纹理和照明复用了 [Medical EMC Atlas 的实验室代码](https://github.com/ElioLai/medical-emc-atlas/tree/949a87e29259a1c9e5bf2ca5e97e0b5057fcabd5/web/src/components/labs)。其 MIT 许可见 [vendor/emc-atlas.LICENSE.txt](vendor/emc-atlas.LICENSE.txt)。单文件版随附本项目的[完整许可](LICENSE)以及 Three.js 和 Medical EMC Atlas 的许可。

报警实验专用模型位于 `models/`。光电探测器、示波器、声级计、话筒阵列、支架、交错吸声尖劈和格栅地板根据培训示例重新建模。台车式超声仪参照课件第 35 页的外形独立建模，双屏扇形图由程序模拟。场景用米作内部单位。外壳尺寸、接线位置和仪器显示均为教学示意，不能据图复刻真实设备或出具检验结果。

日常运行和打包使用仓库内的 `vendor/emc-atlas.js`。仅在维护上游适配代码时，需要 Node.js 22.13 或更高版本和含固定提交的本地 EMC Atlas 仓库。执行 `node tools/import-emc.mjs "本地 medical-emc-atlas 仓库路径"` 重新提取资产。脚本读取固定提交，转换 TypeScript 并替换两个 Three.js 着色器标识符。

## 验证

安装 Python Playwright 并确保本机有 Edge，执行 `python -B verify.py` 检查三个窗口宽度的页面和交互。同时检查常规页面无需本机原件即可使用。

先生成单文件，再用 `python -B verify_study.py` 验证 WebGL、七课四层教学、测点切换、导出和单文件运行。

用 `python -B verify_models.py` 检查两种入口的镜头距离和投影比例、话筒位置、标尺、俯视、标注避让、场景资源释放与无 WebGL 兼容模式。

用 `python -B verify_editions.py` 检查三个版本的点号、三维话筒和标尺端点、语言切换、表格隔离与 CSV 导出。

用 `python -B verify_pwa.py` 在临时 Edge 配置中检查安装清单、白底图标、缓存范围与离线重启。加 `--online` 可对照当前 `dist/` 核验线上版本。测试不会在系统安装应用。
