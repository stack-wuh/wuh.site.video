# 《龙文鞭影》短片 · 资产登记

> 与 `art-direction.md` §1.2 逐行镜像。未登记资产不上机；换图必升版本并改引用。
> 最后更新：2026-11-29 · 美术设定 v2.3 / 资产层第一轮

## 已定稿（v1）

> 母带在 `out/art-longwenbiamying/`；渲染引用件已复制到 `public/longwenbiamying/frames/`（`staticFile` 根）。换图两处一起升版本。

| 编号 | 文件 | 尺寸/格式 | 大小 | 定稿依据 | 状态 |
|---|---|---|---|---|---|
| G01 | `out/art-longwenbiamying/G01-v1.jpg` | 2048×1152 / JPEG q92 | 242 KB | 取自 `G01-r2-02`；黑位归一到 `#0F0E0C`（原 `#100704`，offset `-1/+7/+8`）；书悬浮、无桌面/地面/倒影；四眼线装、空白题签 | 可用；题签文字留给 X01 |
| G02 | `out/art-longwenbiamying/G02-v1.jpg` | 2048×1152 / JPEG q92 | 335 KB | 取自 `G02-r2-01`；黑位归一到 `#0F0E0C`（原 `#040502`，offset `+11/+9/+10`）；空场、无纸页/物体/边界，左上柔光 | 可用；光带略宽，代码可压 |
| G03 | `out/art-longwenbiamying/G03-v1.jpg` | 2048×1152 / JPEG q92 | 289 KB | 取自 `G03-r2-01`；纸色归一到 `#F5F0E8`（gain `1.0294/1.0300/1.0741`），5 点 ΔE00 **0.975**；已用窄缝抑制压掉 `(1504,1505)` 竖缝 | 可用；极淡纸纹交给 PaperGrain |
| G04a | `out/art-longwenbiamying/G04a-v1.jpg` | 2048×1152 / JPEG q92 | 322 KB | `G03-v1` + `X32` 叠层，90° 正俯、满版、无中缝/书脊/第二页，底部留 160px | 可用；版框墨色/线宽待 100% 复核 |
| X32 | `public/longwenbiamying/overlays/paper-frame-v1.png` / `paper-title-frame-v1.png` | 2048×1152 / PNG RGBA | 12 KB / 12 KB | 双边版框 3/1px + 8 列版式（7 条界行）+ 固定种子木刻缺口；`gen-paper-frame.py` 生成；`--variant title` 出扉页版（无界行） | 可用；1920 版同名 `@1920` |
| F01b | `out/art-longwenbiamying/F01b-v1.png` | 2048×1152 / PNG RGBA | 282 KB | 取 `F01b-r1-01`；水墨马、无鞍无缰、四蹄入画、右侧留白；`key-ink.py --threshold .12` 抠纸，墨色统一 `#2B2620` | 可用；`public/longwenbiamying/elements/` |
| F05a | `out/art-longwenbiamying/F05a-v1.png` | 2048×1152 / PNG RGBA | 63 KB | 取 `F05a-r2-02`；白描右手食指按纸；`key-ink.py --threshold .12` 抠纸 | 可用；r1 写实版已判废 |
| T01 | `out/art-longwenbiamying/T01-v1.png` → `public/longwenbiamying/elements/T01-v1.jpg` | 1440×1152 / JPEG q90 | 327 KB | AI 静帧「古装剧」：将军半跪、盔缨、长枪、残旗、单一顶光；降饱和 0.68 后入库，仅作 s20 电视屏内画面（diegetic 屏内容，不进纸面） | 可用；s20 专用 |

## 未定稿 / 待补

| 编号 | 现状 | 下一步 |
|---|---|---|
| G04b | `out/art-longwenbiamying/G04b-v1.jpg`；G03-v1 + `paper-title-frame-v1.png`；无界行，中央 360×720 题名区留白 | 可用；X08 题名层待接 |
| G05 / G06 / G07 / G08 | 未生图 | 等 G01/G02/G03 锁定后按 §5.5 参考锁铺量 |
| G09 / G10 / G11 / G12 | 未生图 | 同上；G11 先试 2 张，锁手机屏正对镜头 |
| F03 / F03b / F04 | 未生图 | 先排 F01b/F05a，再学童组；F03 只做剪影不见五官 |

## 验收记录

| 资产 | 纸色/黑位 | 墨色/色相 | 字/印/屏 | 光向 | 物/手/人 | 连续 | 结论 |
|---|---|---|---|---|---|---|---|
| G01-v1 | 黑位 #0F0E0C，ΔRGB 0 | 墨褐，未测 | 题签空白，无字 | 左上，无第二光源 | 书悬浮，四眼线装，比例待量 | 与 G02 同黑位 | 可用 |
| G02-v1 | 黑位 #0F0E0C，ΔRGB 0 | 暖黑，未测 | 无字 | 左上单束，光带偏宽 | 空场，无物体 | 与 G01 同黑位 | 可用 |
| G03-v1 | 纸色 #F5F0EA，ΔE00 0.975 | 纸色 R≥G≥B | 无字 | 均匀漫射（底纸例外） | 无物体 | 与 G04a 同纸 | 可用；接缝待处理 |
| G04a-v1 | 纸色继承 G03-v1 | 版框墨 #2B2620 | 无字 | 90° 正俯，均匀 | 单页，无中缝 | 与 G03 同纸 | 可用；版框待 100% 复核 |

## 版本与引用纪律

- 定稿文件名固定 `-vN`；候选留 `-rN-nn` 或 `cand-*`，不直接引用。
- 换图：升 `-vN` → 改 `staticFile` → 改本表；三件事缺一不可。
- G01/G02/G03/G04a 的 JPEG 仅用于底图；X32 叠层必须用 PNG，不能用 JPEG。
- 联系表：`out/art-longwenbiamying/contact-sheet-assets-v2.jpg`（G01/G02/G03/G04a/G04b/F01b/F05a）；v1 为前五件。
- 抠纸脚本：`scripts/key-ink.py`；F 资产默认 `--threshold .12`，纸底越白可调高。
