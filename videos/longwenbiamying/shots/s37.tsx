import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { WhipPath } from '../components/WhipPath';
import { alpha } from '../components/ink';
import { C, CAM, COMP, EASE, EL, FN } from '../motion-tokens';

/**
 * s22 · 90f · 1620–1710「好马看见鞭影，不用打，自己就跑」
 *
 * 分层：G03 纸（底图）→ 六字「好马看见鞭影」浮起（12–32）→ 字化鞭影（30–46）
 *       → 光弧扫过（34–50，LIGHT-ARC + WHIP）→ 光中马远去（54–88，HORSE-RUN-AWAY）。
 * 纪律：鞭影是「一道光」不是实体鞭（金 glow 为主、墨线只做骨架）；马是「远去」不是冲镜；
 *       字→鞭只 crossfade + 位移，不做 path morph；最后 20f 光必须收（bloom 末 10f 收）。
 * 资产：G03-v1.jpg + F01b-v3.png + 代码字/鞭/光。转场：入 dipP 12 / 出 fade 12，归 ShotShell。
 */
const SIX = ['好', '马', '看', '见', '鞭', '影'];

const S22: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(89, Math.max(0, ((rawFrame - 20) * 89) / 202));
  const shake = CAM.shakeImpact(f, 46);
  const whipQ = FN.p(f, 34, 50, EASE.INKOUT);
  const horse = EL.horseRunAway(f, 54);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}>
        {/* 六字：浮起 → 化鞭 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 520,
            display: 'flex',
            justifyContent: 'center',
            gap: 8,
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 96,
            lineHeight: 1,
            color: C.ink,
            // 纸色垫层：墨字压马身时保持笔画可读（P0-8；不是发光，是纸的厚度）
            textShadow: `0 2px 0 ${C.paper}, 0 0 2px ${C.paper}, 0 0 18px ${C.paper}`,
          }}
        >
          {SIX.map((ch, i) => {
            const floatIn = EL.charFloat(f, 12 + i * 3);
            const floatOp = Number(floatIn.opacity ?? 0);
            const toWhip = EL.charToWhip(f, 30 + i * 2);
            return (
              <span
                key={ch}
                style={{
                  ...floatIn,
                  opacity: floatOp * Math.pow(toWhip.opacity, 3.2),
                  display: 'inline-block',
                  transform: `${floatIn.transform} translate(${toWhip.dx}px, ${toWhip.dy}px)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* 光弧（金）+ 鞭骨架（墨 0.35）+ 辉光 */}
        <LightWash
          mode="arc"
          color="gold"
          from={[1560, 250]}
          to={[1020, 840]}
          width={10}
          curve={0.32}
          blur={34}
          opacity={0.9}
          progress={whipQ}
        />
        <WhipPath from={[1560, 250]} to={[1020, 840]} curve={0.32} dry={0} progress={whipQ} color={alpha(C.ink, 0.34)} width={1.1} opacity={0.75} />

        {/* 鞭梢起光 */}
        <div
          style={{
            position: 'absolute',
            left: 1020,
            top: 826,
            width: 260,
            height: 260,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${alpha(C.gold, 0.5)} 0%, ${alpha(C.gold, 0)} 62%)`,
            mixBlendMode: 'screen',
            opacity: 0.6 * whipQ,
            transform: 'translate(-50%, -50%)',
          }}
        />

        {/* 光中马远去：整层 translate+scale（原图居中，靠 Plate 的 x/y 定起点） */}
        <AbsoluteFill style={{ ...horse }}>
          <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.8} x={150} y={46} opacity={0.95} />
        </AbsoluteFill>

        {/* 整体 bloom：40–70，末 10f 收 */}
        <div
          style={{
            position: 'absolute',
            left: 1180,
            top: 560,
            width: 720,
            height: 720,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${alpha(C.gold, 0.6)} 0%, ${alpha(C.gold, 0)} 60%)`,
            mixBlendMode: 'screen',
            transform: 'translate(-50%, -50%)',
            ...COMP.lightBloom(f, 40),
          }}
        />
      </AbsoluteFill>

      <DustField seed="s22-dust" count={16} goldRatio={0.6} wind={1.2} blend="screen" opacity={0.9} />
      <CaptionInk cue="s37" />
    </AbsoluteFill>
  );
};

export default S22;
