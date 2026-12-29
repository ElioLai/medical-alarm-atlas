# Alarm Atlas

> [!IMPORTANT]
> **[MIT + Commons Clause 1.0](LICENSE)**
>
> 个人和企业均可免费使用、修改和分享。**禁止直接转售或换名出售**，也不得对价值全部或主要来自本软件功能的产品或服务收费。可以集成到有独立价值的商业产品中，前提是其价值并非全部或主要来自本软件。分发副本或实质性部分时，请保留版权声明和完整许可（含 Commons Clause）。
>
> Free to use, modify and share, including for internal business use. **No direct resale or rebranding for sale.** You may integrate this software into commercial products, but you may not charge for products or services whose value derives entirely or substantially from its functionality. Include the copyright and full license notices, including the Commons Clause, in copies or substantial portions.

医用报警系统互动学习工具。以 YY 9706.108—2021 为主线，提供 IEC 60601-1-8 Ed 2.1 对应主题的查阅入口。

[在线打开 Alarm Atlas](https://eliolai.github.io/medical-alarm-atlas/) · [查看使用方法](#从现场布置开始)

在线版包含七项互动实验、四层教学、记录练习与课程检索。需要在本机查阅标准和课件时，下载仓库并解压，用 Edge 或 Chrome 打开 `index.html`，无需安装依赖或启动服务。

- 互动实验室提供视觉报警、听觉脉冲群、优先级分配、报警延迟、信号非激活、栓锁与复位、声压级测点七个实验。灯光播放时会闪烁，听觉信号用时序、包络和示意线谱表示，无声。
- 规则对照支持按关键词和条款号查找学习摘要。标准全景提供版本关系和主题导航。
- 资料检索依赖本地私有资料。仓库不包含标准、课件或原文索引。使用有权查阅的副本，按 `index_sources.py` 中的文件名放入 `资料` 文件夹，安装 PyMuPDF 后运行 `python -B index_sources.py` 即可在本地建立索引。课件页码对应 67 页版本。

示例仅供培训。实际检验须核对标准原文、适用专用标准和产品风险管理文件。

## 从现场布置开始

1. 在「视觉报警」中选择「观察视角」，切换 1 m 和 4 m。观察镜头沿显示面法线移动，窗口不变时视场角固定。点「返回全景」后，分别聚焦光电探测器和示波器，看感光面、线缆和 CH1 波形。观察距离与光电探头间距分别表示。
2. 在「听觉脉冲群」左上方切换驱动法与声学法。驱动法展示差分采集和示波器，声学法展示消声室、测量话筒和波形输出。声学采集图中的 1 m 为布置示例。接线、仪器和工装仅帮助理解采集路径。
3. 在「声压级测点」对比[台车式超声仪的水平圆周](https://eliolai.github.io/medical-alarm-atlas/?spl=cart)和[便携监护仪的半球](https://eliolai.github.io/medical-alarm-atlas/?spl=portable)。非移动和移动设备组用一台移动式超声仪举例，四个脚轮落地，测量圆周位于距地 1.5 m 处。可携带设备组以设备几何中心为球心。点编号移动声级计，点「阵列示意」查看多话筒工装，黄色套环对应所选位置。俯视对照点号，斜视查看高度，也能在 L2 点选编号。点号方向参照课件插图，架设时核对适用标准的尺寸和原坐标表。
4. 「记录练习」提供逐脉冲、逐间隔和逐点输入。声压级页按优先级与音量分组。等权演算没有环境和背景等修正，不能作为正式结果。数据只在当前页面内保留，导出 CSV 会标记为教学练习。

L1 介绍组件作用，L2 讲布置与记录，L3 用图形解释原理，L4 根据现象选择排查方向并查看复测步骤。点击模型、标注或组件名称可以选择组件。场景右下角的「聚焦」在四层教学和放大场景内都可使用。

拖动旋转，右键或按住 Shift 拖动平移，滚轮和双指捏合缩放。「标注」控制引线与尺寸。「俯视」使用正交投影。键盘焦点在画布内时，方向键旋转，+ 和 − 缩放，Home 复位。固定观察视角下先返回全景再自由调整。

以 YY 9706.108—2021 第 6 章为主线，IEC 60601-1-8 Ed 2.1 为英文对照。课件第 18–24、25–32、33–37 页分别用于视觉、时域与频谱、声级测量。录入字段参考中文过程模板、英文测量表和实际记录的表头。2020 年 IEC TRF 仅作为字段及版本差异提示，未据此推定新版标准要求。原始样品信息和实测值不进入程序。

三维场景使用随附的 Three.js 0.160.1（见 vendor/three.LICENSE.txt）。没有 WebGL 时可用面板和测面简图。运行 `python -B build_offline.py` 生成独立的 `Alarm-Atlas.html`，只包含课程和教学检索，不携带本地资料。演讲者备注按幻灯片关联关系加入本地检索。

GitHub Pages 使用 `gh-pages` 分支根目录。更新线上版本时，从 `main` 重新打包并验证，将生成的单文件作为该分支的 `index.html` 发布，保留 `.nojekyll`。原始标准、课件、记录和全文索引只在本机使用。

## 模型与资产

工作台、设备外壳、心电屏幕、仪表面板绘制、线缆表面、金属板、吸声材料纹理和照明复用了 [Medical EMC Atlas 的实验室代码](https://github.com/ElioLai/medical-emc-atlas/tree/949a87e29259a1c9e5bf2ca5e97e0b5057fcabd5/web/src/components/labs)。其 MIT 许可见 [vendor/emc-atlas.LICENSE.txt](vendor/emc-atlas.LICENSE.txt)。单文件版随附本项目的[完整许可](LICENSE)以及 Three.js 和 Medical EMC Atlas 的许可。

报警实验专用模型位于 `models/`。光电探测器、示波器、声级计、话筒阵列、支架、交错吸声尖劈和格栅地板根据培训示例重新建模。台车式超声仪参照课件第 35 页的外形独立建模，双屏扇形图由程序模拟。场景用米作内部单位。外壳尺寸、接线位置和仪器显示均为教学示意，不能据图复刻真实设备或出具检验结果。

日常运行和打包使用仓库内的 `vendor/emc-atlas.js`。仅在维护上游适配代码时，需要 Node.js 22.13 或更高版本和含固定提交的本地 EMC Atlas 仓库。执行 `node tools/import-emc.mjs "本地 medical-emc-atlas 仓库路径"` 重新提取资产。脚本读取固定提交，转换 TypeScript 并替换两个 Three.js 着色器标识符。

## 验证

安装 Python Playwright 并确保本机有 Edge，执行 `python -B verify.py` 检查三个窗口宽度的页面和交互。存在本地索引时还会检查全文检索。

先生成单文件，再用 `python -B verify_study.py` 验证 WebGL、七课四层教学、测点切换、导出和单文件运行。

用 `python -B verify_models.py` 检查两种入口的镜头距离和投影比例、话筒位置、标尺、俯视、标注避让、场景资源释放与无 WebGL 兼容模式。
