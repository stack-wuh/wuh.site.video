/* 镜 04 · 可今天，几乎没人翻它 · 局部帧 [0,180) · 180f（v2 4 分钟版）
 *
 * 分层：G02 暖黑空场（满幅）+ 代码书架（4 排暗剪影书脊，G-LIB 缺口替代）+ 孤旧书（代码绘制，192×280）
 * + X 光柱 / 浮尘。入场 dipD 12f / 出镜 fade 14f 由 ShotShell 负责。
 *
 * 【偏差登记 · G-LIB 缺口】asset-registry / art-direction 的图书馆书架资产（G-LIB）尚未生成；
 * 本镜以代码剪影书架替代（bgLift / inkDeep / muted 暗色书脊，底排留空给孤书），不阻塞后续
 * 用真资产替换：替换点时只把 <ShelfScene /> 换成 Plate，不动动效参数。
 *
 * 【偏差登记 · §5「书占画面 38%→10%」】motion-spec 只给相机 1.30→1.00（24% 上采样为唯一例外），
 * 静态底图靠它无法从 38% 收到 10%（1.30 仅 13%）。按 Lead 批准，用「近景书层附加缩放/视差」
 * 实现：书层自己 scale 2.93→1（12–66，EASE-SLOW、单调），乘相机 1.30→1.00 得 3.8→1，
 * 即 38%→10%；约 70f 前与底排书位重合淡出（完全出画）。书层不加额外 blur，唯一 blur 是
 * §5 明示的 12–24f 1.6→0（遮 1.30 上采样）。
 *
 * 关键帧：12 书特写；40 书架入画；72 拉远完成（锚点 342）；76–90 fade-out。
 * seed：s04-dust-*（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

const SHELF = { left: -40, right: 1980, top: -24 } as const;

/** 三段书架：每段 [top, base]，plank 落在 base */
const ROWS = [
  { top: 66, base: 326 },
  { top: 338, base: 585 },
  { top: 597, base: 845 },
] as const;

/** 孤旧书：最终位置（书架底排）尺寸与中心 */
const BOOK = { w: 192, h: 280, cx: 960, cy: 845 - 140 } as const;

const SPINE_TONES = [C.bgLift, C.muted, C.paperMuted, C.accent, C.ink] as const;

const rnd = (seed: string) => FN.seedPhase(seed) / (Math.PI * 2);

type Spine = { x: number; w: number; h: number; color: string; opacity: number };

/** 书脊布局：模块级一次生成（seed 确定性；渲染期不重算随机） */
const buildSpines = (row: number, top: number, base: number): Spine[] => {
  const out: Spine[] = [];
  const maxH = base - top - 24;
  let x = SHELF.left + 16;
  let i = 0;
  while (x < SHELF.right - 34 && i < 64) {
    const w = 15 + Math.round(rnd(`s04-spine-${row}-${i}-w`) * 27);
    if (row === 2 && x + w > 820 && x < 1110) {
      x = 1110;
      continue;
    }
    const h = Math.round(maxH * (0.58 + rnd(`s04-spine-${row}-${i}-h`) * 0.34));
    const color = SPINE_TONES[Math.floor(rnd(`s04-spine-${row}-${i}-t`) * SPINE_TONES.length)];
    const opacity = 0.34 + rnd(`s04-spine-${row}-${i}-o`) * 0.36;
    out.push({ x, w, h, color, opacity });
    x += w + 3 + Math.round(rnd(`s04-spine-${row}-${i}-g`) * 5);
    i += 1;
  }
  return out;
};

const SPINES = ROWS.map((row, r) => buildSpines(r, row.top, row.base));

const ShelfScene: FC = () => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    {/* 书柜背板 */}
    <div
      style={{
        position: 'absolute',
        left: SHELF.left,
        top: SHELF.top,
        width: SHELF.right - SHELF.left,
        height: 900,
        background: `linear-gradient(180deg, ${C.bgLift} 0%, ${C.bg} 62%, ${C.bg} 100%)`,
      }}
    />
    {ROWS.map((row, r) => (
      <div key={`row-${r}`}>
        {SPINES[r].map((s, i) => (
          <div
            key={`spine-${r}-${i}`}
            style={{
              position: 'absolute',
              left: s.x,
              top: row.base - s.h,
              width: s.w,
              height: s.h,
              background: s.color,
              opacity: s.opacity,
              borderRadius: '1px 1px 0 0',
              boxShadow: `inset 1px 0 0 ${C.bgLift}`,
            }}
          />
        ))}
        {/* 隔板 */}
        <div
          style={{
            position: 'absolute',
            left: SHELF.left,
            top: row.base,
            width: SHELF.right - SHELF.left,
            height: 13,
            background: `linear-gradient(180deg, ${C.bgLift} 0%, ${C.ink} 100%)`,
            boxShadow: `0 7px 16px ${C.bg}`,
          }}
        />
      </div>
    ))}
  </AbsoluteFill>
);

/** 孤旧书（代码绘制）：深墨封面 + 米白竖题签 + 四眼线装 + 纸口 */
const OldBook: FC<{ scale?: number; opacity?: number }> = ({ scale = 1, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: BOOK.cx - BOOK.w / 2,
      top: BOOK.cy - BOOK.h / 2,
      width: BOOK.w,
      height: BOOK.h,
      transform: `scale(${scale})`,
      transformOrigin: '50% 50%',
      opacity,
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(180deg, ${C.ink} 0%, ${C.bgLift} 58%, ${C.bg} 100%)`,
        borderRadius: 2,
        boxShadow: `0 20px 44px ${C.bg}`,
      }}
    />
    {/* 竖题签（米白，空） */}
    <div
      style={{
        position: 'absolute',
        left: 16,
        top: 26,
        width: 30,
        height: BOOK.h - 84,
        background: C.paperMuted,
        opacity: 0.82,
      }}
    />
    {/* 书口纸页 */}
    <div
      style={{
        position: 'absolute',
        right: 4,
        top: 8,
        width: 7,
        height: BOOK.h - 16,
        background: `linear-gradient(90deg, ${C.paperMuted} 0%, ${C.muted} 100%)`,
        opacity: 0.55,
      }}
    />
    {/* 四眼线装 */}
    {[0, 1, 2, 3].map((n) => (
      <div
        key={`hole-${n}`}
        style={{
          position: 'absolute',
          left: BOOK.w - 17,
          top: 34 + n * 64,
          width: 5,
          height: 5,
          borderRadius: '50%',
          background: C.paperMuted,
          opacity: 0.5,
        }}
      />
    ))}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: C.paperMuted, opacity: 0.3 }} />
  </div>
);

/** 浮尘只在光柱内：静态斜向 mask（不做全屏粒子） */
const BEAM_MASK = `linear-gradient(118deg, transparent 16%, ${C.ink} 36%, ${C.ink} 62%, transparent 82%)`;

const S04: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(89, Math.max(0, ((rawFrame - 18) * 89) / 156));
  const camQ = FN.p(frame, 12, 72, EASE.SLOW);
  const heroScale = 2.93 - 1.93 * FN.p(frame, 12, 66, EASE.SLOW);
  const heroOpacity = 1 - FN.p(frame, 58, 70, EASE.SLOW);
  const plateBlur = 1.6 * (1 - FN.p(frame, 12, 24, EASE.SLOW));

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 相机：pull-back 1.30→1.00 + y +16→0（CRANE 微降） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${1 + 0.3 * (1 - camQ)}) translateY(${16 * (1 - camQ)}px)`,
        }}
      >
        <Plate src="longwenbiamying/frames/G02-v1.jpg" blur={plateBlur} />
        <ShelfScene />
        {/* 底排书位：静态孤书（英雄书层收束后与它重合） */}
        <OldBook opacity={0.9} />
        {/* 近景书层：附加缩放 2.93→1，乘相机 1.3 得 3.8→1；约 70f 前淡出（出画） */}
        <OldBook scale={heroScale} opacity={heroOpacity} />
      </div>

      {/* 光柱柔光（screen，左上单侧） */}
      <LightWash mode="bloom" color="paper" from={[150, 60]} width={920} opacity={0.07} blur={80} />
      <LightWash mode="bloom" color="gold" from={[300, 140]} width={620} opacity={0.05} blur={60} />

      <div style={{ position: 'absolute', inset: 0, maskImage: BEAM_MASK, WebkitMaskImage: BEAM_MASK }}>
        <DustField seed="s04-dust" count={20} goldRatio={0.3} wind={0.7} blend="screen" opacity={0.85} />
      </div>

      <CaptionInk cue="s04" />
    </AbsoluteFill>
  );
};

export default S04;
