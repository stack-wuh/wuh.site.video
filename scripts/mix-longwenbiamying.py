#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《龙文鞭影》BGM 校验 / 归一 / 限幅 + 与成片 mux 的命令生成与验证。

本机没有 remotion 成片（禁止本机 render，CI 才出片），所以：
  · 默认只校验 public/longwenbiamying/bgm/bgm-v1.wav 并打印 mux 命令；
  · --placeholder-film 会用 ffmpeg 造一条 60s/1800f/30fps 黑场占位 mp4，把 mux 真跑一遍验证参数；
  · --film 指向真实成片时，直接产出 <out>.mp4 并 ffprobe 复核。

用法：
  python scripts/mix-longwenbiamying.py                          # 校验 + 打印命令
  python scripts/mix-longwenbiamying.py --placeholder-film       # 造占位片并实跑 mux（验收用）
  python scripts/mix-longwenbiamying.py --film out/longwenbiamying.mp4 --out delivery/longwenbiamying.mp4
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

PROJ = Path(__file__).resolve().parents[1]
BGM_DIR = PROJ / "public" / "longwenbiamying" / "bgm"
BGM = BGM_DIR / "bgm-v1.wav"
TMP = PROJ / ".tmp" / "mix-longwenbiamying"
FFMPEG = "/usr/local/bin/ffmpeg"
FFPROBE = "/usr/local/bin/ffprobe"

SR = 48000
DUR = 60.0
TOTAL_FRAMES = 1800
FPS = 30


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def probe(path: Path) -> dict:
    out = run([FFPROBE, "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]).stdout
    return json.loads(out)


def stream_summary(info: dict) -> dict:
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    return {
        "format": info["format"]["format_name"],
        "duration": float(info["format"].get("duration", 0)),
        "video": None if not v else {
            "codec": v["codec_name"], "width": v["width"], "height": v["height"],
            "fps": v["r_frame_rate"], "frames": v.get("nb_frames"),
            "duration": float(v.get("duration", 0)),
        },
        "audio": None if not a else {
            "codec": a["codec_name"], "sampleRate": int(a["sample_rate"]),
            "channels": a["channels"], "bitrate": a.get("bit_rate"),
            "duration": float(a.get("duration", 0)),
        },
    }


def measure_loudness(path: Path) -> dict:
    r = run([FFMPEG, "-hide_banner", "-nostats", "-i", str(path),
             "-af", "ebur128=peak=true", "-f", "null", "-"])
    txt = r.stderr
    summary = txt[txt.rfind("Summary:"):]
    i = float(summary.split("I:")[1].split("LUFS")[0].strip())
    tp = float(summary.split("Peak:")[1].split("dBFS")[0].strip())
    lra = float(summary.split("LRA:")[1].split("LU")[0].strip())
    return {"integratedLufs": i, "truePeakDbfs": tp, "lraLu": lra}


def normalize_bgm(src: Path, dst: Path, target_i: float = -18.0, tp: float = -1.0) -> dict:
    """把 BGM 归一到 target LUFS 并限幅到 true peak ≤ tp；已达标则原样复制。"""
    m = measure_loudness(src)
    dst.parent.mkdir(parents=True, exist_ok=True)
    if abs(m["integratedLufs"] - target_i) <= 0.3 and m["truePeakDbfs"] <= tp + 0.05:
        subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(src), "-c", "copy", str(dst)], check=True)
        return {"action": "passthrough", "before": m, "after": m}
    gain = target_i - m["integratedLufs"]
    af = f"volume={gain:.3f}dB,alimiter=limit={10 ** (tp / 20):.4f}:level=false"
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(src), "-af", af,
                    "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(dst)], check=True)
    return {"action": "gain+limit", "gainDb": round(gain, 3), "before": m, "after": measure_loudness(dst)}


def make_placeholder_film(path: Path) -> Path:
    """60s / 1800f / 30fps 黑场 + 画面角落帧号，占位验证 mux 参数。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        return path
    # 注：本机 ffmpeg 不带 drawtext（无 libfreetype），占位片只用纯黑场 + 逐帧渐变标记
    subprocess.run([
        FFMPEG, "-y", "-v", "error",
        "-f", "lavfi", "-i", "color=c=0x0F0E0C:s=1920x1080:r=30:d=60",
        "-vf", "format=yuv420p",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
        "-frames:v", str(TOTAL_FRAMES), str(path),
    ], check=True)
    return path


def mux(film: Path, bgm: Path, out: Path) -> list[str]:
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        FFMPEG, "-y", "-v", "error",
        "-i", str(film), "-i", str(bgm),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
        "-ar", str(SR), "-ac", "2",
        "-shortest", "-movflags", "+faststart", str(out),
    ]
    subprocess.run(cmd, check=True)
    return cmd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--bgm", default=str(BGM))
    ap.add_argument("--film", default=None, help="真实成片 mp4（CI 产物）")
    ap.add_argument("--out", default=None, help="mux 输出 mp4")
    ap.add_argument("--placeholder-film", action="store_true", help="造 60s 占位片实跑 mux")
    args = ap.parse_args()

    bgm = Path(args.bgm)
    if not bgm.exists():
        print(f"✗ 找不到 BGM：{bgm}（先跑 scripts/bgm-longwenbiamying.py）")
        return 2
    info = stream_summary(probe(bgm))
    loud = measure_loudness(bgm)
    checks = {
        "sampleRate48k": info["audio"]["sampleRate"] == SR,
        "stereo": info["audio"]["channels"] == 2,
        "duration60": abs(info["duration"] - DUR) < 0.0005,
        "peakLeMinus1": loud["truePeakDbfs"] <= -1.0,
        "loudness18pm2": abs(loud["integratedLufs"] + 18) <= 2.0,
    }
    print(f"BGM 校验：{bgm}")
    print(f"  {info['audio']['codec']} {info['audio']['sampleRate']}Hz {info['audio']['channels']}ch "
          f"{info['duration']:.3f}s | I={loud['integratedLufs']:.2f} LUFS TP={loud['truePeakDbfs']:.2f} dBFS LRA={loud['lraLu']:.1f} LU")
    for k, v in checks.items():
        print(f"  [{'PASS' if v else 'FAIL'}] {k}")
    if not all(checks.values()):
        print("✗ BGM 未达 spec，先修合成器再 mux")
        return 3

    # 归一/限幅落一份交付副本（通常 passthrough）
    TMP.mkdir(parents=True, exist_ok=True)
    norm = TMP / "bgm-v1-normalized.wav"
    res = normalize_bgm(bgm, norm)
    print(f"  归一/限幅：{res['action']} -> {norm}")

    report: dict = {
        "bgm": str(bgm.relative_to(PROJ)),
        "format": info,
        "loudness": loud,
        "checks": checks,
        "normalize": res,
        "muxCommand": None,
        "muxVerify": None,
    }

    film = None
    if args.placeholder_film:
        film = make_placeholder_film(TMP / "placeholder-film.mp4")
    elif args.film:
        film = Path(args.film)
        if not film.exists():
            print(f"✗ 找不到成片：{film}")
            return 2

    if film is not None:
        out = Path(args.out) if args.out else TMP / "placeholder-muxed.mp4"
        cmd = mux(film, norm, out)
        report["muxCommand"] = " ".join(cmd)
        m = stream_summary(probe(out))
        report["muxVerify"] = m
        print(f"  mux: {out}")
        print(f"  视频 {m['video']['codec']} {m['video']['width']}x{m['video']['height']} "
              f"{m['video']['fps']}fps {m['video']['frames']}f {m['video']['duration']:.3f}s")
        print(f"  音频 {m['audio']['codec']} {m['audio']['sampleRate']}Hz {m['audio']['channels']}ch "
              f"{m['audio']['duration']:.3f}s")
        ok = (m["video"]["frames"] == str(TOTAL_FRAMES) and abs(m["duration"] - DUR) < 0.05
              and m["audio"]["sampleRate"] == SR and m["audio"]["channels"] == 2)
        print(f"  mux 参数验证：{'PASS' if ok else 'FAIL'}")
        if not ok:
            return 3
    else:
        cmd = [
            "ffmpeg", "-y", "-i", "out/longwenbiamying.mp4", "-i", str(bgm.relative_to(PROJ)),
            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
            "-ar", str(SR), "-ac", "2", "-shortest", "-movflags", "+faststart",
            "delivery/longwenbiamying.mp4",
        ]
        report["muxCommand"] = " ".join(cmd)
        print("\nmux 命令（成片就位后执行）：")
        print("  " + " ".join(cmd))

    TMP.mkdir(parents=True, exist_ok=True)
    (TMP / "mix-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n",
                                         encoding="utf-8")
    print(f"  报告：{TMP / 'mix-report.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
