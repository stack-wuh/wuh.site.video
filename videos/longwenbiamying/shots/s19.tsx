/* 镜 21 · 四字背后，是一个人的一生 · 局部帧 [0,150) · 150f
 *
 * 分层：G04a 刻本页（满幅底图）+ 缓慢推（1→1.025）
 *       → PortraitSketch 舜（线稿，居中 960,540，size 380，藏在四字后）
 *       → 四字「重华大孝」2×2 纸卡（右列「重华」/ 左列「大孝」，Serif 700 / 120px，中缝 x=960）
 *       → 30–60 中缝裂开（左右各 ±90px、±2°）露出小像
 *       → 70–110 叠右 1/3 暖纸现代 UI 卡（短视频标题「孝」+ 播放条 + 点赞数字，全代码、无 logo）
 *       → 112–146 现代层淡出，只剩裂开的两半字与舜像。
 * 0f 硬切（入 cut）；出镜 cut 由 ShotShell 负责，本文件不画转场遮罩。
 *
 * 关键帧：12–30 中缝线自上而下生长；30–60 裂开；36–64 小像自中缝淡入（COMP.portraitFade）；
 * 70–110 现代 UI 升起；112–146 UI 淡出；150 尾帧：裂字 + 小像，现代层已无。
 * seed：s21-dust（DustField）；小像/裂字无随机。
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

/** 四字纸卡：两列竖排，列宽 200、高 320、Serif 700 / 120px；中缝恰在 x=960 */
const CARD = { w: 200, h: 320, charSize: 120, y: 540, off: 100 } as const;
/** 中缝线：起止 y，2px */
const SEAM = { x: 960, top: 384, bottom: 696 } as const;
/** 现代 UI 卡：右 1/3（x 1320..1880），暖纸色 */
const UI = { x: 1320, y: 140, w: 560, h: 800 } as const;

const S21: FC = () => {
  const f = useCurrentFrame();

  // 整镜慢推（origin 画面中心，裂字对称轴不漂）
  const push = FN.p(f, 0, 150, EASE.SLOW);
  const scale = 1 + 0.025 * push;

  // 30–60 裂开；36–64 小像自中缝淡入
  const splitQ = FN.p(f, 30, 60, EASE.SLOW);
  const portrait = COMP.portraitFade(f, 36, 28);

  // 中缝线：12–30 自上而下生长，裂开后隐去
  const seamQ = FN.p(f, 12, 30, EASE.INKOUT);
  const seamLen = SEAM.bottom - SEAM.top;

  // 现代层：70 升起、112–146 淡出
  const uiIn = COMP.uiSlide(f, 70);
  const uiOut = FN.p(f, 112, 146, EASE.IN);
  const uiOpacity = Number(uiIn.opacity ?? 0) * (1 - uiOut);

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

        {/* 舜：线稿，藏在四字后，从中缝透出 */}
        <div style={{ position: 'absolute', left: 960, top: 540, transform: 'translate(-50%, -50%)' }}>
          <PortraitSketch variant="shun" size={380} opacity={Number(portrait.opacity ?? 0)} style={portrait} />
        </div>

        {/* 四字 2×2：右列「重华」、左列「大孝」，列距 200（中缝 x=960） */}
        <div
          style={{
            position: 'absolute',
            left: 960 + CARD.off,
            top: CARD.y,
            transform: `translateX(${90 * splitQ}px) rotate(${2 * splitQ}deg)`,
          }}
        >
          <PaperCard width={CARD.w} height={CARD.h} chars="重华" layout="column" charSize={CARD.charSize} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 960 - CARD.off,
            top: CARD.y,
            transform: `translateX(${-90 * splitQ}px) rotate(${-2 * splitQ}deg)`,
          }}
        >
          <PaperCard width={CARD.w} height={CARD.h} chars="大孝" layout="column" charSize={CARD.charSize} />
        </div>

        {/* 中缝：2px 竖线，生长后随裂开隐去（裂缝的“预告”） */}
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

        {/* 现代界面：右 1/3 暖纸 UI 卡（全代码、无 logo、无头像） */}
        <div
          style={{
            position: 'absolute',
            left: UI.x,
            top: UI.y,
            width: UI.w,
            height: UI.h,
            borderRadius: 12,
            background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paper} 72%, ${C.paperDeep} 100%)`,
            border: `1px solid ${alpha(C.ink, 0.1)}`,
            boxShadow: `0 26px 46px ${alpha(C.ink, 0.18)}`,
            overflow: 'hidden',
            opacity: uiOpacity,
            transform: uiIn.transform,
          }}
        >
          {/* 顶栏：平台说明 + 三个墨点 */}
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 32,
              fontFamily: fontFamilies.sans,
              fontWeight: 400,
              fontSize: 15,
              letterSpacing: 1,
              color: alpha(C.ink, 0.48),
            }}
          >
            短视频
          </div>
          <div style={{ position: 'absolute', right: 44, top: 40, display: 'flex', gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 6, height: 6, borderRadius: 3, background: alpha(C.ink, 0.3) }} />
            ))}
          </div>

          {/* 标题「孝」 */}
          <div
            style={{
              position: 'absolute',
              left: 40,
              top: 96,
              fontFamily: fontFamilies.serif,
              fontWeight: 700,
              fontSize: 104,
              lineHeight: 1,
              letterSpacing: 4,
              color: alpha(C.ink, 0.86),
            }}
          >
            孝
          </div>
          <div
            style={{
              position: 'absolute',
              left: 46,
              top: 226,
              fontFamily: fontFamilies.sans,
              fontWeight: 400,
              fontSize: 15,
              letterSpacing: 0.5,
              color: alpha(C.ink, 0.46),
            }}
          >
            重华大孝 · 第 04 条
          </div>
          <div style={{ position: 'absolute', left: 44, right: 44, top: 286, height: 1, background: alpha(C.ink, 0.08) }} />

          {/* 视频画面：这一条典故的短视频封面（舜像 + 竖排四字 + 一行白话 + 播放键），全代码 */}
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 310,
              width: 472,
              height: 250,
              borderRadius: 6,
              overflow: 'hidden',
              background: `linear-gradient(168deg, ${C.paper} 0%, ${C.paperDeep} 100%)`,
              border: `1px solid ${alpha(C.ink, 0.16)}`,
              boxShadow: `inset 0 1px 0 ${alpha(C.paper, 0.8)}, 0 6px 14px ${alpha(C.ink, 0.12)}`,
            }}
          >
            <div style={{ position: 'absolute', left: 10, top: 24 }}>
              <PortraitSketch variant="shun" size={188} opacity={0.9} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: 292,
                top: 26,
                writingMode: 'vertical-rl',
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: 38,
                lineHeight: 1,
                letterSpacing: 7,
                color: alpha(C.ink, 0.84),
              }}
            >
              重华大孝
            </div>
            <div
              style={{
                position: 'absolute',
                left: 168,
                top: 214,
                fontFamily: fontFamilies.sans,
                fontSize: 15,
                letterSpacing: 0.5,
                color: alpha(C.ink, 0.5),
              }}
            >
              舜，孝感动天
            </div>
            {/* 播放键：墨圆 + 纸色三角 */}
            <div
              style={{
                position: 'absolute',
                left: 380,
                top: 104,
                width: 44,
                height: 44,
                borderRadius: 22,
                background: alpha(C.ink, 0.58),
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 17,
                  top: 13,
                  width: 0,
                  height: 0,
                  borderTop: '9px solid transparent',
                  borderBottom: '9px solid transparent',
                  borderLeft: `15px solid ${C.paper}`,
                }}
              />
            </div>
          </div>

          {/* 播放条：底轨 + 已播段 + 把头 */}
          <div style={{ position: 'absolute', left: 44, right: 44, top: 640, height: 3, borderRadius: 2, background: alpha(C.ink, 0.14) }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: '42%', height: '100%', borderRadius: 2, background: alpha(C.ink, 0.55) }} />
            <div
              style={{
                position: 'absolute',
                left: '42%',
                top: 3 / 2,
                width: 11,
                height: 11,
                marginLeft: -5.5,
                marginTop: -5.5,
                borderRadius: 6,
                background: alpha(C.ink, 0.78),
              }}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 656,
              fontFamily: fontFamilies.sans,
              fontSize: 12,
              color: alpha(C.ink, 0.4),
            }}
          >
            00:08
          </div>
          <div
            style={{
              position: 'absolute',
              right: 44,
              top: 656,
              fontFamily: fontFamilies.sans,
              fontSize: 12,
              color: alpha(C.ink, 0.4),
            }}
          >
            00:21
          </div>

          {/* 点赞：代码画的墨色小心 + 数字（无图标库、无 logo） */}
          <svg width={18} height={16} viewBox="0 0 18 16" style={{ position: 'absolute', left: 44, top: 722 }} aria-hidden>
            <path
              d="M9 15 C 4 11 2 8.5 2 6 C 2 3.6 4 2 6 2 C 7.4 2 8.5 2.9 9 4 C 9.5 2.9 10.6 2 12 2 C 14 2 16 3.6 16 6 C 16 8.5 14 11 9 15 Z"
              fill={alpha(C.ink, 0.55)}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 720,
              fontFamily: fontFamilies.sans,
              fontWeight: 400,
              fontSize: 13,
              color: alpha(C.ink, 0.45),
            }}
          >
            点赞
          </div>
          <div
            style={{
              position: 'absolute',
              left: 108,
              top: 716,
              fontFamily: fontFamilies.sans,
              fontWeight: 700,
              fontSize: 19,
              letterSpacing: 0.5,
              color: alpha(C.ink, 0.72),
            }}
          >
            2.4 万
          </div>
        </div>
      </div>

      <DustField seed="s21-dust" count={8} goldRatio={0.12} wind={0.5} blend="multiply" opacity={0.55} />
      <CaptionInk cue="s19" />
    </AbsoluteFill>
  );
};

export default S21;