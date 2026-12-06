/* 镜 22 · 四个字，也是一个人的一生 · 局部帧 [0,165) · 165f
 *
 * 分层：G04a 刻本页（满幅底图）+ 整镜慢推 1.00→1.04
 *       → PortraitSketch 岳飞（线稿，居中 960,540，size 380，藏在四字后）
 *       → 四字「武穆精忠」2×2 纸卡（右列「武穆」/ 左列「精忠」，Serif 700 / 120px，中缝 x=960）
 *       → 20–50 中缝裂开（±90px、±2°）露出小像 → 100–154 右侧戏台幕布自上下落。
 * 幕布：全代码 SVG（暗褐半透明布幔 + 4 条褶皱线 + 波浪下缘），左缘落在 x=960，
 *       落定后恰好遮住小像右半（遮住一半），下缘停在 y≈850，给字幕留出纸带。
 * 颜色纪律：布幔以 C.ink / C.accent 叠层近似「红幕退暗褐」（不引内联 hex）。
 * 0f 硬切（入 cut）；出镜 dipD 10f 由 ShotShell 负责，本文件不画转场遮罩。
 *
 * 关键帧：10–22 中缝线生长；20–50 裂开；26–56 岳飞像淡入；100–154 幕布落下（EASE-IN + 6px 余沉）；
 * 165 尾帧：幕布落定，小像被遮一半。
 * seed：s22-dust（DustField）；幕布/裂字无随机。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { PortraitSketch } from '../components/PortraitSketch';
import { alpha } from '../components/ink';
import { C, COMP, EASE, FN } from '../motion-tokens';

const CARD = { w: 200, h: 320, charSize: 120, y: 540, off: 100 } as const;
const SEAM = { x: 960, top: 384, bottom: 696 } as const;

/** 幕布：自 x=960 到画框右缘，落下后下缘在 y≈838..862（波浪） */
const CURTAIN_PATH =
  'M 960 0 L 1920 0 L 1920 836 C 1820 862 1720 826 1620 848 C 1520 870 1420 830 1320 852 ' +
  'C 1220 874 1120 834 1020 856 C 990 863 972 846 960 838 Z';
const CURTAIN_FALL = -1120;
const CURTAIN_FOLDS = [1080, 1270, 1460, 1650, 1840] as const;

const S22: FC = () => {
  const f = useCurrentFrame();

  // 整镜慢推 1.00→1.04
  const push = FN.p(f, 0, 165, EASE.SLOW);
  const scale = 1 + 0.04 * push;

  // 20–50 裂开；26–56 小像淡入
  const splitQ = FN.p(f, 20, 50, EASE.SLOW);
  const portrait = COMP.portraitFade(f, 26, 30);

  // 中缝线：10–22 自上而下生长，裂开后隐去
  const seamQ = FN.p(f, 10, 22, EASE.INKOUT);
  const seamLen = SEAM.bottom - SEAM.top;

  // 幕布：100–140 加速下落，140–154 再沉 6.7px 后收住（连续曲线，无跳帧）
  const fall = FN.p(f, 100, 140, EASE.IN);
  const over = 0.006 * Math.sin(Math.PI * FN.p(f, 140, 154, EASE.SLOW));
  const curtainQ = fall + (f >= 140 ? over : 0);
  const curtainDy = CURTAIN_FALL * (1 - curtainQ);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '50% 50%' }}>
        <Plate src="longwenbiamying/frames/G04a-v1.jpg" />

        {/* 小像后的极淡纸光（gold 只当光） */}
        <LightWash
          mode="bloom"
          color="gold"
          from={[960, 540]}
          width={250}
          opacity={0.1 * Number(portrait.opacity ?? 0)}
          blur={34}
        />

        {/* 岳飞：线稿，藏在四字后 */}
        <div style={{ position: 'absolute', left: 960, top: 540, transform: 'translate(-50%, -50%)' }}>
          <PortraitSketch variant="yue" size={380} opacity={Number(portrait.opacity ?? 0)} style={portrait} />
        </div>

        {/* 四字 2×2：右列「武穆」、左列「精忠」 */}
        <div
          style={{
            position: 'absolute',
            left: 960 + CARD.off,
            top: CARD.y,
            transform: `translateX(${90 * splitQ}px) rotate(${2 * splitQ}deg)`,
          }}
        >
          <PaperCard width={CARD.w} height={CARD.h} chars="武穆" layout="column" charSize={CARD.charSize} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 960 - CARD.off,
            top: CARD.y,
            transform: `translateX(${-90 * splitQ}px) rotate(${-2 * splitQ}deg)`,
          }}
        >
          <PaperCard width={CARD.w} height={CARD.h} chars="精忠" layout="column" charSize={CARD.charSize} />
        </div>

        {/* 中缝 2px 竖线 */}
        <div
          style={{
            position: 'absolute',
            left: SEAM.x - 1,
            top: SEAM.top,
            width: 2,
            height: seamLen * seamQ,
            background: alpha(C.ink, 0.16),
            opacity: 1 - splitQ,
          }}
        />

        {/* 戏台幕布：右侧暗褐布幔，自上落下遮住小像右半 */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} aria-hidden>
          <defs>
            <clipPath id="s22-curtain-clip">
              <path d={CURTAIN_PATH} />
            </clipPath>
            <linearGradient id="s22-fold-shade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={alpha(C.ink, 0)} />
              <stop offset="50%" stopColor={alpha(C.ink, 0.1)} />
              <stop offset="100%" stopColor={alpha(C.ink, 0)} />
            </linearGradient>
          <linearGradient id="s22-edge-shade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={alpha(C.bg, 0)} />
              <stop offset="100%" stopColor={alpha(C.bg, 0.16)} />
            </linearGradient>
          </defs>
          <g transform={`translate(0, ${curtainDy})`}>
            {/* 布身：暖褐（bg 打底 + accent 暖调 + ink 收暗 ≈「红幕退为暗褐」，半透明不透正脸层） */}
            <path d={CURTAIN_PATH} fill={alpha(C.bg, 0.72)} />
            <path d={CURTAIN_PATH} fill={alpha(C.accent, 0.18)} />
            <path d={CURTAIN_PATH} fill={alpha(C.ink, 0.15)} />
            <g clipPath="url(#s22-curtain-clip)">
              {/* 4 条褶皱线：暗线 2px + 亮侧 1px + 布面软影 */}
              {CURTAIN_FOLDS.map((x) => (
                <g key={`fold-${x}`}>
                  <rect x={x - 22} y={0} width={44} height={900} fill="url(#s22-fold-shade)" />
                  <rect x={x} y={0} width={2} height={900} fill={alpha(C.ink, 0.32)} />
                  <rect x={x + 9} y={0} width={1} height={900} fill={alpha(C.accent, 0.2)} />
                </g>
              ))}
              {/* 左缘内影：布幔从画面中心折起 */}
              <rect x={960} y={0} width={64} height={900} fill="url(#s22-fold-shade)" />
              {/* 顶部压暗：幕布在暗处 */}
              <rect x={960} y={0} width={960} height={140} fill={alpha(C.ink, 0.14)} />
            </g>
            {/* 波浪下缘的布边：2px 暗线，收住幕布 */}
            <path
              d="M 1920 836 C 1820 862 1720 826 1620 848 C 1520 870 1420 830 1320 852 C 1220 874 1120 834 1020 856 C 990 863 972 846 960 838"
              fill="none"
              stroke={alpha(C.ink, 0.35)}
              strokeWidth={2}
            />
            {/* 幕布落在纸面上的接触影：左缘外 60px（随布下落） */}
            <rect x={900} y={0} width={60} height={900} fill="url(#s22-edge-shade)" />
          </g>
        </svg>
      </div>

      <DustField seed="s22-dust" count={8} goldRatio={0.15} wind={0.5} blend="multiply" opacity={0.55} />
      <CaptionInk cue="s22" />
    </AbsoluteFill>
  );
};

export default S22;