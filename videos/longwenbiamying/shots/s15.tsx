import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, DATA, EASE, EL, FN } from '../motion-tokens';

/**
 * s11 · 72f · 792–864「两千来条，经史子集、神话传说、名人轶事，全塞进四字格里」
 *
 * 分层：G03 纸（底图）→ X 四字句网格（0.16 淡入铺满）→ 四个抽屉（经/史/子/集，14/24/34/44 依次弹出）
 *       → 中央「2000」（Sans 700 · 150px · tabular-nums，28–64 低位先停，56 落定 SLAM）。
 * 运镜：CAM-CRANE 拉镜 1.22→1.00 + y +12→0（8–54）。
 * 资产：G03-v1.jpg、无缺口；抽屉/网格/数字全代码。
 * 转场：入 dipP 12 / 出 dipP 12，归 ShotShell。
 */
const DRAWERS = ['经', '史', '子', '集'];
const PHRASES = [
  '重华大孝',
  '武穆精忠',
  '尧眉八彩',
  '舜目重瞳',
  '精卫填海',
  '愚公移山',
  '完璧归赵',
  '班门弄斧',
  '守株待兔',
  '画蛇添足',
  '伯乐相马',
  '孟母三迁',
];

const S11: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 18) * 71) / 174));

  // CAM-CRANE：1.22 → 1.00，y +12 → 0
  const camQ = FN.p(f, 8, 54, EASE.SLOW);
  const camScale = 1 + 0.22 * (1 - camQ);
  const camY = 12 * (1 - camQ);

  // 2000：四位定宽数字（低位先停）
  const digits = DATA.numOdoDigits(f, 28, 2000);
  const numIn = FN.p(f, 26, 32, EASE.INKOUT);
  const slam = DATA.numSlam(f, 56);

  const gridX = [320, 760, 1200, 1640];
  const gridY = [200, 560, 880];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${camScale}) translateY(${camY}px)`, transformOrigin: '50% 50%' }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

        {/* 四字句网格：2×2 字块，0.16 铺满（按格错峰 1f） */}
        {gridX.map((gx) =>
          gridY.map((gy, ri) => {
            const idx = gridX.indexOf(gx) * 3 + ri;
            return (
              <div
                key={`${gx}-${gy}`}
                style={{
                  position: 'absolute',
                  left: gx,
                  top: gy,
                  transform: 'translate(-50%, -50%)',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  fontFamily: fontFamilies.serif,
                  fontWeight: 700,
                  fontSize: 44,
                  lineHeight: 1.15,
                  color: C.ink,
                  ...EL.gridFill(f, 20, idx),
                }}
              >
                {PHRASES[idx].split('').map((ch, ci) => (
                  <span key={ci}>{ch}</span>
                ))}
              </div>
            );
          }),
        )}

        {/* 四个抽屉 */}
        {DRAWERS.map((label, i) => {
          const start = 14 + i * 10;
          const pop = EL.drawerPop(f, start, 1);
          const x = 960 + (i - 1.5) * 290;
          return (
            <div key={label} style={{ position: 'absolute', left: x, top: 320, transform: 'translate(-50%, -50%)' }}>
              {/* 抽屉槽（深一格） */}
              <div
                style={{
                  position: 'absolute',
                  left: -125,
                  top: -55,
                  width: 250,
                  height: 110,
                  background: C.paperMuted,
                  boxShadow: `inset 0 6px 10px ${alpha(C.ink, 0.16)}`,
                }}
              >
                {[0, 1, 2].map((k) => (
                  <div
                    key={k}
                    style={{
                      position: 'absolute',
                      left: 14,
                      right: 14,
                      top: 20 + k * 18,
                      height: 5,
                      background: alpha(C.ink, 0.12),
                    }}
                  />
                ))}
              </div>
              {/* 抽屉面：向下弹出 22px */}
              <div style={{ position: 'absolute', left: -125, top: -55, transform: `translateY(${pop.y}px)` }}>
                <PaperCard width={250} height={110} layout="row" style={{ left: 0, top: 0, boxShadow: `0 ${6 + 10 * pop.shadow}px 0 0 ${C.paperDeep}, 0 14px 18px ${alpha(C.ink, 0.14)}` }}>
                  <span style={{ fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 46, color: C.ink }}>{label}</span>
                </PaperCard>
                {/* 拉手 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 95,
                    top: 48,
                    width: 60,
                    height: 12,
                    borderRadius: 6,
                    background: alpha(C.ink, 0.25),
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* 中央 2000 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 712,
            transform: `translate(-50%, -50%) ${slam.transform ?? ''}`,
            opacity: numIn,
            display: 'flex',
            fontFamily: fontFamilies.sans,
            fontWeight: 700,
            fontSize: 150,
            lineHeight: 1,
            color: C.ink,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {digits.map((d, i) => (
            <span key={i} style={{ display: 'inline-block', width: '0.62em', textAlign: 'center' }}>
              {d}
            </span>
          ))}
        </div>

        <DustField seed="s11-dust" count={10} goldRatio={0.15} wind={0.8} blend="multiply" />
      </div>
      <CaptionInk cue="s15" />
    </AbsoluteFill>
  );
};

export default S11;
