/* 镜 07 · 没人需要它的时候，它也在 · 局部帧 [0,150) · 150f（全片 F900–1050）
 *
 * 分层（全代码，素材缺口 G06「闭架书库门缝」按规范用代码画）：
 *   C.bg 暖黑底 → 两扇门板（左板 / 右板，暗场明度梯度 + 板缝细线）→ 门缝窄光
 *   （核心 8→34px 亮线 + LightWash sweep 150/360 两层柔光，外层比 v1 加宽 ~+60px、opacity +0.05）
 *   → 地面光楔 → 一册书脊（窄长深墨块 + 题签细条 + 四眼线装：本体/题签/线装孔抬一档，
 *   右缘被门缝光擦亮一道；仍是暗场里的暗物，不做成被照亮的实物）
 *   → 浮尘（DustField screen 掩在光带内 + 14 颗自定义浮尘 60–120 旋停）。
 *
 * 亮度口径（P1 返工，1920 画幅 8bit 逐点采样、同一位置 v1 → v2）：书脊本体 24→36、顶沿 40→45、
 * 右缘擦光 29→52、题签 70→79、门缝核心 169→174；门板/暗场 21 / 15 未变 —— 只抬书脊本身、
 * 不点亮画面，「大面积暖黑、只有一道光」不变。书脊下垫一层不透明 C.bg 底，避免被 screen 余光
 * 反提亮（不垫底时本体亮度由余光主导，调 alpha 不生效）。
 * 入场 cut / 出镜 dipD 12f（ShotShell，manifest s07），本文件不自叠转场。
 *
 * 关键帧：0–150 相机固定微推 scale 1→1.02（EASE-SLOW）；10–60 门缝光渗出 0→满
 * （核心线 8→34px、外层柔光 150/360 同步起）；60–120 浮尘旋停（自定义尘的漂移包络 1→0）；
 * 120–150 光柱与书脊保持（尾帧：光带浮尘旋停，书脊在光里读得出书脊/题签轮廓）。
 * seed：s07-dust（DustField）/ s07-mote-*（14 颗自定义浮尘，只读 random 定初始位）。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 门缝（1920 坐标）：竖向光缝，x=1168，缝宽随渗出 8→34；墙/地面分界 y=860 */
const SLIT = { x: 1168, top: -30, bottom: 1110, floorY: 860 } as const;

/** 一册书脊：立在缝隙左侧暗处，只被光擦到右缘 —— 位置写死，不做随机 */
const SPINE = { x: 1052, y: 452, w: 58, h: 470, rot: 0.5 } as const;

/** 光带内浮尘的横向范围（镜头 1920 坐标） */
const BEAM_MASK = `linear-gradient(90deg, transparent 40%, ${C.paper} 48%, ${C.paper} 74%, transparent 86%)`;

const S07: FC = () => {
  const frame = useCurrentFrame();

  // 0–150 固定微推（scale 1→1.02）
  const camQ = FN.p(frame, 0, 150, EASE.SLOW);
  const cam = { scale: 1 + 0.02 * camQ, x: 0, y: 0, rot: 0 };

  // 10–60 门缝光渗出（0→1）
  const seep = FN.p(frame, 10, 60, EASE.SLOW);
  // 60–120 浮尘旋停：漂移包络 1→0，到 120 完全停住
  const settle = 1 - FN.p(frame, 60, 120, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        {/* 左门板：靠近门缝的一侧略亮（光从缝里漫出来） */}
        <div
          style={{
            position: 'absolute',
            left: -80,
            top: -80,
            width: 1256,
            height: 1240,
            background: `linear-gradient(90deg, ${C.bg} 0%, ${alpha(C.bgLift, 0.85)} 42%, ${alpha(C.bgLift, 0.55)} 100%)`,
          }}
        />
        {/* 右门板：门缝以右重新落回暖黑 */}
        <div
          style={{
            position: 'absolute',
            left: SLIT.x + 17,
            top: -80,
            width: 200,
            height: 1240,
            background: `linear-gradient(90deg, ${alpha(C.bgLift, 0.5)} 0%, ${C.bg} 26%, ${C.bg} 100%)`,
          }}
        />
        {/* 门板竖细线 + 横板缝（暗场 hairline，只是让大面积暖黑有结构） */}
        {[240, 520, 800].map((y) => (
          <div
            key={`seam-${y}`}
            style={{
              position: 'absolute',
              left: -40,
              top: y,
              width: 1200,
              height: 1,
              backgroundColor: alpha(C.paper, 0.028),
            }}
          />
        ))}
        <div style={{ position: 'absolute', left: 380, top: 120, width: 1, height: 720, backgroundColor: alpha(C.paper, 0.022) }} />
        <div style={{ position: 'absolute', left: 760, top: 200, width: 1, height: 560, backgroundColor: alpha(C.paper, 0.018) }} />

        {/* 门缝：核心亮线（随时间变宽）+ 两侧门框边缘细高光 */}
        <div
          style={{
            position: 'absolute',
            left: SLIT.x - (4 + 13 * seep),
            top: SLIT.top,
            width: 8 + 26 * seep,
            height: SLIT.bottom - SLIT.top,
            background: `linear-gradient(90deg, transparent 0%, ${alpha(C.paper, 0.72 * seep)} 50%, transparent 100%)`,
            filter: 'blur(1.5px)',
            mixBlendMode: 'screen',
          }}
        />
        {[-9, 9].map((dx) => (
          <div
            key={`jamb-${dx}`}
            style={{
              position: 'absolute',
              left: SLIT.x + dx,
              top: SLIT.top,
              width: 1,
              height: SLIT.bottom - SLIT.top,
              backgroundColor: alpha(C.paper, 0.16 * seep),
            }}
          />
        ))}

        {/* 门缝光的两层柔光（内 150 / 外 360，screen；P1 返工加宽 ~+60px、opacity +0.05） */}
        <LightWash
          mode="sweep"
          color="paper"
          from={[SLIT.x + 2, SLIT.top]}
          to={[SLIT.x - 10, SLIT.bottom]}
          width={150}
          opacity={0.35 * seep}
          blur={30}
        />
        <LightWash
          mode="sweep"
          color="paper"
          from={[SLIT.x + 4, SLIT.top]}
          to={[SLIT.x - 16, SLIT.bottom]}
          width={360}
          opacity={0.17 * seep}
          blur={70}
        />

        {/* 地面：墙/地分界 + 从门缝铺向右侧的窄光楔 */}
        <div
          style={{
            position: 'absolute',
            left: -40,
            top: SLIT.floorY,
            width: 2000,
            height: 1,
            backgroundColor: alpha(C.paper, 0.045),
          }}
        />
        {/* 落地的一条窄光（门缝在地面拖出的一道，不铺成舞台光） */}
        <div
          style={{
            position: 'absolute',
            left: SLIT.x - 4,
            top: SLIT.floorY - 8,
            width: 540,
            height: 210,
            transform: 'skewX(-38deg)',
            transformOrigin: '0 0',
            background: `linear-gradient(90deg, ${alpha(C.paper, 0.15 * seep)} 0%, ${alpha(C.paper, 0.03 * seep)} 62%, transparent 100%)`,
            filter: 'blur(18px)',
            mixBlendMode: 'screen',
          }}
        />
        <LightWash
          mode="bloom"
          color="paper"
          from={[SLIT.x + 10, SLIT.floorY + 24]}
          width={200}
          opacity={0.1 * seep}
          blur={48}
        />

        {/* 一册书脊（代码画）：深墨窄块 + 空白题签 + 四眼线装；右缘被门缝光擦亮 */}
        <div
          style={{
            position: 'absolute',
            left: SPINE.x,
            top: SPINE.y,
            width: SPINE.w,
            height: SPINE.h,
            transform: `rotate(${SPINE.rot}deg)`,
            opacity: 0.94,
            filter: 'blur(0.55px)',
          }}
        >
          {/* 书脊不透明底：先把门缝余光挡掉，本体亮度才可控（否则被 screen 余光提亮） */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '1px 1px 0 0',
              backgroundColor: alpha(C.bg, 1),
            }}
          />
          {/* 书脊主体：深墨棕本体（≈8–10% 可见），顶沿一线纸色、下段压回暖黑 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '1px 1px 0 0',
              background:
                `linear-gradient(180deg, ${alpha(C.paperMuted, 0.16)} 0%, ${alpha(C.ink, 0.78)} 14%, ` +
                  `${alpha(C.ink, 0.7)} 46%, ${alpha(C.bg, 0.95)} 82%, ${alpha(C.bg, 1)} 100%)`,
              boxShadow: `inset 1px 0 0 ${alpha(C.paper, 0.08)}, 0 16px 26px ${alpha(C.bg, 0.8)}`,
            }}
          />
          {/* 右缘受光：3px 纸色擦光（门缝在右，书脊右缘最亮的一道） */}
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              width: 3,
              height: SPINE.h,
              background:
                `linear-gradient(180deg, ${alpha(C.paperMuted, 0.34 * seep)}, ` +
                `${alpha(C.paperMuted, 0.1 * seep)})`,
            }}
          />
          {/* 右缘内侧的斜擦光（10px 渐隐，screen）：只擦边，不把书脊点亮 */}
          <div
            style={{
              position: 'absolute',
              right: 3,
              top: 0,
              width: 12,
              height: SPINE.h,
              background: `linear-gradient(90deg, transparent 0%, ${alpha(C.paperMuted, 0.11 * seep)} 100%)`,
              mixBlendMode: 'screen',
            }}
          />
          {/* 空白题签（竖条，褪色） */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: 96,
              width: 24,
              height: 236,
              background: `linear-gradient(180deg, ${alpha(C.paperMuted, 0.3)}, ${alpha(C.paperMuted, 0.17)})`,
              border: `1px solid ${alpha(C.paper, 0.13)}`,
            }}
          />
          {/* 四眼线装 */}
          {[0, 1, 2, 3].map((n) => (
            <div
              key={`spine-hole-${n}`}
              style={{
                position: 'absolute',
                left: SPINE.w - 12,
                top: 34 + n * 108,
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: alpha(C.paperMuted, 0.28),
              }}
            />
          ))}
          {/* 底部压在搁板上的影子 */}
          <div
            style={{
              position: 'absolute',
              left: -14,
              bottom: -10,
              width: SPINE.w + 34,
              height: 18,
              borderRadius: '50%',
              backgroundColor: alpha(C.bg, 0.9),
              filter: 'blur(7px)',
            }}
          />
        </div>

        {/* 搁板前沿（书脊站的那层板，极淡一条） */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: SPINE.y + SPINE.h + 4,
            width: 990,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${alpha(C.paper, 0.08)}, transparent)`,
          }}
        />
      </CameraRig>

      {/* 浮尘 A：DustField 掩在光带内（screen，金 0.2） */}
      <div style={{ position: 'absolute', inset: 0, maskImage: BEAM_MASK, WebkitMaskImage: BEAM_MASK }}>
        <DustField seed="s07-dust" count={26} goldRatio={0.2} wind={0.5} blend="screen" opacity={0.9} />
      </div>

      {/* 浮尘 B：14 颗自定义浮尘，0–60 缓慢漂移旋动，60–120 旋停（包络衰减到 0） */}
      {Array.from({ length: 14 }).map((_, i) => {
        const id = `s07-mote-${i}`;
        const x0 = 980 + random(`${id}-x`) * 540;
        const y0 = 250 + random(`${id}-y`) * 700;
        const phase = random(`${id}-ph`) * Math.PI * 2;
        const size = 2 + random(`${id}-size`) * 2.2;
        const gold = random(`${id}-gold`) < 0.2;
        const lit = FN.p(frame, 8 + i * 1.5, 58, EASE.INKOUT);
        const drift = 26 * settle;
        const x = x0 + Math.cos(phase + frame * 0.055) * drift;
        const y = y0 + Math.sin(phase * 1.3 + frame * 0.045) * drift * 0.7 - 8 * settle;
        return (
          <div
            key={id}
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y - size / 2,
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: gold ? C.gold : C.paperMuted,
              opacity: (0.2 + 0.42 * lit) * (gold ? 1 : 0.85),
              mixBlendMode: 'screen',
            }}
          />
        );
      })}

      <CaptionInk cue="s07" />
    </AbsoluteFill>
  );
};

export default S07;