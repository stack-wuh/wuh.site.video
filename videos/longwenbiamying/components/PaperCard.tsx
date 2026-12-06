import type { CSSProperties, FC, ReactNode } from 'react';
import { fontFamilies } from '../../../brand/tokens';
import { C } from '../motion-tokens';
import { alpha } from './ink';

/**
 * PaperCard —— 纸片/纸方块底料（四字格、卡片、积木、弹窗底座共用）。
 *
 * 工艺（art-direction §3.5）：纸面 `paper`、下/右侧 6px 纸厚 `paperDeep`、
 * 投影 20px `shadowInk`（= ink 12%）、四边无描边；反白时墨底纸字。
 * 字一律 Noto Serif SC 700，刀刻模式补 0.5px 上左纸高光。
 *
 * props：
 * - `chars`     字面（可选；也可只当纯纸片用）
 * - `layout`    'row' | 'column' | 'grid'   字排布（grid = 2×2，四字方块用）
 * - `charSize`  字号 px
 * - `tone`      'paper' 纸底墨字 / 'reverse' 墨底纸字
 * - `knife`     刀刻描边（默认 true）
 * - `rotate` / `opacity` / `seed`（seed 留作外部抖动）
 */
export type PaperCardProps = {
  chars?: string;
  width?: number;
  height?: number;
  charSize?: number;
  layout?: 'row' | 'column' | 'grid';
  tone?: 'paper' | 'reverse';
  knife?: boolean;
  rotate?: number;
  opacity?: number;
  seed?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export const PaperCard: FC<PaperCardProps> = ({
  chars,
  width = 280,
  height = 280,
  charSize = 190,
  layout = 'row',
  tone = 'paper',
  knife = true,
  rotate = 0,
  opacity = 1,
  style,
  children,
}) => {
  const reverse = tone === 'reverse';
  const side = reverse ? alpha(C.paper, 0.22) : C.paperDeep;
  const charColor = reverse ? C.paper : C.ink;
  const isGrid = layout === 'grid';
  const isRow = layout === 'row';
  return (
    <div
      style={{
        position: 'absolute',
        left: -width / 2,
        top: -height / 2,
        width,
        height,
        background: reverse ? C.ink : C.paper,
        boxShadow: `6px 6px 0 0 ${side}, 0 20px 28px ${alpha(C.ink, 0.12)}`,
        transform: `rotate(${rotate}deg)`,
        opacity,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* 纸纹 + 纸厚内影（2026-12-06 导演验收：纯白平板太像 UI，补回纤维/帘纹/边缘压暗） */}
      {!reverse ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: 0.6,
            backgroundImage: [
              `repeating-linear-gradient(108deg, ${alpha(C.ink, 0.035)} 0px, ${alpha(C.ink, 0.035)} 1px, transparent 1px, transparent 7px)`,
              `repeating-linear-gradient(18deg, ${alpha(C.ink, 0.028)} 0px, ${alpha(C.ink, 0.028)} 1px, transparent 1px, transparent 11px)`,
              `radial-gradient(120% 120% at 12% 8%, ${alpha(C.paper, 0.35)} 0%, transparent 55%)`,
            ].join(','),
            boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.04)}, inset 0 0 28px ${alpha(C.ink, 0.05)}`,
          }}
        />
      ) : null}
      {chars ? (
        <div
          style={{
            display: isGrid ? 'grid' : 'flex',
            gridTemplateColumns: isGrid ? '1fr 1fr' : undefined,
            gridAutoFlow: isGrid ? 'row' : undefined,
            flexDirection: isGrid ? undefined : isRow ? 'row' : 'column',
            alignItems: isGrid ? undefined : 'center',
            justifyContent: isGrid ? undefined : 'center',
            gap: isRow ? charSize * 0.02 : 0,
            placeItems: isGrid ? 'center' : undefined,
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: charSize,
            lineHeight: 1,
            color: charColor,
            letterSpacing: layout === 'row' ? charSize * 0.04 : 0,
            textShadow: knife ? `0.5px 0.5px 0 ${alpha(reverse ? C.ink : C.paper, 0.35)}` : undefined,
          }}
        >
          {chars.split('').map((ch, i) => (
            <span key={`${ch}-${i}`}>{ch}</span>
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
};
