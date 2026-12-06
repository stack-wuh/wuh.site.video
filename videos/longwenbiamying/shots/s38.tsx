/* 镜 38 · 书名安静地留在黑里 · 局部帧 [0,180) · 180f（v2 4 分钟版）（全片 F1710–1800）
 *
 * 分层（§6.1 映射 33 镜的 23 镜口径）：
 *   G02 暖黑空场（左上柔光、暗纸纹，非纯黑）
 *   X 竖排片名《龙文鞭影》（T0b：Serif 700 / 144px / 字间 14px / 单列 / x=960 / 首字顶 y=168）
 *     副标「明代启蒙读物·中国典故索引」（Sans 400 / 32px / muted，逐字淡入 16f）
 *     片名后的金辉（局部静态 radial + GLOW 呼吸）+ 8 颗金尘 + 静态纸纹
 *
 * 入场 fade 14f / 出镜 fade 16f 由 ShotShell 负责（§3.2 B23-B24），本文件不自叠转场遮罩。
 *
 * Lead 2026-11-29 裁定：storyboard s23 字幕列为「（无字幕，书名即信息）」→ **不渲染 CaptionInk**、
 * 不自造字幕；caption-cues 跳过 s23。末帧若 ShotShell 不叠纸纹，本文件补一层**静态**纸纹
 * （repeating-linear-gradient，不改 bg 色、非 #000，2–4% 浓度）。
 *
 * 关键帧：14/20/26/32 四字逐字 INK-REVEAL（每字 6f，末字 38 落定 = 锚 1748）；
 * 42–58 副标逐字淡入（16f）；GLOW amp0.4 / 90f；BREATHE amp0.5；74–90 fade（ShotShell）。
 * seed：s23-dust / s23-glow-phase（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { fontFamilies } from '../../../brand/tokens';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, EASE, EL, FN } from '../motion-tokens';

/** 竖排片名：中心 x=960 / 首字顶 y=168（art-direction §3.3 终场锚点） */
const TITLE = { x: 960, top: 168, size: 144, gap: 14, chars: ['龙', '文', '鞭', '影'] as const };

/** 副标（画面原文） */
const SUBTITLE = '明代启蒙读物·中国典故索引';
const SUB_TOP = 840;

const S23: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(89, Math.max(0, ((rawFrame - 20) * 89) / 142));

  // 微推 1.000→1.020（§4 s23 行：amp0.3，Slow）
  const push = FN.p(frame, 0, 90, EASE.SLOW);
  const cam = { scale: 1 + 0.02 * push, x: 0, y: 0, rot: 0 };

  // GLOW amp0.4 / 90f（片名后的金辉，呼吸而非闪烁）
  const glow = FN.glow(frame, 90).opacity;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        <Plate src="longwenbiamying/frames/G02-v1.jpg" />
      </CameraRig>

      {/* 片名后的金辉（局部静态 radial，bloom；GLOW 只调 opacity） */}
      <LightWash mode="bloom" color="gold" from={[960, 470]} width={330} opacity={0.15 * glow} blur={34} />

      {/* 竖排四字：逐字 INK-REVEAL（自上而下墨迹遮罩，无 blur） */}
      <div
        style={{
          position: 'absolute',
          left: TITLE.x,
          top: TITLE.top,
          width: TITLE.size,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: TITLE.gap,
          transform: 'translateX(-50%)',
          ...FN.breathe(frame),
        }}
      >
        {TITLE.chars.map((ch, i) => (
          <span
            key={ch}
            style={{
              width: TITLE.size,
              height: TITLE.size,
              fontFamily: fontFamilies.serif,
              fontWeight: 700,
              fontSize: TITLE.size,
              lineHeight: 1,
              letterSpacing: 0,
              textAlign: 'center',
              color: C.paper,
              ...EL.inkReveal(frame, 14 + i * 6, 6),
            }}
          >
            {ch}
          </span>
        ))}
      </div>

      {/* 副标：Sans 400 / 32px / muted，42–58f 逐字淡入（每字 5f、错峰 0.8f，总 16f 内） */}
      <div
        style={{
          position: 'absolute',
          left: TITLE.x,
          top: SUB_TOP,
          transform: 'translateX(-50%)',
          fontFamily: fontFamilies.sans,
          fontWeight: 400,
          fontSize: 32,
          lineHeight: 1,
          letterSpacing: '0.02em',
          color: C.muted,
          whiteSpace: 'pre',
        }}
      >
        {SUBTITLE.split('').map((ch, i) => (
          <span key={`${ch}-${i}`} style={{ display: 'inline-block', opacity: FN.p(frame, 42 + i * 0.8, 47 + i * 0.8, EASE.INKOUT) }}>
            {ch}
          </span>
        ))}
      </div>

      {/* 静态纸纹：黑场 2–4% 纸纹（不改 bg、非 #000；ShotShell 只叠 bgLift 渐变） */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      {/* DUST-4：8 颗，金 0.45（黑场只有 paper 与 gold，零朱） */}
      <DustField seed="s23-dust" count={8} goldRatio={0.45} wind={0.4} blend="screen" opacity={0.55} />

      {/* 无字幕：storyboard s23「（无字幕，书名即信息）」；四字底 786，落定后安静停留至 74f */}
    </AbsoluteFill>
  );
};

export default S23;
