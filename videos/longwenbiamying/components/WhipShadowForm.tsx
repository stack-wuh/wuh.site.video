import type { FC } from 'react';
import { AbsoluteFill } from 'remotion';
import { WhipPath } from './WhipPath';
import { C } from '../motion-tokens';

/**
 * WhipShadowForm —— 「鞭影」= 鞭子自己的淡影。
 *
 * 为什么不是一条地上的灰带：灰带没有形状，会被读成污渍、裂缝、纸边。
 * 这里直接画**鞭的形**（复用全片同一条毛笔鞭形 WhipPath：起手粗、S 弯、梢部收锋、飞白），
 * 只是把它压淡、压虚、稍微摊平——于是观众看到的既是一道"影"，也还是那条鞭。
 *
 * 使用纪律（导演两次口径）：
 * - 影必须**贴地**：两端 y 落在蹄线附近，绝不高于马腹；画在马之前，被马腿遮挡；
 * - 只 multiply、永不发光、不用纯色块；
 * - 影要像被日光照淡：整体不透明度 0.2–0.3，虚焦 3–6px，末段飞白更干。
 *
 * 参数沿用 WhipPath：`from/to/curve/width/dry/progress`，外加 `opacity` 与 `blur`。
 */
type P = [number, number];

type Props = {
  from: P;
  to: P;
  curve?: number;
  width?: number;
  opacity?: number;
  blur?: number;
  dry?: number;
  progress?: number;
  seed?: string;
};

export const WhipShadowForm: FC<Props> = ({ from, to, curve = 0.1, width = 2.4, opacity = 0.27, blur = 3, dry = 0.45, progress = 1, seed = 'whip-shadow' }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'multiply' }}>
    {/* 1) 外晕：日光泡开的边（同一形，更虚更淡） */}
    <div style={{ position: 'absolute', inset: 0, filter: 'blur(14px)', opacity: opacity * 0.55 }}>
      <WhipPath seed={`${seed}-halo`} from={from} to={to} curve={curve} color={C.ink} width={width * 1.35} opacity={0.55} dry={dry} ghost={false} progress={progress} />
    </div>
    {/* 2) 主体：影的形与锋 */}
    <div style={{ position: 'absolute', inset: 0, filter: `blur(${blur}px)` }}>
      <WhipPath seed={seed} from={from} to={to} curve={curve} color={C.ink} width={width} opacity={opacity} dry={dry} ghost={false} progress={progress} />
    </div>
  </AbsoluteFill>
);
