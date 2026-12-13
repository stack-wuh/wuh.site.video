/* 镜 06 · 它被归过档，然后没人再借 · 局部帧 [0,150) · 150f（全片 F750–900）
 *
 * 分层：G03 宣纸桌面（Plate 满幅，亮底均匀漫射）→ 书下柔影 → G12 封面平放
 *      （cutout，90° 正俯，scale 0.76 / rotate −4°）→ 题签只剩撕剩的下半段残纸（原签位是透明竖槽）→ 馆藏卡 PaperCard（320×220 / tone paper /
 *      knife=false）内含 3 条格线（alpha(ink,.12)）+ 两行褪色「手写体」年份（serif italic / ink 45%）。
 *      20–60 卡自右下轻推入位；60–90 右下卡角被光抬起（+2° 绕左上角 + 右下影子加长 + 角上纸白高光 /
 *      角外侧落影），左上 LightWash sweep 60–90 抬光。尾帧：卡角抬起、阴影在右下（落在桌面纸上）。
 * 入场 cut / 出镜 cut（manifest s06，字幕 tone=ink = 亮底），本文件不自叠转场。
 *
 * 关键帧：0–150 全局 BREATHE（amp 0.5，纸面不静止）；20–60 卡推入（translate 170/140 → 0，
 * rotate −13→−7，opacity 0→1）；60–90 抬角（lift 0→1：rotate −7→−5、右下影 26→40px、
 * 右下角高光与角外落影现形）；58–92 自左上来的 sweep 光（sin 包络）；90–150 抬光保持。
 * seed：s06-dust（纸面浮尘，multiply）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 书（G12 cutout）：图内书体 x701..1337 / y101..1053（2048×1152），scale 0.76 → 453×678 */
const BOOK = { cx: 940, cy: 505, scale: 0.76, rot: -4 } as const;
const BOOK_W = 453;
const BOOK_H = 678;

/** 馆藏卡：320×220，压在书封右下角（右下角悬出书口，影子才能落到桌面纸上） */
const CARD = { cx: 1050, cy: 700, w: 320, h: 220 } as const;

/** 卡面 3 条格线（相对卡左上）：y 66/112/158，左右各留 26 */
const CARD_LINES = [66, 112, 158] as const;

/** 两行褪色手写年份（serif italic，微斜，读成钢笔字而非排版字） */
const CARD_YEARS = [
  { text: '一九八七', top: 72, rot: -1.2 },
  { text: '一九八九', top: 118, rot: 0.8 },
] as const;

const S06: FC = () => {
  const frame = useCurrentFrame();

  // 20–60 卡从右下轻推入位
  const push = FN.p(frame, 20, 60, EASE.SLOW);
  // 60–90 卡角被光抬起（0→1）
  const lift = FN.p(frame, 60, 90, EASE.INKOUT);
  const cardIn = FN.p(frame, 20, 36, EASE.INKOUT);

  // 抬角：绕左上角 +2°，右下角离桌；影子向右下加长加虚
  const cardRot = -13 + 6 * push + 3 * lift;
  const cardShiftX = 170 * (1 - push);
  const cardShiftY = 140 * (1 - push);
  const shadowY = 22 + 22 * lift;
  const shadowBlur = 26 + 18 * lift;

  // 58–92 自左上来的 sweep 光（sin 包络，抬过即收；90 后只留角上一点余光）
  const sweepQ = FN.p(frame, 58, 92, EASE.SLOW);
  const sweepEnv = Math.sin(Math.PI * FN.p(frame, 58, 92, EASE.LINEAR));
  const cornerGlow = 0.45 + 0.55 * FN.p(frame, 88, 106, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <AbsoluteFill style={FN.breathe(frame)}>
        {/* 亮底宣纸桌面（均匀漫射；G03 无硬边，四周纸色一致） */}
        <Plate src="longwenbiamying/frames/G03-v1.jpg" scale={1.05} />

        {/* 纸面受光关系：左上亮、右下轻微落暗（均匀漫射里保留一点方向，光才「有来处」） */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `radial-gradient(ellipse 1500px 950px at 16% 6%, transparent 0%, ${alpha(C.ink, 0.05)} 64%, ${alpha(C.ink, 0.1)} 100%)`,
          }}
        />

        {/* 书下柔影：右下偏移（纸面 shadowInk 暖墨影，不用黑） */}
        <div
          style={{
            position: 'absolute',
            left: BOOK.cx - BOOK_W / 2 + 14,
            top: BOOK.cy - BOOK_H / 2 + 22,
            width: BOOK_W,
            height: BOOK_H,
            borderRadius: 10,
            backgroundColor: alpha(C.ink, 0.16),
            filter: 'blur(30px)',
          }}
        />

        {/* G12 封面平放（90° 正俯）：书体自带透明通道 */}
        <Plate
          src="longwenbiamying/frames/G12-cutout-v2.png"
          scale={BOOK.scale}
          rotate={BOOK.rot}
          x={BOOK.cx - 960}
          y={BOOK.cy - 540}
        />

        {/* 题签残边：G12 的题签位是透明竖槽（图内 x776–893 / y154–815），原签被撕走只剩下半段残纸 + 上缘毛边 + 两侧残屑 */}
        <div style={{ position: 'absolute', left: 766, top: 204, width: 84, height: 471, pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 236,
              width: 84,
              height: 235,
              background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paperDeep} 100%)`,
              clipPath:
                'polygon(0 9%, 8% 2%, 17% 12%, 27% 3%, 38% 13%, 49% 4%, 60% 12%, 71% 3%, 82% 10%, 92% 2%, 100% 11%, 100% 100%, 0 100%)',
              boxShadow: `inset 0 2px 7px ${alpha(C.ink, 0.2)}, inset 0 -1px 3px ${alpha(C.ink, 0.1)}`,
            }}
          />
          <div style={{ position: 'absolute', left: 1, top: 208, width: 27, height: 15, background: C.paperDeep, opacity: 0.85, transform: 'rotate(-7deg)' }} />
          <div style={{ position: 'absolute', right: 3, top: 222, width: 19, height: 11, background: C.paperDeep, opacity: 0.75, transform: 'rotate(10deg)' }} />
          <div style={{ position: 'absolute', left: 30, top: 244, width: 34, height: 2, background: alpha(C.ink, 0.22) }} />
        </div>

        {/* 馆藏卡：绕左上角旋转（抬角时右下角离开书封、影子落向右下桌面） */}
        <div
          style={{
            position: 'absolute',
            left: CARD.cx - CARD.w / 2,
            top: CARD.cy - CARD.h / 2,
            width: CARD.w,
            height: CARD.h,
            transform: `translate(${cardShiftX}px, ${cardShiftY}px) rotate(${cardRot}deg)`,
            transformOrigin: '0 0',
            opacity: cardIn,
          }}
        >
          <PaperCard
            width={CARD.w}
            height={CARD.h}
            tone="paper"
            knife={false}
            style={{
              left: 0,
              top: 0,
              boxShadow: `5px 5px 0 0 ${C.paperDeep}, ${6 + 8 * lift}px ${shadowY}px ${shadowBlur}px ${alpha(C.ink, 0.2)}`,
            }}
          >
            {/* 3 条格线（细线，墨 12%） */}
            {CARD_LINES.map((y) => (
              <div
                key={`rule-${y}`}
                style={{
                  position: 'absolute',
                  left: 26,
                  right: 26,
                  top: y,
                  height: 1,
                  backgroundColor: alpha(C.ink, 0.12),
                }}
              />
            ))}
            {/* 两行褪色手写年份（serif italic / ink 45%）：贴着格线写 */}
            {CARD_YEARS.map((line) => (
              <div
                key={line.text}
                style={{
                  position: 'absolute',
                  left: 34,
                  top: line.top,
                  fontFamily: fontFamilies.serif,
                  fontWeight: 400,
                  fontStyle: 'italic',
                  fontSize: 26,
                  lineHeight: 1,
                  letterSpacing: '0.12em',
                  color: alpha(C.ink, 0.45),
                  transform: `rotate(${line.rot}deg)`,
                }}
              >
                {line.text}
              </div>
            ))}
            {/* 抬角：右下角翻起的高光三角（被光抬起的一角是纸白） */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 36,
                height: 36,
                clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                background: `linear-gradient(315deg, ${alpha(C.paper, 0.9)} 0%, ${alpha(C.paperDeep, 0.55)} 70%)`,
                opacity: 0.92 * lift,
              }}
            />
            {/* 折角的折痕（内侧一条淡墨） */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 36,
                height: 36,
                clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                background: `linear-gradient(315deg, transparent 52%, ${alpha(C.ink, 0.1)} 54%, transparent 58%)`,
                opacity: lift,
              }}
            />
            {/* 折角在卡面投下的淡影（光从左上，影向右下） */}
            <div
              style={{
                position: 'absolute',
                right: 22,
                bottom: 20,
                width: 52,
                height: 12,
                background: `linear-gradient(270deg, ${alpha(C.ink, 0.14)}, transparent)`,
                filter: 'blur(5px)',
                transform: 'rotate(-45deg)',
                opacity: lift,
              }}
            />
          </PaperCard>

          {/* 右下角离开封面后的落影（在卡外，落在书封/桌面纸上） */}
          <div
            style={{
              position: 'absolute',
              right: -26,
              bottom: -30,
              width: 118,
              height: 66,
              borderRadius: 10,
              backgroundColor: alpha(C.ink, 0.28),
              filter: 'blur(14px)',
              opacity: 0.95 * lift,
            }}
          />
        </div>

        {/* 抬角光：sweep 自左上来，擦过卡面右下角（58–92，sin 包络） */}
        <LightWash
          mode="sweep"
          color="gold"
          from={[260, 90]}
          to={[CARD.cx + CARD.w / 2, CARD.cy + CARD.h / 2]}
          width={210}
          opacity={0.18 * sweepEnv}
          progress={sweepQ}
          blur={34}
        />
        {/* 受光时纸面提亮 3%（与 sweep 同步，亮底上金光是加法不是曝光） */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            background: C.paper,
            opacity: 0.03 * sweepEnv,
          }}
        />
        {/* 角上余光（被光抬起的右下角保持一点暖亮） */}
        <LightWash
          mode="bloom"
          color="paper"
          from={[CARD.cx + CARD.w / 2 - 10, CARD.cy + CARD.h / 2 - 12]}
          width={130}
          opacity={0.12 * cornerGlow * lift}
          blur={34}
        />
      </AbsoluteFill>

      {/* 纸面浮尘：multiply（亮底用乘底，不发光） */}
      <DustField seed="s06-dust" count={10} goldRatio={0.2} wind={0.5} blend="multiply" opacity={0.55} />

      <CaptionInk cue="s06" />
    </AbsoluteFill>
  );
};

export default S06;