#!/usr/bin/env bash
# 风格门生图：G03 宣纸底 / G04a 刻本单页
# 用法：
#   bash scripts/gen-style-gate.sh G03 1 3
#   bash scripts/gen-style-gate.sh G03 2 3
#   bash scripts/gen-style-gate.sh G03 1 2 2   # 从第 2 张起补 2 张
#   G04a 已改为 G03 + X32 代码合成，不再生图。
# 说明：每轮默认 3 张，逐张调用，避免依赖 --n>1；第 2 轮前先看第 1 轮。
set -euo pipefail

ASSET="${1:-}"
ROUND="${2:-1}"
COUNT="${3:-3}"
START="${4:-1}"

if [[ "$ASSET" == "G04a" ]]; then
  echo "G04a 已改为 G03 + X32 代码合成，不再生图；只跑 G03。" >&2
  exit 2
fi
if [[ "$ASSET" != "G03" ]]; then
  echo "用法: bash scripts/gen-style-gate.sh G03 <1|2> [1-6] [start]" >&2
  exit 2
fi
if [[ "$ROUND" != "1" && "$ROUND" != "2" ]]; then
  echo "轮次只能是 1 或 2" >&2
  exit 2
fi
if ! [[ "$COUNT" =~ ^[1-6]$ ]]; then
  echo "每轮张数只能是 1-6" >&2
  exit 2
fi
if ! [[ "$START" =~ ^[1-6]$ ]]; then
  echo "起始序号只能是 1-6" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/out/art-longwenbiamying"
SIZE='2048*1152'
MODEL='wan2.7-image-pro'

# 直连 DashScope 生图，绕开本机 bl CLI 的 exit 139（update 检查 + undici 代理）。
# 入口：scripts/gen-image-direct.py；config 从 ~/.bailian/config.json 的 active profile 读。
NEG_BASE='文字, 汉字, 书法, 题字, 落款, 印章, 朱文, 白文, 签名, 水印, 角标, 二维码, 屏幕文字, 图标, 现代印刷, 胶装, 条形码, 照片, 摄影, 写实皮肤, 3D渲染, CGI, 塑料感, 镜面高光, 彩色, 蓝色, 青色, 绿色, 紫色, 高饱和, 霓虹, 彩虹, 金箔, 鲜红, 大红, 正红, 品红, 灯笼, 龙纹, 祥云, 卡通, 动漫, 插画感, 强对比, 硬阴影, 过曝, 暗角, 画框, 相框, 花边, 卷轴装裱, 多余人物, 多余物件'

case "$ASSET" in
  G03)
    PROMPT='中国水墨纸本，宣纸纸面局部特写，米白微暖，纸纤维与帘纹隐约可见，云母颗粒，低对比，均匀漫射光，纸面亮度均匀，纸纹连续铺满整个画面，没有纸边、没有折痕、没有接缝、没有书页结构，画面空无一物，无任何文字、图案、污渍。'
    NEG="$NEG_BASE, 褶皱, 明暗大块, 明暗渐变, 暗角, 图案, 阴影, 污渍, 裂纹, 接缝, 折痕, 纸边, 纸张边缘, 书页, 对折, 装订, 中缝, 文字"
    ;;
  G04a)
    PROMPT='明代木刻本单张书页，宣纸纸本，四周双边版框，竖排界行，墨线有刀刻缺口，纸面微凸，纸边毛口，低对比，空白版面。90° 正俯，画面里只有这一张书页，版框外纸边延伸出画面，满版；版框内全空白，无文字、无插图、无标点；页面底部留出约 160px 空白。不是摊开的书，没有版心、鱼尾、中缝、书脊、第二页。'
    NEG="$NEG_BASE, 现代排版, 横排, 标点, 彩色套印, 网点, 完整正文, 插图, 双页, 摊开, 对开, 中缝, 书脊, 版心, 鱼尾, 桌面, 灰色背景, 第二页, 装订"
    ;;
esac

GEN="$ROOT/scripts/gen-image-direct.py"
if [[ "${DRY_RUN:-0}" != "1" ]] && [[ ! -f "$GEN" ]]; then
  echo "找不到 $GEN" >&2
  exit 127
fi

mkdir -p "$OUT"
echo "asset=$ASSET round=$ROUND count=$COUNT"
echo "out=$OUT"

for ((i=START; i<START+COUNT; i++)); do
  printf -v PREFIX '%s-r%s-%02d' "$ASSET" "$ROUND" "$i"
  cmd=(python3 "$GEN"
    --model "$MODEL"
    --prompt "$PROMPT"
    --negative "$NEG"
    --size "$SIZE"
    --out "$OUT/$PREFIX.png")
  if [[ "${DRY_RUN:-0}" == "1" ]]; then
    printf 'DRY RUN %s\n' "$PREFIX"
    printf 'python3 %s --model "%s" --prompt "%s" --negative "%s" --size "%s" --out "%s"\n' \
      "$GEN" "$MODEL" "$PROMPT" "$NEG" "$SIZE" "$OUT/$PREFIX.png"
  else
    echo "→ $PREFIX"
    "${cmd[@]}"
  fi
done
