import type { FC } from 'react';
import { useId } from 'react';
import { AbsoluteFill, random } from 'remotion';
import { C } from '../motion-tokens';

/**
 * WhipShadow —— 躺在地上的「鞭影」（填充式，不是描边）。
 *
 * 为什么不用 stroke：1080p 下一条 stroke 不是太细（读成电线）就是太匀（读成地平线）。
 * 这里沿曲线生成**一片有宽度的影子**：根粗（~1.1×thickness）、梢尖（收到 1.6px），
 * 外缘再套一层更宽更淡的晕；末段按确定性噪声切断，得到"枯笔/被日光晃散"的尾。
 * 填充的连续形体才有"影"的读法，也才敢让它占小半个画幅。
 *
 * 物理纪律：只用在地面（y 接近蹄线）、只用 multiply、永不发光。
 *
 * 参数：
 * - `bend`   S 弯曲度（相对弦长，0.03–0.08；躺在地上的鞭自身有弯）
 * - `thickness` 根部影宽 px（40–90）
 * - `opacity` 墨影浓度（0.22–0.4）
 * - `blur`   虚焦（4–8：影的边缘永远是软的）
 * - `progress` 沿路径揭示（0–1）
 * - `dry`    末日枯笔强度（0–0.7）
 */
type P = [number, number];

type Props = {
  from: P;
  to: P;
  bend?: number;
  thickness?: number;
  opacity?: number;
  blur?: number;
  progress?: number;
  dry?: number;
  seed?: string;
};

const N = 72;

const at = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

export const WhipShadow: FC<Props> = ({
  from,
  to,
  bend = 0.05,
  thickness = 52,
  opacity = 0.3,
  blur = 5,
  progress = 1,
  dry = 0.55,
  seed = 'whip-shadow',
}) => {
  const uid = useId().replace(/[:]/g, '');
  const softId = `ws-soft-${uid}`;
  const wideId = `ws-wide-${uid}`;

  const [x0, y0] = from;
  const [x3, y3] = to;
  const dx = x3 - x0;
  const dy = y3 - y0;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const b = L * bend;
  const c1: P = [x0 + dx * 0.3 + nx * b, y0 + dy * 0.3 + ny * b];
  const c2: P = [x0 + dx * 0.72 - nx * b * 1.15, y0 + dy * 0.72 - ny * b * 1.15];

  const pts: P[] = Array.from({ length: N + 1 }).map((_, i) => {
    const t = i / N;
    return [at(x0, c1[0], c2[0], x3, t), at(y0, c1[1], c2[1], y3, t)];
  });
  const normals: P[] = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const c = pts[Math.min(N, i + 1)];
    const d: P = [c[0] - a[0], c[1] - a[1]];
    const l = Math.hypot(d[0], d[1]) || 1;
    return [-d[1] / l, d[0] / l];
  });

  // 宽度剖面：根粗，梢尖（幂 1.6 让中段仍厚，只有最后 15% 迅速收锋）
  const halfW = (t: number) => Math.max(0.8, (thickness * Math.pow(1 - t, 1.6)) / 2 + 0.9);

  // 末日枯笔：t > 0.68 起按噪声切断，越靠梢越容易断
  const runs: [number, number][] = [];
  let start = 0;
  for (let i = 1; i < N; i += 1) {
    const t = i / N;
    const p = t > 0.68 ? ((t - 0.68) / 0.32) * dry : 0;
    if (p > 0 && random(`${seed}-${i}`) < p) {
      runs.push([start, i]);
      start = i + 1;
    }
  }
  runs.push([start, N]);

  const end = Math.max(1, Math.round(Math.min(1, Math.max(0, progress)) * N));
  const poly = (scaleW: number): string => {
    const parts: string[] = [];
    runs.forEach(([i0, i1]) => {
      const a = Math.min(i0, end);
      const z = Math.min(i1, end);
      if (z - a < 1) return;
      const left: string[] = [];
      const right: string[] = [];
      for (let i = a; i <= z; i += 1) {
        const t = i / N;
        const w = halfW(t) * scaleW;
        left.push(`${(pts[i][0] + normals[i][0] * w).toFixed(1)},${(pts[i][1] + normals[i][1] * w).toFixed(1)}`);
        right.push(`${(pts[i][0] - normals[i][0] * w).toFixed(1)},${(pts[i][1] - normals[i][1] * w).toFixed(1)}`);
      }
      parts.push(`M${left.join('L')}L${right.reverse().join('L')}Z`);
    });
    return parts.join(' ');
  };

  const dCore = poly(1);
  const dWide = poly(2.1);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'multiply' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id={softId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
          <filter id={wideId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation={blur * 2.4} />
          </filter>
        </defs>
        {/* 外晕：影子被日光泡开的边 */}
        <path d={dWide} fill={C.ink} opacity={opacity * 0.26} filter={`url(#${wideId})`} />
        {/* 主体：影子的实 */}
        <path d={dCore} fill={C.ink} opacity={opacity} filter={`url(#${softId})`} />
      </svg>
    </AbsoluteFill>
  );
};
