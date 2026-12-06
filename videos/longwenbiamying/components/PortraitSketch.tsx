import type { CSSProperties, FC } from 'react';
import { C } from '../motion-tokens';

/**
 * PortraitSketch —— 简笔线稿人物像（s10 「重华大孝」背后的舜 / 「武穆精忠」背后的岳飞）。
 *
 * 线稿只描不填：1.6px 墨线、圆头圆角，靠轮廓暗示冠/盔、须、袍，不做五官写实。
 * 无时间逻辑，淡入由调用方用 `COMP.portraitFade` 驱动。
 *
 * props：
 * - `variant`  'shun' 舜（冕冠 + 长须 + 袍）| 'yue' 岳飞（盔 + 甲 + 短须）
 * - `size`     高度 px（默认 360）
 * - `opacity`
 */
export type PortraitSketchProps = {
  variant: 'shun' | 'yue';
  size?: number;
  opacity?: number;
  style?: CSSProperties;
};

const STROKE = 1.6;

export const PortraitSketch: FC<PortraitSketchProps> = ({ variant, size = 360, opacity = 1, style }) => {
  const shun = variant === 'shun';
  return (
    <svg
      width={size * 0.76}
      height={size}
      viewBox="0 0 260 340"
      fill="none"
      stroke={C.ink}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ opacity, ...style }}
      aria-hidden
    >
      {shun ? (
        <>
          {/* 冕冠：冕板 + 前后旒 */}
          <path d="M64 74 L196 74 M60 92 L200 92" />
          <path d="M76 74 L76 92 M96 74 L96 92 M116 74 L116 92 M136 74 L136 92 M156 74 L156 92 M176 74 L176 92" />
          <path d="M76 92 L76 112 M156 92 L156 112 M176 92 L176 112 M96 92 L96 112" strokeWidth={1} />
          <circle cx="76" cy="115" r="2.5" fill={C.ink} stroke="none" />
          <circle cx="96" cy="115" r="2.5" fill={C.ink} stroke="none" />
          <circle cx="156" cy="115" r="2.5" fill={C.ink} stroke="none" />
          <circle cx="176" cy="115" r="2.5" fill={C.ink} stroke="none" />
          {/* 头 / 耳 */}
          <path d="M96 118 C96 100 108 94 130 94 C152 94 164 100 164 118 L164 168 C164 188 148 198 130 198 C112 198 96 188 96 168 Z" />
          <path d="M94 140 C88 138 86 146 90 152 C92 156 95 156 96 154" />
          <path d="M166 140 C172 138 174 146 170 152 C168 156 165 156 164 154" />
          {/* 眉 / 眼 / 鼻 / 口 */}
          <path d="M110 136 C116 132 124 132 128 136 M132 136 C138 132 146 132 152 136" />
          <path d="M112 148 C116 150 122 150 126 148 M134 148 C138 150 144 150 148 148" />
          <path d="M130 152 L130 172 L124 176" />
          <path d="M118 186 C124 190 136 190 142 186" />
          {/* 须 */}
          <path d="M116 200 C114 218 112 232 108 246 M130 202 C130 220 130 236 130 250 M144 200 C146 218 148 232 152 246" strokeWidth={1.2} />
          {/* 袍 / 交领 */}
          <path d="M96 206 C86 232 82 268 86 320 M164 206 C174 232 178 268 174 320" />
          <path d="M130 204 L106 226 M130 204 L154 226" />
          <path d="M130 226 L130 320" strokeWidth={1} />
          <path d="M86 320 L174 320" />
        </>
      ) : (
        <>
          {/* 盔：盔顶 + 盔沿 + 缨 */}
          <path d="M92 112 C92 84 110 68 130 68 C150 68 168 84 168 112" />
          <path d="M84 112 L176 112" />
          <path d="M130 68 L130 48 M120 58 C126 50 134 50 140 58" strokeWidth={1.2} />
          <path d="M84 112 L80 142 M176 112 L180 142" strokeWidth={1.2} />
          {/* 头 / 耳 */}
          <path d="M98 118 L98 172 C98 190 112 200 130 200 C148 200 162 190 162 172 L162 118" />
          <path d="M96 142 C90 140 88 148 92 154 M164 142 C170 140 172 148 168 154" />
          {/* 眉 / 眼 / 鼻 / 口 */}
          <path d="M110 140 L124 136 M150 140 L136 136" />
          <path d="M112 152 L124 152 M148 152 L136 152" />
          <path d="M130 156 L130 174 L125 178" />
          <path d="M120 188 L140 188" />
          {/* 短须 */}
          <path d="M122 202 L118 220 M130 204 L130 224 M138 202 L142 220" strokeWidth={1.2} />
          {/* 甲：护肩 + 胸甲线 */}
          <path d="M96 208 C78 214 70 232 74 252 C82 244 92 240 98 240" />
          <path d="M164 208 C182 214 190 232 186 252 C178 244 168 240 162 240" />
          <path d="M100 210 L100 316 M160 210 L160 316" />
          <path d="M100 244 L160 244 M100 268 L160 268 M100 292 L160 292" strokeWidth={1} />
          <path d="M100 316 L160 316" />
          <path d="M118 226 L142 226 L142 240 L118 240 Z" strokeWidth={1.2} />
        </>
      )}
    </svg>
  );
};
