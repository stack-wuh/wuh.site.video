/* 镜 34 · 你知道它存在，可你没读过 · 局部帧 [0,150) · 150f（全片 F5805–5955）
 *
 * 分层（storyboard：特写·固定，屏亮→暗；素材 G11 真人手 + 深色屏）：
 *   G  G11-v1.jpg：特写裁切 1.56×（以拇指触屏点为轴，镜头固定，只有 BREATHE 常驻微呼吸）
 *   L1 左上逆光：126° 纸色柔光（screen）+ 手背 LightWash bloom paper 12%（掩膜避开屏区）
 *   X2 屏层：暖纸色矩形（屏亮，1.0）+ 极淡屏内容（搜索框 + 3×2 缩略，与 s31–s33 同构）
 *   X3 屏暗：14–60f 纸层 1→0.08；14–58f 暖墨 0→.75（压掉素材屏的冷灰，禁蓝白冷光）；
 *      18–46f 屏内容退净；16–62f 屏光外溢 1→0.1 —— 不锁屏：屏只是暗下去
 *
 * 入场 cut 0f / 出镜 dipD 12f 由 ShotShell 负责（manifest s34）；屏暗在 f90 已落定，
 * 末 12f 转场窗口内无关键信息。
 *
 * 屏幕实测（1920 坐标）：对 G11 做色域掩膜（屏色 ≈ 47,54,61）量得 x 783..1126 / y 152..909，
 * 内缩 2px 取整为 x 785 / y 154 / w 339 / h 753 / 圆角 24；G11 为 2048×1152、与画幅同比，
 * Plate cover 后 1:1 无裁切。（s30 记的 759/141/357/778 略偏左偏大，本镜按素材实测走。）
 *
 * 关键帧：0–14 屏全亮（纸层 1.0、屏内容可见）；14–60 纸层 1→0.08（EASE-INKOUT，先快后慢）；
 * 14–58 暖墨 0→.75（压掉素材屏冷蓝灰）；18–46 屏内容 1→0；16–62 屏光外溢 1→.1；
 * 60–100 起暗屏残光极轻呼吸（0.08↔~0.10，不锁屏）；0–150 手背左上光常驻（屏光退去后手背
 * 纹路成为唯一受光面）；120–150 停（屏暗、手还在屏上）。
 * 字幕口径：caption-cues s34 为 paper 色、12–126f 可见，亮屏期（0–14f）纸白字幕对比不足，
 * 故压暗提前到 14f 起（低对比窗口压在 ~0.6s 内，屏暗后字幕为全片最清楚的元素）。
 * seed：s34-dust（浮尘 14 颗，screen，gold 0.25）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 屏区（1920 坐标，实测）：x 785 / y 154 / 339×753 / 圆角 24 */
const SCR = { x: 785, y: 154, w: 339, h: 753, r: 24 } as const;

/** 特写取景：1.56× 固定，原点在拇指触屏点（镜头固定，不做推拉） */
const VIEW = { scale: 1.56, ox: 1080, oy: 390 } as const;

/** 屏内极淡内容（屏坐标，等比缩小的小小结果页） */
const UI = { pad: 18, fieldY: 46, fieldH: 30, cardW: 95, cardH: 56, cardY: 94, cardGapY: 66 } as const;

/** 手背光（屏坐标换算后在 1920 画幅上的位置，供 LightWash bloom 使用） */
const HAND = { x: 1210, y: 610, r: 250 } as const;

const S34: FC = () => {
  const f = useCurrentFrame();

  // 屏亮 → 暗：14–60f（EASE-INKOUT，先快后慢）。字幕是 paper 色（caption-cues s34，12–126f），
  // 亮屏期纸白字幕对比不足，故压暗提前到 14f 起、60f 落定，把低对比窗口压到 ~0.6s。
  const lit = 1 - 0.92 * FN.p(f, 14, 60, EASE.INKOUT); // 纸色屏 1 → 0.08
  const dim = FN.p(f, 14, 58, EASE.INKOUT); // 暖墨压冷灰 0 → 1
  const content = 1 - FN.p(f, 18, 46, EASE.IN); // 屏内容 18–46 退净
  const spill = 1 - 0.9 * FN.p(f, 16, 62, EASE.SLOW); // 屏光外溢 1 → 0.1
  // 暗屏残光：不锁屏 —— 暗定后极轻呼吸（0.08 ↔ ~0.10），读成「屏还亮着，只是暗了」
  const residPulse = 0.5 + 0.5 * Math.sin((f / 26) * Math.PI * 2);
  const screenOp = lit + 0.025 * residPulse * FN.p(f, 60, 100, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 特写裁切：整层 1.56×，原点 (1080,390) —— 拇指触屏点在画面上三分 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${VIEW.scale})`,
          transformOrigin: `${VIEW.ox}px ${VIEW.oy}px`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, ...FN.breathe(f) }}>
          <Plate src="longwenbiamying/frames/G11-v1.jpg" />

          {/* 左上逆光：126° 纸色柔光（screen，暖光不冷白） */}
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              mixBlendMode: 'screen',
              background:
                `linear-gradient(126deg, ${alpha(C.paper, 0.16)} 0%, ${alpha(C.paper, 0.06)} 28%, transparent 54%)`,
            }}
          />

          {/* 手背光：纸色 bloom 12%，掩膜从屏右缘才起光（屏幕不反光，§5 陷阱） */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              maskImage: `linear-gradient(90deg, transparent 0 1120px, black 1210px 100%)`,
              WebkitMaskImage: `linear-gradient(90deg, transparent 0 1120px, black 1210px 100%)`,
            }}
          >
            <LightWash mode="bloom" color="paper" from={[HAND.x, HAND.y]} width={HAND.r} opacity={0.12} blur={52} />
          </div>

          {/* 屏光外溢：亮时向机身 / 手背洒暖光，随屏暗退去 */}
          <div
            style={{
              position: 'absolute',
              left: SCR.x,
              top: SCR.y,
              width: SCR.w,
              height: SCR.h,
              borderRadius: SCR.r,
              boxShadow: `0 0 70px ${alpha(C.paper, 0.3 * spill)}, 0 0 160px ${alpha(C.paper, 0.13 * spill)}`,
            }}
          />

          {/* 暖墨背层：屏暗时先压掉素材屏的冷蓝灰（禁蓝白冷光） */}
          <div
            style={{
              position: 'absolute',
              left: SCR.x,
              top: SCR.y,
              width: SCR.w,
              height: SCR.h,
              borderRadius: SCR.r,
              backgroundColor: alpha(C.ink, 0.75 * dim),
            }}
          />

          {/* 暖纸屏层：1.0（亮）→ 0.08（暗但不锁屏）；屏内内容极淡 */}
          <div
            style={{
              position: 'absolute',
              left: SCR.x,
              top: SCR.y,
              width: SCR.w,
              height: SCR.h,
              borderRadius: SCR.r,
              overflow: 'hidden',
              opacity: screenOp,
              background: `linear-gradient(176deg, ${C.paper} 0%, ${C.paperDeep} 46%, ${C.paperMuted} 100%)`,
              boxShadow: `inset 0 0 30px ${alpha(C.ink, 0.07)}`,
            }}
          >
            <div style={{ position: 'absolute', inset: 0, opacity: content }}>
              {/* 搜索框（极淡） */}
              <div
                style={{
                  position: 'absolute',
                  left: UI.pad,
                  top: UI.fieldY,
                  width: SCR.w - UI.pad * 2,
                  height: UI.fieldH,
                  borderRadius: 6,
                  border: `1px solid ${alpha(C.ink, 0.16)}`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: UI.pad + 12,
                  top: UI.fieldY + 8,
                  fontFamily: fontFamilies.serif,
                  fontSize: 12,
                  lineHeight: 1,
                  letterSpacing: '0.02em',
                  color: alpha(C.ink, 0.4),
                }}
              >
                三字经
              </div>
              {/* 3×2 缩略（s33 结果页的微缩回响） */}
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                return (
                  <div
                    key={`card-${i}`}
                    style={{
                      position: 'absolute',
                      left: UI.pad + col * (UI.cardW + 8),
                      top: UI.cardY + row * UI.cardGapY,
                      width: UI.cardW,
                      height: UI.cardH,
                      borderRadius: 2,
                      border: `1px solid ${alpha(C.ink, 0.13)}`,
                      backgroundColor: alpha(C.ink, 0.05),
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 10,
                        top: 36,
                        width: 44,
                        height: 2,
                        borderRadius: 1,
                        backgroundColor: alpha(C.ink, 0.1),
                      }}
                    />
                  </div>
                );
              })}
              {/* 联想 / 结果行（极淡横线） */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={`line-${i}`}
                  style={{
                    position: 'absolute',
                    left: UI.pad,
                    top: 236 + i * 42,
                    width: SCR.w - UI.pad * 2,
                    height: 1,
                    backgroundColor: alpha(C.ink, 0.09),
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 浮尘（screen，14 颗） */}
      <DustField seed="s34-dust" count={14} goldRatio={0.25} wind={0.5} blend="screen" opacity={0.4} />

      {/* 四角压暗：手是画面里唯一受光的面 */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: `radial-gradient(ellipse 1200px 880px at 45% 42%, transparent 48%, ${alpha(C.bg, 0.62)} 100%)`,
        }}
      />

      <CaptionInk cue="s34" />
    </AbsoluteFill>
  );
};

export default S34;