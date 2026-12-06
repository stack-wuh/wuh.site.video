import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { WhipPath } from '../components/WhipPath';
import { alpha } from '../components/ink';
import { C, EASE, EL, FN } from '../motion-tokens';

/**
 * s06 · 72f · 432–504「好马看见鞭影，不用打，自己就跑」
 *
 * 分层：G03 空纸（底图）→ F01b 奔马（multiply，含 2 层残影）→ X 鞭影（0–14 crossfade 成光弧）
 *       → 光弧 draw（10–32）→ 四字轮廓「龙文鞭影」（40–68 逐字左→右描出）→ 亮度脉冲（26–44）。
 * 资产：G03-v1.jpg、F01b-v3.png 已定稿；光弧/轮廓字全代码。
 * 转场：入 dipP 10 / 出 cut，遮罩归 ShotShell。
 * 纪律：拉镜 1.055→1.000（F 层上限 1.10）；光弧是金不是白；轮廓字只描边不发光（§7 禁止清单）。
 */
const S06: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 16) * 71) / 148));

  // 慢拉：1.055 → 1.000
  const camScale = 1.055 - 0.055 * FN.p(f, 0, 72, EASE.SLOW);

  // 马：入场淡入 + LW-HORSE-RUN（x −70→+80，EASE-IN，残影 −6f / −12f）
  const horseIn = FN.p(f, 6, 18, EASE.INKOUT);
  const run = EL.horseRun(f, 26, 36);

  // 鞭影 → 光弧：8–14 crossfade；光弧 10–32 draw
  const whipOpacity = 0.85 * (1 - FN.p(f, 8, 14, EASE.SLOW));
  const arcProgress = FN.p(f, 10, 32, EASE.INKOUT);
  const arcOpacity = 0.9 * FN.p(f, 8, 12, EASE.INKOUT);

  // 亮度 1.00 → 1.10 → 1.03（用 paper screen 叠加近似）
  const brighten = 0.1 * Math.sin(Math.PI * FN.p(f, 26, 44, EASE.SLOW));

  const outline = ['龙', '文', '鞭', '影'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${camScale})`, transformOrigin: '50% 50%' }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

        {/* 光弧（金）：LightWash 自带 strokeW×4 的 blur 辉光层，只画一层主线 */}
        <LightWash
          mode="arc"
          color="gold"
          from={[300, 880]}
          to={[1500, 300]}
          curve={0.34}
          width={2.4}
          opacity={arcOpacity}
          progress={arcProgress}
        />

        {/* 马 + 双层残影（F 层一律 multiply） */}
        <div style={{ position: 'absolute', inset: 0, opacity: horseIn }}>
          {run.trails.map((tr, i) => (
            <Plate
              key={i}
              src="longwenbiamying/elements/F01b-v3.png"
              blend="multiply"
              scale={0.8}
              x={tr.x}
              y={26}
              opacity={tr.opacity * horseIn}
            />
          ))}
          <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.8} x={run.x} y={26} opacity={0.96} />
        </div>

        {/* 鞭影：0–14 微颤，8–14 化入光弧 */}
        <WhipPath seed="s06-arc" progress={1} color={C.ink} opacity={whipOpacity} width={1.1} />

        {/* 书名轮廓：逐字左→右描出（clip 揭示，2px ink 0.55） */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 300,
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 112,
            lineHeight: 1,
            letterSpacing: 24,
            color: 'transparent',
            WebkitTextStroke: `2px ${alpha(C.ink, 0.55)}`,
          }}
        >
          {outline.map((ch, i) => {
            const q = FN.p(f, 40 + i * 3, 58 + i * 3, EASE.INKOUT);
            return (
              <span
                key={ch}
                style={{
                  clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`,
                  opacity: q > 0 ? 1 : 0,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* 亮度脉冲（screen 纸白，峰值 10%） */}
        <AbsoluteFill style={{ backgroundColor: C.paper, opacity: brighten, mixBlendMode: 'screen' }} />

        <DustField seed="s06-dust" count={12} goldRatio={0.15} wind={1} blend="multiply" />
      </div>
      <CaptionInk cue="s10" />
    </AbsoluteFill>
  );
};

export default S06;
