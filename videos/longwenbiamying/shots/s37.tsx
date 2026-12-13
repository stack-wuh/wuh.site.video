import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { GroundCast } from '../components/GroundCast';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { WhipShadowForm } from '../components/WhipShadowForm';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s37 · 240f · 6255–6495「它一直在那儿，只是你没注意过」
 *
 * 导演口径（v3.1，2026-12-13）：鞭影 = 阳光投在地上的一道影 = 自驱。
 * 收束写法：影一直躺在地上（它一直在那儿），马看见它自己跑过整个画面；
 * 150–200 影被云/物遮住先消失，马并没有停——因为它已经不需要被抽了（全片唯一一处「影没了马还在跑」）。
 *
 * 物理：影贴地，y 锁在 700–746（小马蹄线 ≈ 726）；根部永远在画外左侧；
 * 马 scale .42、y=+10 → 蹄线 = 540 + .42*(952−540) + 10 ≈ 723。
 *
 * 分层：G03 纸 → 地面影（ShadowWhip multiply）→ 马（F01b-v3 multiply）→ 书名轮廓（描边）
 *       → 蹄尘 → 字幕。转场：入 fade·14f / 出 fade·12f。
 */
const S37: FC = () => {
  const f = useCurrentFrame();

  /* 地面影：一直在那儿；150–200 淡出（被遮住），马不停 */
  const shadowIn = FN.p(f, 0, 30, EASE.INKOUT);
  const shadowFade = FN.p(f, 150, 202, EASE.SLOW);
  const shadowOp = 0.26 * shadowIn * (1 - 0.96 * shadowFade);

  /* 马：40f 入画，自驱跑过整幅；220f 前出右缘 */
  const runQ = FN.p(f, 40, 224, EASE.IN);
  const horseX = -430 + 1080 * runQ;
  const horseY = 10 + 14 * runQ;
  const horseOp = 0.94 * FN.p(f, 36, 64, EASE.INKOUT);

  const trail = FN.p(f, 84, 180, EASE.SLOW);
  const trails = [
    { x: horseX - 26 * trail, op: 0.16 * trail },
    { x: horseX - 50 * trail, op: 0.07 * trail },
  ];

  /* 影：贴地，根部在画外左，梢部在马前 ~460px；马跑它也跟着“被投得更远” */
  const rootX = 30;
  const tipX = 1060;
  const tipY = 742;

  /* 影痕：影消失后纸面还剩一道淡痕（196–236） */
  const residue = 0.07 * FN.p(f, 190, 232, EASE.SLOW);

  /* 书名轮廓：200–240 显影（“它一直在那儿”的答案） */
  const titleQ = FN.p(f, 198, 238, EASE.SLOW);
  const OUTLINE = ['龙', '文', '鞭', '影'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(124deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.16) 26%, rgba(255,255,255,0) 58%)',
          mixBlendMode: 'screen',
          opacity: 0.5,
          pointerEvents: 'none',
        }}
      />

      {/* 1) 地面影：握柄影（左缘外）+ S 弯梢影（伸到小马前） */}
      <WhipShadowForm from={[rootX, 842]} to={[tipX, tipY]} curve={0.14} width={2.6} opacity={shadowOp * 1.4} blur={4.2} dry={0} seed="s37-shadow" />
      {/* 马自身的长影：先立"地" */}
      <GroundCast
        src="longwenbiamying/elements/F01b-v3.png"
        dx={horseX}
        dy={horseY}
        scale={0.42}
        origin="50% 95%"
        flatten={0.16}
        skew={-54}
        shiftX={170}
        shiftY={26}
        blur={12}
        opacity={0.13}
      />
      {/* 蹄下影池 */}
      <div
        style={{
          position: 'absolute',
          left: horseX + 960 - 220,
          top: 700,
          width: 440,
          height: 58,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}2a 0%, ${C.ink}00 72%)`,
          filter: 'blur(8px)',
          mixBlendMode: 'multiply',
          opacity: 0.85 * FN.p(f, 10, 30, EASE.INKOUT),
        }}
      />

      {/* 2) 影痕：影没了，纸上还留着它来过的样子 */}
      {residue > 0.001 ? (
        <ShadowWhip from={[620, 742]} to={[1240, 724]} bow={0.02} thickness={40} opacity={residue} blur={9} progress={1} layers={2} />
      ) : null}


      {/* 3) 马：先看见，再自己跑；影没了它也还在跑 */}
      <div style={{ position: 'absolute', inset: 0, opacity: horseOp }}>
        {trails.map((tr, i) => (
          <Plate key={i} src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.42} x={tr.x} y={horseY} opacity={tr.op} />
        ))}
        <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.42} x={horseX} y={horseY} opacity={0.95} />
      </div>

      {/* 4) 书名轮廓：影的来处。极淡、只描边 */}
      <div
        style={{
          position: 'absolute',
          left: 960,
          top: 400,
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          fontFamily: fontFamilies.serif,
          fontWeight: 700,
          fontSize: 132,
          lineHeight: 1,
          letterSpacing: 30,
          color: 'transparent',
          WebkitTextStroke: `1.5px ${alpha(C.ink, 0.48)}`,
          opacity: titleQ,
        }}
      >
        {OUTLINE.map((ch) => (
          <span key={ch}>{ch}</span>
        ))}
      </div>

      <DustField seed="s37-dust" count={12} goldRatio={0.08} wind={0.6} blend="multiply" opacity={0.24} />

      <CaptionInk cue="s37" />
    </AbsoluteFill>
  );
};

export default S37;
