/* 镜 40 · 合上书，封面题签朝上（空白）· 局部帧 [0,165) · 165f（全片 F6840–7005）
 *
 * 分层：暖黑底 C.bg + G03 暗桌面（opacity .12，四周深）+ 静态暗角 + 书下纸色光池
 *   + G12-cutout-v2 新版书封面平放（scale .56 / rotate −4°，中心 960,540，题签空白朝上）
 *   + F05a 白描手（0–40f 自右侧退出画框；暗场转纸色线稿）
 *   + 结尾光扫过题签（96–132 sweep → 120–152 题签定光）。
 * 入场 cut / 出镜 dipD 12f 由 ShotShell 负责，本文件不自叠转场遮罩。
 *
 * 依据：storyboard s23c「中景·正俯；书居中，四周桌面深；封面题签空白居中，最后一帧光扫过」。
 * 手：F05a 原生指向左、腕在右下，scale .72 后指尖落封面右缘 (1080,580)，腕出右/下画框；
 * 暗场用 invert+sepia 把墨线转成暖纸色线稿（黑底场景的「纸色线」语汇，非发光描边），
 * 30–44f 随退出淡出，绝不在题签上停留。
 * 题签几何：G12 抠像实测书体 x701–1337 / y101–1053（2048 坐标），题签中心经 .56 缩放 + −4° 旋转后
 * 落在 (849,492)，结尾定光对准该点。
 *
 * 关键帧：0 手已在书右缘（承接 s39 后的动作）；0–40 手向右下退出（EASE-IN）+ 30–44 淡出；
 * 40–140 书静止（BREATHE amp0.5）+ 光池 10% 常驻；96–132 纸色光带自左上扫过封面；
 * 120–152 题签定光 12% 并保持到尾帧。尾帧：封面题签空白居中，光停在题签上。
 * seed：s40-dust。
 */
import type { FC } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 封面平放：scale .56 / rotate −4°（G12 抠像 2048×1152，书体 636×952 → 356×533） */
const BOOK = { scale: 0.56, rotate: -4 } as const;
/** 题签中心（缩放 + 旋转后实测落点） */
const SLIP = [849, 492] as const;
/** 题签补面（G12 抠像题签内部是透明窗）：纸签外框 + 可见窗（1920 坐标，缩放/旋转前） */
const SLIP_FILL = { left: 710, top: 130, w: 140, h: 650 } as const;
const SLIP_HOLE = { left: 730, top: 145, w: 104, h: 618 } as const;

/** 白描手：F05a scale .72，指尖 native(544,384)·screen(544,384) → 目标 (1080,580) */
const HAND = { scale: 0.72, x: 419.5, y: 152.3 } as const;

const S40: FC = () => {
  const frame = useCurrentFrame();

  // 0–40 手退出：向右下加速离画（EASE-IN），30–44 淡出
  const exit = FN.p(frame, 0, 40, EASE.IN);
  const handX = HAND.x + 340 * exit;
  const handY = HAND.y + 48 * exit;
  const handOut = 1 - FN.p(frame, 30, 44, EASE.INKOUT);

  // 96–132 纸色光带自左上扫过封面；120–152 题签定光（尾帧光在题签上）
  const sweep = FN.p(frame, 96, 132, EASE.SLOW);
  const sweepGlow = 0.13 * Math.sin(Math.PI * sweep);
  const slipLight = 0.14 * FN.p(frame, 120, 152, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 暗桌面：G03 压到 12%（四周深，保留纸纤维读感） */}
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={0.12} scale={1.05} />

      {/* 书下光池（静态）+ 暗角：书从暗桌里浮出来，题签最亮 */}
      <LightWash mode="bloom" color="paper" from={[960, 545]} width={720} opacity={0.1} blur={96} />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: `radial-gradient(ellipse 980px 760px at 50% 49%, transparent 42%, ${alpha(C.bg, 0.62)} 78%, ${alpha(C.bg, 0.88)} 100%)`,
        }}
      />

      {/* 书：G12 封面抠像平放（题签空白朝上），BREATHE 常驻 */}
      <AbsoluteFill style={FN.breathe(frame)}>
        {/* 接触阴影：书底沿一圈（暗桌也能读出书压着桌面） */}
        <div
          style={{
            position: 'absolute',
            left: 960 - 210,
            top: 812,
            width: 420,
            height: 54,
            borderRadius: '50%',
            backgroundColor: C.bg,
            opacity: 0.62,
            filter: 'blur(24px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `scale(${BOOK.scale}) rotate(${BOOK.rotate}deg)`,
          }}
        >
          {/* 题签补面：G12 抠像题签内部为透明窗，先铺一张空白旧纸签（题签空白朝上母题） */}
          <div
            style={{
              position: 'absolute',
              left: SLIP_FILL.left,
              top: SLIP_FILL.top,
              width: SLIP_FILL.w,
              height: SLIP_FILL.h,
              backgroundColor: C.paperDeep,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: SLIP_HOLE.left,
              top: SLIP_HOLE.top,
              width: SLIP_HOLE.w,
              height: SLIP_HOLE.h,
              background: `linear-gradient(90deg, ${alpha(C.ink, 0.12)} 0%, transparent 16%, transparent 84%, ${alpha(C.ink, 0.12)} 100%), linear-gradient(180deg, ${alpha(C.ink, 0.1)} 0%, transparent 12%, transparent 88%, ${alpha(C.ink, 0.1)} 100%)`,
            }}
          />
          <Plate src="longwenbiamying/frames/G12-cutout-v2.png" opacity={0.98} />
        </div>
      </AbsoluteFill>

      {/* 白描手：暗场转纸色线稿（墨线 invert → 暖纸色），自右侧退出画框 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: handOut,
          transform: `translate(${handX}px, ${handY}px) scale(${HAND.scale})`,
        }}
      >
        <Img
          src={staticFile('longwenbiamying/elements/F05a-v1.png')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'invert(1) sepia(0.6) saturate(0.55) brightness(0.9)',
            opacity: 0.42,
          }}
        />
      </div>

      {/* 结尾：纸色光带自左上扫过封面 → 定在题签上 */}
      <LightWash
        mode="sweep"
        color="paper"
        from={[420, 30]}
        to={[1250, 1010]}
        width={190}
        opacity={sweepGlow}
        progress={sweep}
        blur={32}
      />
      <LightWash mode="bloom" color="paper" from={[SLIP[0], SLIP[1]]} width={260} opacity={slipLight} blur={46} />

      {/* DUST-4：10 颗，金 0.3（暗场只有 paper / gold，零朱） */}
      <DustField seed="s40-dust" count={10} goldRatio={0.3} wind={0.35} blend="screen" opacity={0.5} />

      <CaptionInk cue="s40" />
    </AbsoluteFill>
  );
};

export default S40;