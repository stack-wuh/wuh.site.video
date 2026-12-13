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
import { AbsoluteFill, useCurrentFrame } from 'remotion';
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

/** 老电视：右半幅，屏幕内为戏台；屏幕内坐标以屏幕左上角为原点（screen 内层 824×700） */
const TV = { x: 1024, y: 158, w: 848, h: 724, pad: 12 } as const;
const STAGE = { floor: 512 } as const;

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
            boxShadow: `0 30px 56px ${alpha(C.ink, 0.34)}, inset 0 0 0 1px ${alpha(C.ink, 0.45)}`,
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
            {/* 后墙：中心一点暖光 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `radial-gradient(120% 92% at 50% 40%, ${alpha(C.bgLift, 0.85)} 0%, ${alpha(C.bg, 0.98)} 70%)`,
              }}
            />
            {/* 台面 + 台口线 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: STAGE.floor,
                bottom: 0,
                background: `linear-gradient(180deg, ${alpha(C.ink, 0.34)} 0%, ${alpha(C.bg, 0.94)} 100%)`,
              }}
            />
            <div style={{ position: 'absolute', left: 0, right: 0, top: STAGE.floor, height: 1, background: alpha(C.ink, 0.5) }} />

            {/* 两侧布幔：竖褶 + 下摆压暗 */}
            {[0, 1].map((side) => (
              <div
                key={side}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  [side === 0 ? 'left' : 'right']: 0,
                  width: 118,
                  background: `linear-gradient(${side === 0 ? 90 : 270}deg, ${alpha(C.bg, 0.94)} 0%, ${alpha(C.ink, 0.6)} 34%, ${alpha(C.accent, 0.2)} 62%, ${alpha(C.bg, 0.94)} 100%)`,
                }}
              >
                {[30, 66, 96].map((x) => (
                  <div key={x} style={{ position: 'absolute', top: 0, bottom: 0, left: x, width: 2, background: alpha(C.ink, 0.3) }} />
                ))}
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 104, height: 14, background: alpha(C.ink, 0.32) }} />
              </div>
            ))}

            {/* 灯笼一左一右（gold 只当光，不画灯骨） */}
            {[172, 648].map((x) => (
              <div key={x} style={{ position: 'absolute', left: x, top: 104, width: 52, height: 52 }}>
                <div style={{ position: 'absolute', inset: -28, borderRadius: 60, background: alpha(C.gold, 0.24), filter: 'blur(20px)' }} />
                <div style={{ position: 'absolute', left: 15, top: 15, width: 22, height: 22, borderRadius: 11, background: alpha(C.gold, 0.6) }} />
              </div>
            ))}

            {/* 将（持枪）与卒（跪）：纯剪影 */}
            <div style={{ position: 'absolute', left: 296, top: STAGE.floor - 14, width: 232, height: 26, background: alpha(C.ink, 0.55), filter: 'blur(10px)', borderRadius: '50%' }} />
            <div style={{ position: 'absolute', left: 470, top: 208, width: 3, height: 306, background: alpha(C.ink, 0.82), transform: 'rotate(10deg)', transformOrigin: '50% 100%' }} />
            <div style={{ position: 'absolute', left: 336, top: 302, width: 148, height: 210, background: alpha(C.ink, 0.88), clipPath: 'polygon(50% 0%, 86% 100%, 14% 100%)' }} />
            <div style={{ position: 'absolute', left: 344, top: 330, width: 12, height: 96, borderRadius: 6, background: alpha(C.ink, 0.86), transform: 'rotate(-9deg)' }} />
            <div style={{ position: 'absolute', left: 462, top: 330, width: 12, height: 96, borderRadius: 6, background: alpha(C.ink, 0.86), transform: 'rotate(9deg)' }} />
            <div style={{ position: 'absolute', left: 386, top: 264, width: 38, height: 38, borderRadius: 19, background: alpha(C.ink, 0.9) }} />
            <div style={{ position: 'absolute', left: 372, top: 246, width: 66, height: 14, borderRadius: 3, background: alpha(C.ink, 0.92) }} />
            <div style={{ position: 'absolute', left: 402, top: 210, width: 4, height: 38, background: alpha(C.accent, 0.55) }} />

            <div style={{ position: 'absolute', left: 588, top: STAGE.floor - 10, width: 156, height: 20, background: alpha(C.ink, 0.45), filter: 'blur(9px)', borderRadius: '50%' }} />
            <div style={{ position: 'absolute', left: 608, top: 404, width: 116, height: 108, background: alpha(C.ink, 0.8), clipPath: 'polygon(18% 0%, 82% 0%, 100% 100%, 0% 100%)' }} />
            <div style={{ position: 'absolute', left: 640, top: 374, width: 34, height: 34, borderRadius: 17, background: alpha(C.ink, 0.82) }} />
            <div style={{ position: 'absolute', left: 632, top: 358, width: 50, height: 12, borderRadius: 2, background: alpha(C.ink, 0.84) }} />

            {/* 台字（港式字幕条） */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 566,
                textAlign: 'center',
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: 36,
                letterSpacing: 10,
                color: alpha(C.paper, 0.95),
                textShadow: `0 2px 0 ${alpha(C.bg, 0.85)}`,
              }}
            >
              精忠报国
            </div>

            {/* 扫描线 + 暗角 + 换台闪光 */}
            <div style={{ position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, ${alpha(C.ink, 0.07)} 0 1px, transparent 1px 3px)`, opacity: 0.7 }} />
            <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(110% 100% at 50% 45%, transparent 52%, ${alpha(C.bg, 0.6)} 100%)` }} />
            <div style={{ position: 'absolute', inset: 0, background: alpha(C.paper, 1), opacity: 0.16 * (1 - tvOn) }} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${96 * tvScan + 2}%`,
                height: 3,
                background: alpha(C.paper, 0.55),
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