#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《龙文鞭影》60s BGM 床——确定性合成器（numpy，无外部采样/无版权素材）。

设计见 videos/longwenbiamying/assets/bgm-score.md。要点：
  · D 羽调式（D F G A C），BPM 75（1 拍 = 0.8s = 24 帧，正好对上 s14 快切 972/996/1020/1044）
  · 四幕 0–360 / 360–900 / 900–1440 / 1440–1800 帧：稀疏 → 加层 → 最密最强 → 骤简收束
  · 纯代码合成：加法/减法合成 + 确定性噪声纹理 + 合成 IR 卷积混响；seed 固定
  · 输出 48kHz/16bit/2ch、精确 60.000s、峰值 ≤ −1 dBFS、积分响度 −18±2 LUFS

用法：
  python scripts/bgm-longwenbiamying.py            # 生成 bgm-v1.wav + bgm-cues.json + waveform png
  python scripts/bgm-longwenbiamying.py --check    # 连跑两次比对哈希（确定性验收）
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import wave
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

SR = 48000
DUR = 60.0
N = int(round(DUR * SR))
FPS = 30
TOTAL_FRAMES = 1800
BPM = 75
BEAT = 60.0 / BPM            # 0.8s = 24 帧
BAR = 4 * BEAT               # 3.2s = 96 帧
SEED = 20261129

PROJ = Path(__file__).resolve().parents[1]
ASSETS = PROJ / "videos" / "longwenbiamying" / "assets"
OUT_DIR = PROJ / "public" / "longwenbiamying" / "bgm"
TMP = PROJ / ".tmp" / "bgm-longwenbiamying"
FFMPEG = "/usr/local/bin/ffmpeg"
FFPROBE = "/usr/local/bin/ffprobe"

# D 羽调式（D 小调五声）：D F G A C
NOTE = {
    "D1": 36.71, "F1": 43.65, "G1": 49.00, "A1": 55.00,
    "D2": 73.42, "F2": 87.31, "G2": 98.00, "A2": 110.00, "C3": 130.81,
    "D3": 146.83, "F3": 174.61, "G3": 196.00, "A3": 220.00, "C4": 261.63,
    "D4": 293.66, "F4": 349.23, "G4": 392.00, "A4": 440.00, "C5": 523.25,
    "D5": 587.33, "F5": 698.46, "A5": 880.00, "D6": 1174.66,
}
ACT_FRAMES = [0, 360, 900, 1440, 1800]
# 四幕动态配平（Act3 为参考电平）：保证可测的 Act1 < Act2 < Act3 > Act4
ACT_GAIN = {1: 0.68, 2: 1.30, 3: 1.08, 4: 1.12}
ACT_SECS = [f / FPS for f in ACT_FRAMES]


def sec(frames: float) -> float:
    return frames / FPS


# ----------------------------------------------------------------------------- 基础工具
def env_exp(n: int, tau: float, sr: int = SR) -> np.ndarray:
    return np.exp(-np.arange(n) / (tau * sr)).astype(np.float32)


def env_adsr(n: int, attack: float, release: float, sr: int = SR) -> np.ndarray:
    a = max(1, int(attack * sr))
    r = max(1, int(release * sr))
    e = np.ones(n, dtype=np.float32)
    a = min(a, n)
    e[:a] = np.linspace(0, 1, a, dtype=np.float32) ** 1.5
    if r < n:
        e[n - r:] *= np.linspace(1, 0, r, dtype=np.float32) ** 1.5
    return e


def ff_lowpass(x: np.ndarray, fc: float, order: int = 2) -> np.ndarray:
    """FFT 域零相位低通（Butterworth 幅度），短块使用。"""
    n = len(x)
    if n < 8:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    H = 1.0 / np.sqrt(1.0 + (f / max(fc, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n).astype(np.float32)


def ff_highpass(x: np.ndarray, fc: float, order: int = 2) -> np.ndarray:
    n = len(x)
    if n < 8:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    H = 1.0 - 1.0 / np.sqrt(1.0 + (f / max(fc, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n).astype(np.float32)


def noise_burst(n: int, rng: np.random.Generator, fc: float, hp: float = 40.0) -> np.ndarray:
    x = rng.standard_normal(n).astype(np.float32)
    x = ff_highpass(x, hp)
    return ff_lowpass(x, fc)


# ----------------------------------------------------------------------------- 乐器
def inst_pluck(freq: float, amp: float, rng: np.random.Generator,
               decay: float = 0.55, bright: float = 0.55, detune: float = 0.0) -> np.ndarray:
    """拨弦（古琴/筝质感）：谐波堆 + 指数衰减 + 拨片噪声。"""
    n = int(decay * 5.0 * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    nh = 9
    for h in range(1, nh + 1):
        f = freq * h * (1.0 + 0.0006 * h)
        a = (1.0 / h) ** (0.9 + (1.0 - bright) * 1.6)
        if h >= 2:
            a *= 0.55  # 模拟拨弦位置（靠近琴首，高次谐波弱）
        ph = rng.random() * 2 * np.pi
        sig += (a * np.sin(2 * np.pi * f * t + ph)).astype(np.float32)
    if detune:
        sig2 = np.sin(2 * np.pi * freq * (1 + detune) * t).astype(np.float32) * 0.25
        sig = sig + sig2
    body = ff_lowpass(sig, 5200)
    env = env_exp(n, decay * 0.42)
    pick = noise_burst(int(0.006 * SR), rng, 6000, 1200)
    body[:len(pick)] += pick * 0.35
    body *= env
    body *= amp
    # 归一化峰值，让不同音高响度接近
    pk = np.max(np.abs(body)) or 1.0
    return (body / pk * amp).astype(np.float32)


def inst_pad(freq: float, amp: float, dur: float, rng: np.random.Generator,
             attack: float = 1.2, release: float = 1.6) -> np.ndarray:
    """气声铺底：三个微失谐正弦 + 低通噪声。"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    for k, det in ((1, 0.0), (2, 0.0018), (3, -0.0021)):
        sig += (k == 1) * np.sin(2 * np.pi * freq * t).astype(np.float32)
        sig += 0.35 * np.sin(2 * np.pi * freq * (1 + det) * t + k).astype(np.float32)
    sig *= 0.6
    breath = noise_burst(n, rng, 900, 120) * 0.12
    sig = ff_lowpass(sig + breath, 2200)
    e = env_adsr(n, attack, release)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp * e).astype(np.float32)


def inst_kick(amp: float, rng: np.random.Generator, f0: float = 96.0,
              f1: float = 42.0, dur: float = 0.38) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.045)
    phase = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(phase).astype(np.float32)
    click = noise_burst(int(0.004 * SR), rng, 4000, 800) * 0.25
    body[:len(click)] += click
    body *= env_exp(n, 0.11)
    pk = np.max(np.abs(body)) or 1.0
    return (body / pk * amp).astype(np.float32)


def inst_snare(amp: float, rng: np.random.Generator, dur: float = 0.22) -> np.ndarray:
    n = int(dur * SR)
    x = noise_burst(n, rng, 5200, 900)
    body = ff_highpass(ff_lowpass(x, 5200), 900)
    t = np.arange(n) / SR
    tone = 0.25 * np.sin(2 * np.pi * 185 * t).astype(np.float32)
    sig = (body * env_exp(n, 0.055) + tone * env_exp(n, 0.07)).astype(np.float32)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_hat(amp: float, rng: np.random.Generator, dur: float = 0.06) -> np.ndarray:
    n = int(dur * SR)
    x = noise_burst(n, rng, 14000, 6000)
    sig = (x * env_exp(n, 0.014)).astype(np.float32)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_shaker(amp: float, rng: np.random.Generator, dur: float = 0.09) -> np.ndarray:
    n = int(dur * SR)
    x = noise_burst(n, rng, 9000, 3500)
    sig = (x * (env_exp(n, 0.02) * 0.8 + 0.2)).astype(np.float32)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_bass(freq: float, amp: float, dur: float, rng: np.random.Generator) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t)).astype(np.float32)
    sig = ff_lowpass(sig, 320)
    sig *= env_exp(n, dur * 0.22) * (1 - np.exp(-t / 0.006))
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_subdrop(amp: float, rng: np.random.Generator, dur: float = 1.3) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 30 + 70 * np.exp(-t / 0.55)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = (np.sin(phase) * env_exp(n, 0.5)).astype(np.float32)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_riser(amp: float, dur: float, rng: np.random.Generator) -> np.ndarray:
    """噪声上扬：低通中心随时间抬高 + 幅度渐强（结束点精确落在幕边界）。"""
    n = int(dur * SR)
    x = rng.standard_normal(n).astype(np.float32)
    lo = ff_lowpass(x, 420, 1)
    hi = ff_lowpass(x, 7000, 1)
    w = np.linspace(0, 1, n, dtype=np.float32) ** 2
    sig = (lo * (1 - w) + hi * w * 1.1).astype(np.float32)
    t = np.arange(n) / SR
    sig *= (np.linspace(0, 1, n, dtype=np.float32) ** 1.8) * env_exp(n, dur * 0.9)
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_impact(amp: float, rng: np.random.Generator, dur: float = 1.6) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 34 + 46 * np.exp(-t / 0.35)
    phase = 2 * np.pi * np.cumsum(f) / SR
    boom = np.sin(phase).astype(np.float32) * env_exp(n, 0.55)
    crash = noise_burst(n, rng, 3800, 300) * env_exp(n, 0.22) * 0.5
    sig = boom + crash
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


# ----------------------------------------------------------------------------- 混音总线
@dataclass
class Event:
    t: float
    sig: np.ndarray
    pan: float = 0.0
    send: float = 0.2
    act: int = 1
    label: str = ""


@dataclass
class Score:
    events: list[Event] = field(default_factory=list)
    cues: list[dict] = field(default_factory=list)

    def add(self, e: Event) -> None:
        self.events.append(e)


def stereo_place(L: np.ndarray, R: np.ndarray, sig: np.ndarray, t: float, pan: float) -> None:
    s = int(round(t * SR))
    if s >= N:
        return
    if s < 0:
        sig = sig[-s:]
        s = 0
    n = min(len(sig), N - s)
    if n <= 0:
        return
    gl = np.cos((pan + 1) * np.pi / 4)
    gr = np.sin((pan + 1) * np.pi / 4)
    L[s:s + n] += sig[:n] * gl
    R[s:s + n] += sig[:n] * gr


def make_ir(rng: np.random.Generator, secs: float = 1.35, decay: float = 0.33) -> tuple[np.ndarray, np.ndarray]:
    n = int(secs * SR)
    t = np.arange(n) / SR
    e = np.exp(-t / decay).astype(np.float32)
    irs = []
    for _ in range(2):
        x = rng.standard_normal(n).astype(np.float32) * e
        x = ff_lowpass(x, 5200)
        x[: int(0.012 * SR)] *= np.linspace(0.2, 1, int(0.012 * SR), dtype=np.float32)
        # 能量归一：卷积后 RMS 量级不随 IR 长度漂移（不归一会把混响放大约 sqrt(n) 倍）
        x = (x / np.sqrt(np.sum(x.astype(np.float64) ** 2))).astype(np.float32)
        irs.append(x)
    return irs[0], irs[1]


def conv_reverb(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir) - 1)))
    X = np.fft.rfft(x, n)
    H = np.fft.rfft(ir, n)
    return np.fft.irfft(X * H, n)[:len(x)].astype(np.float32)


# ----------------------------------------------------------------------------- 编曲
def build_score() -> Score:
    sc = Score()
    rng = np.random.default_rng(SEED)  # 单一只 rng，调用顺序固定 → 字节确定性
    A1, A2, A3, A4 = 1, 2, 3, 4

    def cue(frame: float, what: str, act: int, detail: str = "") -> None:
        sc.cues.append({"frame": int(frame), "sec": round(sec(frame), 3),
                        "act": act, "what": what, "detail": detail})

    # ---- Act1 0–360f (0–12s)：冷启，稀疏克制
    sc.add(Event(0.0, inst_pad(NOTE["D2"], 0.115, 13.2, rng, 2.8, 2.2), 0.0, 0.45, A1, "drone D2"))
    sc.add(Event(0.0, inst_pad(NOTE["D1"], 0.075, 13.2, rng, 3.0, 2.4), 0.0, 0.15, A1, "sub drone D1"))
    tex = noise_burst(int(12.6 * SR), rng, 620, 90)
    ttex = np.arange(len(tex)) / SR
    tex *= (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * ttex)).astype(np.float32) ** 2
    tex *= env_adsr(len(tex), 2.5, 2.0) * 0.055
    sc.add(Event(0.0, tex, 0.0, 0.35, A1, "paper texture"))
    for t, note, amp in ((0.6, "D3", 0.46), (3.9, "A2", 0.40), (7.2, "F3", 0.42), (10.4, "G3", 0.30)):
        sc.add(Event(t, inst_pluck(NOTE[note], amp, rng, 0.75, 0.5), 0.0, 0.75, A1, f"guqin {note}"))
    cue(0, "Act1 起：drone D1/D2 + 纸纹 + 古琴单音", A1)
    cue(18, "s01 起（黑场淡入后）古琴 D3", A1)

    # ---- Act2 360–900f (12–30s)：拆解，逐步加层
    for i, t in enumerate(np.arange(12.0, 29.9, BAR)):
        sc.add(Event(float(t), inst_bass(NOTE["D2"], 0.30, 1.5, rng), 0.0, 0.12, A2, "bass D2"))
    motif = [("D4", 0.18), ("A3", 0.16), ("F4", 0.17), ("G4", 0.16)]
    t = 12.0
    k = 0
    while t < 29.9:
        note, amp = motif[k % 4]
        sc.add(Event(round(t, 3), inst_pluck(NOTE[note], amp, rng, 0.42, 0.7), 0.0, 0.5, A2, f"motif {note}"))
        k += 1
        t += BEAT
    t = 12.0
    while t < 29.92:
        acc = 1.0 if abs((t % BAR)) < 1e-6 else 0.62
        sc.add(Event(round(t, 3), inst_shaker(0.085 * acc, rng), 0.0, 0.18, A2, "shaker"))
        t += BEAT / 2
    sc.add(Event(18.0, inst_pad(NOTE["D3"], 0.075, 12.2, rng, 3.5, 2.5), 0.0, 0.55, A2, "pad D3"))
    sc.add(Event(18.0, inst_pad(NOTE["F3"], 0.052, 12.2, rng, 3.5, 2.5), 0.0, 0.55, A2, "pad F3"))
    sc.add(Event(18.0, inst_pad(NOTE["A3"], 0.045, 12.2, rng, 3.5, 2.5), 0.0, 0.55, A2, "pad A3"))
    for t in np.arange(21.6, 29.9, BAR):
        sc.add(Event(float(t), inst_kick(0.16, rng), 0.0, 0.05, A2, "heartbeat kick"))
    sc.add(Event(26.4, inst_riser(0.17, 3.6, rng), 0.0, 0.5, A2, "riser to 900f"))
    cue(360, "Act2 起：bass 脉冲 + 拨弦动机 + shaker", A2)
    cue(432, "s06 起：pad Dm 三音进入", A2)
    cue(630, "s10 起：心跳 kick 加入", A2)
    cue(792, "s11 起：riser 升向 900f 断崖", A2)

    # ---- Act3 900–1440f (30–48s)：击中，最密最强
    sc.add(Event(30.0, inst_impact(0.55, rng, 1.8), 0.0, 0.4, A3, "impact 900f 断崖"))
    cue(900, "Act3 起：纸→黑断崖 impact + 电子鼓组", A3)
    # 电子鼓：四拍 kick
    t = 30.0
    while t < 45.2:
        in_break = 36.0 <= t < 36.8
        if not in_break:
            sc.add(Event(round(t, 3), inst_kick(0.52, rng), 0.0, 0.04, A3, "kick"))
        t += BEAT
    # bass 8 分
    bass_pat = ["D2", "D2", "A2", "D2", "F2", "D2", "A2", "C3"]
    i = 0
    t = 30.0
    while t < 45.2:
        if not (36.0 <= t < 36.8):
            sc.add(Event(round(t, 3), inst_bass(NOTE[bass_pat[i % 8]], 0.26, 0.42, rng), 0.0, 0.08, A3, "bass8"))
        i += 1
        t += BEAT / 2
    # 16 分琶音
    arp = ["D4", "F4", "A4", "C5", "F4", "A4", "D5", "C5", "A4", "F4", "D4", "F4", "A4", "C5", "D5", "A4"]
    t = 30.8
    i = 0
    while t < 45.2:
        if not (36.0 <= t < 36.8):
            pan = 0.45 if i % 2 else -0.45
            sc.add(Event(round(t, 3), inst_pluck(NOTE[arp[i % 16]], 0.13, rng, 0.22, 0.85), pan, 0.35, A3, "arp16"))
        i += 1
        t += BEAT / 4
    # 军鼓 2/4 拍
    t = 31.6
    while t < 44.9:
        if not (36.0 <= t < 36.8):
            sc.add(Event(round(t, 3), inst_snare(0.26, rng), 0.0, 0.1, A3, "snare"))
        t += 1.6
    # 踩镲 16 分
    t = 30.0
    while t < 45.2:
        if not (36.0 <= t < 36.8):
            sc.add(Event(round(t, 3), inst_hat(0.085 if abs(t % BEAT) < 1e-6 else 0.045, rng), 0.0, 0.05, A3, "hat"))
        t += BEAT / 4
    # s14 镜内快切 972/996/1020/1044f -> 32.4/33.2/34.0/34.8s：每刀一记和弦 stab
    for f in (972, 996, 1020, 1044):
        tt = sec(f)
        sc.add(Event(tt, inst_kick(0.5, rng), 0.0, 0.05, A3, "cut kick"))
        for note in ("D4", "A4", "D5"):
            sc.add(Event(tt, inst_pluck(NOTE[note], 0.30, rng, 0.3, 0.9), 0.0, 0.5, A3, f"stab {note}"))
        sc.add(Event(tt, inst_snare(0.18, rng), 0.0, 0.12, A3, "cut snare"))
    cue(972, "s14 快切 1：stab D4/A4/D5", A3, "与 996/1020/1044 同型，每 24f 一刀")
    cue(996, "s14 快切 2", A3)
    cue(1020, "s14 快切 3", A3)
    cue(1044, "s14 快切 4", A3)
    # 36.0–36.8 两拍断奏（无声），36.8 重新砸入 + sub drop
    sc.add(Event(36.8, inst_subdrop(0.55, rng, 1.5), 0.0, 0.3, A3, "sub drop"))
    for note in ("D3", "F3", "A3"):
        sc.add(Event(36.8, inst_pad(NOTE[note], 0.10, 4.2, rng, 0.05, 1.2), 0.0, 0.5, A3, f"slab {note}"))
    cue(1104, "36.8s：两拍断奏后砸回 + sub drop", A3)
    # s17 1212f (40.4s) 前的一记大 impact；s17 起 40.8
    sc.add(Event(sec(1212), inst_impact(0.42, rng, 1.4), 0.0, 0.45, A3, "impact 1212f"))
    for note in ("D4", "F4", "A4", "C5"):
        sc.add(Event(sec(1212), inst_pluck(NOTE[note], 0.26, rng, 0.6, 0.8), 0.0, 0.6, A3, f"bell {note}"))
    cue(1212, "s17 起：impact + 五声和弦（「不是古董，是索引」重音）", A3)
    sc.add(Event(46.4, inst_riser(0.20, 1.6, rng), 0.0, 0.5, A3, "riser to 1440f"))
    cue(1356, "s19 起：撤鼓、吊住，riser 升向 1440f", A3)

    # ---- Act4 1440–1800f (48–60s)：骤简收束
    sc.add(Event(48.0, inst_pad(NOTE["D3"], 0.085, 11.0, rng, 2.0, 4.5), 0.0, 0.6, A4, "pad D3"))
    sc.add(Event(48.0, inst_pad(NOTE["F3"], 0.060, 11.0, rng, 2.0, 4.5), 0.0, 0.6, A4, "pad F3"))
    sc.add(Event(48.0, inst_pad(NOTE["A3"], 0.050, 11.0, rng, 2.0, 4.5), 0.0, 0.6, A4, "pad A3"))
    sc.add(Event(48.0, inst_pad(NOTE["D2"], 0.060, 11.2, rng, 2.5, 4.5), 0.0, 0.3, A4, "drone D2"))
    sc.add(Event(48.0, inst_impact(0.20, rng, 1.2), 0.0, 0.5, A4, "soft impact 1440f"))
    for t, note, amp in ((49.6, "D3", 0.34), (52.8, "A2", 0.30), (55.2, "F3", 0.28), (57.6, "D2", 0.42)):
        sc.add(Event(t, inst_pluck(NOTE[note], amp, rng, 0.95, 0.45), 0.0, 0.8, A4, f"guqin {note}"))
    sc.add(Event(51.2, inst_pluck(NOTE["C5"], 0.10, rng, 0.9, 0.6), -0.3, 0.8, A4, "bell C5"))
    cue(1440, "Act4 起：骤简，pad Dm + 古琴散音", A4)
    cue(1728, "s23 起：最后一记 D2 古琴 + 尾响", A4, "58.8s 起总衰减到 60.000s")

    # 全片包络：开头 8ms 淡入防爆音，尾部 1.2s 衰减到静音
    return sc


# ----------------------------------------------------------------------------- 渲染
def render(sc: Score) -> np.ndarray:
    L = np.zeros(N, dtype=np.float32)
    R = np.zeros(N, dtype=np.float32)
    SL = np.zeros(N, dtype=np.float32)
    SR_ = np.zeros(N, dtype=np.float32)
    for ev in sc.events:
        sig = ev.sig * ACT_GAIN.get(ev.act, 1.0)
        stereo_place(L, R, sig, ev.t, ev.pan)
        stereo_place(SL, SR_, sig, ev.t, ev.pan)

    rng = np.random.default_rng(SEED + 1)
    irL, irR = make_ir(rng)
    wetL = conv_reverb(SL, irL) * 0.55
    wetR = conv_reverb(SR_, irR) * 0.55
    L = L + wetL
    R = R + wetR

    # 母线：去低频隆隆、去超高频毛刺
    L = ff_highpass(L, 28)
    R = ff_highpass(R, 28)
    L = ff_lowpass(L, 17000)
    R = ff_lowpass(R, 17000)

    # 首尾包络
    fade_in = int(0.008 * SR)
    L[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
    R[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
    tail = int(1.2 * SR)
    g = np.linspace(1, 0, tail, dtype=np.float32) ** 1.5
    L[-tail:] *= g
    R[-tail:] *= g
    return np.stack([L, R], axis=1)


def write_wav(path: Path, data: np.ndarray, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    d = np.clip(data, -1.0, 1.0)
    pcm = (d * 32767.0).round().astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(d.shape[1])
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def read_ffmpeg_wav(path: Path) -> np.ndarray:
    out = subprocess.run(
        [FFMPEG, "-v", "error", "-i", str(path), "-f", "f32le", "-acodec", "pcm_f32le",
         "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype="<f4").reshape(-1, 2)


def measure_lufs(path: Path) -> float:
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", str(path),
                        "-af", "ebur128=peak=none", "-f", "null", "-"],
                       capture_output=True, text=True)
    txt = r.stderr
    idx = txt.rfind("I:")
    if idx < 0:
        raise RuntimeError("ebur128 测量失败")
    line = txt[idx:].splitlines()[0]
    return float(line.split("I:")[1].split("LUFS")[0].strip())


def peak_dbfs(data: np.ndarray) -> float:
    p = float(np.max(np.abs(data))) if data.size else 0.0
    return 20 * np.log10(p) if p > 0 else -120.0


def soft_limit(data: np.ndarray, ceiling: float = 0.871) -> np.ndarray:
    """软限幅（确定性、无 lookahead）：|x|<=t 原样；超过 t 用 tanh 平滑压到 ceiling 以内。
    t = 0.75*ceiling，映射连续且严格有界（旧实现 |x|>ceiling 时会超出 ceiling，已修）。"""
    out = data.astype(np.float32).copy()
    t = 0.75 * ceiling
    mag = np.abs(out)
    over = mag > t
    if over.any():
        head = ceiling - t
        out[over] = np.sign(out[over]) * (t + head * np.tanh((mag[over] - t) / head))
    return out


def rms_dbfs(data: np.ndarray) -> float:
    return 20 * np.log10(float(np.sqrt(np.mean(data.astype(np.float64) ** 2))) + 1e-12)


def act_table(data: np.ndarray) -> list[dict]:
    rows = []
    names = ["Act1", "Act2", "Act3", "Act4"]
    for i, name in enumerate(names):
        s = int(ACT_SECS[i] * SR)
        e = int(ACT_SECS[i + 1] * SR)
        seg = data[s:e]
        rows.append({
            "act": name,
            "frames": f"{ACT_FRAMES[i]}-{ACT_FRAMES[i + 1] - 1}",
            "sec": f"{ACT_SECS[i]:.2f}-{ACT_SECS[i + 1]:.2f}",
            "rmsDbfs": round(rms_dbfs(seg), 2),
            "peakDbfs": round(peak_dbfs(seg), 2),
        })
    return rows


def write_waveform_png(data: np.ndarray, path: Path, cues: list[dict]) -> None:
    from PIL import Image, ImageDraw
    W, H = 1800, 360
    img = Image.new("RGB", (W, H), (14, 13, 11))
    d = ImageDraw.Draw(img)
    mono = data.mean(axis=1)
    hop = len(mono) // W
    for x in range(W):
        seg = mono[x * hop:(x + 1) * hop]
        if seg.size == 0:
            continue
        lo, hi = float(seg.min()), float(seg.max())
        y0 = int((0.5 - hi * 0.48) * H)
        y1 = int((0.5 - lo * 0.48) * H)
        col = (196, 168, 120) if x < W * 0.6 else (150, 130, 100)
        d.line([(x, y0), (x, y1)], fill=col)
    for i, f in enumerate(ACT_FRAMES):
        x = int(f / TOTAL_FRAMES * W)
        d.line([(x, 0), (x, H)], fill=(80, 80, 80))
    for c in cues:
        if c["frame"] in (900, 972, 996, 1020, 1044, 1212, 1440, 1728):
            x = int(c["frame"] / TOTAL_FRAMES * W)
            d.line([(x, 0), (x, H)], fill=(120, 70, 50))
    img.save(path)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def synthesize() -> Path:
    sc = build_score()
    mix = render(sc)
    TMP.mkdir(parents=True, exist_ok=True)
    pre = TMP / "bgm-mix-raw.wav"
    # 写盘前先压到 0.98 以内，避免 16bit 截断导致 LUFS 测量失真
    pre_peak = float(np.max(np.abs(mix)))
    if pre_peak > 0.98:
        mix = mix * (0.98 / pre_peak)
    write_wav(pre, mix)
    print(f"  raw peak {20 * np.log10(pre_peak + 1e-12):.2f} dBFS -> pre-scale {0.98 / pre_peak:.4f}")

    # 响度归一：目标 -18 LUFS；峰 ≤ -1 dBFS（软限幅）
    target = -18.0
    ceiling = 10 ** (-1.2 / 20.0)  # 0.871：留 0.2dB 余量，避免验收正好卡在 −1.00 边界
    cur = measure_lufs(pre)
    gain_db = target - cur
    out = mix * (10 ** (gain_db / 20))
    out = soft_limit(out, ceiling)
    write_wav(pre, out.astype(np.float32))
    for _ in range(3):
        lufs = measure_lufs(pre)
        if abs(lufs - target) <= 0.3:
            break
        out = out * (10 ** ((target - lufs) / 20))
        out = soft_limit(out, ceiling)
        write_wav(pre, out.astype(np.float32))
    out = out.astype(np.float32)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    final = OUT_DIR / "bgm-v1.wav"
    write_wav(final, out)
    # 严格 60.000s 校验
    with wave.open(str(final), "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 2 and w.getnframes() == N, \
            f"帧数 {w.getnframes()} != {N}"

    cues_path = OUT_DIR / "bgm-cues.json"
    cues_path.write_text(json.dumps({
        "film": "longwenbiamying",
        "bpm": BPM,
        "beatFrames": BEAT * FPS,
        "key": "D 羽调式（D F G A C）",
        "totalFrames": TOTAL_FRAMES,
        "cues": sc.cues,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_waveform_png(out, OUT_DIR / "bgm-v1-waveform.png", sc.cues)

    acts = act_table(out)
    lufs = measure_lufs(final)
    print(f"BGM: {final}")
    print(f"  时长 {N / SR:.3f}s / {SR}Hz / 2ch / 峰值 {peak_dbfs(out):.2f} dBFS / 积分响度 {lufs:.2f} LUFS")
    print("  四幕能量表:")
    for r in acts:
        print(f"    {r['act']} f{r['frames']:<10} {r['sec']:<10} RMS {r['rmsDbfs']:>7.2f} dBFS  peak {r['peakDbfs']:>7.2f}")
    curve = []
    for i in range(10):
        seg = out[int(i * 6 * SR):int((i + 1) * 6 * SR)]
        curve.append(round(rms_dbfs(seg), 2))
    print(f"  6s 窗 RMS 曲线(dBFS): {curve}")
    print(f"  cue 数 {len(sc.cues)} -> {cues_path}")
    print(f"  SHA256 {sha256(final)}")
    return final


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="连跑两次比对哈希")
    args = ap.parse_args()
    if args.check:
        h = []
        for i in range(2):
            f = synthesize()
            h.append(sha256(f))
            print(f"  run{i + 1} sha256={h[-1][:16]}…")
        ok = h[0] == h[1]
        print("确定性:", "PASS" if ok else "FAIL")
        return 0 if ok else 3
    synthesize()
    return 0


if __name__ == "__main__":
    sys.exit(main())
