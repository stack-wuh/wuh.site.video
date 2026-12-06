#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《龙文鞭影》4 分钟版 BGM 床——确定性合成器（numpy，无外部采样/无版权素材）。

v1（60s 版）谱面见 videos/longwenbiamying/assets/bgm-score.md；本文件是 240s / 7200f 五幕版：
  · D 羽调式（D F G A C），BPM 75（1 拍 = 0.8s = 24 帧，小节 3.2s = 96 帧）
  · 五幕 0 / 1200 / 3150 / 5145 / 6495 / 7200 帧
    Intro 冷启 0–40s → Act2 拆解 40–105s → Act3 典故 105–171.5s → Act4 失语 171.5–216.5s → Act5 收束 216.5–240s
  · 纯代码合成：加法/减法合成 + 确定性噪声纹理 + 合成 IR 卷积混响；seed 固定，重跑字节一致
  · 输出 48kHz/16bit/2ch、精确 240.000s；积分响度 −18±2 LUFS；真峰值 ≤ −1 dBFS
  · WAV 母带（约 46MB）落 /tmp，不入仓；交付物只有 mp3 256kbps + 五幕 cue 表 + 波形图

用法：
  python scripts/bgm-longwenbiamying.py            # 合成 → mp3 + bgm-cues.json + bgm-v2-waveform.png
  python scripts/bgm-longwenbiamying.py --check    # 连跑两次比对 wav/mp3 SHA256（确定性验收）
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import wave
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

SR = 48000
DUR = 240.0
N = int(round(DUR * SR))
FPS = 30
TOTAL_FRAMES = 7200
BPM = 75
BEAT = 60.0 / BPM            # 0.8s = 24 帧
BAR = 4 * BEAT               # 3.2s = 96 帧
SEED = 20261129

PROJ = Path(__file__).resolve().parents[1]
OUT_DIR = PROJ / "public" / "longwenbiamying" / "bgm"
MASTER_DIR = Path(os.environ.get("BGM_MASTER_DIR", "/tmp/bgm-longwenbiamying"))
FFMPEG = shutil.which("ffmpeg") or "/usr/local/bin/ffmpeg"
FFPROBE = shutil.which("ffprobe") or "/usr/local/bin/ffprobe"

# D 羽调式（D 小调五声）：D F G A C
NOTE = {
    "D1": 36.71, "F1": 43.65, "G1": 49.00, "A1": 55.00,
    "D2": 73.42, "F2": 87.31, "G2": 98.00, "A2": 110.00, "C3": 130.81,
    "D3": 146.83, "F3": 174.61, "G3": 196.00, "A3": 220.00, "C4": 261.63,
    "D4": 293.66, "F4": 349.23, "G4": 392.00, "A4": 440.00, "C5": 523.25,
    "D5": 587.33, "F5": 698.46, "G5": 783.99, "A5": 880.00, "C6": 1046.50,
    "D6": 1174.66,
}

# 五幕：与 videos/longwenbiamying/shots-manifest.json 的 acts 完全一致
ACT_FRAMES = [0, 1200, 3150, 5145, 6495, 7200]
ACT_SECS = [f / FPS for f in ACT_FRAMES]
ACT_NAMES = ["Intro", "Act2", "Act3", "Act4", "Act5"]
ACT_TITLES = ["冷启", "拆解", "典故", "失语", "收束"]
ACT_THEMES = [
    "疏离：书在最底层，没人翻（drone + 纸纹 + 古琴单音，无鼓）",
    "被点亮：书名、体例、密度（bass 脉冲 + 拨弦动机 + shaker + pad 三音 + 心跳 kick）",
    "会心→峰值：典故就是你的日常（impact + 电子鼓组；s23 四组切点各一记 stab+cut kick；s28 impact）",
    "刺痛：搜得到，读不到（骤简：pad Dm 长音 + soft impact + 古琴散音；s36 黑场撤鼓留空拍）",
    "安静的余味：它一直在（s38 落版古琴+bell，232s 最后一记 D2，末 2.5s 收静音）",
]
# 五幕动态配平（Act3 为基准 1.0；实测后微调，保证 Intro 最稀、Act3 最密、Act5 明显低于 Act3）
ACT_GAIN = {1: 0.80, 2: 1.12, 3: 1.00, 4: 1.00, 5: 0.92}

# 波形图上标红的关键 cue（impact / s23 四组切点 / 落版 / 尾响）
WAVE_CUE_FRAMES = [0, 1200, 3150, 3631, 3698, 3765, 3832, 4275, 4515, 4725, 5145, 6105, 6255, 6495, 6675, 6840, 6960, 7125]


def sec(frames: float) -> float:
    return frames / FPS


def muted(t: float, windows) -> bool:
    """事件时刻 t 是否落在 [a, b) 的留白窗内。"""
    for a, b in windows:
        if a <= t < b:
            return True
    return False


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


# ----------------------------------------------------------------------------- 乐器（复用 v1 语汇）
def inst_pluck(freq: float, amp: float, rng: np.random.Generator,
               decay: float = 0.55, bright: float = 0.55, detune: float = 0.0) -> np.ndarray:
    """拨弦（古琴/筝质感）：谐波堆 + 指数衰减 + 拨片噪声。amp 即峰值。"""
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
    pk = np.max(np.abs(body)) or 1.0
    return (body / pk * amp).astype(np.float32)


def inst_pad(freq: float, amp: float, dur: float, rng: np.random.Generator,
             attack: float = 1.2, release: float = 1.6) -> np.ndarray:
    """气声铺底：三个微失谐正弦 + 低通噪声。amp 即峰值。"""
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


def inst_bell(freq: float, amp: float, rng: np.random.Generator, decay: float = 2.2) -> np.ndarray:
    """磬/钟：非谐泛音（1 / 2.76 / 5.40 / 8.93）+ 高频先衰。"""
    n = int(decay * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    for ratio, a, tau in ((1.0, 1.0, 1.0), (2.76, 0.45, 0.55), (5.40, 0.22, 0.32), (8.93, 0.10, 0.2)):
        ph = rng.random() * 2 * np.pi
        sig += (a * np.sin(2 * np.pi * freq * ratio * t + ph)
                * np.exp(-t / max(decay * tau, 1e-3))).astype(np.float32)
    sig *= (1.0 - np.exp(-t / 0.002)).astype(np.float32)  # 2ms 起振，防咔哒
    pk = np.max(np.abs(sig)) or 1.0
    return (sig / pk * amp).astype(np.float32)


def inst_airswell(amp: float, dur: float, rng: np.random.Generator,
                  attack: float = 0.0, release: float = 0.0,
                  fc: float = 900.0, hp: float = 110.0) -> np.ndarray:
    """空气/纸纹的缓慢呼吸层（无音高，做段落垫底与收束）。"""
    n = int(dur * SR)
    x = noise_burst(n, rng, fc, hp)
    t = np.arange(n) / SR
    x *= (0.72 + 0.28 * np.sin(2 * np.pi * 0.17 * t + 0.4)).astype(np.float32)
    e = env_adsr(n, attack if attack > 0 else dur * 0.6, release if release > 0 else dur * 0.4)
    pk = np.max(np.abs(x)) or 1.0
    return (x / pk * amp).astype(np.float32) * e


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
        # 能量归一：卷积后 RMS 量级不随 IR 长度漂移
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
    A1, A2, A3, A4, A5 = 1, 2, 3, 4, 5

    def cue(frame: float, what: str, act: int, detail: str = "") -> None:
        sc.cues.append({"frame": int(frame), "sec": round(sec(frame), 3),
                        "act": act, "what": what, "detail": detail})

    # =========================================================== Act1 Intro 0–1200f / 0–40s
    # 冷启：只有 drone D1/D2 + 纸纹 + 稀疏古琴单音，**没有鼓**。
    sc.add(Event(0.0, inst_pad(NOTE["D2"], 0.096, 42.0, rng, 5.0, 4.0), 0.0, 0.45, A1, "drone D2"))
    sc.add(Event(0.0, inst_pad(NOTE["D1"], 0.062, 42.0, rng, 6.0, 4.0), 0.0, 0.15, A1, "sub drone D1"))
    sc.add(Event(20.0, inst_pad(NOTE["D3"], 0.026, 20.5, rng, 6.0, 3.5), 0.0, 0.35, A1, "drone D3 高八度微光"))
    # 纸纹：三段交叠，避免 40s 单一噪声驻留
    for t0, dur, amp, fc, hp, ph in ((0.0, 14.2, 0.046, 620, 90, 0.0),
                                     (13.0, 14.0, 0.040, 700, 110, 1.7),
                                     (26.0, 14.5, 0.042, 560, 80, 3.4)):
        tex = noise_burst(int(dur * SR), rng, fc, hp)
        tt = np.arange(len(tex)) / SR
        tex *= (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * tt + ph)).astype(np.float32) ** 2
        tex *= env_adsr(len(tex), 2.5, 2.0) * amp
        sc.add(Event(t0, tex, 0.0, 0.35, A1, "paper texture"))
    for t, note, amp, dec, br in (
        (0.6, "D3", 0.46, 0.75, 0.50), (4.0, "A2", 0.38, 0.80, 0.47),
        (9.2, "F3", 0.42, 0.80, 0.50), (14.2, "G3", 0.30, 0.70, 0.45),
        (19.8, "D3", 0.40, 0.80, 0.50), (24.6, "A3", 0.34, 0.75, 0.55),
        (29.6, "F3", 0.36, 0.80, 0.50), (34.2, "D4", 0.30, 0.85, 0.55),
        (38.0, "C4", 0.26, 0.90, 0.50),
    ):
        sc.add(Event(t, inst_pluck(NOTE[note], amp, rng, dec, br), 0.0, 0.75, A1, f"guqin {note}"))
    sc.add(Event(9.4, inst_bell(NOTE["C5"], 0.085, rng, 2.0), -0.3, 0.85, A1, "泛音 C5"))
    # 38–40s：极轻空气 swell 指向 Act2（不是鼓，不破坏冷启）
    sc.add(Event(38.0, inst_airswell(0.030, 2.0, rng, 1.3, 0.7, 700, 120), 0.0, 0.5, A1, "air swell→Act2"))

    cue(0, "Intro 起：drone D1/D2 + 纸纹 + 古琴单音", A1, "黑场淡入即有声，不从静默开始；本幕无鼓")
    cue(18, "s01 内古琴 D3", A1, "第一个「人味」落在首镜内")
    cue(120, "s02 起：古琴 A2（拆字/问号段）", A1)
    cue(270, "s03 起：古琴 F3 + 泛音 C5", A1, "「它写在明代，流传了四百年」")
    cue(420, "s04 起：古琴 G3（书缩进暗格）", A1)
    cue(600, "s05 起：古琴 D3（手掠书脊）", A1)
    cue(750, "s06 起：古琴 A3（墨弧扫过）", A1)
    cue(900, "s07 起：古琴 F3（刻本页）", A1)
    cue(1050, "s08 起：古琴 D4（黑场大字）", A1)
    cue(1140, "Intro 尾：古琴 C4 + 极轻空气 swell", A1, "38.0–40.0s，抬向 Act2 但不加鼓")

    # =========================================================== Act2 拆解 1200–3150f / 40–105s
    # 逐层加：bass 脉冲 + 8 分 shaker + 拨弦动机 → pad 三音 → 心跳 kick → s14 两击 → riser。
    T2 = 40.0
    mute2 = [(88.5, 89.3), (94.0, 94.8)]  # s17「静一拍」/ s18「收一拍」
    # bass 脉冲：小节头 + s12–s14 段补半拍
    for k in range(0, 74, 4):             # 40.0 … 97.6，小节头
        t = T2 + k * BEAT
        if t >= 99.0:
            break
        sc.add(Event(round(t, 3), inst_bass(NOTE["D2"], 0.29, 1.4, rng), 0.0, 0.10, A2, "bass D2"))
    for k in range(24, 52, 2):            # 59.2 … 80.8，bass 补位（A2/F2 交替）
        t = T2 + k * BEAT
        if muted(t, mute2) or t >= 99.0:
            continue
        note = "A2" if (k // 2) % 2 == 0 else "F2"
        sc.add(Event(round(t, 3), inst_bass(NOTE[note], 0.17, 0.9, rng), 0.0, 0.10, A2, f"bass fill {note}"))
    # 8 分 shaker（小节头重音）
    k = 0
    while True:
        t = T2 + k * (BEAT / 2)
        if t >= 99.0:
            break
        if not muted(t, mute2):
            acc = 1.0 if k % 8 == 0 else (0.80 if k % 2 == 0 else 0.58)
            sc.add(Event(round(t, 3), inst_shaker(0.092 * acc, rng), 0.0, 0.18, A2, "shaker"))
        k += 1
    # 拨弦动机：4 音循环（D4 A3 F4 G4）+ 8 音扩展，s14/s16 段抽稀
    motif = ["D4", "A3", "F4", "G4", "D4", "A3", "C4", "G3"]
    for k in range(0, 72):
        t = T2 + k * BEAT
        if t >= 99.0 or muted(t, mute2):
            continue
        if 35 <= k <= 46 or 54 <= k <= 60:   # s14 裂字段 / s16 三书段：每 2 拍
            if k % 2:
                continue
            amp = 0.12
        else:
            amp = 0.155
        pan = -0.32 if k % 2 else 0.32
        note = motif[k % 8]
        sc.add(Event(round(t, 3), inst_pluck(NOTE[note], amp, rng, 0.42, 0.7), pan, 0.50, A2, f"motif {note}"))
    # pad 三音（Dm：D3/F3/A3）长音叠铺，从 s10 起
    for t0, dur, atk, rel in ((46.0, 14.0, 3.5, 3.5), (60.0, 14.0, 3.5, 3.5),
                              (74.0, 14.0, 3.5, 3.5), (88.0, 12.0, 3.0, 3.0),
                              (99.0, 6.5, 1.5, 2.0)):
        sc.add(Event(t0, inst_pad(NOTE["D3"], 0.075, dur, rng, atk, rel), 0.0, 0.55, A2, "pad D3"))
        sc.add(Event(t0, inst_pad(NOTE["F3"], 0.052, dur, rng, atk, rel), 0.0, 0.55, A2, "pad F3"))
        sc.add(Event(t0, inst_pad(NOTE["A3"], 0.045, dur, rng, atk, rel), 0.0, 0.55, A2, "pad A3"))
    # 心跳 kick：小节头，从 s11 起
    for k in range(15, 72, 4):
        t = T2 + k * BEAT
        if t >= 99.0 or muted(t, mute2):
            continue
        sc.add(Event(round(t, 3), inst_kick(0.155, rng), 0.0, 0.05, A2, "heartbeat kick"))
    # s12/s13 段：2/4 拍软 kick（给「鼓点 4/4」的骨架感，仍收着）
    for k in range(24, 36, 2):
        t = T2 + k * BEAT
        sc.add(Event(round(t, 3), inst_kick(0.105, rng, 110.0, 50.0, 0.3), 0.0, 0.05, A2, "soft kick 2/4"))
    # s14 2055–2325f：裂字两击（局部 6–16 / 30–40 → 68.7 / 69.5s）
    for tt in (68.7, 69.5):
        sc.add(Event(tt, inst_kick(0.22, rng, 118.0, 48.0, 0.55), 0.0, 0.20, A2, "crack thump"))
    # s15 2325–2535f：四抽屉木齿（局部 14/24/34/44 → 78.0/78.33/78.67/79.0s）
    for i, note in enumerate(("D5", "F5", "A5", "C6")):
        sc.add(Event(round(78.0 + i * (1 / 3), 3),
                     inst_pluck(NOTE[note], 0.055, rng, 0.12, 0.95),
                     -0.5 if i % 2 else 0.5, 0.55, A2, f"drawer tick {note}"))
    # s15 f50（2375f = 79.1667s）「2000」落定低音
    sc.add(Event(round(sec(2375), 4), inst_bass(NOTE["D2"], 0.34, 1.8, rng), 0.0, 0.12, A2, "2000 slam bass"))
    sc.add(Event(round(sec(2375), 4), inst_kick(0.15, rng, 90.0, 40.0, 0.45), 0.0, 0.08, A2, "2000 slam kick"))
    # s16 2535–2655f：三书落桌三闷响
    for i, tt in enumerate((84.6, 85.2, 85.8)):
        sc.add(Event(tt, inst_kick(0.165 - 0.02 * i, rng, 150.0, 72.0, 0.35), 0.5 if i % 2 else -0.5, 0.10, A2, "book thump"))
    # s18 2820–2970f：索引纸片密集翻动（4 记细碎），随后收一拍
    for i in range(4):
        tt = round(94.4 + i * 0.2, 3)
        sc.add(Event(tt, inst_shaker(0.050, rng), 0.6 if i % 2 else -0.6, 0.20, A2, "paper flip"))
    # s19 2970–3150f：低音延音 + riser 到 105.0s
    sc.add(Event(99.0, inst_pad(NOTE["D2"], 0.090, 6.5, rng, 1.5, 2.0), 0.0, 0.30, A2, "low drone D2"))
    sc.add(Event(99.0, inst_pad(NOTE["D1"], 0.055, 6.5, rng, 1.5, 2.0), 0.0, 0.20, A2, "low drone D1"))
    sc.add(Event(99.0, inst_riser(0.17, 6.0, rng), 0.0, 0.50, A2, "riser→105s"))

    cue(1200, "Act2 起：bass 脉冲 + 8 分 shaker + 拨弦动机（D4/A3/F4/G4）", A2, "与 s09 同帧，节奏开始「走」")
    cue(1380, "s10 起：pad Dm 三音（D3/F3/A3）进入", A2)
    cue(1560, "s11 起：心跳 kick 进入（小节头）", A2)
    cue(1755, "s12 起：2/4 拍软 kick（字块落位段）", A2)
    cue(2055, "s14 起：裂字两击（68.7 / 69.5s）", A2, "「重华大孝」是舜，「武穆精忠」是岳飞")
    cue(2325, "s15 起：四抽屉木齿 + 「2000」落定低音", A2, "79.167s（2375f）一记 bass+kick slam")
    cue(2535, "s16 起：三书落桌三闷响", A2)
    cue(2655, "s17 起：静一拍（88.5–89.3s 撤鼓留白）", A2)
    cue(2820, "s18 起：索引纸片四连翻 + 收一拍", A2, "94.0–94.8s 再留一拍")
    cue(2970, "s19 起：低音延音 + riser 升向 3150f", A2, "riser 99.0→105.0s，正好在 Act3 断崖炸开")

    # =========================================================== Act3 典故 3150–5145f / 105–171.5s
    # 击中：impact + 电子鼓组全开；s23 四组切点各一记 stab+cut kick；s28 impact；riser 到 171.5s。
    T3 = 105.0
    mute3 = [(142.45, 143.35)]  # s26 impact 后留一拍
    cut_frames = (3631, 3698, 3765, 3832)
    cut_times = [sec(f) for f in cut_frames]
    sc.add(Event(T3, inst_impact(0.55, rng, 1.8), 0.0, 0.40, A3, "impact 105s 断崖"))
    # 四拍 kick（s29 起收成小节脉冲；169.0s 后撤鼓）
    for k in range(0, 84):
        t = T3 + k * BEAT
        if muted(t, mute3) or t > 169.0 + 1e-9:
            continue
        if t >= 165.5 and k % 4 != 0:
            continue
        sc.add(Event(round(t, 3), inst_kick(0.50, rng), 0.0, 0.04, A3, "kick"))
    # bass8：8 分低音脉冲，两套 pattern（s24 起换 pattern）
    bass1 = ["D2", "D2", "A2", "D2", "F2", "D2", "A2", "C3"]
    bass2 = ["D2", "F2", "A2", "D2", "C3", "D2", "F2", "A2"]
    j = 0
    while True:
        t = T3 + j * (BEAT / 2)
        if t > 169.0 + 1e-9:
            break
        if not muted(t, mute3):
            if t >= 165.5:
                if j % 8 == 0:
                    sc.add(Event(round(t, 3), inst_bass(NOTE["D2"], 0.24, 0.6, rng), 0.0, 0.08, A3, "bass bar"))
            else:
                pat = bass2 if 130.5 <= t < 142.5 else bass1
                amp = 0.26 if t < 157.5 else 0.22
                sc.add(Event(round(t, 3), inst_bass(NOTE[pat[j % 8]], amp, 0.42, rng), 0.0, 0.08, A3, "bass8"))
        j += 1
    # 16 分琶音：s24 起换 pattern；s28 暖段（157.5–165.5）撤掉，给光桥留空间
    arp1 = ["D4", "F4", "A4", "C5", "F4", "A4", "D5", "C5", "A4", "F4", "D4", "F4", "A4", "C5", "D5", "A4"]
    arp2 = ["F4", "A4", "C5", "D5", "A4", "C5", "F5", "D5", "C5", "A4", "F4", "A4", "C5", "D5", "F5", "C5"]
    i = 0
    while True:
        t = 105.8 + i * (BEAT / 4)
        if t >= 165.4:
            break
        if not muted(t, mute3) and not (157.5 <= t < 161.5):
            pat = arp2 if (130.5 <= t < 142.5 or 150.5 <= t < 157.5) else arp1
            pan = 0.45 if i % 2 else -0.45
            sc.add(Event(round(t, 3), inst_pluck(NOTE[pat[i % 16]], 0.115, rng, 0.22, 0.85), pan, 0.35, A3, "arp16"))
        i += 1
    # 军鼓 2/4 拍
    j = 0
    while True:
        t = 105.8 + j * (BEAT * 2)
        if t >= 165.4:
            break
        if not muted(t, mute3) and not (157.5 <= t < 161.5):
            sc.add(Event(round(t, 3), inst_snare(0.24, rng), 0.0, 0.10, A3, "snare"))
        j += 1
    # 16 分踩镲
    i = 0
    while True:
        t = T3 + i * (BEAT / 4)
        if t >= 165.4:
            break
        if not muted(t, mute3) and not (157.5 <= t < 161.5):
            amp = 0.085 if i % 4 == 0 else 0.045
            sc.add(Event(round(t, 3), inst_hat(amp, rng), 0.0, 0.05, A3, "hat"))
        i += 1
    # s23 3615–3915f：四组快切（组起点 3631/3698/3765/3832f）各一记 stab + cut kick
    stabs = (
        ("D4", "A4", "D5", 0.00),
        ("F4", "C5", "F5", -0.22),
        ("A3", "D4", "A4", 0.22),
        ("D4", "F4", "A4", 0.00),
    )
    for idx, (f, tt) in enumerate(zip(cut_frames, cut_times)):
        sc.add(Event(tt, inst_kick(0.52, rng, 112.0, 40.0, 0.26), 0.0, 0.05, A3, "cut kick"))
        notes = stabs[idx]
        for note in notes[:3]:
            sc.add(Event(tt, inst_pluck(NOTE[note], 0.30, rng, 0.30, 0.90), notes[3], 0.50, A3, f"stab {note}"))
        sc.add(Event(tt, inst_snare(0.16, rng), 0.0, 0.12, A3, "cut snare"))
        cue(f, f"s23 组{idx + 1} 切点：stab {'/'.join(notes[:3])} + cut kick", A3,
            f"组起点 {tt:.3f}s；四组 4×67f 快切")
    cue(3150, "Act3 起：纸→黑断崖 impact + 电子鼓组全开（kick/bass8/arp16/snare/hat）", A3, "与 s20 同帧，全片最大动态跳变")
    sc.add(Event(3300 / FPS, inst_bell(NOTE["D5"], 0.11, rng, 2.4), 0.25, 0.75, A3, "界面叮 D5"))
    cue(3300, "s21 起：裂纸 + 界面「叮」（bell D5）", A3)
    sc.add(Event(3450 / FPS, inst_kick(0.50, rng, 78.0, 36.0, 0.6), 0.0, 0.15, A3, "幕布闷响 kick"))
    sc.add(Event(3450 / FPS, inst_snare(0.20, rng), 0.0, 0.15, A3, "幕布 snare"))
    cue(3450, "s22 起：鼓点一记 + 幕布落下闷响", A3)
    # s24 3915–4095f：积木扣合四连（130.6 起 4 个 16 分）
    for idx, note in enumerate(("D5", "F5", "A5", "C6")):
        sc.add(Event(round(130.6 + idx * (BEAT / 4), 3), inst_pluck(NOTE[note], 0.07, rng, 0.12, 0.95),
                     0.55 if idx % 2 else -0.55, 0.55, A3, f"block tick {note}"))
    cue(3915, "s24 起：积木扣合四连（130.6s 起 16 分）", A3)
    sc.add(Event(136.5, inst_subdrop(0.24, rng, 1.2), 0.0, 0.25, A3, "心跳 sub drop"))
    cue(4095, "s25 起：心跳低频 sub drop（1:2000 落定）", A3)
    # s26 4275–4515f：impact + 五声和弦（「它不是古董，是索引」）
    sc.add(Event(142.5, inst_impact(0.45, rng, 1.5), 0.0, 0.45, A3, "impact s26"))
    for note in ("D4", "F4", "A4", "C5"):
        sc.add(Event(142.5, inst_pluck(NOTE[note], 0.22, rng, 0.9, 0.8), 0.0, 0.60, A3, f"chord {note}"))
    sc.add(Event(142.5, inst_pad(NOTE["D3"], 0.055, 6.0, rng, 1.5, 2.0), 0.0, 0.55, A3, "pad D3"))
    sc.add(Event(142.5, inst_pad(NOTE["F3"], 0.040, 6.0, rng, 1.5, 2.0), 0.0, 0.55, A3, "pad F3"))
    cue(4275, "s26 起：impact + 五声和弦（「它不是古董，是一本中国典故索引」）", A3, "142.5s 一记重音，随后留一拍")
    # s27 4515–4725f：索引卡翻动（12 连上行细响）→ 军鼓 16 分渐强冲 157.5
    rises = ("D4", "F4", "A4", "C5", "D5", "F5", "A5", "C6", "D6", "D5", "A5", "C6")
    for idx, note in enumerate(rises):
        sc.add(Event(round(150.5 + idx * (BEAT / 4), 3),
                     inst_pluck(NOTE[note], 0.040 + 0.002 * idx, rng, 0.10, 0.95),
                     0.6 if idx % 2 else -0.6, 0.50, A3, f"card flip {note}"))
    for idx in range(10):
        t = round(155.6 + idx * (BEAT / 4), 3)
        sc.add(Event(t, inst_snare(0.055 + 0.014 * idx, rng), 0.0, 0.10, A3, "snare roll"))
    cue(4515, "s27 起：索引卡 12 连翻 + 军鼓 16 分渐强", A3, "155.6–157.4s 冲到 s28 impact")
    # s28 4725–4965f：impact（光桥）+ 暖 pad + bell
    sc.add(Event(157.5, inst_impact(0.50, rng, 1.6), 0.0, 0.45, A3, "impact s28 157.5s"))
    for note in ("D3", "F3", "A3"):
        sc.add(Event(157.5, inst_pad(NOTE[note], 0.06 if note == "D3" else 0.042, 8.5, rng, 1.2, 2.5),
                     0.0, 0.55, A3, f"warm pad {note}"))
    sc.add(Event(157.6, inst_bell(NOTE["C5"], 0.09, rng, 2.6), -0.2, 0.80, A3, "光桥 bell C5"))
    sc.add(Event(157.6, inst_bell(NOTE["F5"], 0.05, rng, 2.2), 0.3, 0.80, A3, "光桥 bell F5"))
    cue(4725, "s28 起：impact（光桥）+ 暖 pad + bell C5/F5", A3, "157.5s 重音；157.5–161.5s 撤 arp/hat 留暖")
    # s29 4965–5145f：撤鼓留 pad + riser 到 171.5s
    sc.add(Event(165.5, inst_riser(0.20, 6.0, rng), 0.0, 0.50, A3, "riser→171.5s"))
    sc.add(Event(165.5, inst_pad(NOTE["D3"], 0.050, 6.5, rng, 1.2, 2.0), 0.0, 0.55, A3, "pad D3"))
    sc.add(Event(165.5, inst_pad(NOTE["A3"], 0.034, 6.5, rng, 1.2, 2.0), 0.0, 0.55, A3, "pad A3"))
    cue(4965, "s29 起：撤鼓（169.0s 后）→ 只留 pad + riser 升向 171.5s", A3)

    # =========================================================== Act4 失语 5145–6495f / 171.5–216.5s
    # 骤简：pad Dm 长音 + soft impact + 古琴散音；s36 黑场（203.5–208.5s）撤鼓留空拍。
    T4 = 171.5
    sc.add(Event(T4, inst_impact(0.24, rng, 1.4), 0.0, 0.50, A4, "soft impact 171.5s"))
    for t0, dur, atk, rel, k in ((171.5, 13.0, 2.0, 4.0, 1.0), (183.5, 14.0, 3.0, 4.0, 1.0), (196.5, 12.0, 3.0, 3.5, 0.85)):
        sc.add(Event(t0, inst_pad(NOTE["D3"], 0.085 * k, dur, rng, atk, rel), 0.0, 0.60, A4, "pad D3"))
        sc.add(Event(t0, inst_pad(NOTE["F3"], 0.060 * k, dur, rng, atk, rel), 0.0, 0.60, A4, "pad F3"))
        sc.add(Event(t0, inst_pad(NOTE["A3"], 0.050 * k, dur, rng, atk, rel), 0.0, 0.60, A4, "pad A3"))
        sc.add(Event(t0, inst_pad(NOTE["D2"], 0.060 * k, dur, rng, atk, rel), 0.0, 0.30, A4, "drone D2"))
    for t, note, amp in ((171.5, "D3", 0.34), (178.0, "A2", 0.30), (184.0, "F3", 0.28),
                         (190.0, "D3", 0.26), (196.0, "A2", 0.24)):
        sc.add(Event(t, inst_pluck(NOTE[note], amp, rng, 0.95, 0.45), 0.0, 0.80, A4, f"guqin {note}"))
    sc.add(Event(199.7, inst_bell(NOTE["C5"], 0.070, rng, 2.4), -0.3, 0.85, A4, "bell C5"))
    # 稀疏心跳（s36 黑场前撤掉 → 「撤鼓留空拍」）
    t = 176.4
    while t < 203.5:
        sc.add(Event(round(t, 3), inst_kick(0.125, rng, 92.0, 42.0, 0.42), 0.0, 0.06, A4, "sparse heartbeat"))
        t += 3.2
    # s37 6255–6495f：低音 drone 回场 + riser 升向 216.5s
    sc.add(Event(208.5, inst_pad(NOTE["D2"], 0.078, 8.5, rng, 1.6, 1.5), 0.0, 0.35, A4, "drone D2 回场"))
    sc.add(Event(208.5, inst_pad(NOTE["D3"], 0.044, 8.5, rng, 2.0, 1.5), 0.0, 0.45, A4, "pad D3 回场"))
    sc.add(Event(208.5, inst_airswell(0.020, 8.0, rng, 2.0, 1.5, 800, 130), 0.0, 0.50, A4, "air 回场"))
    sc.add(Event(212.5, inst_riser(0.18, 4.0, rng), 0.0, 0.50, A4, "riser→216.5s"))

    cue(5145, "Act4 起：骤简，soft impact + pad Dm 长音（撤掉鼓组）", A4, "断崖式减层，动态骤降")
    cue(5340, "古琴散音 A2（178.0s）", A4)
    cue(5520, "古琴散音 F3（184.0s）", A4)
    cue(5700, "古琴散音 D3（190.0s）", A4)
    cue(5880, "古琴散音 A2 + 微光 bell C5（196.0s / 199.7s）", A4)
    cue(6105, "s36 黑场起：撤鼓留空拍（只剩 pad/空间声）", A4, "203.5–208.5s，全片最深静默点")
    cue(6255, "s37 起：低音 drone 回场 + riser 升向 216.5s", A4)

    # =========================================================== Act5 收束 6495–7200f / 216.5–240s
    # s38 落版一记古琴+bell；之后稀疏；232s 最后一记 D2；末 2.5s 收到静音。
    sc.add(Event(216.5, inst_pluck(NOTE["D2"], 0.46, rng, 1.15, 0.50), 0.0, 0.85, A5, "guqin D2 落版"))
    sc.add(Event(216.5, inst_bell(NOTE["D5"], 0.10, rng, 2.8), 0.2, 0.85, A5, "bell D5"))
    for t0, dur, atk, rel in ((216.5, 20.5, 4.0, 4.5),):
        sc.add(Event(t0, inst_pad(NOTE["D3"], 0.062, dur, rng, atk, rel), 0.0, 0.60, A5, "pad D3"))
        sc.add(Event(t0, inst_pad(NOTE["F3"], 0.045, dur, rng, atk, rel), 0.0, 0.60, A5, "pad F3"))
        sc.add(Event(t0, inst_pad(NOTE["A3"], 0.036, dur, rng, atk, rel), 0.0, 0.60, A5, "pad A3"))
        sc.add(Event(t0, inst_pad(NOTE["D1"], 0.050, 21.0, rng, 4.0, 4.0), 0.0, 0.25, A5, "sub drone D1"))
    sc.add(Event(222.5, inst_pluck(NOTE["A2"], 0.26, rng, 0.95, 0.50), 0.0, 0.80, A5, "guqin A2"))
    sc.add(Event(222.6, inst_bell(NOTE["C5"], 0.045, rng, 2.0), -0.3, 0.85, A5, "bell C5"))
    sc.add(Event(228.0, inst_pluck(NOTE["F3"], 0.22, rng, 0.90, 0.50), 0.0, 0.80, A5, "guqin F3"))
    sc.add(Event(228.0, inst_kick(0.14, rng, 80.0, 40.0, 0.5), 0.0, 0.12, A5, "合书闷响"))
    sc.add(Event(232.0, inst_pluck(NOTE["D2"], 0.42, rng, 1.15, 0.50), 0.0, 0.85, A5, "guqin D2 最后一记"))

    cue(6495, "s38 落版：一记古琴 D2 + bell D5", A5, "书名安静地留在黑里")
    cue(6675, "s39 起：稀疏古琴 A2 + bell C5", A5)
    cue(6840, "s40 起：古琴 F3 + 合书闷响", A5)
    cue(6960, "最后一记 D2 古琴（232.0s）", A5, "尾响开始")
    cue(7125, "末 2.5s：整体衰减到 240.000s 静音", A5, "237.5–240.0s，收干净，不留尾音")

    sc.cues.sort(key=lambda c: c["frame"])
    return sc


# ----------------------------------------------------------------------------- 渲染 / 母带
def render(sc: Score) -> np.ndarray:
    L = np.zeros(N, dtype=np.float32)
    R = np.zeros(N, dtype=np.float32)
    SL = np.zeros(N, dtype=np.float32)
    SR_ = np.zeros(N, dtype=np.float32)
    for ev in sc.events:
        sig = ev.sig * ACT_GAIN.get(ev.act, 1.0)
        stereo_place(L, R, sig, ev.t, ev.pan)
        stereo_place(SL, SR_, sig, ev.t, ev.pan)
        ev.sig = np.empty(0, dtype=np.float32)  # 释放事件缓冲，压峰值内存

    rng = np.random.default_rng(SEED + 1)
    irL, irR = make_ir(rng)
    wetL = conv_reverb(SL, irL) * 0.55
    wetR = conv_reverb(SR_, irR) * 0.55
    del SL, SR_
    L = L + wetL
    R = R + wetR
    del wetL, wetR

    # 母线：去低频隆隆、去超高频毛刺
    L = ff_highpass(L, 28)
    R = ff_highpass(R, 28)
    L = ff_lowpass(L, 17000)
    R = ff_lowpass(R, 17000)

    # 首 8ms 淡入防爆音；末 2.5s 余弦平方衰减到 240.000s 精确静音
    fade_in = int(0.008 * SR)
    L[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
    R[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
    tail = int(2.5 * SR)
    g = np.cos(np.linspace(0, np.pi / 2, tail, dtype=np.float32)) ** 2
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


def measure_loudness(path: Path) -> tuple[float, float]:
    """ffmpeg ebur128 测积分响度与真峰值（dBFS）。"""
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", str(path),
                        "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    txt = r.stderr
    idx = txt.rfind("I:")
    if idx < 0:
        raise RuntimeError("ebur128 测量失败")
    line = txt[idx:].splitlines()[0]
    lufs = float(line.split("I:")[1].split("LUFS")[0].strip())
    tp_idx = txt.rfind("Peak:")
    tp = -120.0
    if tp_idx >= 0:
        tp_line = txt[tp_idx:].splitlines()[0]
        tp = float(tp_line.split("Peak:")[1].split("dBFS")[0].strip())
    return lufs, tp


def peak_dbfs(data: np.ndarray) -> float:
    p = float(np.max(np.abs(data))) if data.size else 0.0
    return 20 * np.log10(p) if p > 0 else -120.0


def soft_limit(data: np.ndarray, ceiling: float = 0.871) -> np.ndarray:
    """软限幅（确定性、无 lookahead）：|x|<=t 原样；超过 t 用 tanh 平滑压到 ceiling 以内。"""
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
    for i, name in enumerate(ACT_NAMES):
        s = int(round(ACT_SECS[i] * SR))
        e = int(round(ACT_SECS[i + 1] * SR))
        seg = data[s:e]
        rows.append({
            "act": i + 1,
            "name": name,
            "title": ACT_TITLES[i],
            "frames": f"{ACT_FRAMES[i]}-{ACT_FRAMES[i + 1] - 1}",
            "sec": f"{ACT_SECS[i]:.3f}-{ACT_SECS[i + 1]:.3f}",
            "rmsDbfs": round(float(rms_dbfs(seg)), 2),
            "peakDbfs": round(float(peak_dbfs(seg)), 2),
        })
    return rows


def duration_curve(data: np.ndarray, step: float = 10.0) -> list[float]:
    out = []
    i = 0
    while i * step < DUR:
        s = int(round(i * step * SR))
        e = int(round(min(DUR, (i + 1) * step) * SR))
        out.append(round(float(rms_dbfs(data[s:e])), 2))
        i += 1
    return out


def encode_mp3(wav_path: Path, mp3_path: Path) -> None:
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error",
                    "-i", str(wav_path),
                    "-map_metadata", "-1", "-id3v2_version", "3",
                    "-c:a", "libmp3lame", "-b:a", "256k", "-ar", str(SR), "-ac", "2",
                    str(mp3_path)], check=True)


def probe(path: Path) -> dict:
    r = subprocess.run([FFPROBE, "-v", "error", "-show_entries",
                        "stream=codec_name,sample_rate,channels,bit_rate,duration:format=duration,size",
                        "-of", "json", str(path)], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def write_waveform_png(data: np.ndarray, path: Path, cues: list[dict]) -> None:
    from PIL import Image, ImageDraw
    W, H = 2400, 400
    img = Image.new("RGB", (W, H), (14, 13, 11))
    d = ImageDraw.Draw(img)
    mono = data.mean(axis=1)
    hop = len(mono) / W
    col = (196, 168, 120)
    for x in range(W):
        seg = mono[int(x * hop):int((x + 1) * hop)]
        if seg.size == 0:
            continue
        lo, hi = float(seg.min()), float(seg.max())
        y0 = int((0.5 - hi * 0.46) * H)
        y1 = int((0.5 - lo * 0.46) * H)
        d.line([(x, y0), (x, y1)], fill=col)
    for i, f in enumerate(ACT_FRAMES):
        x = int(f / TOTAL_FRAMES * W)
        d.line([(x, 0), (x, H)], fill=(96, 96, 96))
        if i < len(ACT_NAMES):
            d.text((x + 6, 8), f"A{i + 1} {ACT_NAMES[i]}", fill=(150, 140, 120))
    for f in WAVE_CUE_FRAMES:
        x = int(f / TOTAL_FRAMES * W)
        d.line([(x, 0), (x, H)], fill=(150, 84, 58))
    d.text((8, H - 18), f"{DUR:.3f}s / {TOTAL_FRAMES}f @30fps / 48k 16bit 2ch / D yu wu sheng / {BPM} BPM",
           fill=(150, 140, 120))
    img.save(path)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def synthesize() -> tuple[Path, Path]:
    t0 = time.time()
    sc = build_score()
    print(f"  score: {len(sc.events)} events / {len(sc.cues)} cues  ({time.time() - t0:.1f}s)")
    mix = render(sc)
    print(f"  render: {time.time() - t0:.1f}s")
    MASTER_DIR.mkdir(parents=True, exist_ok=True)
    pre = MASTER_DIR / "bgm-v2-prewav.wav"
    # 写盘前先压到 0.98 以内，避免 16bit 截断导致 LUFS 测量失真
    pre_peak = float(np.max(np.abs(mix)))
    if pre_peak > 0.98:
        mix = mix * (0.98 / pre_peak)
    write_wav(pre, mix)
    print(f"  raw peak {20 * np.log10(pre_peak + 1e-12):.2f} dBFS -> pre-scale {0.98 / max(pre_peak, 1e-9):.4f}")

    # 响度归一：目标 -18 LUFS；峰 ≤ -1 dBFS（软限幅 ceiling 0.85 给真峰值留余量）
    target = -18.0
    ceiling = 10 ** (-1.45 / 20.0)  # 0.8459：给真峰值/瞬态留 ~0.4dB 余量
    cur, _ = measure_loudness(pre)
    gain_db = target - cur
    out = mix * (10 ** (gain_db / 20))
    out = soft_limit(out, ceiling)
    write_wav(pre, out.astype(np.float32))
    lufs, tp = measure_loudness(pre)
    for _ in range(5):
        if abs(lufs - target) <= 0.2 and tp <= -1.0:
            break
        out = out * (10 ** ((target - lufs) / 20))
        out = soft_limit(out, ceiling)
        write_wav(pre, out.astype(np.float32))
        lufs, tp = measure_loudness(pre)
    out = out.astype(np.float32)
    print(f"  master: I={lufs:.2f} LUFS / TP={tp:.2f} dBFS  ({time.time() - t0:.1f}s)")

    final = MASTER_DIR / "bgm-v2.wav"
    write_wav(final, out)
    with wave.open(str(final), "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 2 and w.getnframes() == N, \
            f"帧数 {w.getnframes()} != {N}"

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    mp3 = OUT_DIR / "bgm-v2.mp3"
    encode_mp3(final, mp3)
    print(f"  mp3: {mp3.name} {mp3.stat().st_size / 1024 / 1024:.2f} MB  ({time.time() - t0:.1f}s)")

    acts = act_table(out)
    curve = duration_curve(out, 10.0)
    cues_path = OUT_DIR / "bgm-cues.json"
    doc = {
        "film": "longwenbiamying",
        "version": "v2 (240s / 7200f / five acts)",
        "bpm": BPM,
        "beatFrames": BEAT * FPS,
        "barFrames": BAR * FPS,
        "key": "D 羽调式（D F G A C）",
        "sampleRate": SR,
        "channels": 2,
        "bitDepth": 16,
        "totalFrames": TOTAL_FRAMES,
        "durationSec": DUR,
        "acts": [
            {"act": i + 1, "name": ACT_NAMES[i], "title": ACT_TITLES[i],
             "startFrame": ACT_FRAMES[i], "endFrame": ACT_FRAMES[i + 1] - 1,
             "startSec": round(ACT_SECS[i], 3), "endSec": round(ACT_SECS[i + 1], 3),
             "theme": ACT_THEMES[i],
             "rmsDbfs": acts[i]["rmsDbfs"], "peakDbfs": acts[i]["peakDbfs"]}
            for i in range(5)
        ],
        "measured": {"integratedLufs": round(lufs, 2), "truePeakDbfs": round(tp, 2),
                     "samplePeakDbfs": round(peak_dbfs(out), 2),
                     "rms10sDbfs": curve},
        "assets": {"deliver": str(mp3.relative_to(PROJ)), "masterWav": str(final)},
        "cues": sc.cues,
    }
    cues_path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_waveform_png(out, OUT_DIR / "bgm-v2-waveform.png", sc.cues)

    lufs_final, tp_final = measure_loudness(final)
    print(f"BGM: {mp3}")
    print(f"  master wav: {final} ({final.stat().st_size / 1024 / 1024:.1f} MB, 不入仓)")
    print(f"  时长 {N / SR:.3f}s / {SR}Hz / 16bit / 2ch / 样本峰 {peak_dbfs(out):.2f} dBFS / I {lufs_final:.2f} LUFS / TP {tp_final:.2f} dBFS")
    print("  五幕能量表:")
    for r in acts:
        print(f"    {r['name']:<6} f{r['frames']:<10} {r['sec']:<13} RMS {r['rmsDbfs']:>7.2f} dBFS  peak {r['peakDbfs']:>7.2f}")
    print(f"  10s 窗 RMS 曲线(dBFS): {curve}")
    print(f"  cue 数 {len(sc.cues)} -> {cues_path}")
    print(f"  波形图 -> {OUT_DIR / 'bgm-v2-waveform.png'}")
    print(f"  SHA256 wav {sha256(final)}")
    print(f"  SHA256 mp3 {sha256(mp3)}")
    print(f"  总耗时 {time.time() - t0:.1f}s")
    return final, mp3


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="连跑两次比对 wav/mp3 哈希（确定性验收）")
    args = ap.parse_args()
    if args.check:
        hw, hm = [], []
        for i in range(2):
            print(f"--- run {i + 1}/2 ---")
            wav, mp3 = synthesize()
            hw.append(sha256(wav))
            hm.append(sha256(mp3))
            print(f"  run{i + 1} wav sha256={hw[-1][:16]}… mp3 sha256={hm[-1][:16]}…")
        ok = hw[0] == hw[1] and hm[0] == hm[1]
        print(f"确定性: {'PASS' if ok else 'FAIL'} (wav {'==' if hw[0] == hw[1] else '!='} / mp3 {'==' if hm[0] == hm[1] else '!='})")
        return 0 if ok else 3
    synthesize()
    return 0


if __name__ == "__main__":
    sys.exit(main())