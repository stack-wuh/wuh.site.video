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
 * s15 · 210f · 2325–2535「两千来条。经史子集，神话传说，名人轶事，全塞进四字格里」
 *
 * 分层：G03 纸（底图）→ X 四字句网格（0.16 淡入铺满）→ 四个抽屉（经/史/子/集，14/24/34/44 依次弹出）
 *       → 中央「2000」（Sans 700 · 150px · tabular-nums）。
 * 运镜：CAM-CRANE 拉镜 1.22→1.00 + y +12→0（8–54）。
 * 资产：G03-v1.jpg、无缺口；抽屉/网格/数字全代码。
 * 转场：入 dipP 12 / 出 dipP 12，归 ShotShell。
 *
 * v2 时长重映射：旧 72f 内容压进 raw 18–192（f = (raw−18)×71/174），窗口外保持首/末帧；210f 不变。
 * P1-D（导播复审：计数噪声）：旧实现 `numOdoDigits` 按位取模、每位独立滚动，中段会拼出 1912/2096
 * 这类乱数，且到收尾才落 2000。现改为**单值单调计数**：1900→2000 只在 f 28–50（raw≈87–141，54f）
 * 内滚完即定格，之后到镜尾恒为 2000（永不过冲）；SLAM 同步落在定格帧 f50。字幕窗（raw 24–186）
 * 后段数字不再自跳。低位数串 1900（四位定宽 tabular-nums），不做按位轮转。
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

  // 2000：单值单调计数 1900→2000（P1：收窄到 f 28–50 内滚完即定格，后段恒 2000，无 2096 过冲）
  const COUNT = { from: 1900, to: 2000, start: 28, end: 50 } as const;
  const countQ = FN.p(f, COUNT.start, COUNT.end, EASE.QUART);
  const countValue = Math.round(COUNT.from + (COUNT.to - COUNT.from) * countQ);
  const digits = String(countValue).padStart(4, '0').split('');
  const numIn = FN.p(f, 26, 32, EASE.INKOUT);
  const slam = DATA.numSlam(f, COUNT.end);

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
