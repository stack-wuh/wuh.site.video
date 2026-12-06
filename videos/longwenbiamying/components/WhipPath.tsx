import type { FC } from 'react';
import { random } from 'remotion';
import { colors } from '../../../brand/tokens';

/**
 * WhipPath —— 鞭影（art-direction §2.4 鞭影 / §5 s05·s06·s22；修订版 v2）。
 *
 * 一条从右上扬起的鞭子：起手粗、梢部收成一线；`progress` 沿曲线 draw（0 = 起手帧，1 = 抽完）。
 *
 * v2 修订（2026-12-06 导演验收 P0′）：
 * - 旧版是单条 1.2px 均匀描边，1080p 下不可见、没有"鞭"的形体；改为**毛笔式三条并股**：
 *   起手 9–10px → 梢部 0.7px 的锥度，沿法线摊平（中间股最粗最高，两侧股细而淡）→ 读作一笔拖出的墨。
 * - **飞白**：中段起按确定性噪声断段（不画滤镜），越接近梢部越干；断口留在段与段之间，形成枯笔。
 * - **速度墨弧**：主鞭下方 14px 一条 6px 宽、10% 墨的淡影，只跟到 78% 处，给"抽"的速度感。
 * - 几何可配：`from` / `to` 显式端点（s05 让鞭梢切过马头视线）；不传时保持 s06/s22 原几何。
 *
 * 纪律：不画实物、不用 filter 动画、不发光的墨；全部确定性（remotion `random`，禁 Math.random）。
 */
export type WhipPathProps = {
  seed?: string;
  progress?: number;
  color?: string;
  opacity?: number;
  width?: number;
  flip?: boolean;
  /** 起手点；不传 = (1560,250)（s06/s22 原几何） */
  from?: [number, number];
  /** 梢部点；不传 = (1020,840)（s06/s22 原几何） */
  to?: [number, number];
  /** 弧的鼓出量（相对弦长；0 = 直线，正 = 往右下-左上法线鼓） */
  bow?: number;
  /** 与 LightWash arc 同一条二次曲线（Q 控制点 = 弦中点向上偏移 chord*curve）；给了它就不走 bow */
  curve?: number;
  /** 飞白强度（0 = 湿笔实线，1 = 枯笔） */
  dry?: number;
  /** 是否画速度墨弧 */
  ghost?: boolean;
};

type P = [number, number];

/** 三次贝塞尔采样 */
const at = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

const N = 44;

const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
const norm = (v: P): P => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

export const WhipPath: FC<WhipPathProps> = ({
  seed = 'whip',
  progress = 1,
  color = colors.ink,
  opacity = 0.85,
  width = 1,
  flip = false,
  from,
  to,
  bow = 0.5,
  curve,
  dry = 1,
  ghost = true,
}) => {
  const q = Math.min(1, Math.max(0, progress));
  if (opacity <= 0.004 || q <= 0) return null;

  const jitter = (random(`${seed}-angle`) - 0.5) * 60;

  // 端点 → 控制点。显式端点用弦+法线构造弧；否则保持 s06/s22 原几何（旧版实测构图已过）。
  let p0: P;
  let c1: P;
  let c2: P;
  let p3: P;
  if (from && to) {
    p0 = from;
    p3 = to;
    const d: P = [p3[0] - p0[0], p3[1] - p0[1]];
    const L = Math.hypot(d[0], d[1]) || 1;
    const n: P = [-d[1] / L, d[0] / L];
    if (typeof curve === 'number') {
      // 二次曲线 Q(from, cp, to) 的三次等价控制点：c1 = p0 + 2/3(cp-p0)，c2 = p3 + 2/3(cp-p3)
      const cp: P = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2 - L * curve];
      c1 = [p0[0] + (cp[0] - p0[0]) * (2 / 3), p0[1] + (cp[1] - p0[1]) * (2 / 3)];
      c2 = [p3[0] + (cp[0] - p3[0]) * (2 / 3), p3[1] + (cp[1] - p3[1]) * (2 / 3)];
    } else {
      c1 = [p0[0] + d[0] * 0.24 + n[0] * bow * L * 0.5 + n[0] * jitter * 0.35, p0[1] + d[1] * 0.24 + n[1] * bow * L * 0.5 + n[1] * jitter * 0.35];
      c2 = [p0[0] + d[0] * 0.76 + n[0] * bow * L * 0.16, p0[1] + d[1] * 0.76 + n[1] * bow * L * 0.16];
    }
  } else {
    p0 = [1560, 250];
    c1 = [1300 + jitter, 300];
    c2 = [1230, 640];
    p3 = [1020, 840];
  }

  // 采样
  const pts: P[] = Array.from({ length: N + 1 }).map((_, i) => {
    const t = i / N;
    return [at(p0[0], c1[0], c2[0], p3[0], t), at(p0[1], c1[1], c2[1], p3[1], t)];
  });

  // 逐段：锥度 + 三条并股 + 飞白
  const THICK_0 = 9.6;
  const thick = (t: number) => Math.max(0.62, (THICK_0 * Math.pow(1 - t, 1.5) + 0.62) * width);
  const strands = [
    { off: -0.34, w: 0.42, a: 0.5 }, // 上侧细股
    { off: 0, w: 1, a: 1 }, // 主股
    { off: 0.36, w: 0.46, a: 0.42 }, // 下侧细股
  ] as const;

  const segs: { d: string; w: number; a: number; key: string }[] = [];
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    if (t0 >= q) break;
    const t1 = Math.min((i + 1) / N, q);
    const A = pts[i];
    const B = pts[i + 1];
    const dir = norm([B[0] - A[0], B[1] - A[1]]);
    const n: P = [-dir[1], dir[0]];
    const tm = (t0 + t1) / 2;
    // 飞白：中段起按确定性噪声断段
    const hole = t0 > 0.42 ? ((t0 - 0.42) / 0.58) * dry * 0.92 : 0;
    strands.forEach((s, si) => {
      if (hole > 0 && random(`${seed}-d${i}-${si}`) < hole) return;
      const o = s.off * thick(tm);
      const wSeg = Math.max(0.55, thick(tm) * s.w);
      segs.push({
        key: `${i}-${si}`,
        d: `M${(A[0] + n[0] * o).toFixed(1)},${(A[1] + n[1] * o).toFixed(1)}L${(B[0] + n[0] * o).toFixed(1)},${(B[1] + n[1] * o).toFixed(1)}`,
        w: wSeg,
        a: (s.a * (1 - Math.max(0, t0 - 0.5) * 0.5)).toFixed(3) as unknown as number,
      });
    });
  }

  // 速度墨弧：沿法线外移 14px 的淡影，只到 78%
  let ghostPath = '';
  if (ghost) {
    const gq = Math.min(q, 0.78);
    const gpts: string[] = [];
    for (let i = 0; i <= Math.floor(gq * N); i++) {
      const t = i / N;
      const A = pts[i];
      const B = pts[Math.min(i + 1, N)];
      const dir = norm([B[0] - A[0], B[1] - A[1]]);
      const n: P = [-dir[1], dir[0]];
      gpts.push(`${(A[0] + n[0] * 14).toFixed(1)},${(A[1] + n[1] * 14).toFixed(1)}`);
    }
    if (gpts.length > 1) ghostPath = `M${gpts.join('L')}`;
  }

  // 梢部：墨收锋的一点
  const tip: P = pts[Math.max(0, Math.min(N, Math.round(q * N)))];

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: flip ? 'scaleX(-1)' : undefined, transformOrigin: '50% 50%' }}
    >
      {ghostPath ? (
        <path d={ghostPath} fill="none" stroke={color} strokeWidth={6 * width} strokeLinecap="round" strokeLinejoin="round" opacity={0.1 * opacity} />
      ) : null}
      {segs.map((s) => (
        <path key={s.key} d={s.d} fill="none" stroke={color} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" opacity={Number(s.a) * opacity} />
      ))}
      {q > 0.94 ? <circle cx={tip[0]} cy={tip[1]} r={1.7 * width} fill={color} opacity={opacity} /> : null}
    </svg>
  );
};