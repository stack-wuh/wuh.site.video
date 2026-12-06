import type { FC } from 'react';
import { AbsoluteFill, random, spring, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { C, CAM, COMP, EASE, EL, FN, SP } from '../motion-tokens';

/**
 * s13 · 72f · 900–972「这跟我有什么关系？」
 *
 * 分层：G02 暖黑空场（底图）→ X 大字弹幕（0–24 漂移）→ 四字方块撞碎大字（30）
 *       → 30 片纸屑（`EL.fragBurst`）→ 44–60 同位 crossfade 成典故标签。
 * 资产：G02-v1.jpg 已定稿；字/方块/碎片/标签全代码（art-direction §6.3：黑场禁朱、禁白闪）。
 * 转场：入 cut / 出 cut；镜内 30–38 一记 SHAKE-IMPACT（全片仅 s13 / s22 两处）。
 * 朱：本镜 0，纸屑与标签只用 paper / paperDeep。
 */
const BIG = '这跟我有什么关系？';
const TAGS = ['重华大孝', '武穆精忠', '尧眉八彩', '舜目重瞳', '精卫填海', '愚公移山', '完璧归赵', '伯乐相马'];

const S13: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 20) * 71) / 124));

  const drift = COMP.danmakuDrift(f, 0, 30);
  const textOut = FN.p(f, 30, 34, EASE.IN);

  // LW-BLOCK-SLAM：从 (+260,+180) 撞入，scale 1.6→1.0，IMPACT 8f
  const slam = spring({ frame: f - 30, fps: 30, config: SP.IMPACT });
  const blockX = 960 + 260 * (1 - slam);
  const blockY = 540 + 180 * (1 - slam);

  const shake = CAM.shakeImpact(f, 30);

  // 碎片 → 标签：44–56 同位 crossfade；52–60 只收纸屑，标签保持到镜尾
  const fragOut = FN.p(f, 52, 60, EASE.IN);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake.x}px, ${shake.y}px)` }}>
        <Plate src="longwenbiamying/frames/G02-v1.jpg" opacity={0.92} scale={1.02} />

        {/* 大字弹幕 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 420,
            opacity: 0.92 * (1 - textOut),
            transform: `translate(-50%, -50%) scale(${1 + 0.02 * FN.p(f, 0, 24, EASE.DRIFT)}) ${drift.transform ?? ''}`,
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 92,
            lineHeight: 1,
            letterSpacing: 6,
            color: C.paper,
            whiteSpace: 'nowrap',
          }}
        >
          {BIG}
        </div>

        {/* 四字方块：纸面色，撞入画面中心 */}
        <div
          style={{
            position: 'absolute',
            left: blockX,
            top: blockY,
            transformOrigin: '50% 50%',
            transform: `translate(-50%, -50%) scale(${1.6 - 0.6 * slam})`,
            opacity: Math.min(1, Math.max(0, slam * 2)),
          }}
        >
          <PaperCard width={280} height={280} chars="龙文鞭影" layout="grid" charSize={104} />
        </div>

        {/* 30 片纸屑 → 典故标签（同位） */}
        {EL.fragBurst(f, 32, 's13-frag', 30).map((fr, i) => {
          const tagOp = Number(EL.fragToTag(f, 44, 12).opacity ?? 0);
          const size = 10 + random(`s13-frag-size-${i}`) * 10;
          const tag = TAGS[i % TAGS.length];
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 960 + fr.x - 66,
                top: 420 + fr.y - 19,
                width: 132,
                height: 38,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `rotate(${fr.rot}deg)`,
                opacity: fr.opacity,
              }}
            >
              {/* 纸屑 */}
              <div
                style={{
                  position: 'absolute',
                  left: 66 - size / 2,
                  top: 19 - size / 2,
                  width: size,
                  height: size,
                  background: C.paper,
                  opacity: (1 - tagOp) * 0.92 * (1 - fragOut),
                }}
              />
              {/* 典故标签 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: C.paper,
                  boxShadow: `2px 2px 0 0 ${C.paperDeep}`,
                  opacity: tagOp,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: fontFamilies.serif,
                  fontWeight: 700,
                  fontSize: 19,
                  color: C.ink,
                  letterSpacing: 1,
                }}
              >
                {tag}
              </div>
            </div>
          );
        })}

        <DustField seed="s13-dust" count={18} goldRatio={0.35} wind={1.2} blend="screen" opacity={0.8} />
      </div>
      <CaptionInk cue="s20" />
    </AbsoluteFill>
  );
};

export default S13;
