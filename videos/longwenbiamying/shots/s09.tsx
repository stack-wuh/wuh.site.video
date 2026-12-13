import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { GroundCast } from '../components/GroundCast';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { SunPatch } from '../components/SunPatch';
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

  const HORSE = { dx: 90, dy: -129, scale: 0.66 } as const;
  const breath = 1 + 0.004 * Math.sin((f / 48) * Math.PI * 2);

  /* 日光块：从左上斜射下来，落在画面右下（光越斜，影越长） */
  const sunIn = FN.p(f, 0, 26, EASE.SLOW);

  /* 鞭影：从画外左缘扫入，根粗梢尖，停在前蹄前；66–80f 空抽一记拍回地面 */
  const enter = FN.p(f, 20, 40, EASE.INKOUT);
  const slide = FN.p(f, 26, 92, EASE.SLOW);
  const tipX = 940 + 380 * slide;
  const snap = FN.p(f, 62, 74, EASE.INKOUT) * (1 - FN.p(f, 74, 86, EASE.IN));
  const tipY = 872 - 34 * snap;
  const land = FN.p(f, 74, 88, EASE.IN);
  const shadowOp = 0.34 * enter * (0.85 + 0.15 * land);

  /* 马：看见 → 抬蹄 → 自己踏半步（不抽它，它自己走） */
  const see = FN.p(f, 84, 120, EASE.SLOW);
  const lift = FN.p(f, 120, 140, EASE.INKOUT);
  const step = FN.p(f, 140, 178, EASE.SETTLE);
  const horseX = HORSE.dx + 18 * see + 52 * step;
  const horseY = HORSE.dy - 6 * lift * (1 - 0.4 * step);
  const lean = 3.6 * see - 1.2 * lift + 0.8 * step;

  const dustKick = FN.p(f, 132, 172, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      {/* 1) 日光：落在右下的一块斜光。有光，才有"投在地上的影" */}
      <SunPatch cx={1240} cy={820} w={1760} h={640} rotate={-9} opacity={0.9 * sunIn} />

      {/* 2) 马自己投在日光里的长影（往右下，光在左上） */}
      <GroundCast
        src="longwenbiamying/elements/F01c-v2.png"
        dx={HORSE.dx}
        dy={HORSE.dy}
        scale={HORSE.scale}
        flatten={0.19}
        skew={-52}
        shiftX={300}
        shiftY={-6}
        blur={10}
        opacity={0.15}
      />

      {/* 3) 鞭影：根在画外左缘（只露一截厚根），细长 S 弯贴地，梢部尖，停在前蹄前 */}
      <ShadowWhip
        from={[-260, 952]}
        to={[tipX, tipY]}
        bow={0}
        sBend={0.07}
        thickness={62}
        taper={0.07}
        opacity={shadowOp}
        blur={6}
        progress={1}
        wobble={1.1}
      />
      {/* 3b) 影梢拍地：一星从影梢起的尘土（不是从鞭子起） */}
      <div
        style={{
          position: 'absolute',
          left: tipX,
          top: tipY + 8,
          width: 300,
          height: 96,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}33 0%, ${C.ink}00 70%)`,
          filter: 'blur(14px)',
          mixBlendMode: 'multiply',
          opacity: land * 0.85,
          transform: `translate(-36%, -50%) scale(${0.7 + 0.55 * land})`,
        }}
      />

      {/* 4) 蹄下接触影：把蹄钉在地上 */}
      <div
        style={{
          position: 'absolute',
          left: 1000 + horseX - HORSE.dx,
          top: 850,
          width: 500,
          height: 60,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}3d 0%, ${C.ink}00 70%)`,
          filter: 'blur(11px)',
          mixBlendMode: 'multiply',
          opacity: 0.8,
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* 5) 马：看见地上的影之后自己动 */}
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
