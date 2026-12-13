/* 镜 22 · 四个字，也是一个人的一生 · 局部帧 [0,165) · 165f
 *
 * 分层：G04a 刻本页（满幅底图）+ 整镜慢推 1.00→1.04
 *       → PortraitSketch 岳飞（线稿，居中 960,540，size 380，藏在四字后）
 *       → 四字「武穆精忠」2×2 纸卡（右列「武穆」/ 左列「精忠」，Serif 700 / 120px，中缝 x=960）
 *       → 20–50 中缝裂开（±90px、±2°）露出小像
 *       → 右半幅常驻一台老电视（全代码：暗场戏台 + 两侧布幔 + 灯笼 + 将/卒剪影 + 台字「精忠报国」），
 *         96–124 换台闪亮过一次扫描线后常亮——影射「看过的古装剧」，给右半幅内容而非一块暗布。
 * 颜色纪律：屏幕内只用 C.bg / C.bgLift / C.ink / C.accent / C.gold / C.paper 叠层（不引内联 hex）。
 * 0f 硬切（入 cut）；出镜 dipD 10f 由 ShotShell 负责，本文件不画转场遮罩。
 *
 * 关键帧：10–22 中缝线生长；20–50 裂开；26–56 岳飞像淡入；96–124 换台闪亮（扫描线过屏）；
 * 165 尾帧：裂字 + 岳飞像 + 右半幅电视常亮。
 * seed：s22-dust（DustField）；屏幕/裂字无随机。
 */
import type { FC } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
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

/** 老电视：右 1/3（x 1284..1880），屏幕内为戏台；屏内元素用百分比定位（自动随尺寸缩放） */
const TV = { x: 1284, y: 292, w: 596, h: 484, pad: 9 } as const;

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

  // 换台：96–124 亮起（扫描线 96–112 自上而下过一次），之后常亮
  const tvOn = FN.p(f, 96, 124, EASE.IN);
  const tvScan = FN.p(f, 96, 112, EASE.IN);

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

        {/* 右半幅：一台老电视，正在放「精忠报国」的戏（全代码、无 logo、无片名） */}
        <div
          style={{
            position: 'absolute',
            left: TV.x,
            top: TV.y,
            width: TV.w,
            height: TV.h,
            borderRadius: 10,
            padding: TV.pad,
            background: `linear-gradient(180deg, ${alpha(C.bgLift, 1)} 0%, ${alpha(C.bg, 1)} 100%)`,
            boxShadow: `0 26px 50px ${alpha(C.ink, 0.32)}, inset 0 0 0 1px ${alpha(C.ink, 0.45)}`,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: 4,
              overflow: 'hidden',
              background: C.bg,
            }}
          >
            {/* 画面：古装剧剧照（T01 静帧，低饱和暖灰）；遮幅/扫描线/台字由代码叠 */}
            <Img
              src={staticFile('longwenbiamying/elements/T01-v1.jpg')}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {/* 顶光外的压暗 + 上下渐隐，让将军的亮部留在画面里 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `radial-gradient(76% 68% at 46% 40%, transparent 38%, ${alpha(C.bg, 0.52)} 100%)`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(180deg, ${alpha(C.bg, 0.34)} 0%, transparent 20%, transparent 72%, ${alpha(C.bg, 0.6)} 100%)`,
              }}
            />

            {/* 台字（港式字幕条） */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '77%',
                textAlign: 'center',
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: 25,
                letterSpacing: 8,
                color: alpha(C.paper, 0.96),
                textShadow: `0 2px 0 ${alpha(C.bg, 0.9)}`,
              }}
            >
              精忠报国
            </div>

            {/* 上下遮幅 + 画面颗粒在扫描线层里 */}
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 6, background: alpha(C.bg, 0.92) }} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: alpha(C.bg, 0.92) }} />

            {/* 扫描线 + 暗角 + 换台闪光 */}
            <div style={{ position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, ${alpha(C.ink, 0.06)} 0 1px, transparent 1px 3px)`, opacity: 0.6 }} />
            <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(112% 100% at 50% 46%, transparent 48%, ${alpha(C.bg, 0.62)} 100%)` }} />
            <div style={{ position: 'absolute', inset: 0, background: alpha(C.paper, 1), opacity: 0.16 * (1 - tvOn) }} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${96 * tvScan + 2}%`,
                height: 2,
                background: alpha(C.paper, 0.6),
                opacity: 4 * tvScan * (1 - tvScan),
                filter: 'blur(1px)',
              }}
            />
          </div>
        </div>
      </div>

      <DustField seed="s22-dust" count={8} goldRatio={0.15} wind={0.5} blend="multiply" opacity={0.55} />
      <CaptionInk cue="s20" />
    </AbsoluteFill>
  );
};

export default S22;