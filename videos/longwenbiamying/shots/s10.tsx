import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { GroundCast } from '../components/GroundCast';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { WhipShadow } from '../components/WhipShadow';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s10 · 180f · 1380–1560「好马看见鞭影，不用打就跑。这本书，就是那道鞭影」
 *
 * 导演口径（v3.1，2026-12-13）：自驱力。鞭子没有落下；**鞭影是阳光投在地上的一道影**，
 * 马看见地上那道影在往前移，就自己跟着跑——影先走，马后走，谁也没抽它。
 *
 * 物理：影全程贴地（蹄线 y≈811，影的 y 锁在 812–846），从马身后沿地面伸到马前，
 * 根部永远在画外左侧（光在左上、影落右下）；马在影上奔跑，腿自然遮住影的中段；
 * 影的梢部永远在马前 ~500px，是它要去的方向。100f 起影的梢部化成一道极细的金线（书＝那道影）。
 *
 * 分层：G03 纸 → 地面影（ShadowWhip multiply）→ 金色微光（LightWash）→ 马（F01b-v3 multiply）
 *       → 书名轮廓（描边）→ 蹄尘 → 字幕。
 * 转场：入 dipP·10f / 出 dipP·10f。
 */
const S10: FC = () => {
  const f = useCurrentFrame();

  const cam = 1.04 - 0.04 * FN.p(f, 0, 150, EASE.SLOW);

  /* 马：8f 起步（不是被抽起来，是看见地上那道影动了），一路向右 */
  const runQ = FN.p(f, 8, 168, EASE.IN);
  const horseX = -420 + 980 * runQ;
  const horseY = -60 - 8 * runQ; // 整体上移，给地面/影腾出位置（蹄线 ≈712）
  const horseOp = 0.95 * FN.p(f, 4, 20, EASE.INKOUT);

  const trail = FN.p(f, 34, 130, EASE.SLOW);
  const trails = [
    { x: horseX - 30 * trail, op: 0.2 * trail },
    { x: horseX - 58 * trail, op: 0.09 * trail },
  ];

  /* 地面影：根部在画外左侧，梢部在马前 ~500px（贴地，y 812–846） */
  const rootX = horseX - 420;
  const tipX = horseX + 430 + 40 * runQ;
  const shadowIn = FN.p(f, 0, 20, EASE.INKOUT);
  const toLight = FN.p(f, 96, 156, EASE.SLOW);
  const shadowOp = (0.28 - 0.2 * toLight) * shadowIn;
  // 化光：影梢之后接一道极细金线（在地面上，不是天上）
  const lightOp = 0.55 * FN.p(f, 100, 152, EASE.INKOUT);
  const lightProgress = FN.p(f, 98, 160, EASE.SLOW);

  const OUTLINE = ['龙', '文', '鞭', '影'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam})`, transformOrigin: '52% 62%' }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />
        <AbsoluteFill
          style={{
            background: 'linear-gradient(124deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.16) 26%, rgba(255,255,255,0) 58%)',
            mixBlendMode: 'screen',
            opacity: 0.5,
            pointerEvents: 'none',
          }}
        />

        {/* 1) 地面影：握柄影（左缘外）+ S 弯梢影（穿过马腹、伸到马前） */}
        <WhipShadow from={[rootX, 812]} to={[tipX, 742]} bend={0.07} thickness={26} opacity={shadowOp * 1.05} blur={5.5} progress={1} dry={0} seed="s10-shadow" />
        {/* 马自身的长影：先立"地"，再谈"影" */}
        <GroundCast
          src="longwenbiamying/elements/F01b-v3.png"
          dx={horseX}
          dy={horseY}
          scale={0.56}
          origin="50% 95%"
          flatten={0.15}
          skew={-54}
          shiftX={200}
          shiftY={34}
          blur={13}
          opacity={0.14}
        />
        {/* 蹄下影池 */}
        <div
          style={{
            position: 'absolute',
            left: horseX + 960 - 260,
            top: 728,
            width: 520,
            height: 66,
            borderRadius: '50%',
            background: `radial-gradient(ellipse at 50% 50%, ${C.ink}2c 0%, ${C.ink}00 72%)`,
            filter: 'blur(9px)',
            mixBlendMode: 'multiply',
            opacity: 0.85 * FN.p(f, 6, 26, EASE.INKOUT),
          }}
        />

        {/* 2) 影梢化成一道贴地的光：书就是那道光（细、短、只在梢部） */}
        <LightWash
          mode="arc"
          color="gold"
          from={[tipX, 818]}
          to={[tipX + 430, 800]}
          curve={0.03}
          width={1.6}
          opacity={lightOp}
          progress={lightProgress}
        />

        {/* 3) 书名轮廓：纸面原字被侧光擦出来，只描边不发光 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 206,
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 96,
            lineHeight: 1,
            letterSpacing: 22,
            color: 'transparent',
            WebkitTextStroke: `1.5px ${alpha(C.ink, 0.45)}`,
          }}
        >
          {OUTLINE.map((ch, i) => {
            const q = FN.p(f, 56 + i * 4, 96 + i * 4, EASE.INKOUT);
            return (
              <span key={ch} style={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`, opacity: q * 0.38 }}>
                {ch}
              </span>
            );
          })}
        </div>


        {/* 4) 马：踩在影上跑；影在前，它跟着 */}
        <div style={{ position: 'absolute', inset: 0, opacity: horseOp }}>
          {trails.map((tr, i) => (
            <Plate key={i} src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.56} x={tr.x} y={horseY} opacity={tr.op} />
          ))}
          <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.56} x={horseX} y={horseY} opacity={0.96} />
        </div>

        <DustField seed="s10-dust" count={12} goldRatio={0.1} wind={0.9} blend="multiply" opacity={0.3} />
      </div>

      <CaptionInk cue="s10" />
    </AbsoluteFill>
  );
};

export default S10;
