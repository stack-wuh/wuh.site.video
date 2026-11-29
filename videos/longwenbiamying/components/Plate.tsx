import type { CSSProperties, FC } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

/**
 * Plate —— 底图（G）/ 构图件（F）的统一载体。
 *
 * props：
 * - `src`      string  相对 `public/<slug>/` 的路径（如 `longwenbiamying/frames/G01-v1.jpg`），内部走 staticFile
 * - `scale`    number  缩放（G ≤1.06、F ≤1.10、X ≤1.25，motion-spec §2.3）
 * - `x` / `y`  number  平移 px
 * - `rotate`   number  旋转 deg（镜头型，非元素弹入）
 * - `opacity`  number  0–1
 * - `blend`    'multiply' | 'screen' | 'normal'   F 纸层一律 multiply（art-direction §2.3）
 * - `origin`   string  transform-origin，默认 '50% 50%'
 * - `blur`     number  px（收起遮软用，≤8px 且 ≤30% 画面，§6.5）
 * - `fit`      'cover' | 'contain'  默认 cover（2048×1152 与画幅同比，cover 无裁切）
 */
export type PlateProps = {
  src: string;
  scale?: number;
  x?: number;
  y?: number;
  rotate?: number;
  opacity?: number;
  blend?: 'multiply' | 'screen' | 'normal';
  origin?: string;
  blur?: number;
  fit?: 'cover' | 'contain';
  style?: CSSProperties;
};

export const Plate: FC<PlateProps> = ({ src, scale = 1, x = 0, y = 0, rotate = 0, opacity = 1, blend = 'normal', origin = '50% 50%', blur, fit = 'cover', style }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: fit,
        transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`,
        transformOrigin: origin,
        opacity,
        mixBlendMode: blend === 'normal' ? undefined : blend,
        filter: blur ? `blur(${blur}px)` : undefined,
        ...style,
      }}
    />
  </AbsoluteFill>
);
