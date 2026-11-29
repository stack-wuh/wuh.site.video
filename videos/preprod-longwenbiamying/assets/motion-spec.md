# 《龙文鞭影》短片 · 动效规范 v1（Motion Spec）

> 2026-11-29 ｜ 动效 ｜ 正片 1800f / 60.0s / 30fps / 1920×1080 / sRGB ｜ 23 镜 · 四幕
> 输入：`storyboard-v1.md`（帧数与镜序唯一真源）、`brief.md`（情绪曲线）、`script-v1.md`（文案与停顿）、`art-direction.md` v2（色彩 / 材质 / 字阶 / 资产口径）。
> 覆盖：**23/23 镜 × 入场 / 持续 / 出场 / 转场四格，无空格**；数据镜（s11 / s16）标滚动落定；确定性 seed 表见 §6.2。
> 令牌前缀 `LW-`（LongWen）；品牌基元直接复用 `brand/motion.ts` 与 `brand/film-kit`，不复制、不改值。
> **一句话**：纸不动，光在动；字不飞，墨在渗。全片只有两种速度——**呼吸**与**心跳**。

> **上游镜号差异（必读）**：同目录同时存在两版结构——`storyboard-v1.md` 的 **23 镜**，与 `art-direction.md` v2 的 **33 镜资产表**。本规范以 **23 镜分镜为帧真源**；美术资产只按视觉事件引用其 `G/F/X` 编号，不引用其镜号。正式制作前由 Lead 统一 `shots-manifest.json`，一切以 manifest 为准；本文件不回写分镜。

---

## 0. 总则

### 0.1 六条动效基调

1. **一束光，一个运动源**：所有入场从左上（x<0, y<0）来，所有投影向右下 135°；同一镜内只有一个"主动作"，其余是呼吸与微尘。
2. **慢镜不静止**：固定镜常驻 `LW-BREATHE`（amp 0.5，±3px / 120f）与 `LW-DUST-*`；静止＝纸在呼吸，不是画面死了。
3. **快镜不花哨**：第三幕的快靠"切、位移、弹入"，不靠旋转 / 翻转 / 缩放乱飞；单镜运动元素 ≤ 12，粒子 ≤ 36。
4. **转场是纸的呼吸，不是特效**：全片零白闪、零故障 glitch、零 3D 翻页；叠化用"双端纸色 dip"实现（§3.4），因为逐镜渲染链路没有跨镜图层。
5. **凡量必滚，标识不滚**：s11 的 `2000`、s16 的 `1:2000` 必须滚动落定；镜号 / 年份 / 书名是身份，不滚。落定帧对音点（§1.5）。
6. **确定性是动效的一部分**：禁 `Math.random()` / `Date.now()` / 渲染期网络；随机只走 `random(seed)`；周期运动只用 `sin / cos`。同 bundle、同帧，必须同像素。

### 0.2 口径与边界

- **时间**：30fps；令牌时长一律以帧计；镜内组件只拿局部帧（Sequence 已裁切），禁止再减幕起点。
- **帧真源**：23 镜合计 1800f（对账见 §1.1）。分镜帧窗不动，动效只在窗口内编排。
- **brief 的"平均镜长"是情绪目标，不是分镜事实**：分镜实际 Act1 90f / Act2 67.5f / Act3 77.1f / Act4 90f，与 brief 的 90 / 60 / 45 / 120 有差。本片用**镜内事件密度**与**运镜幅度**实现快慢，不改镜长；差值在 §1.1 逐行说明。
- **色**：纸 `#F5F0E8`（非纯白）、暖黑 `#0F0E0C`（非纯黑）、墨 `#2B2620`、朱 `#7A1F16`、金 `#E9D9AE`。朱全片仅两处（s02 问号、s07 韵脚点）；黑场零朱（唯一例外：s02 问号，seal 内芯 + paper 1px 外描边，面积 ≤0.4%，见 §5 s02）；金只做光（光尘 / 光弧 / 光桥），不做文字与填充。
- **平面**：有字平面偏角 ≤8°；不做环绕、不做 3D 翻页、不做纸张卷曲；"推拉"是平面缩放，"升降"是 translateY 等效，"摇"是 translate + ≤0.3° 微旋。
- **转场不占帧数**：只占镜内首 / 尾窗口，不改 `durationFrames` 与 `startFrame`；镜边界帧号不动。
- **字幕不是动效主角**：字幕淡入 6f / 淡出 6f，不弹跳、不打字机、不做逐字动画。

### 0.3 实现基元白名单

`interpolate`（必须 clamp，`inputRange` 严格递增）、`spring`、`Easing.bezier / cubic`、CSS `opacity / transform / filter / maskImage`、SVG `strokeDasharray / strokeDashoffset`、`random(seed)`、`Math.sin / cos`、`mixBlendMode: screen / multiply`、`fontVariantNumeric: tabular-nums`。

**禁用**：`Math.random`、`Date`、`performance`、`requestAnimationFrame`、CSS `transition / animation`、`feTurbulence`（跨平台不确定）、全屏动态 `radial-gradient`（Chrome 崩溃）、大面 `filter: blur`（>12px 且覆盖全屏）、跨镜图层、逐镜调色。

### 0.4 图层与合成顺序

每镜自包含、不透明底，自下而上：

1. `ShotShell`（bg `#0F0E0C`）→ 2. G 底图（2–6% 视差）→ 3. F 构图件（纸色归一 + multiply）→ 4. X 代码层（字 / 问号 / 鞭 / 光 / 图表 / UI）→ 5. `DustField` 光尘 → 6. `CaptionInk` 字幕 → 7. 转场遮罩（dip overlay）。

装配层只做 manifest 遍历 + `ShotShell`；**禁止在装配层叠全片视觉 overlay**——单镜独立渲染必须自带完整像素。

### 0.5 记号

`f` = 镜内局部帧；`F` = 全片帧；`D` = 令牌时长；`A→B` = 区间；`±` = 参数区间；`[x]` = 可选参数；所有"起 / 落"帧默认含端点，落定后至少留 6f（数据 8f）静止。

---

## 1. 全局节奏曲线

### 1.1 幕 → 情绪 → 平均镜长

| 幕 | 帧窗 | 时长 | 情绪 | 镜数 | 分镜均长 | brief 目标 | 差值怎么补 | 事件密度 | 主网格 | 镜头语言 | 速度形态 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Act 1 冷启 | 0–360 | 12s | 疏离 → 好奇 | 4 | 90f | 90f | 一致 | 0.8–1.2 /s | 呼吸 30f | 固定 + 微推 + 横移 + 拉 | 长衰减，末段归零 |
| Act 2 拆解 | 360–900 | 18s | 被点亮 → 渐入 | 8 | 67.5f | 60f | 7 个 72f + 1 个 36f；靠 s07/s08 的 24f 节拍与 s12 的 36f 冲刺补速 | 2.0–3.0 /s | 信息 24f | 推 / 拉 / 摇 / 移 / 跟 + 特写 | 阶梯上升，两次换挡 |
| Act 3 击中 | 900–1440 | 18s | 意外 → 会心 | 7 | 77.1f | 45f | **快在镜内不在镜长**：s14 一组 0.8s（24f）×4 组、s12 镜内 4 拍、s18 12 卡齐飞；切点与弹入填满 | 4.0–5.0 /s（峰值 s14） | 信息 24f + 半拍 | 快切 / 缓推 / 摇 / 卡片阵列 | 尖峰后缓降，s19 收暖 |
| Act 4 收束 | 1440–1800 | 12s | 安静 → 余味 | 4 | 90f | 120f | 镜长不拉长，改用"留白 + 低幅运镜 + 长淡"制造慢；一镜仍只做一件事 | 0.5–0.8 /s | 呼吸 30f | 固定微推 + 拉 + 光 | 平线，末端落黑 |

**帧数对账**：Act1 `4×90 = 360`；Act2 `7×72 + 36 = 540`；Act3 `6×72 + 96 + 84 = 540`；Act4 `4×90 = 360`；合计 **1800f**。

**事件密度**定义：每秒可感知的"落定 / 弹入 / 切换 / 点亮"次数，不是镜数。Act1 只有书名四字与书的一次浮现；Act3 的 s14 在 3.2s 内有 4 个切点 + 4 次标签弹入 + 4 次信息提示，密度 5.0/s；Act4 的 s20 只有热气与一次微推，密度 0.3/s。

**三条速度纪律**：

1. 每幕必须有加速段 + 减速段；镜内至少一次 ease-in-out，禁止全程匀速（dust / wave 循环除外）。
2. 相邻镜"运动幅度"差 ≤2 级（0–3）；仅 360f 与 1440f 两处允许 3 级断崖——它们是叙事换气口。
3. 落定后必须留白：普通落定 ≥6f，数据落定 ≥8f；留白期内只允许呼吸 / 微尘，不允许新的主运动。

### 1.2 全片节奏波形（3s 一格，共 20 格）

```text
秒    0   3   6   9   12  15  18  21  24  27  30  33  36  39  42  45  48  51  54  57  60
波    ▂   ▄   ▃   ▂   ▅   ▅   ▆   ▇   ▅   ▅   █   █   ▇   ▆   ▅   ▄   ▂   ▃   ▅   ▁
事件  书  拆字 明  拉远 白切 马  四字 鼓点 浮字 对仗 抽屉 撞碎 蒙太 积木 密度 索引 桌面 伸手 化鞭 黑场
```

- **峰 1（21–24s，s08）**：全片第一个节奏高点——鼓点 + 整块弹跳，但仍是"纸上的节奏"，不是 MV。
- **峰 2（30–36s，s12→s14）**：全片最快——36f 的三书比较接 4 组 0.8s 蒙太奇；信息密度峰值。
- **峰 3（54–57s，s22）**：收束前最后一道光——弦乐渐强 + 马远去，是"余味"不是"高潮"。
- **谷 1（9–12s，s04）**：拉远至书架，书小到几乎看不见；声音也退到只剩环境。
- **谷 2（57–60s，s23）**：黑场片名；动效只剩呼吸与 1% 光尘。

### 1.3 时间网格

| 网格 | 周期 | 使用幕 | 规则 |
|---|---|---|---|
| `LW-GRID-BREATH` 呼吸格 | 30f（1.0s） | Act1、Act4 | 90f 镜 = 3 个呼吸；入场 / 出场各吃 0.5 个呼吸；微格 10f |
| `LW-GRID-INFO` 信息格 | 24f（0.8s，75 BPM 的拍） | Act2、Act3 | 72f 镜 = 3 拍；96f = 4 拍；36f = 1.5 拍；84f = 3.5 拍 |
| `LW-GRID-MICRO` 微格 | 6f（0.2s） | 全片 | 所有"弹入 / 落定 / 标签 / 下划线"必须落在 6f 整数倍；切点也全部是 6f 整数倍 |

- **音乐建议**：若 BGM 取 **75 BPM**，全片正好 75 拍（1800/24），s14 的 0.8s 一组就是 1 拍；若作曲另定，**以帧锚点为准**，网格只约束动效内部，不反过来改分镜。
- **拍的在场与缺席**：Act2/Act3 卡拍（信息在拍上落）；Act1/Act4 骑在拍间（呼吸格 30f 与 24f 不同源）——这是"热闹是拍的，安静是拍外的"。
- **切点网格核对**：`0, 90, 180, 270, 360, 432, 504, 576, 648, 720, 792, 864, 900, 972, 1068, 1140, 1212, 1284, 1356, 1440, 1530, 1620, 1710, 1800` 全部为 6f 整数倍；Act3 切点整体骑在半拍上（900 = 37.5 拍），到 1440 落回整拍（60 拍）——**错位起手、整拍收束**。

### 1.4 镜头语言 → 情绪映射

| 情绪 | 镜头语言 | 运动幅度 | 禁用 |
|---|---|---|---|
| 疏离 / 冷 | 固定、超慢推、缓拉 | 0–1 | 任何快切、弹入、旋转 |
| 好奇 / 被点亮 | 缓推、横移、轻摇 | 1 | 手持感、变焦抖动 |
| 压迫 / 张力 | 固定 + 微颤、极慢拉 | 0.5–1 | 环绕、俯冲 |
| 快 / 密集 | 快切、微推、卡片阵列 | 1–2 | 甩镜、zoom blur、故障 |
| 会心 / 暖 | 横移、光桥、慢拉 | 1–2 | 强对比、白闪 |
| 安静 / 余味 | 固定微推、长淡 | 0–0.5 | 任何切点上的动效 |

### 1.5 全片重音锚点表（落定对音）

| 镜 | 主落定 F | 副锚 F | 事件 | 声音建议（照分镜） |
|---|---|---|---|---|
| s01 | 66 | 40 | 末字定住 / 书全实 | 弦乐单音 + 纸页；66 一记轻收 |
| s02 | 148 | 154 / 162 | 问号成形 / 两次脉冲 | 电子故障音；脉冲两声 |
| s03 | 220 | 192 | 光扫过"明" | 翻页 + 古琴泛音 |
| s04 | 342 | 300 | 拉远完成 | 环境音渐弱 |
| s05 | 396 | 408 | 鞭梢张力峰值 / 马蹄 | 马蹄 + 轻鞭哨 |
| s06 | 464 | 480 / 494 | 光弧扫完 / 书名轮廓 / 马起步 | 弦乐上行 + 马蹄加速 |
| s07 | 556 | 512–556 | 末条下划线 | 打字机，每四字一响 |
| s08 | 600 / 624 | 636 | 两记鼓点 | rap beat |
| s09 | 704 | 660 | 八字落定 | 毛笔书写 + 古琴 |
| s10 | 726 / 750 | 768 | 两次裂开 / 双像就位 | 鼓点两击 |
| s11 | 854 | 806–836 / 848 | 2000 落定 | 抽屉×4 + 数字落定 |
| s12 | 882 | 894 | 封面翻开 / 末标签 | 书本落桌 + 嗒嗒 |
| s13 | 930 | 944 | 撞碎 | 低频撞击 + 碎片 |
| s14 | 972 / 996 / 1020 / 1044 | 978 | 四组切点 | 电子鼓 + 提示音 |
| s15 | 1114 | 1108 | 积木扣合完成 | 咔嗒 + 波形 |
| s16 | 1184 | 1156 / 1172 | 1:2000 闪现 | 心跳 + 低频 |
| s17 | 1264 | 1224 | 结果卡弹出 | 界面切换 + 搜索音 |
| s18 | 1326 / 1338 | 1332 | 卡阵完成 / 翻面波 | 卡片翻动 + 数据流 |
| s19 | 1396 / 1420 | 1372 | 光桥 / 字样完成 | 翻页 + 温暖弦乐 |
| s20 | 1520 | 1454 | 微推落定 | 环境静音 + 茶水 |
| s21 | 1598 | 1560 | 指尖触书 | 手机提示 + 书页轻响 |
| s22 | 1666 / 1682 | 1708 | 鞭影扫过 / 马远去 | 弦乐渐强 + 马蹄远去 |
| s23 | 1748 | 1768 | 副标完成 / 收黑 | 弦乐收束 + 余音 |

> 锚点均为全片帧 `F`；镜内实现用 `f = F − shotStart`。所有落定帧已对齐 6f 微格。

---

## 2. 令牌表（101 枚：81 基础 + 20 复合）

> 每令牌标"实现基元"，全部为 Remotion / CSS / SVG 可手写能力。品牌已有同名能力时写"brand/…"，本片只做参数封装，不改品牌值。
>
> 81 基础 = 曲线 8 + 弹性 5 + 镜头 12 + 元素 30 + 光/粒子 11 + 数据 3 + 转场 6 + 字幕 3 + 网格 3。

### 2.1 曲线基元（8，含 LINEAR）

| 令牌 | 值 | 用途 | 禁用 |
|---|---|---|---|
| `LW-EASE-INKOUT` | `cubic-bezier(0.16, 1, 0.30, 1)` | 入场、弹入、光扫、切后首帧释放 | 长距离镜头运动 |
| `LW-EASE-SETTLE` | `cubic-bezier(0.22, 1, 0.36, 1)` | 落定、回正、卡片归位 | 需要过冲的弹入 |
| `LW-EASE-SLOW` | `cubic-bezier(0.65, 0, 0.35, 1)` | **全部镜头运动**（推 / 拉 / 摇 / 移 / 跟 / 升降） | 元素入场 |
| `LW-EASE-DRIFT` | `cubic-bezier(0.37, 0, 0.63, 1)` | 环境漂移、微推、弹幕 | 落定 |
| `LW-EASE-BACK` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 小元素弹入（≤120px） | 大字、镜头、同镜第二次 |
| `LW-EASE-QUART` | `cubic-bezier(0.25, 1, 0.50, 1)` | 数字滚动、计数 | 位移 |
| `LW-EASE-IN` | `cubic-bezier(0.55, 0, 1, 0.45)` | 出场、蓄力、破碎、马加速 | 入场 |
| `LW-LINEAR` | `linear` | 仅 dust 下落取模、wave 相位 | **任何位移 / 缩放 / 透明度主运动** |

实现基元：`Easing.bezier(x1,y1,x2,y2)`；`LW-LINEAR` 用 `Easing.linear`。品牌 `CURVES.cineEaseOut / cineEaseInOut / cineAccent` 可继续用于非关键路径（如卡片内部微动），但**镜头运动与主入场以本表为准**。

### 2.2 弹性参数（5）

| 令牌 | spring config | 用途 | 过冲 |
|---|---|---|---|
| `LW-SPRING-POP` | `{damping: 14, stiffness: 180, mass: 0.7}` | 标签、抽屉、小卡 | ~8% |
| `LW-SPRING-SNAP` | `{damping: 20, stiffness: 260, mass: 0.6}` | 积木扣合、下划线、数字落定 | ~4% |
| `LW-SPRING-IMPACT` | `{damping: 12, stiffness: 300, mass: 0.9}` | 撞碎块、鞭影落点 | ~12%，全片 ≤2 次 |
| `LW-SPRING-GLIDE` | `{damping: 200, stiffness: 60}` | 镜头落定（过阻尼，无回弹） | 0 |
| `LW-SPRING-FOLLOW` | `{damping: 200, stiffness: 90}` | 跟拍（马 / 手指补偿） | 0 |

纪律：同镜 ≤1 次过冲弹簧；连续弹入用 `SNAP` 不用 `POP`，避免"果冻感"；`IMPACT` 只给 s13 撞碎与 s22 鞭影。

### 2.3 镜头运动配方（12）

> 统一走 `CameraRig`：`{ scale, x, y, rot, origin }`；`p = interpolate(f, [0, dur], [0, 1], { easing, clamp })`。**所有镜头运动用 `LW-EASE-SLOW`，微推用 `LW-EASE-DRIFT`**；禁止线性。

| 令牌 | 配方 | 参数区间 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-CAM-HOLD` | 全参数恒定；只叠 `LW-BREATHE` | 0 | s01 s05 s08 s10 s15 s23 | CameraRig 常量 |
| `LW-CAM-PUSH-MICRO` | `scale = 1 + 0.028p` | 0.02–0.03 / 60–90f | s20 s23 | interpolate → scale |
| `LW-CAM-PUSH-SLOW` | `scale = 1 + 0.055p`，`origin` 对准主体 | 0.05–0.06 / 70–90f | s02 s09 | interpolate → scale + origin |
| `LW-CAM-PUSH-IN` | `scale = 1 + 0.065p`（G 层 ≤1.06，超出部分给 X 层） | 0.06–0.08 / 40–55f | s16 s17 | 同上 |
| `LW-CAM-PULL-BACK` | `scale = 1 + D(1−p)`，`D ∈ [0.22, 0.36]` | 0.22–0.36 / 50–72f | s04 s11 s21 | interpolate → scale |
| `LW-CAM-PAN-H` | `x = −52p`，`rot = −0.25p`，`scale = 1.03` | 40–70px / 60–90f | s03 | translate + rotate |
| `LW-CAM-TILT-V` | `y = −34p`（向下扫页） | 30–40px / 50–60f | s07 | translateY |
| `LW-CAM-TRACK-LR` | `x = −70p`，`scale = 1.02–1.04` | 64–80px / 36–60f | s12 s19 | translateX |
| `LW-CAM-FOLLOW` | 目标位移的 15–20% 用 `SPRING-FOLLOW` 追随，4–6f 滞后 | 增益 0.15–0.2 | s22（马） | spring → x |
| `LW-CAM-CRANE` | `y = +12(1−p)`，`scale = 1.02→1`（升降等效） | 10–18px / 30–48f | s11 s21 | translateY + scale |
| `LW-CAM-SHAKE-MICRO` | `x/y = sin(2πf/6)·1px + sin(2πf/9)·0.6px`，包络 6f 衰减 | ±1px | s08 s16 | sin |
| `LW-CAM-SHAKE-IMPACT` | 3 个交替键 `±6px`（2f 一档），8f 内衰减到 0 | ±6px | s13 s22 | 关键帧 + 衰减 |

**推拉余量**：G 底图 2048×1152 → 1920×1080，原生余量 6.7%；**G 层 scale 硬上限 1.06**，F 层 1.10，X 层 1.25。s04 起拉 1.30 是唯一例外：前 12f 用 `blur 1.6→0` 遮软，24f 内必须降回 ≤1.12；或改用 2048 预裁版。

### 2.4 元素动效配方（30）

#### 2.4.1 书写 / 文字系（9）

| 令牌 | 配方 | 时长 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-INK-REVEAL` | 自上而下墨迹遮罩：`maskImage: linear-gradient(180deg,#000 p%,transparent p+12%)`；opacity 同步 0→0.95；**无 blur** | 16–24f | s01 s09 s23 大字 | interpolate + maskImage |
| `LW-WRITE-FADE` | 品牌 `writeFade`：opacity 0→1 + `translateY 4→0` + `blur 2→0` | 14f（慢档 28f） | 标签 / 小字 / UI 字 | brand/motion |
| `LW-INK-RISE` | 品牌 `inkRise`：上移 12→0 + opacity | 20f | 卡片标签、说明字 | brand/motion |
| `LW-INK-BLEED` | 墨迹边缘外扩：`mask scale 1→1.02` + 静态 1.2px 边缘模糊；opacity 0.95→1→0.95 | 10f | s09 浮字、s10 画像边 | mask + filter |
| `LW-CHAR-FLOAT` | `y 14→0` + `scale 0.96→1` + 投影 offset 2→7px；逐字 mask 揭示 | 16f / 字 | s09 八字、s22 六字 | interpolate |
| `LW-SEAL-DOT` | 6–8px 朱点：scale 0→1 + opacity 0→0.9 | 4f | s07 韵脚 | spring SNAP |
| `LW-UNDERLINE-DRAW` | SVG 2px 线：`dashoffset L→0`，端点不出头 | 7f | s07 配对下划线 | strokeDash |
| `LW-ROW-HIGHLIGHT` | 非活动行 ink opacity 0.45；活动行 1.0；金色 underlay 8% 宽 0→100% | 8f / 行 | s07 | interpolate |
| `LW-DIGIT-POP` | 数字位 `scale 0.92→1`；`tabular-nums` 定宽 | 8f | s11 s16 | spring SNAP |

#### 2.4.2 形变 / 揭示系（7）

| 令牌 | 配方 | 时长 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-SPLIT-CRACK` | 两半各 `±28px`；缝 1px `shadowInk`；背后画像 opacity 0→0.9 | 8–10f | s10 | interpolate |
| `LW-DIVIDER-DRAW` | 竖线从中心向两端 `dashoffset` 生长，2px `ruleInk` | 14f | s10 | strokeDash |
| `LW-PAGE-DISSOLVE` | 纸页 opacity 1→0 + 纸纤维 mask 横扫；**不整屏 blur** | 20–24f | s17 | mask + opacity |
| `LW-COVER-OPEN` | 封面左移 90px + 内页 `scale 0.96→1` + 页缘 shadow | 10f | s12 | transform |
| `LW-COVER-SLIDE` | 新封面 `x +40→0` + opacity 0→1 | 20f | s19 | transform |
| `LW-BORDER-TREMBLE` | 边框 `sin(2πf/24)·0.5px`；`vector-effect: non-scaling-stroke` | 常驻 | s16 | sin + SVG |
| `LW-CARD-FLIP` | `rotateY 0→180°`，`perspective(1200px)`，backface 交换 | 10f | s18 卡片 | rotateY + backface |

#### 2.4.3 运动 / 弹入系（14）

| 令牌 | 配方 | 时长 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-CARD-FLY` | 二次贝塞尔：起点 → 控制点（seed 偏移）→ 槽位；rotation ±8°→0；落位后 6f SNAP | 16–20f | s18 12 卡 | bezier + spring |
| `LW-BLOCK-SNAP` | `y −46→0` + `scale 1.04→1`；扣合前 4f 加速 | 12f | s15 积木 | spring SNAP |
| `LW-BLOCK-BOUNCE` | `y = sin(2πf/24 + i·0.8)·6px`；amp 0→1 在 8f 内 ramp | 24f 周期 | s08 四块 | sin |
| `LW-TAG-FLY` | `x +120→0`，`y` 由 seed ±30；POP 落位 | 12–14f | s12 s14 s15 | spring + seed |
| `LW-DRAWER-POP` | 抽屉 `y 0→22`（或 `0→−22`）+ 底部 shadow 加长；4 个间隔 10f | 14f | s11 | spring POP |
| `LW-GRID-FILL` | 四字句网格 opacity 0→0.16，按格错峰 1f | 20–28f | s11 | stagger |
| `LW-SILHOUETTE-CROWD` | 3 组，每组 4–6 剪影：opacity 0→0.85 + scale 0.9→1，组间 8f | 8f / 组 | s16 | stagger |
| `LW-FINGER-HESITATE` | 两段式：`0→10px`（12f）→ 停 12f（±0.5px 颤）→ `10→34px`（18f） | 30f | s21 | 关键帧 |
| `LW-HORSE-RUN` | `x −70→+80`，`EASE-IN`；残影 2 层（−6f / −12f，op 0.28 / 0.14） | 36f | s06 | interpolate |
| `LW-HORSE-RUN-AWAY` | `x −100→+120`，`scale 1→0.58`，opacity 0.95→0.55 | 34f | s22 | interpolate |
| `LW-CHAR-TO-WHIP` | 六字 opacity→0 + 向鞭梢位移；鞭 path 同步 draw | 16f | s22 | opacity + transform |
| `LW-FRAG-BURST` | 24–36 片：v 10–22px/f、rot ±25°/s、life 30f、末 8f fade；位置用减速曲线 | 30f | s13 | seed + interpolate |
| `LW-FRAG-TO-TAG` | 碎片与标签同位 crossfade（12f），不重排 | 12f | s13 | opacity |
| `LW-WHIP` | 锥形 SVG path；静止时梢部 `±0.8°` 颤；扫过 15f；拖尾 3 层（−2f / −4f，op 0.25 / 0.12） | 15f | s05 s06 s22 | SVG path |

#### 2.4.4 光 / 粒子 / 循环（11）

| 令牌 | 配方 | 时长 / 周期 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-LIGHT-SWEEP` | 线性渐变带（宽 560px，104°），`x −60%→160%`，`screen`，opacity 0.18 | 18–24f | s03 | transform + linear-gradient |
| `LW-LIGHT-ARC` | 锥形 stroke draw + 复制层 `blur(8px) brightness(1.4) screen .3` | 16–20f | s06 s22 | path + filter |
| `LW-LIGHT-BRIDGE` | 两书之间 6px 光桥 draw + 8 颗光尘（seed） | 24f | s19 | path + seed |
| `LW-STEAM` | 3 条细带：上升 58px/90f，sway 6px，opacity 0.10–0.14，blur 2px | 90f 循环 | s20 | sin + filter |
| `LW-WAVE-BARS` | 12–16 条：`sin(2πf/P + i·0.55)`，amp 0.25–1.0；可选 freeze | 18–24f | s08 s15 | sin |
| `LW-BREATHE` | 品牌 `paperBreathe(amp 0.5)`：scale ±0.4%、y ±1.5px，120f | 120f | 全片慢镜 | brand/motion |
| `LW-GLOW` | 品牌 `glowPulse`：amp 0.4；片名 90f，手机 60f | 60–90f | s20 s21 s23 | brand/motion |
| `LW-DUST-1` | DustField：20 颗 / 3–6px/s / gold 0.25 / 2–4px | 常驻 | s01–s04 | DustField |
| `LW-DUST-2` | 12 颗 / 4–7px/s / gold 0.15 / 2–4px | 常驻 | s05–s12 | DustField |
| `LW-DUST-3` | 8 颗 / 6–9px/s / gold 0.20 / 2–3px | 常驻 | s18 s19 | DustField |
| `LW-DUST-4` | 14 颗 / 2–4px/s / gold 0.45 / 2–5px | 常驻 | s20–s23 | DustField |

> DustField 的 `seedBase` 一律传 `sNN`，例如 `s03`；同一镜重渲粒子位不变。速度单位已折算 px/s（组件内 `speed/30` 为 px/f）。

#### 2.4.5 镜头复合令牌（20，组合基元，不新增实现）

| 令牌 | 组合配方 | 用镜 |
|---|---|---|
| `LW-SETTLE-BOOK` | `opacity 0→0.92` + `scale 1.018→1` + `y +10→0`，EASE-INKOUT，40f | s01 |
| `LW-PANEL-SPLIT` | 4 纸块贝塞尔飞入 2×2 槽位，`rotation ±2°→0`，16f | s02 |
| `LW-FRAG-CONVERGE` | 碎片二次贝塞尔向心 + 52f 处 crossfade 为问号 | s02 |
| `LW-QMARK-PULSE` | 问号 `scale 1→1.06→1` ×2，间隔 6f，SNAP | s02 |
| `LW-WHIP-TREMBLE` | `LW-WHIP` 静止态，梢部 `sin ±0.8°`，周期 14f | s05 |
| `LW-MANE-DRIFT` | 鬃毛 2 层错位 `sin ±2px`，周期 36f | s05 |
| `LW-STROKE-DRAW` | SVG path `dashoffset L→0`，2px，逐段错峰 3f | s06 |
| `LW-PORTRAIT-FADE` | `opacity 0→0.9` + `0.5px` 静颤（sin 24f），24f | s10 |
| `LW-DANMAKU-DRIFT` | `x +100→−50`、`y −20→0`，EASE-DRIFT，30f | s13 |
| `LW-BLOCK-SLAM` | `scale 1.6→1` IMPACT + `LW-CAM-SHAKE-IMPACT` 同帧 | 8f | s13 |
| `LW-GROUP-POP` | 4f POP + 14f hold 微推 + 6f out，24f/组 | s14 |
| `LW-UI-SLIDE` | `y +24→0` + `opacity 0→1`，SNAP，14f | s15 |
| `LW-UI-RISE` | `y +28→0` + `scale 1.02→1` + `opacity`，18f | s17 |
| `LW-CARET-BLINK` | `opacity 1→0→1`，16f 周期，方波不插值 | s17 |
| `LW-TEXT-WRITE` | 逐字 `WRITE-FADE` 4f/字，错峰 3f | s17 s19 |
| `LW-CARD-POP` | `scale 0.92→1` + `opacity`，POP 8f | s17 |
| `LW-GRID-ROTATE` | `rotateZ 2.2°→0` + `x +10→0`，EASE-SLOW，48f | s18 |
| `LW-SPARK` | 8 颗 seed 光尘沿光桥落位，`opacity 0→0.6→0.25` | s19 |
| `LW-PAGE-LIFT` | 书页边缘 `y 0→−2px` + 阴影加深，8f | s21 |
| `LW-LIGHT-BLOOM` | 金 `opacity 0→0.22`（30f），末 10f 收至 0.12 | s22 |

> 复合令牌只出现在 §4 矩阵与 §5 逐镜，展开即上表；实现时不得另造新曲线。

### 2.5 数据动效（3）

| 令牌 | 配方 | 时长 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-NUM-ODO` | `value = interpolate(f, [start, start+28], [0, N], EASE-QUART)`；四位定宽，**低位先停**（每位 dur 18+6k，delay 0/4/8/12，末位同帧落定） | 28f | s11 `2000` | interpolate + tabular-nums |
| `LW-NUM-RATIO` | `1` 静态（标识不滚）+ `:` 淡入 + `2000` 走 `LW-NUM-ODO` 24f；落定 4f 闪一次 | 24f | s16 `1:2000` | 同上 |
| `LW-NUM-SLAM` | 终值 `scale 1.08→1`，6f SNAP；同步一记低频 | 6f | s11 s16 | spring SNAP |

纪律：数字 `font-variant-numeric: tabular-nums` + 固定宽度容器，**禁**按位数换字号；`2000` 不写千分位（分镜即 `2000`）；落定帧必须对 §1.5 锚点；数量才滚，`1`、`:`、镜号、年份不滚。

### 2.6 转场令牌（6）

| 令牌 | 配方 | 时长 | 用镜 | 实现基元 |
|---|---|---|---|---|
| `LW-TR-CUT` | 0f 硬切；切前 2f 保持静止 | 0f | 8 处边界 | 无 |
| `LW-TR-DIP-P` | 双端纸色 dip：出镜尾 overlay `paperDeep` 0→1（EASE-IN）；入镜首 1→0（EASE-OUT）；边界帧满色 | 12f / 侧 | 11 处叠化 | overlay opacity |
| `LW-TR-DIP-D` | 双端暖黑 dip：同上，色 `#0F0E0C` | 12f / 侧 | s01→s02、s03→s04 | overlay opacity |
| `LW-TR-FADE-IN` | 内容 opacity 0→1，背景 `bg` 不动 | 14f | s01 s20 s23 | interpolate |
| `LW-TR-FADE-OUT` | 内容 opacity 1→0，末帧纯 `bg` | 14–16f | s04 s19 s22 s23 | interpolate |
| `LW-TR-QUICK` | 镜内 24f 硬切（s14 四组）；无 overlay、无黑场 | 0f | s14 内部 ×3 | 无 |

### 2.7 字幕令牌（3）

| 令牌 | 配方 | 值 |
|---|---|---|
| `LW-CAP-IN` | opacity 0→0.92 + `y +6→0`，6f | 6f |
| `LW-CAP-OUT` | opacity 0.92→0，6f | 6f |
| `LW-CAP-WINDOW` | 安全窗 = 入镜转场后 12f → 出镜转场前 12f；`bottom` 纸面 64 / 暗场 120；一镜一句，最多两行 | 自动 |

字幕与旁白对齐：`in = 旁白 start − 2f`、`out = 旁白 end + 16f`，再夹到 `LW-CAP-WINDOW`；一镜挤不下就丢后一句，不叠字、不缩到 28px 以下。字幕禁逐字弹跳、禁打字机、禁底板。

### 2.8 网格令牌（3）

| 令牌 | 值 | 用途 |
|---|---|---|
| `LW-GRID-BREATH` | 30f（微格 10f） | Act1 / Act4 的锚点吸附 |
| `LW-GRID-INFO` | 24f（微格 6f） | Act2 / Act3 的锚点吸附 |
| `LW-GRID-MICRO` | 6f | 全片弹入 / 落定 / 切点的最小对齐单位 |

---

## 3. 转场矩阵与缓动约定

### 3.1 类型统计（24 个边界）

| 类型 | 数量 | 边界帧 |
|---|---|---|
| 黑场淡入 | 3 | 0（s01）、1440（s20）、1710（s23） |
| 纸 / 黑 dip 叠化 | 11 | 90、180、270、432、648、792、1068、1212、1356、1530、1620 |
| 硬切 | 8 | 504、576、720、864、900、972、1140、1284 |
| 淡出黑场 | 4 | 360（s04）、1440（s19）、1710（s22）、1800（s23） |
| 镜内快切 | 3 | s14：996、1020、1044（外加 972 起点） |

> 1440 与 1710 同时有"出镜淡出 + 入镜淡入"，故计入两个类型；24 个边界全部有令牌。

### 3.2 24 边界矩阵（B01–B24）

| # | 边界 F | 秒 | 边界 | 类型 | 出镜尾窗（局部） | 入镜首窗（局部） | 中介色 | 曲线 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| B01 | 0 | 0.0 | 黑 → s01 | 淡入 | — | s01 0–14 | `bg` | EASE-INKOUT | 首帧即暖黑，非纯黑 |
| B02 | 90 | 3.0 | s01 → s02 | 叠化 | s01 78–90 | s02 0–12 | `bg` | EASE-SLOW | 黑场延续，书不消失感 |
| B03 | 180 | 6.0 | s02 → s03 | 叠化 | s02 78–90 | s03 0–12 | `paperDeep` | EASE-SLOW | 问号溶入纸色 |
| B04 | 270 | 9.0 | s03 → s04 | 叠化 | s03 78–90 | s04 0–12 | `bg` | EASE-SLOW | 纸→暗，灯落 |
| B05 | 360 | 12.0 | s04 → s05 | 淡出 → 硬切 | s04 76–90 | s05 0 | `bg` → `paper` | EASE-IN | 黑到纸白硬切，17:1，刻意 |
| B06 | 432 | 14.4 | s05 → s06 | 叠化 | s05 60–72 | s06 0–10 | `paperDeep` | EASE-SLOW | 白场之间的软过门 |
| B07 | 504 | 16.8 | s06 → s07 | 硬切 | — | — | — | — | 光弧留轮廓，切到书页 |
| B08 | 576 | 19.2 | s07 → s08 | 硬切 | — | — | — | — | 同页延续，页位继承 |
| B09 | 648 | 21.6 | s08 → s09 | 叠化 | s08 60–72 | s09 0–12 | `paperDeep` | EASE-SLOW | 节奏段回落到浮字 |
| B10 | 720 | 24.0 | s09 → s10 | 硬切 | — | — | — | — | 浮字定住即切 |
| B11 | 792 | 26.4 | s10 → s11 | 叠化 | s10 60–72 | s11 0–12 | `paperDeep` | EASE-SLOW | 双像 → 抽屉 |
| B12 | 864 | 28.8 | s11 → s12 | 硬切 | — | — | — | — | 2000 定住即切 |
| B13 | 900 | 30.0 | s12 → s13 | 硬切 | — | — | — | — | 纸 → 黑，断崖 |
| B14 | 972 | 32.4 | s13 → s14 | 硬切 | — | — | — | — | 碎片定格 → 蒙太奇 |
| B15 | 1068 | 35.6 | s14 → s15 | 叠化 | s14 86–96 | s15 0–10 | `paperDeep` | EASE-SLOW | 快段急收，纸色托一下 |
| B16 | 1140 | 38.0 | s15 → s16 | 硬切 | — | — | — | — | 积木定住即切 |
| B17 | 1212 | 40.4 | s16 → s17 | 叠化 | s16 60–72 | s17 0–12 | `paperDeep` | EASE-SLOW | 方块 → 手机界面 |
| B18 | 1284 | 42.8 | s17 → s18 | 硬切 | — | — | — | — | 结果卡 → 卡片雨 |
| B19 | 1356 | 45.2 | s18 → s19 | 叠化 | s18 60–72 | s19 0–12 | `paperDeep` | EASE-SLOW | 快 → 暖，速度降档 |
| B20 | 1440 | 48.0 | s19 → s20 | 淡出 + 淡入 | s19 72–84 | s20 0–14 | `bg` | EASE-IN / OUT | 全片第二次换气 |
| B21 | 1530 | 51.0 | s20 → s21 | 叠化 | s20 78–90 | s21 0–12 | `paperDeep` | EASE-SLOW | 静物 → 手 |
| B22 | 1620 | 54.0 | s21 → s22 | 叠化 | s21 78–90 | s22 0–12 | `paperDeep` | EASE-SLOW | 手 → 光 |
| B23 | 1710 | 57.0 | s22 → s23 | 淡出 + 淡入 | s22 78–90 | s23 0–14 | `bg` | EASE-IN / OUT | 光收，回黑 |
| B24 | 1800 | 60.0 | s23 → 黑 | 淡出 | s23 74–90 | — | `bg` | EASE-IN | 末帧纯暖黑 + 微尘 |

### 3.3 缓动函数约定

| 场景 | 曲线 | 说明 |
|---|---|---|
| 镜头推 / 拉 / 摇 / 移 / 跟 / 升降 | `LW-EASE-SLOW` | 两端缓；禁 `EASE-INKOUT` 做长距离镜头（会"弹"） |
| 元素入场 / 光扫 / 切后释放 | `LW-EASE-INKOUT` | 快起缓停，像墨落纸 |
| 落定 / 回正 / 卡片归位 | `LW-EASE-SETTLE` | 不越过目标 |
| 弹入（≤120px） | `LW-EASE-BACK` 或 `SPRING-POP` | 同镜只选一个，不叠加 |
| 数字滚动 | `LW-EASE-QUART` | 末段慢，读数清楚 |
| 出场 / 蓄力 / 破碎 | `LW-EASE-IN` | 加速离开 |
| 呼吸 / 微尘 / 波形 | `sin / cos` | 周期固定，相位用 seed |
| 转场 dip | 出 `EASE-IN`，入 `EASE-OUT` | 峰值在边界帧，两侧各 12f |

**实现约定**：

- 所有 `interpolate` 必须 `extrapolateLeft/Right: 'clamp'`；`inputRange` 严格递增；写死窗口前先 `win(from, to) = [from, Math.max(from + 1, to)]`，短镜自动压缩。
- 禁止同一元素叠两个 `EASE-BACK`；同镜 `SPRING-IMPACT` ≤1 次。
- 镜头运动禁止线性；透明度渐隐可用 `EASE-SLOW` 或线性（≥20f 的黑场淡出），但**主运动不能线性**。
- 弹性动画的 `fps` 必须从 `useVideoConfig()` 取，`frame` 用局部帧；不要手写 30。
- 任何"入场 + 出场"窗口不得重叠；若镜长 < 2×窗口，按 40% / 40% 压缩，中间至少留 1f 满亮度。

### 3.4 转场实现纪律

1. **dip 是"双端窗口"，不是 crossfade**：逐镜渲染 + concat 链路下没有跨镜图层（跨镜图层会产 0 像素）。出镜尾把 overlay 推到满色，入镜首从满色退回；两镜各自自包含，边界帧颜色一致。
2. **叠化不占帧数**：只改 overlay opacity；`durationFrames` / `startFrame` 不动。
3. **硬切前 2f 静止**：切点前不要有未完成的位移 / 缩放，否则观众读到"被剪断"而不是"切"。
4. **黑场统一 `#0F0E0C` + 2–4% 纸纹**：禁 `#000`；白场统一 `#F5F0E8`，禁 `#FFF`。
5. **转场期字幕避让**：`LW-CAP-WINDOW` 自动裁剪；转场窗口内不新起字幕。
6. **快切不做遮罩**：s14 四组之间就是硬切，不加黑场、不加白闪、不加 zoom blur。

---

## 4. 全镜覆盖矩阵（23/23）

> 每行四格（入场 / 持续 / 出场 / 转场）均有令牌；"幅度"0–3 级用于相邻镜差 ≤2 的检查；"数据"列只标数据动效。

| 镜 | 帧窗 | 入场 | 持续 | 出场 | 转场(in) | 运镜 | 幅度 | 主落定 | 数据 |
|---|---|---|---|---|---|---|---|---|---|
| s01 | 0–90 | `LW-TR-FADE-IN` + `LW-SETTLE-BOOK` + `LW-INK-REVEAL`×4 | `LW-BREATHE` + `LW-DUST-1` | `LW-TR-DIP-D` 12f | 淡入 | `LW-CAM-HOLD` | 0 | 66 | — |
| s02 | 90–180 | `LW-TR-DIP-D` + `LW-CAM-PUSH-SLOW` | `LW-PANEL-SPLIT` + `LW-FRAG-CONVERGE` + `LW-QMARK-PULSE` + `LW-DUST-1` | `LW-TR-DIP-P` 12f | 叠化 | 推 1.055 | 1 | 148 | — |
| s03 | 180–270 | `LW-TR-DIP-P` + `LW-CAM-PAN-H` | `LW-LIGHT-SWEEP` + `LW-DUST-2` + `LW-BREATHE` | `LW-TR-DIP-D` 12f | 叠化 | 横移 −52px / rot −0.25° | 1 | 220 | — |
| s04 | 270–360 | `LW-TR-DIP-D` + `LW-CAM-PULL-BACK` | `LW-CAM-CRANE` + `LW-DUST-1` + `LW-BREATHE` | `LW-TR-FADE-OUT` 14f | 淡出黑场 | 拉 1.30→1.00 | 2 | 342 | — |
| s05 | 360–432 | `LW-TR-CUT` | `LW-WHIP-TREMBLE` + `LW-MANE-DRIFT` + `LW-BREATHE` + `LW-DUST-2` | `LW-TR-DIP-P` 12f | 叠化 | `LW-CAM-HOLD` | 0.5 | 396 | — |
| s06 | 432–504 | `LW-TR-DIP-P` + `LW-CAM-PULL-BACK` | `LW-LIGHT-ARC` + `LW-HORSE-RUN` + `LW-STROKE-DRAW` + `LW-DUST-2` | `LW-TR-CUT` | 硬切 | 拉 1.055→1.00 | 1.5 | 464 | — |
| s07 | 504–576 | `LW-TR-CUT` + `LW-CAM-TILT-V` | `LW-ROW-HIGHLIGHT` + `LW-UNDERLINE-DRAW` + `LW-SEAL-DOT` | `LW-TR-DIP-P` 12f | 叠化 | 下扫 34px | 1 | 556 | — |
| s08 | 576–648 | `LW-TR-CUT`（页位继承） | `LW-BLOCK-BOUNCE` + `LW-CAM-SHAKE-MICRO` + `LW-WAVE-BARS` | `LW-TR-DIP-P` 12f | 叠化 | 固定 + 微震 | 0.5 | 600 / 624 | — |
| s09 | 648–720 | `LW-TR-DIP-P` + `LW-CAM-PUSH-SLOW` | `LW-CHAR-FLOAT`×8 + `LW-INK-BLEED` + `LW-DUST-2` | `LW-TR-CUT` | 硬切 | 推 1.05 | 1 | 704 | — |
| s10 | 720–792 | `LW-TR-CUT` | `LW-SPLIT-CRACK`×2 + `LW-DIVIDER-DRAW` + `LW-PORTRAIT-FADE` | `LW-TR-DIP-P` 12f | 叠化 | `LW-CAM-HOLD` | 0.5 | 726 / 750 | — |
| s11 | 792–864 | `LW-TR-DIP-P` + `LW-CAM-PULL-BACK` | `LW-DRAWER-POP`×4 + `LW-GRID-FILL` + `LW-NUM-ODO` | `LW-TR-DIP-P` 12f | 叠化 | 拉 1.22→1.00 + 微降 12px | 2 | 854 | `2000` |
| s12 | 864–900 | `LW-TR-CUT` | `LW-CAM-TRACK-LR` + `LW-COVER-OPEN` + `LW-TAG-FLY`×7 | `LW-TR-CUT` | 硬切 | 横移 64px + 推 1.06 | 2 | 882 | — |
| s13 | 900–972 | `LW-TR-CUT` | `LW-DANMAKU-DRIFT` + `LW-BLOCK-SLAM` + `LW-CAM-SHAKE-IMPACT` + `LW-FRAG-BURST` + `LW-FRAG-TO-TAG` | `LW-TR-CUT` | 硬切 | 固定 + 撞击震 | 1 | 930 | — |
| s14 | 972–1068 | `LW-TR-CUT` + `LW-TR-QUICK` | `LW-GROUP-POP`×4 + `LW-TAG-FLY`×4 + `LW-CAM-SHAKE-MICRO` | `LW-TR-DIP-P` 10f | 快切×4组 | 每组微推 1.03 | 1 | 972/996/1020/1044 | — |
| s15 | 1068–1140 | `LW-TR-DIP-P` | `LW-BLOCK-SNAP`×4 + `LW-WAVE-BARS` + `LW-UI-SLIDE` | `LW-TR-CUT` | 硬切 | `LW-CAM-HOLD` | 0.5 | 1114 | — |
| s16 | 1140–1212 | `LW-TR-CUT` + `LW-CAM-PUSH-IN` | `LW-SILHOUETTE-CROWD` + `LW-BORDER-TREMBLE` + `LW-NUM-RATIO` + `LW-GLOW` | `LW-TR-DIP-P` 12f | 叠化 | 推 1.065 | 1 | 1184 | `1:2000` |
| s17 | 1212–1284 | `LW-TR-DIP-P` + `LW-PAGE-DISSOLVE` | `LW-UI-RISE` + `LW-CARET-BLINK` + `LW-TEXT-WRITE` + `LW-CARD-POP` | `LW-TR-CUT` | 硬切 | 界面推 1.04 | 1.5 | 1264 | — |
| s18 | 1284–1356 | `LW-TR-CUT` + `LW-CARD-FLY`×12 | `LW-GRID-ROTATE` + `LW-CARD-FLIP` + `LW-DUST-3` | `LW-TR-DIP-P` 12f | 叠化 | 网格转 2.2°→0 | 1 | 1326 / 1338 | — |
| s19 | 1356–1440 | `LW-TR-DIP-P` + `LW-CAM-TRACK-LR` | `LW-COVER-SLIDE` + `LW-LIGHT-BRIDGE` + `LW-SPARK` + `LW-TEXT-WRITE` | `LW-TR-FADE-OUT` 12f | 叠化 | 横移 70px | 1.5 | 1396 / 1420 | — |
| s20 | 1440–1530 | `LW-TR-FADE-IN` + `LW-CAM-PUSH-MICRO` | `LW-STEAM` + `LW-BREATHE` + `LW-DUST-4` | `LW-TR-DIP-P` 12f | 淡入 | 微推 1.028 | 0.5 | 1520 | — |
| s21 | 1530–1620 | `LW-TR-DIP-P` + `LW-CAM-PULL-BACK` | `LW-GLOW` + `LW-FINGER-HESITATE` + `LW-PAGE-LIFT` | `LW-TR-DIP-P` 12f | 叠化 | 拉 1.26→1.00 | 2 | 1598 | — |
| s22 | 1620–1710 | `LW-TR-DIP-P` + `LW-CHAR-FLOAT` | `LW-CHAR-TO-WHIP` + `LW-LIGHT-BLOOM` + `LW-HORSE-RUN-AWAY` + `LW-CAM-FOLLOW` + `LW-CAM-SHAKE-IMPACT` | `LW-TR-FADE-OUT` 12f | 叠化 | 推入 1.06 + 跟 12px | 2 | 1666 / 1682 | — |
| s23 | 1710–1800 | `LW-TR-FADE-IN` + `LW-INK-REVEAL` | `LW-GLOW` + `LW-BREATHE` + `LW-DUST-4` | `LW-TR-FADE-OUT` 16f | 淡出黑场 | 微推 1.02 | 0.3 | 1748 | — |

**矩阵自检**：23 行 × 入场 / 持续 / 出场 / 转场四列无空格；出场列与 §3.2 边界表逐行一致；转场类型计数与 §3.1 一致；所有落定为 6f 微格。

---

## 5. 逐镜实现要点

> 全局帧 `F = shotStart + f`；下文一律写局部 `f`。所有 seed 见 §6.2；所有"落定"对 §1.5 锚点。G/F 资产编号按 `art-direction.md` 视觉事件引用，未登记资产以 `待登记` 标注。

### s01 · 0–90 · 一本书在黑暗里成形

- **分层**：G01 暖黑立书（待风格门产）；X 竖排四字题签（Serif 700 / 200px / 字间 20px，中心 960,540）。
- **入场**：0–14 `LW-TR-FADE-IN`；0–40 书 `opacity 0→0.92`、`scale 1.018→1.000`、`y +10→0`（EASE-INKOUT）；0–14 纸纹 opacity 0→1。
- **持续**：`LW-BREATHE` amp 0.5；`LW-DUST-1` 20 颗；封面虚→实：预模糊版与清晰版叠化（等效 blur 6px→0，24f），不做逐帧 blur。
- **关键帧**：20/30/40/50 四字起笔，每字 16f `LW-INK-REVEAL`（上→下）；36/46/56/66 各字落定；66–72 末字 `±1px` 微震（sin 12f，seed 相位）；78–90 `LW-TR-DIP-D`。
- **出场**：s01 78–90 推到 `bg`；s02 从 `bg` 出来。
- **seed**：`s01-title-0..3`、`s01-dust`、`s01-jitter`。
- **陷阱**：书"从虚到实"不是"从下飞入"；四字必须落在题签上，不飘到封面外；勿给书加 3D 旋转；黑场不是纯黑，末帧仍有 2% 纸纹。

### s02 · 90–180 · 四个字拆开，变成一个问号

- **分层**：G01 封面推近；X 四字纸块（2×2）、偏旁碎片、朱问号。
- **入场**：0–12 从 `bg` 淡入；0–78 `LW-CAM-PUSH-SLOW` 1.000→1.055，origin (960,540)。
- **关键帧**：18–32 四字纸块（280×280）从竖列飞向 2×2 槽位 `(760,380)/(1160,380)/(760,700)/(1160,700)`，每块 14f，EASE-INKOUT，错峰 2f；32–44 每块裂成 4–6 条偏旁笔画（SVG path），沿 seed 方向外移 8–14px、旋 ±5°；44–58 碎片沿贝塞尔汇向中心，52 交叉淡变为 `？`；58–64 / 66–72 两次 `LW-QMARK-PULSE`（scale 1→1.06→1，opacity 0.85→1→0.85，朱 `seal` 填充 + `paper` 1px 外描边）。
- **出场**：78–90 `LW-TR-DIP-P`。
- **seed**：`s02-tile-0..3`、`s02-frag-<i>-<j>`（i=0..3，j=0..5）、`s02-conv-<i>-<j>`。
- **陷阱**：碎片是"笔画"不是随机多边形，才读得出偏旁；问号只脉冲两次，不加发光 / 外阴影；黑场只允许这一处朱：问号以 `paper` 1px 外描边 + 朱内芯，内芯面积 ≤0.4%，不踩 1.87:1 的对比红线。

### s03 · 180–270 · 光从纸纹上斜切过去

- **分层**：G03 宣纸 / G04a 页边（取泛黄版）；X "明"字（T3 64px）、光带、浮尘。
- **入场**：0–12 `LW-TR-DIP-P`。
- **持续**：10–82 `LW-CAM-PAN-H`：`x 0→−52`、`rot 0→−0.25°`、`scale 1.03`（EASE-SLOW）；12–58 `LW-LIGHT-SWEEP`（560px 宽、104°、`screen`、opacity 0.18）从左上扫到右下；"明"在 36–48 受光：ink opacity 0.82→0.95→0.90，纸面同时提亮 3%。
- **关键帧**：28 光带前沿进入字区；40 峰值（锚点 220）；58 光带离画；78–90 `LW-TR-DIP-D`。
- **seed**：`s03-dust-*`、`s03-light-phase`。
- **陷阱**：光带是 linear-gradient，禁 radial；光不能改墨色（ink 不变色，只提对比）；横移时字层与纸层同速，只有 dust 有视差；"明"必须是代码字。

### s04 · 270–360 · 拉远，书小到几乎看不见

- **分层**：G02 暖黑空场 + 图书馆书架（待登记 `G-LIB`）；X 光柱、浮尘。
- **入场**：0–12 `LW-TR-DIP-D`。
- **持续**：12–72 `LW-CAM-PULL-BACK` `scale 1.30→1.00`（EASE-SLOW），`y +16→0`（`LW-CAM-CRANE` 微降）；12–24 内容 `blur 1.6→0` 遮上采样；书占画面 38%→10%。
- **关键帧**：12 书特写；40 书架入画；72 拉远完成（锚点 342）；76–90 `LW-TR-FADE-OUT` 14f。
- **seed**：`s04-dust-*`。
- **陷阱**：1.30 起拉允许 24% 上采样，但 24f 后必须回到 ≤1.12；浮尘只在光柱内（用静态 mask 限制，不做全屏粒子）；拉远时不要加暗角（暗角由底图带）。

### s05 · 360–432 · 鞭扬起，但不落下

- **分层**：G03 纸底 + F01a 马（起跑前姿态）+ X04 鞭影（全代码）。
- **入场**：0f 硬切；首帧即满亮（与 s04 的黑形成 17:1 断崖）。
- **持续**：`LW-CAM-HOLD` + `LW-BREATHE`；鞭梢 6f 起 `±0.8°` 颤（周期 14f），拖尾 opacity 0.12；马鬃 2 层错位 `±2px`（周期 36f），身呼吸 `scaleY 1.004`（周期 48f），头 1px；`LW-DUST-2` 12 颗。
- **关键帧**：6 鞭哨声对应的梢部一颤；36 张力峰值（锚点 396）；60–72 `LW-TR-DIP-P`。
- **seed**：`s05-whip-phase`、`s05-mane-*`。
- **陷阱**：鞭"扬起但不落下"——任何帧鞭梢不得低于肩线；马与鞭都是剪影，无投影体积；纯白背景实际是 `paper`，不是 `#FFF`；本镜无字幕区遮挡。

### s06 · 432–504 · 鞭影化成一道光，马自己跑起来

- **分层**：G03 + F01b 马（奔驰）+ X 光弧、书名轮廓。
- **入场**：0–10 `LW-TR-DIP-P`；0–72 `LW-CAM-PULL-BACK` 1.055→1.000。
- **关键帧**：8–14 鞭影 crossfade 为光弧（`LW-LIGHT-ARC`，锥形 stroke）；14–32 光弧 draw 完成（锚点 464）；26–62 马 `LW-HORSE-RUN`：`x −70→+80`、EASE-IN、残影 2 层（−6f / −12f，op 0.28 / 0.14）；26–44 亮度 1.00→1.10→1.03；40–68 四字轮廓 `LW-STROKE-DRAW`（2px，ink 0.55，逐字错峰 3f）；62–72 马势收住；72 硬切。
- **seed**：`s06-arc`、`s06-residual`。
- **陷阱**：光弧是金，不是白；马残影 2 层就够，多了糊成拖影；轮廓只描边不填色；光弧不能扫过马脸（路径控制点绕开）。

### s07 · 504–576 · 四字一句，两句一联

- **分层**：G04a 刻本单页；X 四行四字（T3 64px 竖排）、下划线、朱点。
- **入场**：0f 硬切；8–64 `LW-CAM-TILT-V`：页面 `y 0→−34`（EASE-SLOW），像镜头向下扫过。
- **关键帧**：8/20/32/44 四行依次点亮（每行 8f：活动行 ink 1.0、其余 0.45；金色 underlay 8% 宽 0→100%）；40 第一对下划线（`LW-UNDERLINE-DRAW` 7f，2px）；44 第一对韵脚朱点；52 第二对下划线（锚点 556）；56 第二对朱点；60–72 `LW-TR-DIP-P`。
- **seed**：`s07-dot-phase`。
- **陷阱**：高亮靠"透明度差"不是彩色块；朱点 ≤4 个 / 镜、面积 ≤0.1%；下划线用 SVG 生长，不缩放；字是代码字，不贴 AI 字。

### s08 · 576–648 · 字块像音符，页面像波形

- **分层**：同 G04a；X 四字块 + 16 条波形。
- **入场**：0f 硬切；**页位继承 s07 末帧**（`y = −34px`），避免切点跳页。
- **持续**：`y = sin(2πf/24 + i·0.8)·6px`，amp 0→1 在 8f ramp；块 `scaleY = 1 + 0.012·sin(...)`；`LW-CAM-SHAKE-MICRO` 在 24 / 48 两拍 ±1px、6f 衰减；底部波形 16 条（高 18–64px、周期 24f、相位 i·0.55、ink 0.3）。
- **关键帧**：24 / 48 两记鼓点（锚点 600 / 624）；60–72 `LW-TR-DIP-P`。
- **seed**：`s08-bars-phase`。
- **陷阱**：整块弹、不逐字；振幅 ≤6px，不破行距；波形是"页面上的一条线"，不是全屏频谱；不额外加切点。

### s09 · 648–720 · 八个字从纸面浮起来

- **分层**：G04a 页；X 八字（Serif 700 / 96–110px / 两行 4+4）。
- **入场**：0–10 `LW-TR-DIP-P`；10–62 `LW-CAM-PUSH-SLOW` 1.000→1.050，origin (960,470)。
- **关键帧**：12 + i×4（i=0..7）八字依次浮起，每字 16f：`y 14→0`、`scale 0.96→1`、opacity 0→0.95、mask 揭示；落定后 10f `LW-INK-BLEED`（边缘外扩 1.02、墨迹微晕）；投影 offset 2→7px；56 末字定（锚点 704）；62–72 硬切。
- **seed**：`s09-char-0..7`。
- **陷阱**：浮起是 translateY + 投影变化，不是 3D；墨迹"未干"用 mask + 静态噪点，禁 `feTurbulence`；八字必须两行对齐，不逐字错行。

### s10 · 720–792 · 一句裂开，背后站着一个人

- **分层**：G04a 页；X 上下两句、竖分隔线、舜 / 岳飞简笔线稿（SVG 或 F 线稿，待登记）。
- **入场**：0f 硬切；上下分屏，中线 x=960。
- **关键帧**：6–16 上句"重华大孝"两半各 `±28px` 裂开，10–24 舜像 opacity 0→0.9；6–20 竖分隔线 `LW-DIVIDER-DRAW` 从中心向两端；30–40 下句"武穆精忠"裂开，34–48 岳飞像淡入；两张像只做 0.5px 静颤（24f 周期）；60–72 `LW-TR-DIP-P`。
- **seed**：`s10-portrait-flicker`。
- **陷阱**：裂开是两半平移，不是碎片爆炸；画像只淡入，不做 3D 翻转；两句严格对仗，中线 2px；本镜无朱。

### s11 · 792–864 · 两千条，全塞进四字格

- **分层**：G 抽屉柜（待登记）；X 四个抽屉、四字句网格、`2000`。
- **入场**：0–12 `LW-TR-DIP-P`；8–54 `LW-CAM-PULL-BACK` 1.22→1.00，`y +12→0`（拉 + 微降）。
- **关键帧**：14/24/34/44 四个抽屉依次 `LW-DRAWER-POP`（`y 0→22px`，POP 14f），内容错峰 2f 淡入；20–48 背景四字句网格 opacity 0→0.16（错峰 1f）；28–56 `LW-NUM-ODO`：`0→2000`，四位定宽、低位先停（每位 dur 18+6k，delay 0/4/8/12），56–62 `LW-NUM-SLAM`（1.08→1）；62–72 `LW-TR-DIP-P`。
- **seed**：`s11-drawer-0..3`、`s11-grid`、`s11-num`。
- **陷阱**：数字 Sans 700 / 160px / tabular-nums，四位定宽；不写"2,000"；抽屉只 translateY，不做 3D 开合；"2000"落定后至少 10f 静止。

### s12 · 864–900 · 三本书并排，它厚一截

- **分层**：三本书（待登记 `G-BOOKS`）；X 标签弹幕。
- **入场**：0f 硬切；0–8 `LW-CAM-TRACK-LR` `x 0→−64`、`scale 1.02→1.06`、EASE-INKOUT（快速比较厚度）。
- **关键帧**：8–18 封面翻开（封面左移 90px、内页 `scale 0.96→1`、页缘 shadow）；18–30 七个标签从右飞入（`x +120→0`、seed y ±30、POP 12f、错峰 2f、旋 ±3°）；30–36 定格；36 硬切。
- **seed**：`s12-tag-0..6`。
- **陷阱**：36f 无转场，每拍 ≤8f；书厚对比靠横向位移 + 尺度，不做 3D；标签飞入方向统一从右，禁随机四散。

### s13 · 900–972 · "这跟我有什么关系？"被撞碎

- **分层**：暖黑底；X 大字、四字方块、碎片、标签。
- **入场**：0f 硬切（纸 → 黑，断崖）。
- **关键帧**：0–24 大字像弹幕飘过：`x +100→−50`、`y −20→0`、EASE-DRIFT；30 四字方块从右下 `(+260,+180)` 撞入，`scale 1.6→1.0`（IMPACT 8f），`LW-CAM-SHAKE-IMPACT` ±6px；32 大字碎成 30 片（`LW-FRAG-BURST`：v 10–22px/f、旋 ±25°/s、life 30f、末 8f fade）；44–60 碎片同位 crossfade 成标签（`LW-FRAG-TO-TAG`）；60 标签散定（锚点 944）；60–72 保持。
- **seed**：`s13-frag-0..29`、`s13-tag-0..29`。
- **陷阱**：黑场禁朱、禁白闪；大字 `paper` 0.92；碎片方向用 seed，禁 `Math.random`；撞击只一次，不做二次爆炸。

### s14 · 972–1068 · 0.8 秒一组，四组蒙太奇

- **分层**：四组现代图版（成语 / 古装剧 / 手机科普 / 四字句，暖灰；待登记）；X 四字句标签。
- **入场**：0f 硬切；每组严格 24f：`0–4` pop（scale 0.94→1、opacity 0→1、x +18→0），`4–18` hold + 微推 1.00→1.03，`18–24` out（x −12、opacity→0）。
- **关键帧**：0 / 24 / 48 / 72 四个切点（全局 972 / 996 / 1020 / 1044）；每组 +6f 标签 POP；每组切点 `LW-CAM-SHAKE-MICRO` ±1px；86–96 `LW-TR-DIP-P` 10f 收速。
- **seed**：`s14-<group>-tag`、`s14-shake`。
- **陷阱**：0.8s = 24f 必须在测试里断言（`duration === 24`）；组内只有一个焦点；快切要有呼吸——每组第 4–6f 才全亮；不做 zoom blur、不做甩镜。

### s15 · 1068–1140 · 四字 + 押韵，像乐高扣在一起

- **分层**：G03 纸底；X 积木块、波形、手机 UI。
- **入场**：0–10 `LW-TR-DIP-P`。
- **关键帧**：10/18/26/34 四个模块依次落下（`y −46→0`、`scale 1.04→1`、SNAP 12f），扣合处 notch 对齐；34–46 整组 `scale 1.02→1` 微弹（锚点 1114）；40–54 手机从下 `slide up 24px`、opacity 0→1；48–72 12 条波形（周期 18f、amp 0.3–1）；72 硬切。
- **seed**：`s15-block-0..3`、`s15-wave-phase`。
- **陷阱**：扣合用 notch 位移，不做 3D；波形 12 条，不铺满屏；手机 UI 暖纸色，不做蓝光；"啪嗒"声对每次落位。

### s16 · 1140–1212 · 一个方块，挤进 2000 条

- **分层**：G03；X 四字方块、18 个剪影、`1:2000`。
- **入场**：0f 硬切；6–54 `LW-CAM-PUSH-IN` 1.000→1.065，origin 方块中心。
- **关键帧**：16/24/32 三组剪影（每组 4–6 个）opacity 0→0.85、scale 0.9→1、组间 8f；16– 边框 `LW-BORDER-TREMBLE`（0.5px / 24f）；20–44 `LW-NUM-RATIO`：`1` 静态、`:` 24f 淡入、`2000` 走 odometer 24f；44–48 闪一次（opacity 1→0.35→1）；`LW-GLOW` 心跳 amp 0.04 / 36f；60–72 `LW-TR-DIP-P`。
- **seed**：`s16-sil-0..17`、`s16-tremble-phase`。
- **陷阱**：方块"膨胀不变形"：scale 容器 + `vector-effect: non-scaling-stroke`；剪影总共 ≤18；`1` 是标识不滚，只有 `2000` 滚。

### s17 · 1212–1284 · 书页溶解成手机搜索

- **分层**：G04a/G06 页；X 手机 UI（暖纸色）、搜索框、结果卡、古页 30% multiply 叠层。
- **入场**：0–12 `LW-TR-DIP-P`。
- **关键帧**：4–28 `LW-PAGE-DISSOLVE`（纸页 opacity 1→0 + 纤维 mask 横扫）；12–32 手机 `LW-UI-RISE`（y +28→0、scale 1.02→1、opacity 0→1）；32–72 搜索光标 16f 周期闪烁；36/40/44/48 `重华大孝` 四字逐字写入（4f / 字）；52 结果卡 `LW-SPRING-POP`（锚点 1264）；56 舜百科内容淡入；古页 30% multiply 从 12f 起常驻；72 硬切。
- **seed**：`s17-caret-phase`。
- **陷阱**：UI 是代码，不用真实 App 截图；搜索框字是代码字；溶解用 mask，不整屏 blur；结果卡只弹一次。

### s18 · 1284–1356 · 索引卡从书页里飞出来

- **分层**：G04a 页；X 12 张卡（4×3）、翻转背面小画。
- **入场**：0f 硬切。
- **关键帧**：4–42 12 张卡从中心 `(960,720)` 飞向 4×3 槽位（`LW-CARD-FLY`：16f 二次贝塞尔、seed 控制点、错峰 2f、旋 ±8→0、落位 6f SNAP）；4–52 网格容器 `rotateZ 2.2°→0`、`x +10→0`；42–58 翻面波（按 `(row*3+col)%4` 错峰 2f，即 0/2/4/6f，每卡 `rotateY 0→180°` 10f，背面小画 + 四字小标）；60–72 `LW-TR-DIP-P`。
- **seed**：`s18-card-0..11`、`s18-flip-order`。
- **陷阱**：翻 180° 后背面朝前且标签可读；一次翻面不来回；槽位固定 4×3；弧线控制点由 seed 决定，不随机排序。

### s19 · 1356–1440 · 新版来了，旧版还在

- **分层**：G08 四本版本封面；X 光桥、字样、光尘。
- **入场**：0–12 `LW-TR-DIP-P`。
- **关键帧**：12–60 `LW-CAM-TRACK-LR` `x 0→−70`（EASE-SLOW）；20–44 新封面 `x +40→0`、opacity 0→1；16–40 `LW-LIGHT-BRIDGE` 从旧版到新版 draw（6px 金线 + blur 8 screen 0.3），8 颗 sparks 由 seed 落在桥面；40–64 `传统文化读本` 六字逐字写入（4f / 字，错峰 3f，ink 0.9）；72–84 `LW-TR-FADE-OUT` 12f。
- **seed**：`s19-spark-0..7`。
- **陷阱**：光桥是金，不是白；旧版残破但不"烧边"；字样浮在光中，不贴封面；本镜是全片最后一次暖色上扬，速度必须降。

### s20 · 1440–1530 · 这本书还在，不厚

- **分层**：木桌 / 新版书 / 茶（待登记）；X 热气。
- **入场**：0–14 `LW-TR-FADE-IN`。
- **持续**：10–80 `LW-CAM-PUSH-MICRO` 1.000→1.028；10–90 `LW-STEAM` 3 条细带（上升 58px、sway 6px、opacity 0.10–0.14、blur 2px）；`LW-BREATHE` + `LW-DUST-4` 14 颗（gold 0.45）。
- **关键帧**：80 微推落定（锚点 1520）；78–90 `LW-TR-DIP-P`。
- **seed**：`s20-steam-0..2`、`s20-dust`。
- **陷阱**：热气不是烟：3 条细带、低透明度、慢；书与茶不动；留白 ≥40%；不加背景音乐式动效。

### s21 · 1530–1620 · 手指犹豫了一下，伸向书

- **分层**：G11 暖黑手与手机（待风格门产）；X 屏幕 UI、光、书页。
- **入场**：0–12 `LW-TR-DIP-P`。
- **关键帧**：6–66 `LW-CAM-PULL-BACK` 1.26→1.00，origin 手机 (960,420)；`LW-GLOW` 手机光 amp 0.4 / 60f；20 手入画；26–38 犹豫第一段（`x 0→10px`，12f）；38–50 停住（`±0.5px` 颤，8f 周期）；50–68 第二段（`10→34px`，18f，EASE-INKOUT，锚点 1598）；68–78 书页边缘上翘 2px + shadow；78–90 `LW-TR-DIP-P`。
- **seed**：`s21-tremble-phase`。
- **陷阱**：犹豫必须"两段式"，不是匀速；手机屏光暖白，不蓝；不加屏幕反光；手指不要碰到屏幕。

### s22 · 1620–1710 · 字化成鞭影，马跑进光里

- **分层**：G03 页；X 六字、鞭影、光；F01b 马。
- **入场**：0–12 `LW-TR-DIP-P`。
- **关键帧**：12–32 六字浮起（`LW-CHAR-FLOAT`，错峰 3f）；30–46 `LW-CHAR-TO-WHIP`（字 opacity→0 + 向鞭梢位移，鞭 path 34–50 draw）；40–70 光 bloom（金 opacity 0→0.22，30f 涨、末 10f 收）；46–62 鞭影扫过（`LW-WHIP` 15f），46 一记 `LW-CAM-SHAKE-IMPACT`；54–88 马 `LW-HORSE-RUN-AWAY`：`x −100→+120`、`scale 1→0.58`、opacity 0.95→0.55；`LW-CAM-FOLLOW` 增益 0.15 跟随 54–70 后释放；78–90 `LW-TR-FADE-OUT` 12f。
- **seed**：`s22-char-0..5`、`s22-whip`、`s22-horse`。
- **陷阱**：鞭影是"一道光"不是实体鞭；马要"远去"不是"冲镜"；字→鞭用 crossfade + 位移，不做 path morph；最后 20f 光必须收，不能停在最亮。

### s23 · 1710–1800 · 书名安静地留在黑里

- **分层**：G02 暖黑空场；X 竖排片名（T0b 144px）、副标（Sans 400 / 32px / muted）。
- **入场**：0–14 `LW-TR-FADE-IN`。
- **关键帧**：14/20/26/32 四字逐字 `LW-INK-REVEAL`（每字 6f，末字 38 定，锚点 1748）；42–58 副标"明代启蒙读物·中国典故索引"逐字淡入（16f）；`LW-GLOW` amp 0.4 / 90f；`LW-BREATHE`；`LW-DUST-4` 8 颗（gold 0.45）；74–90 `LW-TR-FADE-OUT` 16f，末帧 `#0F0E0C` + 2–4% 纸纹。
- **seed**：`s23-dust`、`s23-glow-phase`。
- **陷阱**：黑场只用 `paper` 与 `gold`，不用朱；片名竖排、不做横排；最后 4f 纯暖黑 + 微尘，不留字幕；末帧不是 `#000`。

---

## 6. 确定性规范

### 6.1 禁令与替代

| 禁用 | 替代 | 原因 |
|---|---|---|
| `Math.random()` | `random("sNN-elem-i")` | 同帧同像素；跨进程可复现 |
| `Date.now()` / `performance.now()` | 只用 `useCurrentFrame()` | 渲染时间不是叙事时间 |
| CSS `transition` / `@keyframes` | 帧驱动 `interpolate` | 墙钟动画不可控、不可逐帧 |
| `feTurbulence` / 逐帧噪声 | 静态纸纹 PNG / 静态噪点层 | 跨平台噪声不一致 |
| 全屏动态 `radial-gradient` | 线性渐变 / 单色 opacity / 小面积 radial | 本机 Chrome 确定性崩溃 |
| 渲染期网络 / 字体探测 | 预载字体、固定字族、固定字号 | 字体回退会改行宽 |
| `getBoundingClientRect()` 驱动布局 | 固定槽位 / 网格坐标 | 布局抖动 |
| 累加状态（`useState` 逐帧 +=） | 每帧由 `frame` 与 seed 重算 | 丢帧会漂移 |
| 同一帧叠两个 `EASE-BACK` | 一个弹入 + 一个 SETTLE | 过冲叠加不可控 |

### 6.2 seed 命名与表

规则：`random(seed)`；seed 字符串 = `sNN-<element>[-<index>]`；**同一元素每帧只读同一 seed，不在帧间改变 seed**。数组在组件 `useMemo(..., [])` 内一次生成，逐帧只做插值。

| 镜 | seed 前缀 | 用途 |
|---|---|---|
| s01 | `s01-title-0..3` / `s01-dust` / `s01-jitter` | 四字、浮尘、末字微震 |
| s02 | `s02-tile-0..3` / `s02-frag-<i>-<j>` / `s02-conv-<i>-<j>` | 四块、碎片、汇合路径 |
| s03 | `s03-dust-*` / `s03-light-phase` | 浮尘、光带相位 |
| s04 | `s04-dust-*` | 光柱浮尘 |
| s05 | `s05-whip-phase` / `s05-mane-*` | 鞭梢、鬃毛 |
| s06 | `s06-arc` / `s06-residual` | 光弧、残影 |
| s07 | `s07-dot-phase` | 朱点 / 下划线相位 |
| s08 | `s08-bars-phase` | 波形相位 |
| s09 | `s09-char-0..7` | 八字 |
| s10 | `s10-portrait-flicker` | 画像静颤 |
| s11 | `s11-drawer-0..3` / `s11-grid` / `s11-num` | 抽屉、网格、数字 |
| s12 | `s12-tag-0..6` | 标签 |
| s13 | `s13-frag-0..29` / `s13-tag-0..29` | 碎片、标签 |
| s14 | `s14-<group>-tag` / `s14-shake` | 标签、微震 |
| s15 | `s15-block-0..3` / `s15-wave-phase` | 积木、波形 |
| s16 | `s16-sil-0..17` / `s16-tremble-phase` | 剪影、边框颤 |
| s17 | `s17-caret-phase` | 光标闪 |
| s18 | `s18-card-0..11` / `s18-flip-order` | 卡片、翻面波 |
| s19 | `s19-spark-0..7` | 光桥火花 |
| s20 | `s20-steam-0..2` / `s20-dust` | 热气、浮尘 |
| s21 | `s21-tremble-phase` | 手指颤 |
| s22 | `s22-char-0..5` / `s22-whip` / `s22-horse` | 字、鞭、马 |
| s23 | `s23-dust` / `s23-glow-phase` | 浮尘、辉光 |

### 6.3 帧号铁律

1. **只用局部帧**：Sequence 挂载后 `useCurrentFrame()` 已是局部帧；镜内动画直接 `f = frame`，**禁止再减 shotStart / 幕起点**（历史事故：全幕集体错位）。
2. **显式传 `total`**：镜组件用 props 的 `total` 与 `frame` 算窗口；**禁用 `useVideoConfig().durationInFrames`** 算镜内进度（装配层拿到的是根时长）。
3. **窗口自适应**：`win(from, to)` 必须保证 `to ≥ from + 1`；短镜自动压缩，淡入淡出至少保留 1f 满亮度。
4. **切点帧号不动**：所有转场只改遮罩 opacity，不改 `durationFrames` / `startFrame`。
5. **帧数对账**：23 镜局部时长之和 = 1800；每镜 `start + duration` = 下一镜 `start`；用脚本校验，不靠肉眼。

### 6.4 确定性自检

- **grep 清零**：`rg "Math\.random|Date\.now|performance\.now|feTurbulence|requestAnimationFrame" videos/preprod-longwenbiamying` 必须为空（文档与注释除外）。
- **双渲哈希**：同一 bundle 渲同一帧两次，PNG SHA-256 必须相等；抽 s07 / s13 / s18 / s22 四帧（碎片 / 卡片 / 鞭影最多）。
- **单调断言**：对所有 `interpolate` 的 `inputRange` 写单测，断言严格递增；短镜窗口单独跑。
- **seed 断言**：同一 seed 调 `random` 1000 次，结果集合大小 = 1；不同 seed 结果不同。
- **帧数断言**：s14 每组 `duration === 24`；s12 `duration === 36`；s19 `duration === 84`。
- **视觉抽帧**：按 §1.5 锚点各抽 ±1f，检查落定是否在同一帧；转场边界抽 `F−1 / F / F+1` 三帧，检查中介色是否满色。

### 6.5 性能预算

| 项 | 上限 | 说明 |
|---|---|---|
| 单镜运动 DOM 节点 | ≤ 40 | 碎片 / 卡片 / 粒子另计 |
| 单镜粒子 | ≤ 36 | dust + frag + spark 合计 |
| 单镜 SVG path 节点 | ≤ 150 | 鞭 / 偏旁 / 轮廓 |
| blur | ≤ 8px，且只作用于 ≤30% 画面 | 禁全屏 blur |
| 渐变 | 线性 / 静态 radial；禁全屏动态 radial | 稳定性 |
| 同帧重算 | O(n)，n ≤ 200 | 不做嵌套循环动画 |

---

## 7. 开工顺序与验收

### 7.1 建议实现顺序

1. `videos/preprod-longwenbiamying/motion-tokens.ts`：落地 §2 全部令牌 + §6.2 seed 表 + 三个网格；先写单测（单调、seed、帧数）。
2. 书挡镜 s01 / s23 + `ShotShell` + `CaptionInk`：先定"黑场—纸场—黑场"的底与字幕。
3. Act3 高风险镜：s13（碎片）→ s14（24f 快切）→ s15（扣合）→ s16（数字）→ s17（UI 溶解）→ s18（卡片阵列）。
4. Act2 主体：s05 / s06（鞭与马）→ s07 / s08（节拍）→ s09 / s10（浮字 / 裂像）→ s11 / s12（抽屉 / 三书）。
5. Act1 与 Act4 其余：s02 / s03 / s04、s19 / s20 / s21 / s22。
6. 转场审计：对照 §3.2 逐个边界抽三帧；字幕窗口审计；数据镜复看。
7. 确定性审计（§6.4）→ 全片拼装 → 抽帧验收。

### 7.2 验收清单

- [ ] 23/23 矩阵每格有令牌；出场列与 §3.2 一致；转场计数与 §3.1 一致。
- [ ] 23 镜局部时长之和 = 1800；每镜起止连续；`shots-manifest.json` 与分镜一致。
- [ ] 所有镜头运动走 `LW-EASE-SLOW` / `DRIFT`，主运动无 `LW-LINEAR`（后者仅 dust 下落取模 / wave 相位）；推拉不超 F 1.10 / X 1.25，G 默认 1.06，s04 拉远 1.30 按 §7.3-4 例外。
- [ ] 所有切点为 6f 整数倍；Act2/3 内部事件落 6f；s14 每组 24f。
- [ ] 数据：`2000` 与 `1:2000` 滚动落定；落定帧对 §1.5；`1` 不滚；tabular-nums。
- [ ] 字幕：6f 淡入 / 淡出；安全窗 12f；一镜一句；无底板、无逐字动画。
- [ ] 转场：dip 双端满色；边界三帧颜色一致；无跨镜图层；无白闪。
- [ ] 色：无 `#000` / `#FFF`；朱仅 s02（唯一黑场例外，≤0.4%）/ s07；其余黑场零朱；金只做光。
- [ ] 确定性：grep 清零；双渲哈希一致；`inputRange` 单测绿。
- [ ] 性能：单镜节点 / 粒子 / path 不超预算；无全屏动态 radial。
- [ ] 连续性：s07→s08 页位继承；s05→s06 鞭/光弧交接；s12→s13 纸↔黑断崖；s19→s20 速度降档。

### 7.3 风险与待定（需 Lead 裁定）

1. **23 镜 vs 33 镜**：本规范按 23 镜写；若最终 manifest 采用 33 镜，§4 / §5 需按新镜号重排，令牌与参数可复用，镜级帧窗必须重算。
2. **资产缺口**：s04 图书馆、s11 抽屉、s12 三书、s14 四组现代图、s20 木桌茶、s10 人物线稿尚无登记资产；本规范按视觉事件预留层位，资产到位后只换 `staticFile`，不改动效参数。
3. **dip vs 真 crossfade**：当前按逐镜渲染链路用"双端 dip"；若装配层未来支持 6–8f 帧重叠，可把 11 处叠化升级为真 crossfade，动效参数不变。
4. **s04 起拉 1.30**：上采样 24%，已用 blur 遮软；若风格门认为软，改用 2048 预裁版或把起拉降到 1.18。
5. **音乐 tempo**：75 BPM 是建议值；若作曲定 90 BPM（品牌默认），s14 的 24f 组与拍不同源，需按帧锚点重新对音，不动画面。
6. **s14 现代图版风格**：古装剧 / 手机科普图版涉及版权与风格统一，需在资产层确认"暖灰、无品牌、不见正脸"后再进镜头。
7. **旁白未定稿**：字幕窗只给安全窗与对齐公式；旁白落点表出来后需回填 `CaptionInk` 的 `appearAt`。

---

## 8. 版本记录

- **v1（2026-11-29）**：初稿。按 `storyboard-v1.md` 23 镜 / 1800f 落地；101 枚令牌（81 基础 + 20 复合）；24 边界转场矩阵；23 镜逐镜实现要点；确定性 seed 表；与 `art-direction.md` v2 的镜号差异、资产缺口、dip 转场方案登记在 §7.3。