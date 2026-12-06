import type { CSSProperties } from 'react';
import { Easing, interpolate, random, spring } from 'remotion';
import { glowPulse, inkRise, paperBreathe, writeFade } from '../../brand/motion';
import { colors } from '../../brand/tokens';

/**
 * 《龙文鞭影》动效令牌库 —— `motion-spec.md` §2 的 Remotion 落地（101 枚 = 81 基础 + 20 复合）。
 *
 * 口径：
 * - 曲线 / 弹性 / 网格 / 品牌元素基元（writeFade / inkRise / paperBreathe / glowPulse）复用 `brand/motion`，不改品牌值；
 * - 本文件只放本片私有令牌（曲线参数、镜头配方、元素配方、seed、锚点、转场帧数），颜色只从 `brand/tokens` 取；
 * - 场景里禁止内联色值 / 字体；随机只用 `random(seed)`（§6.1）；帧号只用镜内局部帧 `f`，显式传 `total`（§6.3）；
 * - `win(from,to)` 保证 `to ≥ from + 1`，短镜自动压缩；所有 `interpolate` 必须 clamp。
 */

export { CURVES, SPRINGS, BEAT, TYPE } from '../../brand/motion';

export const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 本片用色别名（唯一来源：brand/tokens.ts） */
export const C = {
  bg: colors.bg,
  bgLift: colors.bgLift,
  paper: colors.paper,
  paperDeep: colors.paperDeep,
  paperMuted: colors.paperMuted,
  ink: colors.ink,
  muted: colors.muted,
  accent: colors.accent,
  gold: colors.gold,
  seal: colors.seal,
  hairline: colors.hairline,
} as const;

/** 全片纸纹 / 黑场纹理层参数（2–4%，§3.4 纪律 4：黑场不是 #000） */
export const GRAIN: { opacity: number; blend: CSSProperties['mixBlendMode'] } = { opacity: 0.04, blend: 'overlay' };

/* ─── 转场（双端显式：实际帧数以 manifest 每镜 inFrames / outFrames 为准） ─── */
export type Transition = 'cut' | 'fade' | 'dipP' | 'dipD';
/** kind → 默认单侧帧数：cut 0 / fade 14 / dipP 12 / dipD 12（§2.6） */
export const TRANSITION_FRAMES: Record<Transition, number> = { cut: 0, fade: 14, dipP: 12, dipD: 12 };

/* ─── 2.1 曲线（8） ─── */
export const EASE = {
  INKOUT: Easing.bezier(0.16, 1, 0.3, 1),
  SETTLE: Easing.bezier(0.22, 1, 0.36, 1),
  SLOW: Easing.bezier(0.65, 0, 0.35, 1),
  DRIFT: Easing.bezier(0.37, 0, 0.63, 1),
  BACK: Easing.bezier(0.34, 1.56, 0.64, 1),
  QUART: Easing.bezier(0.25, 1, 0.5, 1),
  IN: Easing.bezier(0.55, 0, 1, 0.45),
  LINEAR: Easing.linear,
} as const;

/* ─── 2.2 弹性（5） ─── */
export const SP = {
  POP: { damping: 14, stiffness: 180, mass: 0.7 },
  SNAP: { damping: 20, stiffness: 260, mass: 0.6 },
  IMPACT: { damping: 12, stiffness: 300, mass: 0.9 },
  GLIDE: { damping: 200, stiffness: 60 },
  FOLLOW: { damping: 200, stiffness: 90 },
} as const;

/* ─── 2.8 网格（3） ─── */
export const GRID = { BREATH: 30, BREATH_MICRO: 10, INFO: 24, INFO_MICRO: 6, MICRO: 6 } as const;

/* ─── 四幕帧界 ─── */
export const ACT_FRAMES = [
  { act: 1, start: 0, end: 360, name: '冷启' },
  { act: 2, start: 360, end: 900, name: '拆解' },
  { act: 3, start: 900, end: 1440, name: '击中' },
  { act: 4, start: 1440, end: 1800, name: '收束' },
] as const;

/* ─── 1.5 重音锚点（全片帧 F；镜内 f = F − shotStart） ─── */
export const ANCHORS: Record<string, { lock: number; cues: number[] }> = {
  s01: { lock: 66, cues: [40] },
  s02: { lock: 148, cues: [154, 162] },
  s03: { lock: 220, cues: [192] },
  s04: { lock: 342, cues: [300] },
  s05: { lock: 396, cues: [408] },
  s06: { lock: 464, cues: [480, 494] },
  s07: { lock: 556, cues: [512, 556] },
  s08: { lock: 600, cues: [624, 636] },
  s09: { lock: 704, cues: [660] },
  s10: { lock: 726, cues: [750, 768] },
  s11: { lock: 854, cues: [806, 836, 848] },
  s12: { lock: 882, cues: [894] },
  s13: { lock: 930, cues: [944] },
  s14: { lock: 972, cues: [996, 1020, 1044, 978] },
  s15: { lock: 1114, cues: [1108] },
  s16: { lock: 1184, cues: [1156, 1172] },
  s17: { lock: 1264, cues: [1224] },
  s18: { lock: 1326, cues: [1338, 1332] },
  s19: { lock: 1396, cues: [1420, 1372] },
  s20: { lock: 1520, cues: [1454] },
  s21: { lock: 1598, cues: [1560] },
  s22: { lock: 1666, cues: [1682, 1708] },
  s23: { lock: 1748, cues: [1768] },
};

/* ─── 6.2 seed 前缀表（同一元素每帧只读同一 seed） ─── */
export const SEEDS: Record<string, readonly string[]> = {
  s01: ['s01-title-0..3', 's01-dust', 's01-jitter'],
  s02: ['s02-tile-0..3', 's02-frag-<i>-<j>', 's02-conv-<i>-<j>'],
  s03: ['s03-dust-*', 's03-light-phase'],
  s04: ['s04-dust-*'],
  s05: ['s05-whip-phase', 's05-mane-*'],
  s06: ['s06-arc', 's06-residual'],
  s07: ['s07-dot-phase'],
  s08: ['s08-bars-phase'],
  s09: ['s09-char-0..7'],
  s10: ['s10-portrait-flicker'],
  s11: ['s11-drawer-0..3', 's11-grid', 's11-num'],
  s12: ['s12-tag-0..6'],
  s13: ['s13-frag-0..29', 's13-tag-0..29'],
  s14: ['s14-<group>-tag', 's14-shake'],
  s15: ['s15-block-0..3', 's15-wave-phase'],
  s16: ['s16-sil-0..17', 's16-tremble-phase'],
  s17: ['s17-caret-phase'],
  s18: ['s18-card-0..11', 's18-flip-order'],
  s19: ['s19-spark-0..7'],
  s20: ['s20-steam-0..2', 's20-dust'],
  s21: ['s21-tremble-phase'],
  s22: ['s22-char-0..5', 's22-whip', 's22-horse'],
  s23: ['s23-dust', 's23-glow-phase'],
};

/* ─── 通用纯函数 ─── */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 窗口自压缩：短镜保证 to ≥ from + 1（§3.3 / §6.3） */
const win = (from: number, to: number): [number, number] => [from, Math.max(from + 1, to)];

/** 进度 p：from→to 的 0–1，始终 clamp */
const p = (f: number, from: number, to: number, easing?: (t: number) => number): number =>
  interpolate(f, win(from, to), [0, 1], { ...CLAMP, easing });

export const FN = {
  clamp01,
  win,
  p,
  /** 逐字显示数量：每字错峰 stagger 帧起笔（字本身 4f 淡入见 charOpacity / COMP.textWrite） */
  chars: (f: number, start: number, count: number, stagger = 3): number =>
    count <= 0 ? 0 : Math.min(count, Math.max(0, Math.floor((f - start) / Math.max(1, stagger)) + 1)),
  /** 单字淡入进度（WRITE-FADE 4f/字，错峰 3f） */
  charOpacity: (f: number, start: number, index: number, stagger = 3, charDur = 4): number =>
    p(f, start + index * stagger, start + index * stagger + charDur),
  /** 方波（CARET-BLINK 用，16f 周期，不插值） */
  square: (f: number, period = 16): number => (Math.floor(f / (period / 2)) % 2 === 0 ? 1 : 0),
  /** 呼吸（LW-BREATHE amp 0.5：scale ±0.4%、y ±1.5px，120f） */
  breathe: (f: number) => paperBreathe(f, 0.5),
  /** 辉光（LW-GLOW amp 0.4；片名 90f、手机 60f） */
  glow: (f: number, period = 60) => glowPulse(f, 0.4, period),
  seedPhase: (seed: string) => random(`${seed}-phase`) * Math.PI * 2,
};

/* ─── 2.3 镜头运动（12）：统一 CameraRig，全部 EASE-SLOW / 微推 EASE-DRIFT ─── */
export type CamState = { scale: number; x: number; y: number; rot: number; origin?: string };
const cam = (o: Partial<CamState> = {}): CamState => ({ scale: 1, x: 0, y: 0, rot: 0, ...o });
const TAU = Math.PI * 2;

export const CAM = {
  /** 全参数恒定，只叠 BREATHE */
  hold: (): CamState => cam(),
  /** scale = 1 + 0.028p，60–90f */
  pushMicro: (f: number, total: number, amp = 0.028): CamState => cam({ scale: 1 + amp * p(f, 0, total, EASE.SLOW) }),
  /** scale = 1 + 0.055p，origin 对准主体，70–90f */
  pushSlow: (f: number, total: number, amp = 0.055, origin = '50% 50%'): CamState =>
    cam({ scale: 1 + amp * p(f, 0, total, EASE.SLOW), origin }),
  /** scale = 1 + 0.065p（G 层 ≤1.06，超出给 X 层），40–55f */
  pushIn: (f: number, total: number, amp = 0.065, origin = '50% 50%'): CamState =>
    cam({ scale: 1 + amp * p(f, 0, total, EASE.SLOW), origin }),
  /** scale = 1 + D(1−p)，D ∈ [0.22,0.36]，50–72f */
  pullBack: (f: number, total: number, D = 0.26): CamState => cam({ scale: 1 + D * (1 - p(f, 0, total, EASE.SLOW)) }),
  /** x = −52p、rot = −0.25p、scale 1.03，60–90f */
  panH: (f: number, total: number, dist = -52, rot = -0.25): CamState =>
    cam({ x: dist * p(f, 0, total, EASE.SLOW), rot: rot * p(f, 0, total, EASE.SLOW), scale: 1.03 }),
  /** y = −34p（向下扫页），50–60f */
  tiltV: (f: number, total: number, dist = -34): CamState => cam({ y: dist * p(f, 0, total, EASE.SLOW) }),
  /** x = −70p、scale 1.02–1.04，36–60f */
  trackLR: (f: number, total: number, dist = -70, scale = 1.03): CamState =>
    cam({ x: dist * p(f, 0, total, EASE.SLOW), scale }),
  /** 目标位移 15–20% 用 FOLLOW 追随，4–6f 滞后 */
  follow: (f: number, total: number, dist: number, gain = 0.18, lag = 5): CamState =>
    cam({ x: dist * gain * p(Math.max(0, f - lag), 0, total, EASE.DRIFT) }),
  /** y = +12(1−p)、scale 1.02→1，30–48f */
  crane: (f: number, total: number, dist = 12): CamState => {
    const q = p(f, 0, total, EASE.SLOW);
    return cam({ y: dist * (1 - q), scale: 1 + 0.02 * (1 - q) });
  },
  /** 常驻微震：sin(2πf/6)·1px + sin(2πf/9)·0.6px */
  shakeMicro: (f: number, amp = 1): CamState => ({
    ...cam(),
    x: (Math.sin((f / 6) * TAU) + 0.6 * Math.sin((f / 9) * TAU)) * amp,
    y: (Math.sin((f / 7) * TAU) + 0.6 * Math.sin((f / 11) * TAU)) * amp * 0.7,
  }),
  /** 撞击震：±6px 交替键（2f 一档），8f 内衰减到 0 */
  shakeImpact: (f: number, start = 0): CamState => {
    const t = Math.max(0, f - start);
    const env = Math.max(0, 1 - t / 8);
    const seq = [1, -1, 1, -1];
    const k = seq[Math.floor(t / 2) % 4];
    return cam({ x: k * 6 * env, y: -k * 4 * env });
  },
  /** 阻尼落定（SPRING-GLIDE，无回弹） */
  settle: (f: number, start: number, fps = 30): CamState => {
    const s = spring({ frame: f - start, fps, config: SP.GLIDE });
    return cam({ y: (1 - s) * 8, scale: 1 + (1 - s) * 0.012 });
  },
} as const;

/* ─── 2.4 元素动效（30） ─── */
export const EL = {
  /* 2.4.1 书写 / 文字系（9） */
  /** 自上而下墨迹遮罩，无 blur，16–24f */
  inkReveal: (f: number, start: number, dur = 16): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    // 遮罩自上而下开：edge 随 q 从 0 长到 100%，0→edge 保持不透明，edge→edge+12 软边。
    // （旧写法 edge = 100 - q*100 会在 q=1 时把整字遮成只剩顶部 12%——s01 题签 / s23 片名因此隐形。）
    const edge = q * 100;
    const mask = `linear-gradient(180deg, #000 0%, #000 ${edge}%, transparent ${Math.min(100, edge + 12)}%)`;
    return {
      opacity: q * 0.95,
      maskImage: mask,
      WebkitMaskImage: mask,
    };
  },
  /** 品牌 writeFade：opacity + y 4→0 + blur 2→0（14f / 慢 28f） */
  writeFade,
  /** 品牌 inkRise：y 12→0 + opacity（20f） */
  inkRise,
  /** 墨迹边缘外扩：mask scale 1→1.02 + 1.2px 边糊，opacity 0.95→1→0.95，10f */
  inkBleed: (f: number, start: number, dur = 10): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return {
      transform: `scale(${1 + 0.02 * q})`,
      opacity: 0.95 + 0.05 * Math.sin(q * Math.PI),
      filter: 'blur(0.35px)',
    };
  },
  /** y 14→0 + scale 0.96→1 + 投影 offset 2→7px，16f/字 */
  charFloat: (f: number, start: number, dur = 16): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return {
      opacity: q,
      transform: `translateY(${(1 - q) * 14}px) scale(${0.96 + 0.04 * q})`,
      filter: `drop-shadow(0 ${2 + 5 * q}px ${3 + 4 * q}px rgba(31,26,21,${0.12 + 0.08 * q}))`,
    };
  },
  /** 6–8px 朱点：scale 0→1 + opacity 0→0.9，4f SNAP */
  sealDot: (f: number, start: number, fps = 30): CSSProperties => {
    const s = spring({ frame: f - start, fps, config: SP.SNAP });
    return { transform: `scale(${s})`, opacity: 0.9 * clamp01(s) };
  },
  /** SVG 2px 线 dashoffset L→0，7f，端点不出头 */
  underlineDraw: (f: number, start: number, len: number, dur = 7) => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { strokeDasharray: len, strokeDashoffset: len * (1 - q) };
  },
  /** 非活动行 0.45 / 活动行 1.0；金色 underlay 8% 宽 0→100%，8f/行 */
  rowHighlight: (f: number, start: number, active: boolean) => {
    const q = p(f, start, start + 8, EASE.INKOUT);
    return { opacity: active ? 0.45 + 0.55 * q : 0.45, underlay: active ? q * 0.08 : 0 };
  },
  /** 数字位 scale 0.92→1，tabular-nums 定宽，8f SNAP */
  digitPop: (f: number, start: number, fps = 30): CSSProperties => {
    const s = spring({ frame: f - start, fps, config: SP.SNAP });
    return { transform: `scale(${0.92 + 0.08 * s})`, fontVariantNumeric: 'tabular-nums' };
  },

  /* 2.4.2 形变 / 揭示系（7） */
  /** 两半各 ±28px，缝 1px shadowInk；背后画像 opacity 0→0.9，8–10f */
  splitCrack: (f: number, start: number, dur = 9) => {
    const q = p(f, start, start + dur, EASE.SLOW);
    return { half: 28 * q, seam: q, portrait: 0.9 * q };
  },
  /** 竖线从中心向两端 dashoffset 生长，2px，14f */
  dividerDraw: (f: number, start: number, len: number, dur = 14) => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { dasharray: len, dashoffset: len * (1 - q) };
  },
  /** 纸页 opacity 1→0 + 纤维 mask 横扫，20–24f，不整屏 blur */
  pageDissolve: (f: number, start: number, dur = 22): CSSProperties => {
    const q = p(f, start, start + dur, EASE.SLOW);
    return {
      opacity: 1 - q,
      maskImage: `linear-gradient(90deg, #000 ${q * 130}%, transparent ${q * 130 + 18}%)`,
      WebkitMaskImage: `linear-gradient(90deg, #000 ${q * 130}%, transparent ${q * 130 + 18}%)`,
    };
  },
  /** 封面左移 90px + 内页 scale 0.96→1 + 页缘 shadow，10f */
  coverOpen: (f: number, start: number, dur = 10) => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { x: -90 * q, innerScale: 0.96 + 0.04 * q, shadow: q };
  },
  /** 新封面 x +40→0 + opacity 0→1，20f */
  coverSlide: (f: number, start: number, dur = 20): CSSProperties => {
    const q = p(f, start, start + dur, EASE.SLOW);
    return { opacity: q, transform: `translateX(${(1 - q) * 40}px)` };
  },
  /** 边框 sin(2πf/24)·0.5px，常驻 */
  borderTremble: (f: number, seed = 'border'): CSSProperties => ({
    transform: `translate(${Math.sin((f / 24 + FN.seedPhase(seed)) * TAU) * 0.5}px, ${Math.cos((f / 24 + FN.seedPhase(seed)) * TAU) * 0.5}px)`,
  }),
  /** rotateY 0→180°，perspective(1200)，10f */
  cardFlip: (f: number, start: number, dur = 10): CSSProperties => {
    const q = p(f, start, start + dur, EASE.SLOW);
    // 容器不注销背面（否则整张卡在 rotateY(180) 后净消失）；背面隐藏交给正/反两张面
    return { transform: `perspective(1200px) rotateY(${q * 180}deg)` };
  },

  /* 2.4.3 运动 / 弹入系（14） */
  /** 二次贝塞尔：起点 → seed 控制点 → 槽位；rotation ±8°→0，16–20f */
  cardFly: (f: number, start: number, dur = 18, seed = 'card'): CSSProperties => {
    const q = p(f, start, start + dur, EASE.SLOW);
    const cx = (random(`${seed}-cx`) - 0.5) * 180;
    const cy = (random(`${seed}-cy`) - 0.5) * 160;
    const u = 1 - q;
    const x = u * u * (random(`${seed}-x0`) * 120 - 60) + 2 * u * q * cx;
    const y = u * u * -40 + 2 * u * q * cy;
    const rot = (random(`${seed}-rot`) - 0.5) * 16 * u;
    return { opacity: q, transform: `translate(${x}px, ${y}px) rotate(${rot}deg)` };
  },
  /** y −46→0 + scale 1.04→1，扣合前 4f 加速，12f SNAP */
  blockSnap: (f: number, start: number, fps = 30): CSSProperties => {
    const s = spring({ frame: f - start, fps, config: SP.SNAP });
    return { transform: `translateY(${(1 - s) * -46}px) scale(${1 + (1 - s) * 0.04})`, opacity: clamp01(s * 1.4) };
  },
  /** y = sin(2πf/24 + i·0.8)·6px，amp 0→1 在 8f 内 ramp，24f 周期 */
  blockBounce: (f: number, start: number, index: number): CSSProperties => {
    const amp = p(f, start, start + 8, EASE.INKOUT);
    return { transform: `translateY(${Math.sin((f / 24) * TAU + index * 0.8) * 6 * amp}px)` };
  },
  /** x +120→0，y 由 seed ±30；POP 落位，12–14f */
  tagFly: (f: number, start: number, dur = 13, seed = 'tag'): CSSProperties => {
    const s = spring({ frame: f - start, fps: 30, config: SP.POP });
    const y0 = (random(seed) - 0.5) * 60;
    return { opacity: clamp01(s * 1.6), transform: `translate(${(1 - s) * 120}px, ${(1 - s) * y0}px)` };
  },
  /** 抽屉 y 0→22（或 −22）+ 底部 shadow 加长；4 个间隔 10f，14f POP */
  drawerPop: (f: number, start: number, dir: 1 | -1 = 1, fps = 30) => {
    const s = spring({ frame: f - start, fps, config: SP.POP });
    return { y: s * 22 * dir, shadow: s };
  },
  /** 四字句网格 opacity 0→0.16，按格错峰 1f，20–28f */
  gridFill: (f: number, start: number, index: number, dur = 24): CSSProperties => ({
    opacity: 0.16 * p(f, start + index, start + index + dur, EASE.INKOUT),
  }),
  /** 3 组剪影：opacity 0→0.85 + scale 0.9→1，组间 8f */
  silhouetteCrowd: (f: number, start: number, group: number): CSSProperties => {
    const q = p(f, start + group * 8, start + group * 8 + 8, EASE.INKOUT);
    return { opacity: 0.85 * q, transform: `scale(${0.9 + 0.1 * q})` };
  },
  /** 两段式：0→10（12f）→ 停 12f（±0.5px 颤）→ 10→34（18f），30f */
  fingerHesitate: (f: number, start: number): { x: number; wobble: number } => {
    const a = p(f, start, start + 12, EASE.INKOUT) * 10;
    const b = p(f, start + 24, start + 24 + 18, EASE.INKOUT) * 24;
    const wobble = f >= start + 12 && f < start + 24 ? Math.sin((f / 8) * TAU) * 0.5 : 0;
    return { x: a + b, wobble };
  },
  /** x −70→+80，EASE-IN；残影 2 层（−6f / −12f，op 0.28 / 0.14），36f */
  horseRun: (f: number, start: number, dur = 36) => {
    const q = p(f, start, start + dur, EASE.IN);
    const at = (lag: number) => p(f - lag, start, start + dur, EASE.IN);
    return {
      x: -70 + 150 * q,
      trails: [
        { x: -70 + 150 * at(6), opacity: 0.28 },
        { x: -70 + 150 * at(12), opacity: 0.14 },
      ],
    };
  },
  /** x −100→+120、scale 1→0.58、opacity 0.95→0.55，34f */
  horseRunAway: (f: number, start: number, dur = 34): CSSProperties => {
    const q = p(f, start, start + dur, EASE.IN);
    return {
      opacity: 0.95 - 0.4 * q,
      transform: `translateX(${-100 + 220 * q}px) scale(${1 - 0.42 * q})`,
    };
  },
  /** 六字 opacity→0 + 向鞭梢位移；鞭 path 同步 draw，16f */
  charToWhip: (f: number, start: number, dur = 16) => {
    const q = p(f, start, start + dur, EASE.IN);
    return { opacity: 1 - q, dx: 40 * q, dy: -26 * q };
  },
  /** 24–36 片：v 10–22px/f、rot ±25°/s、life 30f、末 8f fade，位置用减速曲线 */
  fragBurst: (f: number, start: number, seed: string, count = 30) => {
    const t = Math.max(0, f - start);
    const grown = 30 * (1 - Math.pow(1 - clamp01(t / 30), 2));
    return Array.from({ length: count }, (_, i) => {
      const ang = random(`${seed}-ang-${i}`) * TAU;
      const speed = 10 + random(`${seed}-spd-${i}`) * 12;
      const rot = (random(`${seed}-rot-${i}`) - 0.5) * 50;
      const dist = speed * grown * 0.5;
      return {
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist - 8 * grown * 0.5,
        rot: rot * grown * 0.1,
        opacity: t >= 22 ? clamp01(1 - (t - 22) / 8) : 1,
      };
    });
  },
  /** 碎片与标签同位 crossfade（12f），不重排 */
  fragToTag: (f: number, start: number, dur = 12): CSSProperties => ({ opacity: p(f, start, start + dur, EASE.SLOW) }),
  /** 锥形 SVG path；静止梢部 ±0.8° 颤（周期 14f）；扫过 15f；拖尾 3 层（−2f / −4f，op 0.25 / 0.12） */
  whip: (f: number, start: number, sweepDur = 15) => {
    const sweep = p(f, start, start + sweepDur, EASE.IN);
    const tremble = Math.sin((f / 14) * TAU) * 0.8;
    return {
      tip: tremble + sweep * 12,
      draw: sweep,
      trails: [
        { lag: 2, opacity: 0.25 },
        { lag: 4, opacity: 0.12 },
      ],
    };
  },

  /* 2.4.4 光 / 粒子 / 循环（11） */
  /** 线性渐变带（宽 560px，104°），x −60%→160%，screen，opacity 0.18，18–24f */
  lightSweep: (f: number, start: number, dur = 20): CSSProperties => ({
    opacity: 0.18 * Math.sin(Math.PI * clamp01(p(f, start, start + dur, EASE.INKOUT))),
    transform: `translateX(${(-60 + 220 * p(f, start, start + dur, EASE.INKOUT))}%) rotate(104deg)`,
  }),
  /** 锥形 stroke draw + 复制层 blur(8px) brightness(1.4) screen .3，16–20f */
  lightArc: (f: number, start: number, len: number, dur = 18) => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { dashoffset: len * (1 - q), glow: q };
  },
  /** 两书之间 6px 光桥 draw + 8 颗光尘（seed），24f */
  lightBridge: (f: number, start: number, len: number, dur = 24) => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { dashoffset: len * (1 - q), sparks: 8 as number, q };
  },
  /** 3 条细带：上升 58px/90f、sway 6px、opacity 0.10–0.14、blur 2px，90f 循环 */
  steam: (f: number, start: number, index: number, period = 90): CSSProperties => {
    const q = ((f - start + index * 30) % period) / period;
    return {
      opacity: (0.32 + 0.1 * q) * (1 - q * 0.55),
      transform: `translate(${Math.sin((f / 40) * TAU + index) * 6}px, ${-58 * q}px)`,
      filter: 'blur(2px)',
    };
  },
  /** 12–16 条 sin(2πf/P + i·0.55)，amp 0.25–1.0；可选 freeze */
  waveBars: (f: number, start: number, count = 12, period = 18, freezeAt?: number): number[] => {
    const ff = freezeAt !== undefined ? Math.min(f, freezeAt) : f;
    return Array.from({ length: count }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin((ff / period) * TAU + i * 0.55)));
  },
  /** 品牌 paperBreathe(amp 0.5) */
  breathe: (f: number) => paperBreathe(f, 0.5),
  /** 品牌 glowPulse：amp 0.4；片名 90f、手机 60f */
  glow: (f: number, period = 60) => glowPulse(f, 0.4, period),
  /** DustField 4 档（count / 速度 px/s / gold / 粒径 px） */
  dust1: { count: 20, speed: 4.5, gold: 0.25, size: [2, 4] as [number, number] },
  dust2: { count: 12, speed: 5.5, gold: 0.15, size: [2, 4] as [number, number] },
  dust3: { count: 8, speed: 7.5, gold: 0.2, size: [2, 3] as [number, number] },
  dust4: { count: 14, speed: 3, gold: 0.45, size: [2, 5] as [number, number] },
} as const;

/* ─── 2.5 数据动效（3） ─── */
export const DATA = {
  /** value = interpolate(f,[start,start+28],[0,N],QUART)；四位定宽低位先停（每位 18+6k，delay 0/4/8/12） */
  numOdo: (f: number, start: number, to: number, dur = 28): number =>
    Math.round(interpolate(f, win(start, start + dur), [0, to], { ...CLAMP, easing: EASE.QUART })),
  /** NUM-ODO 的多位错峰：返回每位当前值（低位先停，末位同帧落定） */
  numOdoDigits: (f: number, start: number, to: number): number[] => {
    const digits = String(Math.max(0, Math.round(to))).length;
    return Array.from({ length: digits }, (_, i) => {
      const place = digits - 1 - i;
      // 高位先起、低位先停：低位 i 的滚动窗口更短（18f），高位逐位加长 6f
      const dur = 18 + 6 * i;
      const scale = Math.pow(10, place);
      const v = interpolate(f, win(start, start + dur), [0, to], { ...CLAMP, easing: EASE.QUART });
      return Math.floor(v / scale) % 10;
    });
  },
  /** 1 静态 + : 淡入 + 2000 走 NUM-ODO 24f；落定 4f 闪一次 */
  numRatio: (f: number, start: number, to = 2000) => {
    const value = DATA.numOdo(f, start + 6, to, 24);
    const flash = f - (start + 6 + 24) >= 0 && f - (start + 6 + 24) < 4 ? 1 : 0;
    return { one: 1, colon: p(f, start, start + 6, EASE.INKOUT), value, flash };
  },
  /** 终值 scale 1.08→1，6f SNAP */
  numSlam: (f: number, start: number, fps = 30): CSSProperties => {
    const s = spring({ frame: f - start, fps, config: SP.SNAP });
    return { transform: `scale(${1.08 - 0.08 * s})` };
  },
} as const;

/* ─── 2.4.5 镜头复合令牌（20） ─── */
export const COMP = {
  settleBook: (f: number, start: number, dur = 40): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { opacity: q * 0.92, transform: `translateY(${(1 - q) * 10}px) scale(${1.018 - 0.018 * q})` };
  },
  panelSplit: (f: number, start: number, index: number, dur = 16): CSSProperties => {
    const q = p(f, start + index * 2, start + index * 2 + dur, EASE.INKOUT);
    const rot = (random(`s02-tile-${index}-r`) - 0.5) * 4 * (1 - q);
    return { opacity: q, transform: `rotate(${rot}deg)` };
  },
  fragConverge: (f: number, start: number, index: number, dur = 52): CSSProperties => ({
    opacity: 1 - p(f, start + 40, start + dur, EASE.SLOW),
    transform: `translate(${(1 - p(f, start, start + dur, EASE.SLOW)) * (random(`s02-conv-${index}`) - 0.5) * 200}px, ${
      (1 - p(f, start, start + dur, EASE.SLOW)) * (random(`s02-conv-y${index}`) - 0.5) * 160
    }px)`,
  }),
  qmarkPulse: (f: number, start: number): CSSProperties => {
    const q = p(f, start, start + 6, EASE.INKOUT);
    const back = p(f, start + 6, start + 12, EASE.INKOUT);
    return { transform: `scale(${1 + 0.06 * (q - back)})`, opacity: 0.85 + 0.15 * (q - back) };
  },
  whipTremble: (f: number): number => Math.sin((f / 14) * TAU) * 0.8,
  maneDrift: (f: number, layer: number): number => Math.sin((f / 36) * TAU + layer) * 2,
  strokeDraw: (f: number, start: number, len: number, index: number, dur = 20) => {
    const q = p(f, start + index * 3, start + index * 3 + dur, EASE.INKOUT);
    return { dashoffset: len * (1 - q) };
  },
  portraitFade: (f: number, start: number, dur = 24): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { opacity: 0.9 * q, transform: `translateX(${Math.sin((f / 24) * TAU) * 0.5}px)` };
  },
  danmakuDrift: (f: number, start: number, dur = 30): CSSProperties => {
    const q = p(f, start, start + dur, EASE.DRIFT);
    return { transform: `translate(${100 - 150 * q}px, ${-20 + 20 * q}px)` };
  },
  blockSlam: (f: number, start: number, fps = 30): CSSProperties => {
    const s = spring({ frame: f - start, fps, config: SP.IMPACT });
    return { transform: `scale(${1.6 - 0.6 * s})`, opacity: clamp01(s * 2) };
  },
  groupPop: (f: number, start: number): CSSProperties => {
    const q = p(f, start, start + 4, EASE.BACK);
    const out = p(f, start + 18, start + 24, EASE.IN);
    return { opacity: (1 - out) * clamp01(q), transform: `scale(${0.92 + 0.08 * q})` };
  },
  uiSlide: (f: number, start: number): CSSProperties => {
    const s = spring({ frame: f - start, fps: 30, config: SP.SNAP });
    return { opacity: clamp01(s * 1.5), transform: `translateY(${(1 - s) * 24}px)` };
  },
  uiRise: (f: number, start: number, dur = 18): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { opacity: q, transform: `translateY(${(1 - q) * 28}px) scale(${1.02 - 0.02 * q})` };
  },
  caretBlink: (f: number, period = 16): number => FN.square(f, period),
  /** 逐字 WRITE-FADE：4f/字，错峰 3f，返回显示字数 */
  textWrite: (f: number, start: number, count: number): number => FN.chars(f, start, count, 3),
  cardPop: (f: number, start: number): CSSProperties => {
    const s = spring({ frame: f - start, fps: 30, config: SP.POP });
    return { opacity: clamp01(s * 1.4), transform: `scale(${0.92 + 0.08 * s})` };
  },
  gridRotate: (f: number, start: number, dur = 48): CSSProperties => {
    const q = p(f, start, start + dur, EASE.SLOW);
    return { transform: `rotate(${2.2 * (1 - q)}deg) translateX(${10 * (1 - q)}px)` };
  },
  spark: (f: number, start: number, index: number): CSSProperties => {
    const q = p(f, start + index * 2, start + index * 2 + 18, EASE.INKOUT);
    return { opacity: 0.6 * Math.sin(Math.PI * q), transform: `translateY(${-10 * q}px)` };
  },
  pageLift: (f: number, start: number, dur = 8): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    return { transform: `translateY(${-2 * q}px)`, filter: `drop-shadow(0 ${2 + 2 * q}px ${2 + 2 * q}px rgba(31,26,21,${0.12 + 0.08 * q}))` };
  },
  lightBloom: (f: number, start: number, dur = 30): CSSProperties => {
    const q = p(f, start, start + dur, EASE.INKOUT);
    const tail = p(f, start + dur, start + dur + 10, EASE.IN);
    return { opacity: 0.22 * (q - 0.45 * tail) };
  },
} as const;

/* ─── 令牌总账 ─── */
export const TOKEN_STATS = {
  curves: 8,
  springs: 5,
  camera: 12,
  elements: 30,
  light: 11,
  data: 3,
  transitions: 6,
  caption: 3,
  grid: 3,
  composite: 20,
  total: 101,
} as const;
