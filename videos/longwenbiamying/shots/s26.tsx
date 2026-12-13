/* 镜 28 · 有出版社重印了它，叫传统文化读本 · 局部帧 [0,240) · 240f
 *
 * 分层：C.bg 暖黑舞台
 *       → 右上角纸色角光（局部静态 radial，托住墨字；不铺全屏）+ 金色 bloom（金只当光）
 *       → G01-v1.jpg 旧封（左，水平镜像让题签朝内；径向 mask 把自带暗底融进暖黑）
 *       → G12-cutout-v2.png 新封（右，透明底；题签是透明洞 → 后垫纸色空白签纸）
 *       → 金桥（二次贝塞尔，连接两书题签，apex 拱起 ≈90px）
 *       → 六字「传统文化读本」逐字打出（Serif 400 / 48px / 墨 0.9）
 *       → DustField 浮尘。
 *
 * 版式（1920×1080，源图 2048×1152 实测坐标见 FILE-GEO）：
 *   旧封书心 (700,460)，书 398×597；题签中心 (820.8,394.5)
 *   新封书心 (1220,460)，书 398×597；题签中心 (1103.9,401.8)
 *   两书内缘 gap 121.9px；金桥 P0(820.8,394.5) → P2(1103.9,401.8)，ctrl(962.4,218.2)，apex≈308
 *   六字中心 (1702,112)（右缘 1848），落在右上角光里（墨字需要亮底：本镜为暖黑，故用角光承托）
 *
 * 入场 dipP 12f / 出镜 fade 12f 由 ShotShell 负责，本文件不自叠转场遮罩。
 *
 * 关键帧：4–30 两书落定（opacity 0→1、y +10→0，EASE-INKOUT）；8–36 右上角光淡入；
 * 16–40 金桥 draw（EASE-INKOUT，辉光层同步）；18–34 八颗 spark（seed 落点）；
 * 34–48 两题签端点光核亮起；42–66 六字逐字（4f/字、错峰 3f）；50–216 桥心游走光点（84f 周期，
 * 每周期 sin 包络淡入淡出）；16–216 3% 慢推（光桥亮起时起推）；228–239 fade（ShotShell）。
 * seed：s28-dust / s28-spark-<i> / s28-travel。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 素材实测（2048×1152 源图坐标） */
const FILE_GEO = {
  old: { book: { x0: 748, y0: 132, x1: 1338, y1: 1016 }, slip: { cx: 864, cy: 477 } },
  new: { book: { x0: 703, y0: 103, x1: 1335, y1: 1051 }, slip: { cx: 834.5, cy: 484.5, w: 116, h: 660 } },
} as const;

/** 源图 → 1920×1080：Plate 以 cover 铺满（同比例），映射系数 1920/2048 */
const K = 1920 / 2048;

/** 两书版位：书心 / 缩放到同一书高（597px 画面高） */
const OLD = { cx: 700, cy: 460, s: 0.72, dx: -247.2, dy: -78.7 } as const;
const NEW = { cx: 1220, cy: 460, s: 0.6714, dx: 263.1, dy: -80.6 } as const;

/** 题签中心（画面坐标，用于金桥端点/端点光核/签纸位置） */
const SLIP_OLD: [number, number] = [820.8, 394.5];
const SLIP_NEW: [number, number] = [1103.9, 401.8];

/** 新封透明题签洞 → 后垫纸色空白签纸（尺寸 = 洞 + 3px 出血，藏进 G12 自带米色印框下） */
const LABEL = { w: 80, h: 423 } as const;

/** 金桥：二次贝塞尔，ctrl 上提 180 → 视觉 apex 高出弦 ≈90px */
const BRIDGE = { p0: SLIP_OLD, ctrl: [962.4, 218.2] as [number, number], p2: SLIP_NEW } as const;

const bezierAt = (t: number): [number, number] => {
  const u = 1 - t;
  return [
    u * u * BRIDGE.p0[0] + 2 * u * t * BRIDGE.ctrl[0] + t * t * BRIDGE.p2[0],
    u * u * BRIDGE.p0[1] + 2 * u * t * BRIDGE.ctrl[1] + t * t * BRIDGE.p2[1],
  ];
};

/** 路径长度（80 段采样求和，确定性） */
const BRIDGE_LEN = (() => {
  let len = 0;
  let prev = bezierAt(0);
  for (let i = 1; i <= 80; i += 1) {
    const p = bezierAt(i / 80);
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return len;
})();

const BRIDGE_D =
  `M ${BRIDGE.p0[0]} ${BRIDGE.p0[1]} Q ${BRIDGE.ctrl[0]} ${BRIDGE.ctrl[1]} ` + `${BRIDGE.p2[0]} ${BRIDGE.p2[1]}`;

/** 六字（Serif 400 / 48px，右缘 1848） */
const TEXT = { chars: '传统文化读本', size: 48, center: [1702, 112] as [number, number], start: 42 } as const;

/** 旧封径向 mask：只留书体（书心在元素内坐标 = 1024×576 系），背景暖光柔边融进暖黑 */
const OLD_MASK = `radial-gradient(ellipse 390px 600px at ${(FILE_GEO.old.book.x0 + FILE_GEO.old.book.x1) / 2 * K}px ${
  (FILE_GEO.old.book.y0 + FILE_GEO.old.book.y1) / 2 * K
}px, ${C.ink} 75%, transparent 100%)`;

const S28: FC = () => {
  const f = useCurrentFrame();

  // 4–30 两书落定；16–216 3% 慢推（光桥亮起时起推）
  const arrive = FN.p(f, 4, 30, EASE.INKOUT);
  const bookOpacity = arrive;
  const rise = 10 * (1 - arrive);
  const push = FN.p(f, 16, 216, EASE.SLOW);
  const cam = { scale: 1 + 0.03 * push, x: 0, y: 0, rot: 0 };

  // 8–36 右上角光淡入
  const cornerLight = FN.p(f, 8, 36, EASE.INKOUT);

  // 16–40 金桥 draw
  const bridgeQ = FN.p(f, 16, 40, EASE.INKOUT);
  const dash = BRIDGE_LEN * (1 - bridgeQ);

  // 34–48 两题签端点光核（呼吸）
  const glowEnv = FN.p(f, 34, 48, EASE.INKOUT);
  const pulse = 0.78 + 0.22 * Math.sin((f / 44) * Math.PI * 2 + FN.seedPhase('s28-travel'));

  // 50–216 桥心游走光点（84f 周期）
  const travelT = f >= 50 ? ((f - 50) % 84) / 84 : 0;
  const travelOn = f >= 50 ? Math.sin(Math.PI * travelT) : 0;
  const travelP = bezierAt(travelT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        {/* 右上角纸色光晕：承托六字（本镜暖黑底，墨字 0.9 需要亮底；gold 只作暖调） */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            opacity: cornerLight,
            background: `radial-gradient(circle 600px at 1702px 60px, ${alpha(C.paper, 0.55)} 0%, ${alpha(
              C.paper,
              0.24,
            )} 40%, transparent 72%)`,
          }}
        />
        <LightWash mode="bloom" color="gold" from={[1702, 96]} width={330} opacity={0.26 * cornerLight} blur={44} />

        {/* 旧封：G01 水平镜像（题签朝内）+ 径向 mask 融底 */}
        <Plate
          src="longwenbiamying/frames/G01-v1.jpg"
          opacity={bookOpacity}
          style={{
            transform: `translate(${OLD.dx}px, ${OLD.dy + rise}px) scaleX(-1) scale(${OLD.s})`,
            maskImage: OLD_MASK,
            WebkitMaskImage: OLD_MASK,
          }}
        />

        {/* 新封题签：G12 的题签是透明洞 → 垫纸色签纸并**印上现代书名**（重印本 A：一眼是现代读本） */}
        <div
          style={{
            position: 'absolute',
            left: SLIP_NEW[0] - LABEL.w / 2,
            top: SLIP_NEW[1] - LABEL.h / 2 + rise,
            width: LABEL.w,
            height: LABEL.h,
            background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paperDeep} 100%)`,
            boxShadow: `inset 0 0 22px ${alpha(C.ink, 0.1)}, inset 0 1px 2px ${alpha(C.ink, 0.12)}`,
            opacity: bookOpacity,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              writingMode: 'vertical-rl',
              fontFamily: fontFamilies.serif,
              fontWeight: 700,
              fontSize: 34,
              letterSpacing: 6,
              color: alpha(C.ink, 0.84),
            }}
          >
            龙文鞭影
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              width: '100%',
              bottom: 26,
              textAlign: 'center',
              fontFamily: fontFamilies.sans,
              fontSize: 11,
              letterSpacing: 1,
              color: alpha(C.ink, 0.5),
            }}
          >
            导读本
          </div>
        </div>

        {/* 重印本的现代印签：腰封（横贯下半册）+ 条码 + 定价 —— 与左侧旧封形成「旧书/读本」对比 */}
        <div
          style={{
            position: 'absolute',
            left: 1006,
            top: 556 + rise,
            width: 440,
            height: 74,
            opacity: bookOpacity,
            background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paperDeep} 100%)`,
            boxShadow: `0 2px 6px ${alpha(C.ink, 0.16)}, inset 0 0 0 1px ${alpha(C.ink, 0.08)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 18px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: alpha(C.ink, 0.86) }}>
            传统文化读本
          </div>
          <div style={{ fontFamily: fontFamilies.sans, fontSize: 11, letterSpacing: 0.5, color: alpha(C.ink, 0.5), textAlign: 'right', lineHeight: 1.5 }}>
            全本全注 · 白话译解
            <br />
            中国典故索引
          </div>
        </div>
        {/* 条码 + 定价：贴在新封右下角（重印本最直白的现代符号） */}
        <div style={{ position: 'absolute', left: 1332, top: 704 + rise, opacity: bookOpacity, pointerEvents: 'none' }}>
          <div
            style={{
              width: 84,
              height: 34,
              background: C.paper,
              boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.2)}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              overflow: 'hidden',
            }}
          >
            {[3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 1, 3, 1, 2, 3, 1, 2, 1, 3, 1, 2].map((w, i) => (
              <div key={i} style={{ width: w, height: 24, background: C.ink, opacity: i % 3 === 1 ? 0.5 : 0.9 }} />
            ))}
          </div>
          <div style={{ marginTop: 4, fontFamily: fontFamilies.sans, fontSize: 9.5, letterSpacing: 0.4, color: alpha(C.ink, 0.55), textAlign: 'center' }}>
            定价 28.00 元
          </div>
        </div>

        {/* 新封：G12 透明底 */}
        <Plate
          src="longwenbiamying/frames/G12-cutout-v2.png"
          opacity={bookOpacity}
          style={{ transform: `translate(${NEW.dx}px, ${NEW.dy + rise}px) scale(${NEW.s})` }}
        />

        {/* 金桥：辉光层 + 主线（自绘二次贝塞尔；金只当光） */}
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
            <path
              d={BRIDGE_D}
              fill="none"
              stroke={C.gold}
              strokeWidth={22}
              strokeLinecap="round"
              strokeDasharray={BRIDGE_LEN}
              strokeDashoffset={dash}
              opacity={0.42 * bridgeQ}
              filter="blur(12px)"
              style={{ mixBlendMode: 'screen' }}
            />
            <path
              d={BRIDGE_D}
              fill="none"
              stroke={C.gold}
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={BRIDGE_LEN}
              strokeDashoffset={dash}
              opacity={0.5 * bridgeQ}
              filter="blur(3px)"
              style={{ mixBlendMode: 'screen' }}
            />
            <path
              d={BRIDGE_D}
              fill="none"
              stroke={C.gold}
              strokeWidth={4.2}
              strokeLinecap="round"
              strokeDasharray={BRIDGE_LEN}
              strokeDashoffset={dash}
              opacity={0.95 * Math.min(1, bridgeQ * 1.4)}
            />

            {/* 两题签端点光核：桥落笔后亮起，呼吸 */}
            {[SLIP_OLD, SLIP_NEW].map(([x, y], i) => (
              <g key={`glint-${i}`} style={{ mixBlendMode: 'screen' }}>
                <circle cx={x} cy={y} r={13} fill={C.gold} opacity={0.16 * glowEnv * pulse} filter="blur(6px)" />
                <circle cx={x} cy={y} r={4.5} fill={C.gold} opacity={0.85 * glowEnv * pulse} />
              </g>
            ))}

            {/* 桥心游走光点：每 84f 从旧题签移到新题签（sin 包络，不闪） */}
            {travelOn > 0.02 ? (
              <g style={{ mixBlendMode: 'screen' }}>
                <circle
                  cx={travelP[0]}
                  cy={travelP[1]}
                  r={11}
                  fill={C.gold}
                  opacity={0.22 * travelOn}
                  filter="blur(5px)"
                />
                <circle cx={travelP[0]} cy={travelP[1]} r={3.6} fill={C.gold} opacity={0.8 * travelOn} />
              </g>
            ) : null}
          </svg>

          {/* 8 颗 spark：seed 落点，沿桥面亮起后轻微上浮 */}
          {Array.from({ length: 8 }).map((_, i) => {
            const t = 0.06 + random(`s28-spark-${i}`) * 0.88;
            const [x, y] = bezierAt(t);
            const start = 18 + i * 2;
            const q = FN.p(f, start, start + 16, EASE.INKOUT);
            const size = 2.5 + random(`s28-spark-${i}-size`) * 2.5;
            return (
              <div
                key={`spark-${i}`}
                style={{
                  position: 'absolute',
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: C.gold,
                  opacity: 0.6 * Math.sin(Math.PI * q),
                  transform: `translateY(${-8 * q}px)`,
                  mixBlendMode: 'screen',
                }}
              />
            );
          })}
        </AbsoluteFill>

        {/* 六字「传统文化读本」：逐字打出（墨 0.9，落在右上角光里） */}
        <div
          style={{
            position: 'absolute',
            left: TEXT.center[0],
            top: TEXT.center[1],
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            transform: 'translate(-50%, -50%)',
            fontFamily: fontFamilies.serif,
            fontWeight: 400,
            fontSize: TEXT.size,
            lineHeight: 1,
            letterSpacing: '0.02em',
            color: alpha(C.ink, 0.9),
            whiteSpace: 'pre',
          }}
        >
          {TEXT.chars.split('').map((ch, i) => {
            const q = FN.charOpacity(f, TEXT.start, i, 3, 4);
            return (
              <span
                key={`${ch}-${i}`}
                style={{ display: 'inline-block', opacity: q, transform: `translateY(${(1 - q) * 4}px)` }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </CameraRig>

      {/* 静止纸纹：暖黑不是 #000 */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.025,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      <DustField seed="s28-dust" count={12} goldRatio={0.3} wind={0.6} blend="screen" opacity={0.55} />
      <CaptionInk cue="s26" />
    </AbsoluteFill>
  );
};

export default S28;