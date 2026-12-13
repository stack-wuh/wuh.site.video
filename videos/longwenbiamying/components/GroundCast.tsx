import type { FC } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

/**
 * 马投在地上的影子（同一张透明马图压扁 + 斜切 + 虚焦 + 正片叠底）。
 *
 * 为什么需要它：纸面世界没有地面和光向的参照，单画一道"鞭影"会被看成一根线/地平线。
 * 先让马自己在地上留下一条朝右下的长影，观众才认得出"阳光从左上来、这里是地"，
 * 那道鞭影才成立为「投影」。凡是画"鞭影"的镜头都必须配一份 GroundCast。
 *
 * 参数含义：
 * - `origin` 压扁的支点（默认图幅底边中点），保持影子根部贴住马蹄线；
 * - `flatten` 竖向压扁比（0.14–0.22，太阳越低越扁越长）；
 * - `skew` 斜切角（−40 ~ −55deg，正值向左倒）；
 * - `shiftX / shiftY` 影子相对主体的位移（往右下推 = 光从左上来）。
 */
type Props = {
  src: string;
  dx?: number;
  dy?: number;
  scale?: number;
  flatten?: number;
  skew?: number;
  shiftX?: number;
  shiftY?: number;
  origin?: string;
  blur?: number;
  opacity?: number;
};

export const GroundCast: FC<Props> = ({
  src,
  dx = 0,
  dy = 0,
  scale = 1,
  flatten = 0.2,
  skew = -48,
  shiftX = 180,
  shiftY = -20,
  origin = '50% 100%',
  blur = 9,
  opacity = 0.15,
}) => (
  <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'multiply', opacity }}>
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: `translate(${dx + shiftX}px, ${dy + shiftY}px) scale(${scale}) scaleY(${flatten}) skewX(${skew}deg)`,
        transformOrigin: origin,
        filter: `blur(${blur}px)`,
      }}
    />
  </AbsoluteFill>
);
