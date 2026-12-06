/* 镜 19 · 两千个典故，四字一格 · 局部帧 [0,180) · 180f
 *
 * 分层：C.bg 暖黑 + G02 暗场纸纹（0.42，非纯黑）→ 两侧 4px 网格点阵（金/纸色 4%）
 *       → 竖排 144px 纸色大字（右列「两千个典故」+ 顿点、左列「四字一格」）→ 极淡金色 bloom 当光。
 * 入场 dipD 12f / 出镜 fade 14f 由 ShotShell 负责；本文件不自叠转场遮罩。
 * **无字幕**：本镜不写 CaptionInk（黑场大字即信息，v2 规范 §4 s19）。
 *
 * 关键帧：26 起逐字亮起（每字 4.5f 错峰、8f 淡入；右列读完再读左列），末字 70 落定；
 * 70–120 停一拍（大字呼吸）；120–150 整块淡出（EASE-IN）；150–180 纯黑留白 30f。
 * seed：s19-grid-<i>（点阵浓淡差异）；字无随机。
 */
import type { CSSProperties, FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 竖排版式：144px 字、12px 字距；两列右→左（右列 5 字、左列 4 字） */
const TYPE = { size: 144, gap: 12, rightX: 1045, leftX: 875, top: 156 } as const;
const RIGHT = ['两', '千', '个', '典', '故'] as const;
const LEFT = ['四', '字', '一', '格'] as const;

/** 逐字亮起：右列读完接左列，下标 0..8 */
const REVEAL = { start: 26, stagger: 4.5, dur: 8 } as const;
const HOLD_END = 120;
const FADE_END = 150;

/** 两侧 4px 网格点阵（金/纸色 4%）：4 列 × 14 行，左右各一组 */
const GRID_DOTS = Array.from({ length: 14 * 4 }, (_, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    x: 118 + col * 48,
    y: 168 + row * 56,
    gold: (i + row) % 5 === 0,
  };
});

const S19: FC = () => {
  const f = useCurrentFrame();

  const fadeOut = FN.p(f, HOLD_END, FADE_END, EASE.IN);
  const gridIn = FN.p(f, 0, 30, EASE.INKOUT);

  /** 单字样式：逐字亮起 + 整块淡出 */
  const charStyle = (idx: number): CSSProperties => {
    const appear = FN.p(f, REVEAL.start + idx * REVEAL.stagger, REVEAL.start + idx * REVEAL.stagger + REVEAL.dur, EASE.INKOUT);
    return {
      width: TYPE.size,
      height: TYPE.size,
      fontFamily: fontFamilies.serif,
      fontWeight: 700,
      fontSize: TYPE.size,
      lineHeight: 1,
      textAlign: 'center',
      color: C.paper,
      opacity: appear * (1 - fadeOut),
    };
  };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G02-v1.jpg" opacity={0.36} scale={1.06} />

      {/* 静止纸纹：黑场不是 #000 */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      {/* 两侧 4px 网格点阵（金/纸色，极淡 4%） */}
      {GRID_DOTS.map((dot, i) => {
        const tone = dot.gold ? C.gold : C.paper;
        const jitter = 0.03 + random(`s19-grid-${i}`) * 0.03;
        return (
          <div key={`gl-${i}`} style={{ position: 'absolute', left: dot.x, top: dot.y, width: 4, height: 4, borderRadius: 1, background: tone, opacity: jitter * gridIn }} />
        );
      })}
      {GRID_DOTS.map((dot, i) => {
        const tone = dot.gold ? C.gold : C.paper;
        const jitter = 0.03 + random(`s19-grid-r${i}`) * 0.03;
        return (
          <div key={`gr-${i}`} style={{ position: 'absolute', left: 1920 - 118 - dot.x, top: dot.y, width: 4, height: 4, borderRadius: 1, background: tone, opacity: jitter * gridIn }} />
        );
      })}

      {/* 极淡金色 bloom：只当光，不填字 */}
      <LightWash mode="bloom" color="gold" from={[960, 540]} width={360} opacity={0.09 * (1 - fadeOut)} blur={40} />

      {/* 竖排大字：右列「两千个典故」 */}
      <div
        style={{
          position: 'absolute',
          left: TYPE.rightX,
          top: TYPE.top,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: TYPE.gap,
          transform: 'translateX(-50%)',
        }}
      >
        {RIGHT.map((ch, i) => (
          <span key={ch} style={charStyle(i)}>
            {ch}
          </span>
        ))}
      </div>

      {/* 竖排大字：左列「四字一格」 */}
      <div
        style={{
          position: 'absolute',
          left: TYPE.leftX,
          top: TYPE.top,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: TYPE.gap,
          transform: 'translateX(-50%)',
        }}
      >
        {LEFT.map((ch, i) => (
          <span key={ch} style={charStyle(5 + i)}>
            {ch}
          </span>
        ))}
      </div>

      {/* 顿点：竖排读句的逗号，落在右列末字下方（非字幕、非朱色） */}
      <div
        style={{
          position: 'absolute',
          left: TYPE.rightX + 50,
          top: TYPE.top + 5 * (TYPE.size + TYPE.gap) + 10,
          width: 3,
          height: 16,
          borderRadius: 2,
          background: C.paper,
          transform: 'rotate(18deg)',
          opacity: 0.5 * FN.p(f, REVEAL.start + 4 * REVEAL.stagger, REVEAL.start + 4 * REVEAL.stagger + REVEAL.dur, EASE.INKOUT) * (1 - fadeOut),
        }}
      />
    </AbsoluteFill>
  );
};

export default S19;