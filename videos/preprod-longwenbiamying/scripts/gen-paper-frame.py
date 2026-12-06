#!/usr/bin/env python3
"""X32 版框/界行：确定性生成明代刻本单页的纯几何叠层。

- 2048×1152 透明 PNG，供 Remotion `staticFile` 叠加；
- 双边版框 + 8 列版式（7 条界行）+ 固定种子木刻缺口；
- 另出 1920×1080 缩放版和一张 G04a 合成预览。

用法:
  python3 scripts/gen-paper-frame.py \
    --paper out/art-longwenbiamying/G03-v1.jpg \
    --out-dir ../../public/longwenbiamying/overlays \
    --preview out/art-longwenbiamying/G04a-v1.jpg
"""
from __future__ import annotations

import argparse
import random
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 2048, 1152
INK = (43, 38, 32, 218)  # #2B2620，留一点纸底透出
SEED = 3204

# 版心：左右 112，上 96，下留 160 给字幕
BOX = (112, 96, 1936, 990)
OUTER_W = 3
INNER_INSET = 18
INNER_W = 1
COLS = 8


def dashed_line(draw: ImageDraw.ImageDraw, p0: tuple[int, int], p1: tuple[int, int], rng: random.Random, width: int) -> None:
    """把一条线拆成短段，按固定种子留 1–2px 木刻缺口。"""
    x0, y0 = p0
    x1, y1 = p1
    length = max(abs(x1 - x0), abs(y1 - y0))
    if length == 0:
        return
    step = 3.0 if width >= 2 else 2.0
    t = 0.0
    while t < length:
        seg = rng.uniform(18.0, 46.0)
        gap = rng.choice([0.0, 0.0, 0.0, 1.0, 2.0])
        a = t / length
        b = min(1.0, (t + seg) / length)
        draw.line(
            [
                (x0 + (x1 - x0) * a, y0 + (y1 - y0) * a),
                (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b),
            ],
            fill=INK,
            width=width,
        )
        t += seg + gap


def _draw_frame(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], title_only: bool, seed: int) -> None:
    x0, y0, x1, y1 = box
    for inset, width in ((0, OUTER_W), (INNER_INSET, INNER_W)):
        rng = random.Random(seed + inset)
        bx0, by0, bx1, by1 = x0 + inset, y0 + inset, x1 - inset, y1 - inset
        dashed_line(draw, (bx0, by0), (bx1, by0), rng, width)
        dashed_line(draw, (bx1, by0), (bx1, by1), rng, width)
        dashed_line(draw, (bx1, by1), (bx0, by1), rng, width)
        dashed_line(draw, (bx0, by1), (bx0, by0), rng, width)
    if not title_only:
        cx0, cy0, cx1, cy1 = x0 + INNER_INSET + 12, y0 + INNER_INSET + 12, x1 - INNER_INSET - 12, y1 - INNER_INSET - 12
        for i in range(1, COLS):
            x = round(cx0 + (cx1 - cx0) * i / COLS)
            rng = random.Random(seed + 100 + i)
            dashed_line(draw, (x, cy0), (x, cy1), rng, INNER_W)


def build_overlay(title_only: bool = False, spread: bool = False) -> Image.Image:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if spread:
        for i, box in enumerate(((96, 96, 1000, 990), (1048, 96, 1952, 990))):
            _draw_frame(draw, box, title_only, SEED + i * 1000)
        draw.line((1024, 90, 1024, 996), fill=(43, 38, 32, 150), width=2)
    else:
        _draw_frame(draw, BOX, title_only, SEED)
    return img

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--paper", required=True)
    ap.add_argument("--out-dir", default="../../public/longwenbiamying/overlays")
    ap.add_argument("--preview", default="out/art-longwenbiamying/G04a-v1.jpg")
    ap.add_argument("--quality", type=int, default=92)
    ap.add_argument("--variant", choices=("page", "title", "spread"), default="page")
    args = ap.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    frame = build_overlay(title_only=args.variant == "title", spread=args.variant == "spread")
    stem = {"title": "paper-title-frame-v1", "spread": "paper-spread-frame-v1"}.get(args.variant, "paper-frame-v1")
    frame_path = out_dir / f"{stem}.png"
    frame.save(frame_path)
    frame.resize((1920, 1080), Image.Resampling.LANCZOS).save(out_dir / f"{stem}@1920.png")

    paper = Image.open(args.paper).convert("RGB")
    if paper.size != (W, H):
        paper = paper.resize((W, H), Image.Resampling.LANCZOS)
    preview = paper.convert("RGBA")
    preview.alpha_composite(frame)
    Path(args.preview).parent.mkdir(parents=True, exist_ok=True)
    preview.convert("RGB").save(args.preview, quality=args.quality, subsampling=0, optimize=True)

    alpha = frame.getchannel("A")
    bbox = alpha.getbbox()
    ink_px = sum(alpha.histogram()[1:])
    print(f"overlay     {frame_path} ({frame_path.stat().st_size / 1024:.0f} KB)")
    print(f"bbox        {bbox}")
    print(f"ink pixels  {ink_px} ({ink_px / (W * H) * 100:.3f}% of frame)")
    print(f"preview     {args.preview} ({Path(args.preview).stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
