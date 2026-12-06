import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { colors } from '../../../brand/tokens';

/**
 * DustField —— 确定性浮尘层（motion-spec §2.4.4 DUST-1..4）。
 *
 * props（契约版，wiring-a / wiring-b 可直接 import）：
 * - `seed`      string  必填，同镜固定；每个粒子种子 = `${seed}-dust-${i}`（§6.1）
 * - `count`     number  粒子数，默认 20（全片单镜 ≤36，§6.5）
 * - `goldRatio` number  金尘比例 0–1，默认 0.25（s02 0.25 / s06 0.15 / s18 0.2 / s22 0.45 见 EL.dustN）
 * - `wind`      number  横向摆动幅度倍数，默认 1（sway = sin(...)·24px·wind；0 = 无风）
 * 可选扩展（都有默认值，不传不影响契约）：
 * - `blend`     'screen' | 'multiply' | 'normal'  默认 screen（暗底用 screen、纸面用 multiply）
 * - `opacity`   number  整层浓度，默认 1
 *
 * 纪律：只用 `random(seed)`，不用 Math.random / Date；下落速度 3–7.5px/s 按帧推进，
 * 粒子环回周期 1140px，粒子 2–5px、透明度 0.18–0.58 呼吸（慢镜不静止）。
 */
export type DustFieldProps = {
  seed: string;
  count?: number;
  goldRatio?: number;
  wind?: number;
  blend?: 'screen' | 'multiply' | 'normal';
  opacity?: number;
};

const TAU = Math.PI * 2;

export const DustField: FC<DustFieldProps> = ({ seed, count = 20, goldRatio = 0.25, wind = 1, blend = 'screen', opacity = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: blend, opacity }}>
      {Array.from({ length: count }).map((_, i) => {
        const id = `${seed}-dust-${i}`;
        const size = 2 + random(`${id}-size`) * 3;
        const speed = 3 + random(`${id}-speed`) * 4.5;
        const x0 = random(`${id}-x`) * 1920;
        const y0 = random(`${id}-y`) * 1080;
        const phase = random(`${id}-ph`) * TAU;
        const gold = random(`${id}-gold`) < goldRatio;
        const y = ((y0 + (frame * speed) / 30) % 1140) - 20;
        const x = x0 + Math.sin((frame / 40) * TAU + phase) * 24 * wind;
        const breathe = 0.5 + 0.5 * Math.sin((frame / 55) * TAU + phase);
        const alpha = (0.18 + 0.4 * breathe) * (gold ? 1 : 0.9);
        return (
          <div
            key={id}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: gold ? colors.gold : colors.paperMuted,
              opacity: alpha,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
