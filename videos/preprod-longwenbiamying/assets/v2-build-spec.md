# 《龙文鞭影》4 分钟版 · 新镜实现规范（给并行实现的智能体）

> 真源：`storyboard-v2.md`（逐镜 11 列）、`storyboard.md`（已换成 41 镜导入表）、`shots-manifest.json`（已 import：41 镜 / 7200f / 5 幕）。
> 你只负责**分配给你的 sNN.tsx 文件**；不要改 `manifest.ts` / `registry.ts` / `routes.tsx` / `caption-cues.ts` / `motion-tokens.ts` / 组件 / storyboard / 任何其它镜文件。

## 1. 硬规则（违反即返工）

1. 一个镜一个文件：`videos/longwenbiamying/shots/sNN.tsx`，`export default XxxShot`，组件名用 `S05` 这类大写镜号。
2. **本文件只画镜内容**：不画入场/出场转场遮罩（`ShotShell` 在外层按 manifest 的 in/out 处理）。首 `inFrames` 帧、末 `outFrames` 帧是转场窗口，关键信息别放进去。
3. 组件内 `useCurrentFrame()` 拿到的是**镜内本地帧** 0…duration-1。
4. 一切运动**确定性**：只用 remotion 的 `random('seed-string')`；禁 `Math.random` / `Date.now` / `performance.now`。
5. 颜色只能用 `C.*`（`../motion-tokens`）与 `alpha(C.xxx, 0-1)`；朱色只在问号/韵脚/朱拓，金色只当光。纸色 `#F5F0E8`、墨 `#2B2620`。
6. 字体：中文一律 `fontFamilies.serif`（Noto Serif SC 700）或 `fontFamilies.sans`（正文/UI 400）。字号大、留白多；黑场大字 144px 竖排。
7. 画面语言是「纸本 + 墨 + 光」：纸面/纸卡用 `PaperCard`，底图用 `Plate`，光用 `LightWash`，颗粒用 `DustField`，鞭用 `WhipPath`，人物剪影用 `InkFigure` / `PortraitSketch`。禁止照片写实风、渐变塑料感、发光描边、Emoji、图标库。
8. 每镜末尾放 `<CaptionInk cue="sNN" />`（镜号与文件名一致）。字幕文案由 `caption-cues.ts` 提供，**不要在镜文件里写旁白文字**。
9. 文件头注释按现有镜格式写：`/* 镜 NN · 标题 · 局部帧 [0,DUR) · DURf */`，下面列分层/关键帧/seed。
10. 代码风格：TypeScript + React FC，2 空格缩进，单引号，行宽 ≤ 120。不新增共享组件（需要的效果内联在文件里）。

## 2. 可复用件（先读这几个文件再动手）

- `videos/longwenbiamying/motion-tokens.ts`：`C`（颜色）、`FN`（进度/呼吸/光晕等纯函数）、`EASE`（缓动）、`EL`（元素动效库）、`COMP`（组件级动效）、`CAM`、`CLAMP`。
- `videos/longwenbiamying/components/`：
  - `Plate`：底图/元素载体。props `src`（相对 `longwenbiamying/`，如 `frames/G03-v1.jpg`）、`scale`、`x`、`y`、`rotate`、`opacity`、`blend`（纸层用 `multiply`）、`fit`。
  - `PaperCard`：纸卡/纸片/大字板底座。props `chars`、`width`、`height`、`charSize`、`layout`（`row|column|grid`）、`tone`（`paper|reverse`）、`knife`、`rotate`、`opacity`、`style`。
  - `LightWash`：光。`mode: 'sweep'|'arc'|'bridge'|'bloom'`，`color: 'gold'|'paper'`，`from/to/width/opacity/progress/curve/blur`。
  - `DustField`：颗粒。`seed/count/goldRatio/wind/blend/opacity`。
  - `WhipPath`：鞭影。`from/to/curve/width/opacity/dry/ghost/progress`。
  - `InkFigure`：小人物剪影（`variant: 'sit'|'stand'|'walk'`，`size`，`flip`）。
  - `PortraitSketch`：刻本小像（读文件确认可用 variant）。
- 参考实现（挑 3 个读）：`shots/s01.tsx`（黑底书名/大字板）、`shots/s11.tsx`（刻本页 vs 四字高亮）、`shots/s20.tsx`（纸面静物/书）、`shots/s30.tsx`（现代暗场+手机+手）、`shots/s37.tsx`（鞭影+马）、`shots/s24.tsx`（纸卡/波形）。

## 3. 可用素材（`public/longwenbiamying/`）

| 文件 | 内容 |
|---|---|
| `frames/G01-v1.jpg` | 暗底旧书封面（悬浮/特写） |
| `frames/G02-v1.jpg` | 暖黑暗场，左上斜光 |
| `frames/G03-v1.jpg` | 宣纸纸面底图（最常用） |
| `frames/G04a-v1.jpg` | 刻本页（有版框/界行） |
| `frames/G04b-v1.jpg` | 空白版框纸页 |
| `frames/G05-v1.jpg` | 空白档案表格纸（两列格） |
| `frames/G06-v1.jpg` | 摊开的书页（亮、发黄） |
| `frames/G07-v1.jpg` / `G08-v1.jpg` | 一排旧书（深底、书脊/题签） |
| `frames/G09-v1.jpg` | 古装空房间（屏风/矮几/窗） |
| `frames/G10-v1.jpg` | 现代教室学生背影 |
| `frames/G11-v1.jpg` | 真人手 + 深色屏手机（暖黑场） |
| `frames/G12-v1.jpg` / `G12-cutout-v2.png` | 新版深墨书封面（cutout 带透明通道，可 rotate/缩放） |
| `elements/F01b-v3.png` | 奔马（alpha 掩膜） |
| `elements/F01c-v2.png` | 站姿马（透明 PNG） |
| `elements/F05a-v1.png` | 白描手（食指指向，透明 PNG） |
| `elements/F03-v1.png` | 四个跪坐学童剪影 |
| `elements/F04a-v1.png` | 奔跑学童剪影 |

缺失素材（F07 小像、F08 幕布、F05b 双手、G05 书架、G06 闭架书库等）→ **用代码画替代**，不要引用不存在的文件。

## 4. 逐镜任务清单（按镜号）

### s05 · 150f · 600–750 一只手掠过书脊
画面：近景，一只手从画面下缘掠过一排书脊，指尖停在最底层那本，没拿。镜头跟随横移。左上光打亮手背与书脊顶部。
实现建议：`G08-v1`（一排旧书）做底 + 轻微横移（`x` 20→-40）；`F05a-v1.png` 手从右下入画横移，40–90f 指尖悬停书脊上沿、92–110f 指尖下压 2px 再收回（`translateY` + 微小 scale）；`DustField` 少量；热区在画面中部。尾帧：手指停在书脊上沿。
时长 150f，字幕 cue `s05`。

### s06 · 150f · 750–900 图书馆馆藏卡
画面：90° 正俯，一张馆藏卡（空白格 + 手写体年份褪色）压在书封上，卡角被光抬起，阴影在右下。
实现建议：`G12-cutout-v2.png` 平放（scale ~0.55）或 `G01` 作书封；卡用 `PaperCard`（320×220，`tone="paper"`，`knife={false}`）内联 3 行格线（细线 ink 12%）+ 两行"手写体"年份（serif 斜体感、ink 45%，如 `一九八七`）；20–60f 卡从右下轻推入位，抬角用 2px 旋转 + 阴影；`LightWash` sweep 自左上来，60–90f 抬光。尾帧：卡角抬起、右下阴影。
时长 150f，cue `s06`。

### s07 · 150f · 900–1050 闭架书库门缝光
画面：闭架书库，一道窄光从门缝切入，照亮浮尘与一册书脊；大面积暖黑，只有一道光。
实现建议：暖黑底 `C.bg`；门缝光用 `LightWash mode="sweep"`（窄 width 120，color paper，斜向）+ 两层薄光带；浮尘 `DustField blend="screen" goldRatio=0.2`；一册书脊用代码画（窄长纸卡/深色块 + 题签细条，位于光带中，仍不清晰）；10–60f 光带渗出，60–120f 浮尘旋停。不用 G02 也行，但可作底。
时长 150f，cue `s07`，出镜 dipD（外层处理）。

### s08 · 150f · 1050–1200 黑场大字「一本没人翻的书」
画面：纯暖黑 #0F0E0C，竖排大字 144px 纸色，逐字亮起，停一拍后整字隐；留 30f 纯黑呼吸。
实现建议：`AbsoluteFill` 暖黑 + `fontFamilies.serif 700`、`writingMode: 'vertical-rl'`、`fontSize: 144`、`color: C.paper`、`letterSpacing` 适度；每字 opacity 30+i*6 → +20f；100–125f 全隐；左上极淡 `LightWash bloom`（paper 6%）。
时长 150f，**无字幕**（不写 CaptionInk）。

### s17 · 165f · 2655–2820 另两本退场
画面：正俯，三本书并排，另两本滑出画框，只留《龙文鞭影》居中；书名题签仍空白。
实现建议：三本书用 `PaperCard` 竖排（宽 210/230/260、高 560/600/640，tone paper，题签用内联细框），居中于 (960,540)；0–40f 三本并排；40–90f 左右两本向两侧滑出并微旋转；90–165f 单书居中、缓慢推（scale 1→1.04）；空白题签留白。尾帧：单书居中、题签空白。
时长 165f，cue `s17`。

### s18 · 150f · 2820–2970 索引纸片翻过
画面：正俯特写，两千条索引纸片（四字一句）连续翻过成一条带，每片边缘 1 个朱点（朱面积 ≤0.5%）；运动模糊感。
实现建议：`G03` 纸底；12–18 片 `PaperCard` 窄条（宽 150 高 200，四字竖排 28px）+ 每片右下 4px 朱点（`C.seal`，最多 1 个），从右到左高速掠过（x 从 1200+i*80 → -400，缓出），带 2–3px 位移模糊（用 `filter: blur(1.5px)` 仅对运动段）；60–120f 速度衰减，最后一片翻落停在 (1100,600)。尾帧：最后一片落定、朱点在纸上。
时长 150f，cue `s18`，出镜 dipD。

### s19 · 180f · 2970–3150 黑场大字「两千个典故，四字一格」
画面：暖黑，竖排 144px 纸色大字，两侧可点缀极小 4px 网格点阵（金/纸色 4%）。逐字亮起、停一拍、隐。
时长 180f，**无字幕**。

### s21 · 150f · 3300–3450 「重华大孝」裂开 + 舜小像 + 现代 UI
画面：正俯刻本页，四字「重华大孝」裂开露出刻本小像（舜），再叠一层现代界面（短视频标题「孝」，占右 1/3），古今同构；现代层淡出后只剩小像。
实现建议：`G04a-v1.jpg` 底；`PaperCard` 四字（2×2，charSize 120）叠在页上；30–60f 四字沿中缝分开（左右各位移 90px、旋转 ±2°），`PortraitSketch` 自中缝淡入；70–110f 右 1/3 出现暖纸色现代 UI 卡（圆角 12、纸色底、墨字「孝」+ 播放条 + 点赞数字，全部代码、无 logo）；110–150f 现代层淡出。尾帧：只剩小像。
时长 150f，cue `s21`。

### s22 · 165f · 3450–3615 「武穆精忠」裂开 + 岳飞小像 + 幕布剪影
画面：四字裂开，露出岳飞线描小像；画右再叠戏台幕布一角剪影（红幕退为暗褐、半透明、不出现正脸），幕布落下遮住小像一半。
实现建议：同 s21 的裂开语法（同一版式节奏）；`PortraitSketch` 岳飞；幕布用代码：右侧竖向暗褐布幔（3–4 条 2px 褶皱线、`alpha('#4a3a2c', .55)`），100–150f 自上而下沉降遮住小像右半；整镜 1.00→1.04 慢推。
时长 165f，cue `s22`。

### s31 · 150f · 5355–5505 搜索「重华大孝」联想空白
画面：正俯特写搜索界面（暖纸屏），搜索框占上 1/3，逐字输入「重华大孝」，联想区一片空白，删掉重打；光标 blinking。
实现建议：全代码 UI：暖纸色面板铺满画面（`C.paper`→`C.paperDeep` 微渐变）、顶部搜索框（圆角 10、1px ink 12% 边）、输入文字 serif 34px 墨 80%，逐字 10–60f；70–90f 退格删掉，95–125f 重打；联想区 5 条空白占位（1px 横线 ink 8%，无文字）；光标 2px 墨条 20f 周期闪烁。
时长 150f，cue `s31`。

### s32 · 150f · 5505–5655 搜《三字经》联想满屏
画面：同版式 UI，输入「三字经」，联想词满屏滚出，与 s31 的空形成对拍。
实现建议：复用 s31 的版式参数（自己写，不抽组件）：输入「三字经」后 40–100f 联想词 8 条（宋体 26px 墨 70%）自下而上密集滚入，末尾停住；尾帧满屏联想词。
时长 150f，cue `s32`。

### s33 · 150f · 5655–5805 结果页全是「三分钟讲完」
画面：结果页 3 列缩略图，全是"三分钟讲完"解说视频缩略（无真人脸、无 logo），色调低饱和；末段全部灰化只留标题。
实现建议：3×2 网格缩略（每格 380×220，纸色底 + 1px 线框 + 中央抽象图形：几条横线/一个圆，禁止人物头像）；标题文字「三分钟讲完」「五分钟看懂」等 3–6 字，serif 22px 墨 65%；90–140f 逐格降饱和至 20%（用半透明纸罩 `alpha(C.paper, .55)` 压过）。
时长 150f，cue `s33`。

### s34 · 150f · 5805–5955 手指停在屏幕上、屏暗
画面：特写，手指停在屏幕上，屏幕亮→暗（不锁屏），手背纹路被左上光打出。
实现建议：`G11-v1.jpg`（真人手+深色屏）做底：屏区提亮为暖纸（叠一个矩形纸色层 + 内容极淡）；30–90f 该纸色层 opacity 1→0.08，屏幕暗下去；手背用 `LightWash bloom` paper 12% 保持光；尾帧屏全暗、手还在。
时长 150f，cue `s34`，出镜 dipD。

### s35 · 150f · 5955–6105 双手合上旧书、压出浮尘
画面：近景正俯，双手从两侧收拢合上书，合拢瞬间压出一线浮尘。
实现建议：`G01-v1.jpg`（书封）做底？更稳：`G03` 纸底 + 代码旧书（深墨封面 + 纸页侧边）；左右各一只手用 `F05a-v1.png` 镜像（`transform: scaleX(-1)`）从画面外 0–70f 收到书两侧，70–100f 合拢；100–115f 书缝合上一线 `alpha(C.paper,.9)` 高光 + 12 颗尘粒 `DustField`（白/纸色，screen 提亮）。
时长 150f，cue `s35`，出镜 dipD（外层处理）。

### s36 · 150f · 6105–6255 黑场大字「你不知道，它一直在」
画面：暖黑，竖排 144px 纸色大字，停一拍后隐，留白。
时长 150f，**无字幕**。

### s39 · 165f · 6675–6840 重印本内页目录页
画面：正俯特写，目录页：四字一句、两句一联排下来，页边有索引编号；缓慢下降（100→96%）。
实现建议：`G04b-v1.jpg`（空白版框）做底；用 `PaperCard`/绝对定位文字排 4 列 × 8 行四字句（serif 30–34px 墨 82%，行高 1.9），右侧页边竖排索引编号（sans 14px 墨 45%）；10–120f 缓降 + 极淡扫描光；纸纹吃光。
时长 165f，cue `s39`。

### s40 · 165f · 6840–7005 合上书，封面题签朝上
画面：中景正俯，合上的书居中，封面题签空白朝上，手离开画框；最后光扫过。
实现建议：`G12-cutout-v2.png` 平放（rotate -4°，scale .56，中心 960,540）；`F05a` 或代码手 0–40f 从右侧退出画外；40–140f 书保持静止 + `LightWash sweep` 自左上扫过题签（8%/16%），尾帧光在题签上。
时长 165f，cue `s40`，出镜 dipD。

### s41 · 195f · 7005–7200 黑场留白
画面：暖黑，仅极淡纸纹与左上余光，无字；画面收至全黑。
实现建议：`C.bg` 底 + `G03` 纸纹极淡（opacity .06，`multiply`）+ 左上 `LightWash bloom` paper 5%；80–170f 整体 opacity 1→0（叠黑场到 0.98），尾帧近全黑。
时长 195f，**无字幕**，出镜 fade（外层处理）。

## 5. 交付要求

- 只写分配给你的文件；写完自查：`grep -n "Math.random\|Date.now" <file>` 必须无结果；`grep -n "CaptionInk cue" <file>` 与镜号一致（除无字幕镜）。
- 不要运行 `tsc`（别的镜文件还没写完，会报大量无关错误）；如需语法自查，用 `node /Users/wuhong/shadow-desktop/github/wuh.site.video/node_modules/typescript/bin/tsc --noEmit --jsx react-jsx --esModuleInterop --skipLibCheck --moduleResolution bundler --module esnext --target es2020 <your-file>`（允许 import 报错，只要没有语法错）。
- 完成后在回复里列出：文件路径、时长、关键帧表、用到的素材、自检结果。