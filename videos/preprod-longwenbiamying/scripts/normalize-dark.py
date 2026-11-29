#!/usr/bin/env python3
"""暗场黑位归一：把暗场底的中位黑位抬到 #0F0E0C，保留左上光。

用法:
  python3 scripts/normalize-dark.py \
    --in out/art-longwenbiamying/G01-r2-02.png \
    --out out/art-longwenbiamying/G01-v1.jpg
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image

TARGET = np.array([15.0, 14.0, 12.0], dtype=np.float64)  # #0F0E0C


def patch(arr: np.ndarray, fx: float, fy: float, half: int = 18) -> np.ndarray:
    h, w = arr.shape[:2]
    y, x = int(h * fy), int(w * fx)
    p = arr[max(0, y - half) : min(h, y + half), max(0, x - half) : min(w, x + half)]
    return np.median(p.reshape(-1, 3), axis=0)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="dst", required=True)
    ap.add_argument("--quality", type=int, default=92)
    args = ap.parse_args()

    rgb = np.asarray(Image.open(args.src).convert("RGB")).astype(np.float64)
    # 避开左上光：取右、下、右下、右上、左下五处暗部
    points = [(0.90, 0.10), (0.90, 0.50), (0.90, 0.90), (0.10, 0.90), (0.50, 0.95)]
    samples = np.stack([patch(rgb, x, y) for x, y in points])
    black = np.median(samples, axis=0)
    offset = TARGET - black
    out = np.clip(rgb + offset[None, None, :], 0, 255)
    Image.fromarray(out.round().astype(np.uint8)).save(args.dst, quality=args.quality, subsampling=0, optimize=True)

    chk = np.asarray(Image.open(args.dst).convert("RGB")).astype(np.float64)
    after = np.median(np.stack([patch(chk, x, y) for x, y in points]), axis=0)
    print(f"src black   #{int(black[0]):02X}{int(black[1]):02X}{int(black[2]):02X}")
    print(f"offset      {offset[0]:+.1f} {offset[1]:+.1f} {offset[2]:+.1f}")
    print(f"after black #{int(after[0]):02X}{int(after[1]):02X}{int(after[2]):02X}")
    print(f"delta RGB   {after - TARGET}")
    print(f"size        {Path(args.dst).stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
