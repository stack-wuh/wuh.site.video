import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { GroundCast } from '../components/GroundCast';
import { Plate } from '../components/Plate';
import { WhipShadowForm } from '../components/WhipShadowForm';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s09 · 180f · 1200–1380「“龙文”，是好马。“鞭影”，是鞭子的影子」
 *
 * 导演口径（v3.2，2026-12-13）：鞭影是**阳光投在地上的影**，只可能在地上。
 * 于是这一镜先立"光"再立"影"：纸地上有一块斜射进来的日光（SunPatch），
 * 日光里躺着一道细长、根粗梢尖、略带 S 弯的影子（那是画外那条鞭的投影），
 * 马站在日光边上，低头看见地上的影 → 前蹄抬起 → 自己踏进那道影里。
 * 鞭子自始至终在画外，没有一处落在马身上。
 *
 * 为什么加日光块：白纸上一道灰带会被读成"线/地平线"，只有先有亮，暗才成立为影。
 *
 * 分层：G03 纸 → 日光块 → 马自身长影 → 鞭影（根在画外左缘）→ 蹄下接触影 → 马 → 蹄尘 → 字幕。
 * 转场：入 fade·14f / 出 fade·10f。
 */
const S09: FC = () => {
  const f = useCurrentFrame();

  const HORSE = { dx: 90, dy: -220, scale: 0.66 } as const;
  const breath = 1 + 0.004 * Math.sin((f / 48) * Math.PI * 2);

  /* 鞭影：从画外左缘扫入，根粗梢尖，停在前蹄前；66–80f 空抽一记拍回地面 */
  const enter = FN.p(f, 20, 40, EASE.INKOUT);
  const sweep = FN.p(f, 24, 74, EASE.SLOW);
  const slide = FN.p(f, 26, 92, EASE.SLOW);
  const tipX = 940 + 380 * slide;
  const snap = FN.p(f, 62, 74, EASE.INKOUT) * (1 - FN.p(f, 74, 86, EASE.IN));
  const tipY = 784 - 30 * snap;
  const land = FN.p(f, 74, 88, EASE.IN);
  const shadowOp = 0.34 * enter * (0.85 + 0.15 * land) * (0.2 + 0.8 * sweep);

  /* 马：看见 → 抬蹄 → 自己踏半步（不抽它，它自己走） */
  const see = FN.p(f, 84, 120, EASE.SLOW);
  const lift = FN.p(f, 120, 140, EASE.INKOUT);
  const step = FN.p(f, 140, 178, EASE.SETTLE);
  const horseX = HORSE.dx + 20 * see + 96 * step;
  const horseY = HORSE.dy - 13 * lift * (1 - 0.5 * step);
  const lean = 4.2 * see - 1.6 * lift + 0.6 * step;

  const dustKick = FN.p(f, 132, 172, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />



      {/* 3) 鞭影：鞭的形，压淡压虚贴在地上——根在画外左，梢尖停在马蹄前 */}
      <WhipShadowForm
        from={[-980 + 680 * sweep, 806]}
        to={[tipX, tipY]}
        curve={0.11}
        width={1.9}
        opacity={shadowOp * 1.15}
        blur={4.6}
        dry={0}
        seed="s09-shadow"
      />


      {/* 5) 马自己的长影：光从左上来，影朝右下拖——这一层是"地"的凭证 */}
      <GroundCast
        src="longwenbiamying/elements/F01c-v2.png"
        dx={horseX}
        dy={horseY}
        scale={HORSE.scale}
        origin="50% 95%"
        flatten={0.17}
        skew={-52}
        shiftX={160}
        shiftY={40}
        blur={13}
        opacity={0.11}
      />
      {/* 5b) 蹄下影池：贴地的一小片暗，马蹄才踩得住纸 */}
      <div
        style={{
          position: 'absolute',
          left: horseX + 960 - 300,
          top: 735,
          width: 600,
          height: 76,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}2e 0%, ${C.ink}12 46%, ${C.ink}00 74%)`,
          filter: 'blur(9px)',
          mixBlendMode: 'multiply',
          opacity: 0.9,
        }}
      />

      {/* 6) 马：看见地上的影之后自己动 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${horseX}px, ${horseY}px) scale(${HORSE.scale}) rotate(${lean.toFixed(3)}deg)`,
          transformOrigin: '50% 82%',
        }}
      >
        <Plate src="longwenbiamying/elements/F01c-v2.png" blend="multiply" opacity={0.97} style={{ transform: `scaleY(${breath})` }} />
      </div>

      {/* 6) 蹄尘：踏进影里的那半步落下时一扬即收 */}
      <DustField seed="s09-dust" count={10} goldRatio={0.06} wind={0.35} blend="multiply" opacity={0.22 + 0.4 * dustKick} />

      <CaptionInk cue="s09" />
    </AbsoluteFill>
  );
};

export default S09;
