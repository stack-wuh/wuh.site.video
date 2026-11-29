# 《龙文鞭影》音频交付说明（audio-notes v1）

> 本文件是 task-2（stream = mix）的交付总账：产物、验收、集成命令、决策变更、遗留。
> 口径变更：**2026-11-29 21:05 用户决定取消配音，改为 DS 代码合成 BGM** → 本片最终 **无旁白 / 无 TTS / 无人声**，唯一声音资产是 60s 的 BGM 床。

---

## 1. 交付清单

| 产物 | 路径 | 说明 |
| --- | --- | --- |
| BGM 母带 | `public/longwenbiamying/bgm/bgm-v1.wav` | 48kHz / 16bit / 2ch / **精确 60.000s** / −18.00 LUFS / TP −1.20 dBFS |
| BGM cue 表（机器可读） | `public/longwenbiamying/bgm/bgm-cues.json` | 16 条 cue，帧号 / 秒 / 幕 / 内容 |
| BGM 波形图 | `public/longwenbiamying/bgm/bgm-v1-waveform.png` | 1800×360，幕边界灰线 + 关键 cue 红线，肉眼抽检动态曲线 |
| 合成器 | `scripts/bgm-longwenbiamying.py` | numpy 确定性合成；`--check` 连跑两次对哈希 |
| 混音/终混脚本 | `scripts/mix-longwenbiamying.py` | BGM 校验 + 归一/限幅 + mux + ffprobe 复核，报告 `.tmp/mix-longwenbiamying/mix-report.json` |
| 谱面/声音设计 | `videos/longwenbiamying/assets/bgm-score.md` | 调式 / 音色 / BPM / 四幕 cue 表 / 响度计划 |
| 本文件 | `videos/longwenbiamying/assets/audio-notes.md` | 交付总账 |

音频文件放在 `public/` 下，**本任务不进 git**（与项目既有习惯一致：public 音频产物按需生成）。

---

## 2. 验收记录（全部实跑）

### 2.1 BGM 规格（`python scripts/mix-longwenbiamying.py`）

```
pcm_s16le 48000Hz 2ch 60.000s | I=-18.00 LUFS TP=-1.20 dBFS LRA=11.1 LU
[PASS] sampleRate48k
[PASS] stereo
[PASS] duration60
[PASS] peakLeMinus1
[PASS] loudness18pm2
```

### 2.2 四幕动态曲线（`python scripts/bgm-longwenbiamying.py`）

| 幕 | 帧窗 | RMS | Peak |
| --- | --- | --- | --- |
| Act1 | 0–359 | −25.92 dBFS | −8.79 |
| Act2 | 360–899 | −21.77 dBFS | −5.42 |
| Act3 | 900–1439 | −16.00 dBFS | −1.20 |
| Act4 | 1440–1799 | −23.40 dBFS | −7.17 |

Act1（−25.92）→ Act2（−21.77，+4.15dB）→ Act3（−16.00，+5.78dB）→ Act4（−23.40，−7.41dB 断崖下行）：
**满足「Act1 稀疏 → Act2 加层 → Act3 最密最强 → Act4 骤简收束」的硬要求**，且可测。
6s 窗 RMS 曲线：`[−25.90, −25.93, −22.52, −21.85, −21.06, −14.50, −15.25, −19.96, −22.79, −24.11]`。

### 2.3 确定性（`python scripts/bgm-longwenbiamying.py --check`）

```
run1 sha256=3d9ea992a1f8fc4b…
run2 sha256=3d9ea992a1f8fc4b…
确定性: PASS
```

### 2.4 mux 实跑（`python scripts/mix-longwenbiamying.py --placeholder-film`）

本机禁止 remotion render，故用 ffmpeg 造 60s / 1800f / 30fps 黑场占位片，把终混参数真跑一遍：

```
视频 h264 1920x1080 30/1fps 1800f 60.000s
音频 aac 48000Hz 2ch 60.000s
mux 参数验证：PASS
```

产物：`.tmp/mix-longwenbiamying/placeholder-muxed.mp4`（不交付，仅验证参数）。

---

## 3. 终混 / 集成命令

### 3.1 外部 mux（**已被 3.2 取代**；仅保留给“CI 产物无声”的历史路径）

> 2026-11-29 更新：Lead 已决定把 BGM 挂进 composition（见 3.2），CI 出片即带音轨。**不要再对 CI 成片外部 mux**，否则音频叠两遍。以下命令仅在外挂 BGM 的旧工作流/手工出片时参考。

若拿到的是无声成片：

```bash
ffmpeg -y -i out/longwenbiamying.mp4 -i public/longwenbiamying/bgm/bgm-v1.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k \
  -ar 48000 -ac 2 -shortest -movflags +faststart \
  delivery/longwenbiamying.mp4
```

或直接跑脚本（含 ffprobe 复核与报告）：

```bash
PY=/Users/wuhong/.dsh/dsh-runtimes/dsh-next-primary-runtime/dependencies/python/bin/python3
$PY scripts/mix-longwenbiamying.py --film out/longwenbiamying.mp4 --out delivery/longwenbiamying.mp4
```

要点：
- `-c:v copy` 不重编画面（CI 产物是什么就是什么）；
- 音频 AAC 256k / 48kHz / 2ch；`-shortest` 防尾部拖长；
- **BGM 已是 −18 LUFS 母带，mux 前不要再加增益/限幅**（脚本的 normalize 步骤会 passthrough 并给出报告）。

### 3.2 挂进 Remotion 声音层（**已采用，CI 走这条**）

`videos/longwenbiamying/LongwenbiamyingAudio.tsx` 已由 Lead 改成渲染时自带 BGM：

```tsx
import { Audio, staticFile } from 'remotion';
export const LongwenbiamyingAudio = () => (
  <AbsoluteFill><Audio src={staticFile('longwenbiamying/bgm/bgm-v1.wav')} volume={1} /></AbsoluteFill>
);
```

CI `render-film.mjs@assemble` 会渲染 `LongwenbiamyingAudio` 成 wav 再 mux 进成片，因此 **CI 出片自带 BGM，不要再外部 mux**（否则音频叠两遍）。BGM 响度已定在 −18 LUFS，`volume={1}` 即可，不要用 `volume={0.7}` 之类经验值。

---

## 4. 决策变更记录

| 时间 | 变更 | 影响 |
| --- | --- | --- |
| 2026-11-29 19:49 起 | 原 task-2：按镜铺旁白 + TTS + ducking + 终混 | 已产出 vo-lines.json（21 句 149 字，12f 安全窗）与逐句占位 wav |
| 2026-11-29 21:02 | **Token Plan TTS 配额耗尽**：`HTTP 429 {"code":"Throttling.AllocationQuota","message":"Your token-plan 1-month quota has been exhausted. The quota will reset at 12-02 16:00:00 UTC"}` | 全量 TTS 无法正式生成；备用 key（sk-ws- / 备份 sk-sp-）均 401；重置时间 = **2026-12-03 00:00 +08** |
| 2026-11-29 21:05 | **用户决定：取消配音，改做 DS 代码合成 BGM** | 旁白/字幕音效/人声全部取消；本片改为纯 BGM 版本 |
| 2026-11-29 21:06 | task-2 改 rev3 | 交付物换成 bgm-score.md / bgm 合成器 / bgm-v1.wav / mix 脚本 / 本文件 |

### 4.1 作废文件（保留，不再投入；勿接管线）

| 路径 | 原用途 | 状态 |
| --- | --- | --- |
| `videos/longwenbiamying/assets/vo-lines.json` | 逐句旁白定稿（21 句 / 149 字 / 12f 安全窗） | **作废** |
| `videos/longwenbiamying/assets/vo-cues.json` | 旁白落点 cue | **作废** |
| `public/longwenbiamying/tts/line-sNN-v1.placeholder.wav` 等 | edge-tts 云健占位逐句 wav（非正式音色） | **作废** |
| `public/longwenbiamying/tts/voice-track-v1.wav` | 占位旁白总轨 | **作废** |
| `scripts/voice-longwenbiamying/{_wav,generate,assemble}.py` | 旁白生成/拼轨脚本（edge/qwen 双后端） | **作废**，仅作历史参考 |

> 若未来恢复配音：TTS 配额 2026-12-03 00:00 +08 重置后，把 `scripts/voice-longwenbiamying/generate.py` 的 `--backend` 从 edge 换回 qwen（voice = `longanlufeng`，Token Plan 通道 model = `qwen-audio-3.0-tts-plus`，key 从 `~/.bailian/config.json` 的 `token-plan.api_key` 注入 `DASHSCOPE_API_KEY`，禁打印），再重跑 assemble。**注意**：届时必须重算字数预算与安全窗（旧 vo-lines 是 12f 边距口径，且 BGM 需要重新做 ducking 避让，参数历史值：attack 120ms / release 500ms / 目标避让 −38 dBFS / 前瞻 0.22s+28ms·dB）。

---

## 5. 遗留 / 风险（交给 lead 收口）

1. **成片未渲染**：本机禁止 remotion render，`--film` 路径只验证了参数（占位片）。CI 出片后只需复核成片帧数 = 1800、音频 48k 2ch 且非静音（BGM 已挂进 composition，CI 自动带音轨）；不需要再跑外部 mux。
2. **BGM 挂载点已定**：`LongwenbiamyingAudio.tsx` 已挂 composition Audio（2026-11-29 Lead 决定，服务 CI 出片）；外部 mux 路径作废，不可叠加。
3. **SFX 未做**：storyboard 的「声音」列设计了逐镜 SFX（纸页、马蹄、鞭哨、打字机、心跳、鼓点等），本任务范围不含 SFX。如需要，属新任务（可用同一 numpy 合成器扩 cue，但工作量另计）。
4. **BGM 源缺口已解决**：原 `public/longwenbiamying/bgm/` 无任何资产、`public/zhi-guo-xiang/bgm/` 只有一份不可入库的 flac 元数据；本任务用确定性合成补上了 BGM 床，**不含任何外部版权素材**。
5. 字幕无需回填：caption-cues 由 transitions 定稿（画面字幕照旧），本片已无旁白需要对齐。

---

## 6. 复现 / 复验命令

```bash
cd /Users/wuhong/shadow-desktop/github/wuh.site.video
PY=/Users/wuhong/.dsh/dsh-runtimes/dsh-next-primary-runtime/dependencies/python/bin/python3

$PY scripts/bgm-longwenbiamying.py            # 重新生成 BGM（≈15s，哈希不变）
$PY scripts/bgm-longwenbiamying.py --check    # 确定性验收（连跑两次比 SHA256）
$PY scripts/mix-longwenbiamying.py            # 规格校验 + 打印 mux 命令
$PY scripts/mix-longwenbiamying.py --placeholder-film   # 占位片实跑 mux
/usr/local/bin/ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,duration \
  -of default=nw=1 public/longwenbiamying/bgm/bgm-v1.wav
```
