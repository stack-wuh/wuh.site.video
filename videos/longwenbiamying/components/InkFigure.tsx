import type { CSSProperties, FC } from 'react';
import { C } from '../motion-tokens';

/**
 * InkFigure —— 代码画的墨色人物剪影（s16 拥挤剪影用，s14 可复用）。
 *
 * 不引任何图片：轮廓由填充 path 组成，墨色只取 `C.ink`，
 * 尺寸/透明度/翻转由调用方逐帧给，组件本身无时间。
 *
 * props：
 * - `variant`  'stand' 站立 | 'sit' 端坐 | 'walk' 行走（默认 stand）
 * - `size`     高度 px（默认 64）
 * - `opacity`
 * - `flip`     水平镜像
 */
export type InkFigureProps = {
  variant?: 'stand' | 'sit' | 'walk';
  size?: number;
  opacity?: number;
  flip?: boolean;
  style?: CSSProperties;
};

export const InkFigure: FC<InkFigureProps> = ({ variant = 'stand', size = 64, opacity = 1, flip = false, style }) => {
  const w = size * 0.75;
  const body =
    variant === 'sit' ? (
      <>
        <circle cx="60" cy="38" r="15" />
        <path d="M38 62 Q60 52 82 62 L88 112 Q60 122 32 112 Z" />
        <path d="M44 112 L42 136 L54 136 L58 118 Z" />
        <path d="M76 112 L78 136 L66 136 L62 118 Z" />
      </>
    ) : variant === 'walk' ? (
      <>
        <circle cx="62" cy="28" r="14" />
        <path d="M50 44 Q66 40 74 52 L70 82 L58 84 L54 62 Z" />
        <path d="M58 84 L44 124 L54 128 L68 92 Z" />
        <path d="M66 86 L84 120 L74 128 L58 96 Z" />
        <path d="M54 58 L36 76 L40 84 L60 70 Z" />
        <path d="M70 52 L88 62 L86 70 L66 62 Z" />
      </>
    ) : (
      <>
        <circle cx="60" cy="26" r="14" />
        <path d="M46 42 Q60 38 74 42 L80 96 L40 96 Z" />
        <path d="M44 96 L40 140 L54 140 L58 100 Z" />
        <path d="M76 96 L80 140 L66 140 L62 100 Z" />
        <path d="M46 50 L30 84 L38 88 L54 58 Z" />
        <path d="M74 50 L90 84 L82 88 L66 58 Z" />
      </>
    );
  return (
    <svg
      width={w}
      height={size}
      viewBox="0 0 120 150"
      style={{ opacity, transform: flip ? 'scaleX(-1)' : undefined, ...style }}
      aria-hidden
    >
      <g fill={C.ink}>{body}</g>
    </svg>
  );
};
