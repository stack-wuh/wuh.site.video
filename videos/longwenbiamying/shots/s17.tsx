/* 镜 17 · 另两本退场，只留《龙文鞭影》 · 局部帧 [0,165) · 165f
 *
 * 分层：G03 纸面（满幅底图）→ 三本书并排（PaperCard 竖封 + 空白题签 + 封面内框 + 书根细线）
 *       → 左右两本向画框外滑出（40–90）→ 单书居中慢推（90–165）+ 空白题签上一道扫光。
 * 0f 硬切（入 cut）；出镜 cut 由 ShotShell 负责，本文件不画任何转场遮罩。
 *
 * 版式：正俯，三本中心同 y=540；左 210×560 / 中 260×640 / 右 230×600，书间 52px；
 * 题签一律空白（s16 起题签待字，本镜为「留白如待填」）。
 *
 * 关键帧：0–30 中本落定（scale 1.008→1，EASE-INKOUT）；0–40 三本并排；
 * 40–90 左右两本向两侧滑出（±830px、±7°，EASE-IN，滑出画框即止）；
 * 90–165 单书居中慢推 scale 1→1.04（EASE-SLOW，origin 50% 50%）；
 * 96–150 一道金色扫光掠过空白题签（gold 只当光，峰 13%）。
 * seed：s17-dust（DustField）；书无随机。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

type BookSpec = { w: number; h: number; x: number; exit: number; rot: number; opacity: number };

/** 三本书：左 / 中（留下）/ 右；exit = 滑出位移，rot = 滑出时微旋 */
const BOOKS: BookSpec[] = [
  { w: 210, h: 560, x: 673, exit: -830, rot: -7, opacity: 0.96 },
  { w: 260, h: 640, x: 960, exit: 0, rot: 0, opacity: 1 },
  { w: 230, h: 600, x: 1257, exit: 830, rot: 7, opacity: 0.96 },
];

/** 空白题签：宽 ≈ 封面 0.28、高 ≈ 封面 0.30，贴在上部（封面 0.15 处） */
const slipOf = (b: BookSpec) => ({
  w: Math.round(b.w * 0.28),
  h: Math.round(b.h * 0.3),
  top: Math.round(b.h * 0.15),
});

const Book: FC<{ spec: BookSpec; scale?: number }> = ({ spec, scale = 1 }) => {
  const slip = slipOf(spec);
  return (
    <div style={{ position: 'absolute', transform: `scale(${scale})` }}>
      {/* 纸页块：封面右 / 下露出书厚（正俯也能读成「一本书」而不是一张卡） */}
      <div
        style={{
          position: 'absolute',
          left: -spec.w / 2 + 12,
          top: -spec.h / 2 + 14,
          width: spec.w,
          height: spec.h,
          borderRadius: 2,
          background: C.paperMuted,
        }}
      />
      <PaperCard width={spec.w} height={spec.h} opacity={spec.opacity}>
        {/* 封面内框：1px 淡墨，刻本封面语汇 */}
        <div
          style={{
            position: 'absolute',
            inset: 14,
            border: `1px solid ${alpha(C.ink, 0.1)}`,
            pointerEvents: 'none',
          }}
        />
        {/* 空白题签：细框 + 微内影，留白待字 */}
        <div
          style={{
            position: 'absolute',
            left: (spec.w - slip.w) / 2,
            top: slip.top,
            width: slip.w,
            height: slip.h,
            border: `1px solid ${alpha(C.ink, 0.22)}`,
            background: alpha(C.paperDeep, 0.6),
            boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.04)}, inset 0 1px 3px ${alpha(C.ink, 0.06)}`,
            pointerEvents: 'none',
          }}
        />
        {/* 书根细线（封面下缘装订位） */}
        <div
          style={{
            position: 'absolute',
            left: spec.w * 0.3,
            width: spec.w * 0.4,
            bottom: 24,
            height: 1,
            background: alpha(C.ink, 0.12),
            pointerEvents: 'none',
          }}
        />
      </PaperCard>
    </div>
  );
};

const S17: FC = () => {
  const f = useCurrentFrame();

  // 0–30 中本落定；90–165 单书慢推
  const settleQ = FN.p(f, 0, 30, EASE.INKOUT);
  const pushQ = FN.p(f, 90, 165, EASE.SLOW);
  const centerScale = (1.008 - 0.008 * settleQ) * (1 + 0.04 * pushQ);

  // 40–90 左右两本滑出（加速离场）
  const exitQ = FN.p(f, 40, 90, EASE.IN);

  // 96–150 空白题签上一道扫光（gold 只当光）
  const sweepQ = FN.p(f, 96, 150, EASE.SLOW);
  const sweepOpacity = 0.13 * Math.sin(Math.PI * sweepQ);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" />

      {/* 三本书：0/2 两本随 exitQ 滑出，中间一本留下 */}
      <div style={{ position: 'absolute', inset: 0 }}>
        {BOOKS.map((book, i) => {
          const isCenter = i === 1;
          const dx = isCenter ? 0 : book.exit * exitQ;
          const rot = isCenter ? 0 : book.rot * exitQ;
          const dy = isCenter ? 0 : (i === 0 ? -6 : 6) * exitQ;
          return (
            <div
              key={`book-${book.w}`}
              style={{
                position: 'absolute',
                left: book.x,
                top: 540,
                transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`,
              }}
            >
              <Book spec={book} scale={isCenter ? centerScale : 1} />
            </div>
          );
        })}
      </div>

      {/* 扫光：掠过中央书封的空白题签 */}
      <LightWash
        mode="sweep"
        color="gold"
        from={[600, 360]}
        to={[1380, 450]}
        width={170}
        opacity={sweepOpacity}
        progress={sweepQ}
        blur={30}
      />

      <DustField seed="s17-dust" count={10} goldRatio={0.15} wind={0.5} blend="multiply" opacity={0.6} />
      <CaptionInk cue="s17" />
    </AbsoluteFill>
  );
};

export default S17;