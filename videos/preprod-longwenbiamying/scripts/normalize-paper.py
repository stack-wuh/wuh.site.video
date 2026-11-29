#!/usr/bin/env python3
"""G03 纸色归一：把宣纸底的中位纸色压到 #F5F0E8，保留纤维细节。

用法:
  python3 scripts/normalize-paper.py \
    --in out/art-longwenbiamying/G03-r2-01.png \
    --out out/art-longwenbiamying/G03-v1.jpg
"""
from __future__ import annotations

import argparse
import math
from pathlib import Path

import numpy as np
from PIL import Image

TARGET = np.array([245.0, 240.0, 232.0], dtype=np.float64)  # #F5F0E8


def srgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB 0..255 -> CIELAB (D65)."""
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m = np.array(
        [
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041],
        ],
        dtype=np.float64,
    )
    xyz = c @ m.T
    white = np.array([0.95047, 1.0, 1.08883], dtype=np.float64)
    xyz = xyz / white
    f = np.where(xyz > 0.008856, np.cbrt(xyz), (7.787 * xyz) + (16.0 / 116.0))
    return np.stack(
        [116.0 * f[..., 1] - 16.0, 500.0 * (f[..., 0] - f[..., 1]), 200.0 * (f[..., 1] - f[..., 2])],
        axis=-1,
    )


def delta_e_2000(lab1: np.ndarray, lab2: np.ndarray) -> float:
    """CIEDE2000，单对色。"""
    L1, a1, b1 = lab1
    L2, a2, b2 = lab2
    C1 = math.hypot(a1, b1)
    C2 = math.hypot(a2, b2)
    Cbar = (C1 + C2) / 2.0
    G = 0.5 * (1.0 - math.sqrt(Cbar**7 / (Cbar**7 + 25.0**7)))
    a1p, a2p = (1.0 + G) * a1, (1.0 + G) * a2
    C1p, C2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1p = math.degrees(math.atan2(b1, a1p)) % 360.0
    h2p = math.degrees(math.atan2(b2, a2p)) % 360.0
    dLp = L2 - L1
    dCp = C2p - C1p
    if C1p * C2p == 0:
        dhp = 0.0
    elif abs(h2p - h1p) <= 180:
        dhp = h2p - h1p
    elif h2p - h1p > 180:
        dhp = h2p - h1p - 360
    else:
        dhp = h2p - h1p + 360
    dHp = 2.0 * math.sqrt(C1p * C2p) * math.sin(math.radians(dhp) / 2.0)
    Lbarp = (L1 + L2) / 2.0
    Cbarp = (C1p + C2p) / 2.0
    if C1p * C2p == 0:
        hbarp = h1p + h2p
    elif abs(h1p - h2p) <= 180:
        hbarp = (h1p + h2p) / 2.0
    elif h1p + h2p < 360:
        hbarp = (h1p + h2p + 360) / 2.0
    else:
        hbarp = (h1p + h2p - 360) / 2.0
    T = (
        1.0
        - 0.17 * math.cos(math.radians(hbarp - 30))
        + 0.24 * math.cos(math.radians(2 * hbarp))
        + 0.32 * math.cos(math.radians(3 * hbarp + 6))
        - 0.20 * math.cos(math.radians(4 * hbarp - 63))
    )
    dtheta = 30.0 * math.exp(-(((hbarp - 275.0) / 25.0) ** 2))
    RC = 2.0 * math.sqrt(Cbarp**7 / (Cbarp**7 + 25.0**7))
    SL = 1.0 + (0.015 * (Lbarp - 50.0) ** 2) / math.sqrt(20.0 + (Lbarp - 50.0) ** 2)
    SC = 1.0 + 0.045 * Cbarp
    SH = 1.0 + 0.015 * Cbarp * T
    RT = -math.sin(math.radians(2 * dtheta)) * RC
    return math.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH))


def median_patch(arr: np.ndarray, fx: float, fy: float, half: int = 24) -> np.ndarray:
    h, w = arr.shape[:2]
    y, x = int(h * fy), int(w * fx)
    p = arr[max(0, y - half) : min(h, y + half), max(0, x - half) : min(w, x + half)]
    return np.median(p.reshape(-1, 3), axis=0)


def remove_narrow_seams(rgb: np.ndarray, threshold: float = -4.5, max_width: int = 8, min_width: int = 2) -> tuple[np.ndarray, list[tuple[int, int]]]:
    """压下纸面里 1–8px 宽的竖向接缝/折痕；只处理远离边缘的窄带。"""
    gray = rgb.mean(axis=2)
    col = gray.mean(axis=0)
    base = np.convolve(col, np.ones(101) / 101.0, mode="same")
    dev = col - base
    hits = np.where(dev < threshold)[0]
    groups: list[tuple[int, int]] = []
    if hits.size:
        start = prev = int(hits[0])
        for x in hits[1:]:
            x = int(x)
            if x == prev + 1:
                prev = x
            else:
                groups.append((start, prev))
                start = prev = x
        groups.append((start, prev))
    out = rgb.copy()
    fixed: list[tuple[int, int]] = []
    for x0, x1 in groups:
        width = x1 - x0 + 1
        if x0 < 32 or x1 > rgb.shape[1] - 33 or width > max_width or width < min_width:
            continue
        left = np.clip(x0 - 7, 0, rgb.shape[1] - 1)
        right = np.clip(x1 + 7, 0, rgb.shape[1] - 1)
        avg = (rgb[:, left, :] + rgb[:, right, :]) / 2.0
        for x in range(x0, x1 + 1):
            out[:, x, :] = 0.15 * rgb[:, x, :] + 0.85 * avg
        fixed.append((x0, x1))
    return out, fixed


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="dst", required=True)
    ap.add_argument("--target", default="f5f0e8")
    ap.add_argument("--quality", type=int, default=92)
    args = ap.parse_args()

    target = np.array([int(args.target[i : i + 2], 16) for i in (0, 2, 4)], dtype=np.float64)
    rgb = np.asarray(Image.open(args.src).convert("RGB")).astype(np.float64)
    h, w = rgb.shape[:2]

    points = [(0.12, 0.12), (0.88, 0.12), (0.12, 0.88), (0.88, 0.88), (0.50, 0.50)]
    samples = np.stack([median_patch(rgb, x, y) for x, y in points])
    src_med = np.median(samples, axis=0)
    gain = target / np.maximum(src_med, 1.0)

    # 先压窄接缝，再做整体纸色迁移；不做局部平场，避免把接缝一起放大。
    cleaned, seams = remove_narrow_seams(rgb)
    out = np.clip(cleaned * gain[None, None, :], 0, 255)
    Image.fromarray(out.round().astype(np.uint8)).save(args.dst, quality=args.quality, subsampling=0, optimize=True)

    chk = np.asarray(Image.open(args.dst).convert("RGB")).astype(np.float64)
    after = np.median(np.stack([median_patch(chk, x, y) for x, y in points]), axis=0)
    de = delta_e_2000(srgb_to_lab(after), srgb_to_lab(target))
    print(f"src median  #{int(src_med[0]):02X}{int(src_med[1]):02X}{int(src_med[2]):02X}")
    print(f"gain        {gain[0]:.4f} {gain[1]:.4f} {gain[2]:.4f}")
    print(f"after median #{int(after[0]):02X}{int(after[1]):02X}{int(after[2]):02X}")
    print(f"DeltaE00    {de:.3f}")
    print(f"size        {Path(args.dst).stat().st_size / 1024:.0f} KB")
    print(f"seams       {seams}")
    print(f"points      {[tuple(int(v) for v in s) for s in samples]}")


if __name__ == "__main__":
    main()
