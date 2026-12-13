import type { FC } from 'react';
import { AbsoluteFill } from 'remotion';
import { ShadowWhip } from './ShadowWhip';
import { WhipPath } from './WhipPath';
import { C } from '../motion-tokens';

/**
 * ShadowStroke —— 画在地上的「鞭影」。
 *
 * 为什么不是一条线：直的、均匀的细线在白纸上会被读成电线/裂缝/地平线。
 * 这里把影画成**一笔拖出去的墨**（复用全片 WhipPath 的毛笔三股 + 飞白），
 * 底下再垫一层宽而软的淡色晕（ShadowWhip），于是它同时具备：
 *   ① 影的软边与大形（晕） ② 笔的骨力与收锋（墨） ③ 末端的枯笔飞白（影的虚实）。
 * 只在"阳光投在地上"的语境里用，配 SunPatch 一起出现。
 *
 * 参数：
 * - `from/to` 影的两端（根部一般落在画外，只露一截）；
 * - `curve` 弧（正值向上鼓；躺在地上的影给 −0.02 ~ 0.06 的极小值）；
 * - `width` 墨笔宽度（1 = 起手 ~9.6px）；
 * - `wash` 底下那层晕的厚度倍数（30–60）；
 * - `opacity` 整体（影要淡：0.24–0.4）；
 * - `dry` 飞白（0.35–0.6：越干越像被日光照虚的末梢）。
 */
type Props = {
  from: [number, number];
  to: [number, number];
  curve?: number;
  width?: number;
  wash?: number;
  opacity?: number;
  blur?: number;
  dry?: number;
  progress?: number;
};

export const ShadowStroke: FC<Props> = ({
  from,
  to,
  curve = 0.04,
  width = 1.5,
  wash = 44,
  opacity = 0.3,
  blur = 2.6,
  dry = 0.5,
  progress = 1,
}) => (
  <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'multiply' }}>
    {/* 1) 底晕：宽、软、淡——影的大形 */}
    <ShadowWhip from={from} to={to} bow={0} sBend={0} thickness={wash} taper={0.12} opacity={opacity * 0.42} blur={14} progress={progress} layers={2} />
    {/* 2) 墨笔：骨力与收锋，轻微虚焦让它退到纸里去 */}
    <div style={{ position: 'absolute', inset: 0, filter: `blur(${blur}px)` }}>
      <WhipPath from={from} to={to} curve={curve} color={C.ink} opacity={opacity} width={width} dry={dry} ghost={false} progress={progress} />
    </div>
  </AbsoluteFill>
);
