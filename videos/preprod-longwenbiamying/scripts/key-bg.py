#!/usr/bin/env python3
"""把纯色/灰底上的器物抠成透明 RGBA（用于 G12 这类平铺书封）。"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="dst", required=True)
    ap.add_argument("--feather", type=float, default=28.0)
    a = ap.parse_args()
    im = Image.open(a.src).convert("RGB")
    rgb = np.asarray(im).astype(np.float32)
    # 四角 8% 区域的中位数作为背景色
    h, w = rgb.shape[:2]
    k = max(4, int(min(h, w) * 0.04))
    corners = np.concatenate([
        rgb[:k, :k].reshape(-1, 3), rgb[:k, -k:].reshape(-1, 3),
        rgb[-k:, :k].reshape(-1, 3), rgb[-k:, -k:].reshape(-1, 3),
    ])
    bg = np.median(corners, axis=0)
    dist = np.sqrt(((rgb - bg[None, None, :]) ** 2).sum(axis=2))
    alpha = np.clip((dist - 14.0) / a.feather, 0.0, 1.0)
    alpha[alpha < 0.06] = 0.0
    a_img = Image.fromarray((alpha * 255).astype(np.uint8), "L").filter(ImageFilter.MedianFilter(3))
    out = np.dstack([rgb, np.asarray(a_img)]).round().astype(np.uint8)
    Image.fromarray(out, "RGBA").save(a.dst)
    print(f"bg #{int(bg[0]):02X}{int(bg[1]):02X}{int(bg[2]):02X}  alpha px {(np.asarray(a_img)>0).mean()*100:.2f}%  {a.dst} ({Path(a.dst).stat().st_size/1024:.0f}KB)")


if __name__ == "__main__":
    main()
