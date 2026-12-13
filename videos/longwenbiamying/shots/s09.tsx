/* 镜 11 · 它教什么？四字一句，两句一联 · 局部帧 [0,195) · 195f（v2 4 分钟版）
 *
 * 分层：G04a 刻本单页（满幅）+ X 四行四字（代码竖排 T3 64px）+ 金色 underlay + 2 条配对下划线 + 4 颗朱点。
 * 0f 硬切（入 cut）；出镜 dipP 12f 由 ShotShell 负责。
 *
 * 偏差登记（Lead 2026-11-29 裁定）：G04a 版框按实测（外框 x105..1816/y90..929、内框 x122..1799/
 * y107..912、竖界行 340/547/754/960/1167/1374/1581），与 art-direction「1560×840/left180/top120」不符；
 * 本镜四列落版心内：列距 86.4（T3 列距=字号×1.35）、块顶 327、列心 1089.6/1003.2/916.8/830.4。
 * 文本「尧眉八彩／舜目重瞳／重华大孝／武穆精忠」右→左（一东真实条目，开篇四句只在 s11 出现一次）；两两配对（右两列为第一对、左两列为第二对）。
 * 朱点仅本镜与 s02：8px×4、每列末字下，面积 <0.4% 画面；金只做光/underlay 8% 不填字。
 *
 * 关键帧：8–64 TILT-V 页面上移 34px（EASE-SLOW）；8/20/32/44 四列依次点亮（每列 8f：活动列 ink 1.0、
 * 其余 0.45，金 underlay 竖向擦亮 8f）；40 第一对下划线（7f，2px）；44 第一对朱点；52 第二对下划线
 * （锚点 556）；56 第二对朱点；60–72 dipP。
 * seed：s07-dot-phase。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { Plate } from '../components/Plate';
import { C, EASE, EL, FN } from '../motion-tokens';

/** 刻本版心（实测）：T3 竖排 64px，列距 86.4 = 字号×1.35 */
const GRID = { charSize: 64, pitch: 86.4, blockTop: 327, centerX: 960 } as const;

const COLUMNS = [
  { text: '尧眉八彩', x: GRID.centerX + 1.5 * GRID.pitch },
  { text: '舜目重瞳', x: GRID.centerX + 0.5 * GRID.pitch },
  { text: '重华大孝', x: GRID.centerX - 0.5 * GRID.pitch },
  { text: '武穆精忠', x: GRID.centerX - 1.5 * GRID.pitch },
] as const;

/** 点亮帧：右→左四列 */
const LIT = [8, 20, 32, 44] as const;
/** 下划线：第一对（右两列）40f、第二对（左两列）52f；y=700、2px */
const UNDERLINES = [
  { x1: 968, x2: 1132.8, start: 40 },
  { x1: 787.2, x2: 952, start: 52 },
] as const;
const UNDERLINE_Y = 700;
/** 朱点：8px，每列末字下（y=684）；第一对 44f、第二对 56f */
const DOTS = [
  { x: GRID.centerX + 1.5 * GRID.pitch, start: 44 },
  { x: GRID.centerX + 0.5 * GRID.pitch, start: 44 },
  { x: GRID.centerX - 0.5 * GRID.pitch, start: 56 },
  { x: GRID.centerX - 1.5 * GRID.pitch, start: 56 },
] as const;

const COL_H = GRID.pitch * 4;

const activeAmount = (frame: number, index: number): number => {
  const start = LIT[index];
  const grow = FN.p(frame, start, start + 8, EASE.INKOUT);
  const next = index < LIT.length - 1 ? LIT[index + 1] : Number.POSITIVE_INFINITY;
  const fade = Number.isFinite(next) ? 1 - FN.p(frame, next, next + 8, EASE.INKOUT) : 1;
  return grow * fade;
};

const S07: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(71, Math.max(0, ((rawFrame - 16) * 71) / 173));
  const tilt = -34 * FN.p(frame, 8, 64, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${tilt}px) scale(1.10)` }}>
        <Plate src="longwenbiamying/frames/G04a-v1.jpg" />

        {COLUMNS.map((col, i) => {
          const amount = activeAmount(frame, i);
          return (
            <div key={col.text}>
              {/* 金 underlay 8%：竖向擦亮（clipPath 自上而下，8f/列） */}
              <div
                style={{
                  position: 'absolute',
                  left: col.x - GRID.charSize / 2,
                  top: GRID.blockTop,
                  width: GRID.charSize,
                  height: COL_H,
                  background: C.gold,
                  opacity: 0.08 * amount,
                  clipPath: `inset(${(1 - amount) * 100}% 0 0 0)`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: col.x - GRID.pitch / 2,
                  top: GRID.blockTop,
                  width: GRID.pitch,
                  height: COL_H,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                {col.text.split('').map((ch) => (
                  <span
                    key={ch}
                    style={{
                      width: GRID.pitch,
                      height: GRID.pitch,
                      fontFamily: fontFamilies.serif,
                      fontWeight: 700,
                      fontSize: GRID.charSize,
                      lineHeight: `${GRID.pitch}px`,
                      textAlign: 'center',
                      color: C.ink,
                      opacity: 0.45 + 0.55 * amount,
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          );
        })}

        {/* 2 条配对下划线：SVG 2px 生长（7f / 条），不缩放 */}
        <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
          {UNDERLINES.map((line) => {
            const len = line.x2 - line.x1;
            const q = FN.p(frame, line.start, line.start + 7, EASE.SETTLE);
            return (
              <line
                key={`ul-${line.start}`}
                x1={line.x1}
                y1={UNDERLINE_Y}
                x2={line.x2}
                y2={UNDERLINE_Y}
                stroke={C.ink}
                strokeWidth={2}
                opacity={0.85}
                strokeDasharray={len}
                strokeDashoffset={len * (1 - q)}
              />
            );
          })}
        </svg>

        {/* 朱点 8px ×4（SNAP 4f） */}
        {DOTS.map((dot) => (
          <div
            key={`dot-${dot.x}`}
            style={{
              position: 'absolute',
              left: dot.x - 4,
              top: 680,
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: C.seal,
              ...EL.sealDot(frame, dot.start),
            }}
          />
        ))}
      </div>

      <CaptionInk cue="s09" />
    </AbsoluteFill>
  );
};

export default S07;
