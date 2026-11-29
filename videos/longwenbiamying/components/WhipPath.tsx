import type { FC } from 'react';
import { random } from 'remotion';
import { colors } from '../../../brand/tokens';

/**
 * WhipPath —— 鞭影（motion-spec §2.4.3 WHIP / §5 s05·s22）。
 *
 * 一条从右上扬起的鞭子：起手粗、梢部收成一线；`progress` 沿曲线 draw（0 = 起手帧，1 = 抽完）。
 *
 * props（契约版，wiring-a / wiring-b 可直接 import）：
 * - `seed`     string  同上镜固定，微扰起手角度（默认 'whip'）
 * - `progress` number  0–1，逐帧由调用方给（s06 光弧 crossfade 15f、s22 46–62 抽 15f）
 * 可选扩展：
 * - `color`    string  默认 ink（鞭影是墨，不是黑）
 * - `opacity`  number  默认 0.85
 * - `width`    number  粗细倍数，默认 1
 * - `flip`     boolean 水平镜像（反向鞭）
 *
 * 纪律：不画实物图、不用 filter 动画；taper 靠分段描边（每段 <line>）实现，确定性。
 */
export type WhipPathProps = {
  seed?: string;
  progress?: number;
  color?: string;
  opacity?: number;
  width?: number;
  flip?: boolean;
};

/** 三次贝塞尔采样 */
const at = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

const N = 36;

export const WhipPath: FC<WhipPathProps> = ({ seed = 'whip', progress = 1, color = colors.ink, opacity = 0.85, width = 1, flip = false }) => {
  const q = Math.min(1, Math.max(0, progress));
  if (opacity <= 0.004 || q <= 0) return null;
  // 起手在右上，控制点让鞭身先扬后落，梢部甩向左下
  const jitter = (random(`${seed}-angle`) - 0.5) * 60;
  const x0 = 1560;
  const y0 = 250;
  const c1x = 1300 + jitter;
  const c1y = 300;
  const c2x = 1230;
  const c2y = 640;
  const tipX = 1020;
  const tipY = 840;
  const segs = Array.from({ length: N }).map((_, i) => {
    const t0 = i / N;
    if (t0 >= q) return null;
    const t1 = Math.min((i + 1) / N, q);
    const ax = at(x0, c1x, c2x, tipX, t0);
    const ay = at(y0, c1y, c2y, tipY, t0);
    const bx = at(x0, c1x, c2x, tipX, t1);
    const by = at(y0, c1y, c2y, tipY, t1);
    const thickness = Math.max(0.8, Math.pow(1 - t0, 1.15) * 10) * width;
    return { i, ax, ay, bx, by, thickness };
  });
  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: flip ? 'scaleX(-1)' : undefined, transformOrigin: '50% 50%' }}
    >
      {segs.map((s) =>
        s ? (
          <line
            key={s.i}
            x1={s.ax}
            y1={s.ay}
            x2={s.bx}
            y2={s.by}
            stroke={color}
            strokeWidth={s.thickness}
            strokeLinecap="round"
            opacity={opacity}
          />
        ) : null,
      )}
      {/* 鞭梢一点：抽完才出现，像墨收锋 */}
      {q > 0.96 ? <circle cx={tipX} cy={tipY} r={2.2 * width} fill={color} opacity={opacity} /> : null}
    </svg>
  );
};
