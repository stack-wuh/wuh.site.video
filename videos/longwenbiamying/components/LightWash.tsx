import type { FC } from 'react';
import { AbsoluteFill } from 'remotion';
import { colors } from '../../../brand/tokens';

/**
 * LightWash —— 四种「光」：扫 / 弧 / 桥 / 晕（motion-spec §2.4.4 LIGHT-SWEEP / LIGHT-ARC / LIGHT-BRIDGE / GLOW）。
 *
 * 本组件是**几何画笔，不自带时间**：几何由 props 给、逐帧由调用方算（镜头里用 EL.lightSweep /
 * EL.lightArc / EL.lightBridge / FN.glow 得到 progress 与 opacity 再传进来）。这样同一枚光
 * 在 12 镜里都能贴各自的锚点，且渲染完全确定性。
 *
 * props（契约版，wiring-a / wiring-b 可直接 import）：
 * - `mode`    'sweep' | 'arc' | 'bridge' | 'bloom'  必填
 * - `color`   'gold' | 'paper'  默认 gold（只允许这两色，金=光、纸白=纸面反光）
 * - `from`    [x, y]  起点（px，1920×1080 基准）；bloom 时为圆心
 * - `to`      [x, y]  终点；sweep/arc/bridge 必填
 * - `width`   number  扫：光带厚度（默认 220）；弧/桥：线宽（默认 3 / 6）；晕：半径（默认 300）
 * - `opacity` number  0–1，逐帧由调用方给（一般当作 envelope）
 * 可选扩展：
 * - `progress` number 0–1；arc / bridge 为路径 draw 进度，sweep 为沿 from→to 的位移系数
 * - `curve`    number 弧的弯曲系数（默认 0.32，向画面上方拱起）
 * - `blur`     number 光带模糊（默认 26，sweep）
 * - `seed`     string 桥上的 8 颗光尘种子（默认 'light-bridge'）
 *
 * 纪律：不铺满全屏的动态 radial（§2.6 禁）、不叠跨镜图层；颜色只取 brand/tokens。
 */
export type LightWashMode = 'sweep' | 'arc' | 'bridge' | 'bloom';

export type LightWashProps = {
  mode: LightWashMode;
  color?: 'gold' | 'paper';
  from?: [number, number];
  to?: [number, number];
  width?: number;
  opacity?: number;
  progress?: number;
  curve?: number;
  blur?: number;
  seed?: string;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const LightWash: FC<LightWashProps> = ({
  mode,
  color = 'gold',
  from = [960, 540],
  to,
  width,
  opacity = 0.2,
  progress = 1,
  curve = 0.32,
  blur = 26,
}) => {
  const tint = color === 'gold' ? colors.gold : colors.paper;
  const q = clamp01(progress);
  const end = to ?? [from[0] + 400, from[1] - 200];

  if (opacity <= 0.002) return null;

  if (mode === 'bloom') {
    const r = width ?? 300;
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
        <div
          style={{
            position: 'absolute',
            left: from[0] - r,
            top: from[1] - r,
            width: r * 2,
            height: r * 2,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${tint} 0%, transparent 70%)`,
            opacity,
            filter: `blur(${blur * 0.6}px)`,
          }}
        />
      </AbsoluteFill>
    );
  }

  if (mode === 'sweep') {
    // 沿 from→to 的光带：长轴 = 方向，沿厚度方向渐隐、两端羽化
    const len = Math.hypot(end[0] - from[0], end[1] - from[1]);
    const ang = (Math.atan2(end[1] - from[1], end[0] - from[0]) * 180) / Math.PI;
    const thick = width ?? 220;
    const shift = (q - 1) * len * 0.16;
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
        <div
          style={{
            position: 'absolute',
            left: from[0] - thick / 4 + shift,
            top: from[1],
            width: len,
            height: thick,
            transform: `translate(0, -50%) rotate(${ang}deg)`,
            transformOrigin: '0 50%',
            background: `linear-gradient(180deg, transparent 0%, ${tint} 48%, ${tint} 52%, transparent 100%)`,
            maskImage: `linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)`,
            WebkitMaskImage: `linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)`,
            opacity,
            filter: `blur(${blur}px)`,
          }}
        />
      </AbsoluteFill>
    );
  }

  // arc / bridge：同一条二次曲线；bridge 是近水平、细、带光尘
  const isBridge = mode === 'bridge';
  const strokeW = width ?? (isBridge ? 6 : 3);
  const cx = (from[0] + end[0]) / 2;
  const cy = (from[1] + end[1]) / 2 - Math.hypot(end[0] - from[0], end[1] - from[1]) * (isBridge ? 0.04 : curve);
  const d = `M ${from[0]} ${from[1]} Q ${cx} ${cy} ${end[0]} ${end[1]}`;
  const dash = 1600;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {!isBridge ? (
          <path d={d} fill="none" stroke={tint} strokeWidth={strokeW * 4} strokeLinecap="round" opacity={opacity * 0.3} filter={`blur(${blur * 0.35}px)`} />
        ) : null}
        <path
          d={d}
          fill="none"
          stroke={tint}
          strokeWidth={strokeW}
          strokeLinecap="round"
          opacity={Math.min(1, opacity * 1.6)}
          strokeDasharray={dash}
          strokeDashoffset={dash * (1 - q)}
        />
      </svg>
      {isBridge
        ? Array.from({ length: 8 }).map((_, i) => {
            const t = (i + 1) / 9;
            const x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * cx + t * t * end[0];
            const y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * cy + t * t * end[1];
            const o = opacity * 0.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, q * 1.2 - i * 0.04)));
            return (
              <div
                key={`spark-${i}`}
                style={{
                  position: 'absolute',
                  left: x - 1.6,
                  top: y - 1.6,
                  width: 3.2,
                  height: 3.2,
                  borderRadius: 2,
                  backgroundColor: tint,
                  opacity: o <= 0 ? 0 : o,
                }}
              />
            );
          })
        : null}
    </AbsoluteFill>
  );
};
