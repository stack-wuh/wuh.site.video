#!/usr/bin/env python3
"""水墨构件抠纸：把素纸底墨稿转成透明 RGBA，墨色统一 #2B2620。"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def key_ink(path: Path, out: Path, ink=(43, 38, 32), threshold: float = 0.055, median: int = 3):
    im = Image.open(path).convert("RGB")
    rgb = np.asarray(im).astype(np.float32)
    lum = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    paper = float(np.percentile(lum, 95))
    alpha = np.clip((paper - lum) / max(paper - 24.0, 1.0), 0.0, 1.0)
    alpha[alpha < threshold] = 0.0
    a = Image.fromarray((alpha * 255).astype(np.uint8), "L").filter(ImageFilter.MedianFilter(median))
    rgba = np.zeros((*alpha.shape, 4), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = ink
    rgba[..., 3] = np.asarray(a)
    Image.fromarray(rgba, "RGBA").save(out)
    print(f"  paper_lum {paper:.1f}  ink px {(rgba[...,3]>0).mean()*100:.2f}%  {out} ({out.stat().st_size/1024:.0f}KB)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="out", required=True)
    ap.add_argument("--median", type=int, default=3)
    ap.add_argument("--threshold", type=float, default=0.055)
    a = ap.parse_args()
    key_ink(Path(a.src), Path(a.out), threshold=a.threshold, median=a.median)


if __name__ == "__main__":
    main()
