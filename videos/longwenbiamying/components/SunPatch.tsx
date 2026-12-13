import type { FC } from 'react';
import { AbsoluteFill } from 'remotion';

/**
 * SunPatch —— 纸地上的一块日光。
 *
 * 为什么需要它：在纸上直接画"影子"，观众只会看到一条灰带（线、地平线、污渍）；
 * 先给一块比纸更亮的、边缘虚化的斜光，暗才被读成"影"。三处鞭影镜头都要配它，
 * 而且日光方向永远从左上斜射（与全片单光源一致），影子因此永远朝右下拖长。
 *
 * 做法：不透明度渐变的椭圆 + 旋转 + 轻微虚焦 + screen 混合（只提亮、不改色相），
 * 不会污染纸的暖白（paper #F5F0E8）。
 */
type Props = {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotate?: number;
  opacity?: number;
  blur?: number;
};

export const SunPatch: FC<Props> = ({ cx, cy, w, h, rotate = -9, opacity = 0.9, blur = 26 }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity }}>
    <div
      style={{
        position: 'absolute',
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        transform: `rotate(${rotate}deg)`,
        background:
          'radial-gradient(ellipse at 48% 46%, rgba(255,253,246,0.92) 0%, rgba(255,253,246,0.62) 38%, rgba(255,252,242,0.22) 62%, rgba(255,252,242,0) 78%)',
        filter: `blur(${blur}px)`,
      }}
    />
  </AbsoluteFill>
);
