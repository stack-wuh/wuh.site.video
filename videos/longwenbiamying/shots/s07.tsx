/* 镜 07 · 没人需要它的时候，它也在 · 局部帧 [0,150) · 150f（全片 F900–1050）
 *
 * 导演口径（2026-12-13 二审 0:36）：「门缝」表达"没人需要它"不对——门缝读出来是
 * 偷看/密室/未关严。改成 **闭馆后的空阅览室**，用"人走了"的物证来讲"没人需要"：
 * 长桌两侧一排空椅、台灯全灭、窗外已是傍晚，整张桌上只剩这一本书摊开着。
 *
 * 分层（全代码，无新素材）：
 *   暖黑底 + 暗角 → 窗外暮光（左上，唯一光源）→ 桌面（透视梯形 + 木纹 + 远沿一道光）
 *   → 椅背剪影两列（迎光沿口一道金边）→ 三盏熄灭的台灯（只留罩沿一点暖反光）
 *   → 桌上一道光楔 → 摊开的书（全画面唯一亮物，落影压在桌面上）→ 浮尘（只在光里）
 *   → 字幕。
 *
 * 关键帧：0–150 相机固定微推 1→1.025（EASE.SLOW）；0–40 暮光渗出到满；
 * 30–120 浮尘缓慢漂移；90–150 书页边缘一道极缓的高光呼吸（"它还在"）。
 * 入 cut / 出 cut（manifest s07），本文件不自叠转场。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 书摊开在桌面上的位置与角度（全画面唯一亮物） */
const BOOK = { x: 1430, y: 926, w: 262, h: 176, rot: -7 } as const;

/** 桌面透视梯形（近大远小，远沿是窗光擦过的一道） */
const TABLE = {
  nearL: [-180, 1120],
  nearR: [2100, 1120],
  farR: [1432, 596],
  farL: [496, 596],
} as const;

const Chair: FC<{ x: number; y: number; s: number; flip?: boolean }> = ({ x, y, s, flip }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: 122 * s,
      height: 190 * s,
      transform: `scale(${flip ? -1 : 1}, 1)`,
      transformOrigin: '50% 100%',
      opacity: 1,
    }}
  >
    {/* 椅背 */}
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 122 * s,
        height: 96 * s,
        borderRadius: `${7 * s}px ${7 * s}px ${3 * s}px ${3 * s}px`,
        background: `linear-gradient(180deg, ${alpha(C.ink, 0.82)} 0%, ${alpha(C.bg, 0.92)} 100%)`,
        borderTop: `${Math.max(1, 2 * s)}px solid ${alpha(C.gold, 0.3)}`,
        boxShadow: `0 ${6 * s}px ${18 * s}px ${alpha(C.bg, 0.55)}`,
      }}
    />
    {/* 座面 */}
    <div
      style={{
        position: 'absolute',
        left: -6 * s,
        top: 108 * s,
        width: 134 * s,
        height: 16 * s,
        borderRadius: 3 * s,
        background: `linear-gradient(180deg, ${alpha(C.ink, 0.9)} 0%, ${alpha(C.bg, 0.9)} 100%)`,
        borderTop: `${Math.max(1, 1.5 * s)}px solid ${alpha(C.gold, 0.26)}`,
      }}
    />
    {/* 前腿两根 */}
    {[10, 96].map((lx) => (
      <div
        key={lx}
        style={{
          position: 'absolute',
          left: lx * s,
          top: 120 * s,
          width: 6 * s,
          height: 68 * s,
          background: `linear-gradient(180deg, ${alpha(C.ink, 0.9)} 0%, ${alpha(C.bg, 0.95)} 100%)`,
        }}
      />
    ))}
  </div>
);

const Lamp: FC<{ x: number; y: number; s: number; rim?: number }> = ({ x, y, s, rim = 0.16 }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: 110 * s, height: 130 * s }}>
    {/* 灯罩（灭）：只有罩沿被窗光擦到一点 */}
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 96 * s,
        height: 40 * s,
        borderTopLeftRadius: `${46 * s}px ${26 * s}px`,
        borderTopRightRadius: `${46 * s}px ${26 * s}px`,
        background: `linear-gradient(180deg, ${alpha(C.ink, 0.96)} 0%, ${alpha(C.bg, 0.98)} 100%)`,
        borderTop: `${Math.max(1, 1.6 * s)}px solid ${alpha(C.gold, rim)}`,
        boxShadow: `inset 0 ${8 * s}px ${16 * s}px ${alpha(C.bg, 0.9)}`,
      }}
    />
    {/* 灯杆 */}
    <div
      style={{
        position: 'absolute',
        left: 47 * s,
        top: 38 * s,
        width: Math.max(2, 4.5 * s),
        height: 62 * s,
        background: `linear-gradient(90deg, ${alpha(C.ink, 0.95)} 0%, ${alpha(C.muted, 0.5)} 46%, ${alpha(C.ink, 0.95)} 100%)`,
      }}
    />
    {/* 灯座 */}
    <div
      style={{
        position: 'absolute',
        left: 26 * s,
        top: 98 * s,
        width: 48 * s,
        height: 10 * s,
        borderRadius: '50%',
        background: alpha(C.ink, 0.85),
      }}
    />
  </div>
);

const S07: FC = () => {
  const frame = useCurrentFrame();

  const push = 1 + 0.025 * FN.p(frame, 0, 150, EASE.SLOW);
  const dusk = FN.p(frame, 0, 40, EASE.INKOUT); // 暮光渗出
  const pageGlow = 0.5 + 0.5 * Math.sin(((frame - 60) / 90) * Math.PI * 2); // 书页呼吸
  const mote = FN.p(frame, 30, 120, EASE.DRIFT);

  /* 浮尘：只在窗光那一片里漂（确定性 seed） */
  const motes = new Array(12).fill(0).map((_, i) => ({
    x: 360 + 980 * random(`s07-mote-x-${i}`),
    y: 300 + 620 * random(`s07-mote-y-${i}`),
    r: 1.2 + 1.8 * random(`s07-mote-r-${i}`),
    dx: (random(`s07-mote-dx-${i}`) - 0.5) * 46,
    dy: -18 - 26 * random(`s07-mote-dy-${i}`),
    op: 0.06 + 0.14 * random(`s07-mote-op-${i}`),
  }));

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${push})`,
          transformOrigin: '62% 64%',
        }}
      >
        {/* 0) 底：暖黑 + 暗角（黑场不是纯黑） */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(120% 96% at 26% 18%, ${alpha(C.bgLift, 0.95)} 0%, ${alpha(C.bg, 1)} 62%, #000 100%)`,
          }}
        />

        {/* 1) 窗外暮光：左上唯一光源 */}
        <div
          style={{
            position: 'absolute',
            left: -70,
            top: 36,
            width: 610,
            height: 430,
            background: `linear-gradient(168deg, ${alpha(C.paper, 0.92)} 0%, ${alpha(C.gold, 0.72)} 42%, ${alpha(C.accent, 0.5)} 100%)`,
            opacity: 0.9 * dusk,
            filter: 'blur(1.5px)',
          }}
        >
          {/* 窗棂 */}
          {[0.34, 0.68].map((r) => (
            <div
              key={`v${r}`}
              style={{
                position: 'absolute',
                left: `${r * 100}%`,
                top: 0,
                width: 16,
                height: '100%',
                background: alpha(C.bg, 0.94),
              }}
            />
          ))}
          {[0.46].map((r) => (
            <div
              key={`h${r}`}
              style={{
                position: 'absolute',
                left: 0,
                top: `${r * 100}%`,
                width: '100%',
                height: 14,
                background: alpha(C.bg, 0.94),
              }}
            />
          ))}
        </div>
        {/* 窗光外扩的一层柔光 */}
        <div
          style={{
            position: 'absolute',
            left: -180,
            top: -120,
            width: 1120,
            height: 900,
            background: `radial-gradient(ellipse at 40% 30%, ${alpha(C.gold, 0.16)} 0%, ${alpha(C.gold, 0.05)} 34%, ${alpha(C.gold, 0)} 66%)`,
            opacity: dusk,
            pointerEvents: 'none',
          }}
        />

        {/* 2) 地面：几乎不可见，只有一层极暗的反射 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 520,
            width: 1920,
            height: 600,
            background: `linear-gradient(180deg, ${alpha(C.bg, 1)} 0%, ${alpha(C.bgLift, 0.55)} 46%, ${alpha(C.bg, 1)} 100%)`,
          }}
        />

        {/* 3) 长桌：透视梯形 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: `polygon(${TABLE.nearL[0]}px ${TABLE.nearL[1]}px, ${TABLE.nearR[0]}px ${TABLE.nearR[1]}px, ${TABLE.farR[0]}px ${TABLE.farR[1]}px, ${TABLE.farL[0]}px ${TABLE.farL[1]}px)`,
            background: `linear-gradient(183deg, ${alpha(C.ink, 0.58)} 0%, ${alpha(C.ink, 0.72)} 38%, ${alpha(C.ink, 0.82)} 100%)`,
          }}
        >
          {/* 木纹：极淡的横向丝 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `repeating-linear-gradient(176deg, ${alpha(C.paper, 0.03)} 0px, ${alpha(C.paper, 0.03)} 1px, ${alpha(C.paper, 0)} 1px, ${alpha(C.paper, 0)} 9px)`,
              opacity: 0.8,
            }}
          />
        </div>
        {/* 远沿：窗光擦过的一道 */}
        <div
          style={{
            position: 'absolute',
            left: TABLE.farL[0],
            top: TABLE.farL[1] - 1,
            width: TABLE.farR[0] - TABLE.farL[0],
            height: 2,
            background: `linear-gradient(90deg, ${alpha(C.gold, 0)} 0%, ${alpha(C.gold, 0.34)} 24%, ${alpha(C.gold, 0.44)} 52%, ${alpha(C.gold, 0.12)} 100%)`,
            opacity: dusk,
          }}
        />
        {/* 桌面近边的高光（窗光在桌沿的反射） */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 1108,
            width: 1920,
            height: 3,
            background: `linear-gradient(90deg, ${alpha(C.gold, 0)} 0%, ${alpha(C.gold, 0.10)} 40%, ${alpha(C.gold, 0.06)} 70%, ${alpha(C.gold, 0)} 100%)`,
          }}
        />

        {/* 4) 空椅：两列，越近越大；迎光一侧罩一道金边 */}
        <Chair x={300} y={600} s={0.62} />
        <Chair x={236} y={700} s={0.84} />
        <Chair x={160} y={828} s={1.08} />
        <Chair x={1444} y={602} s={0.62} flip />
        <Chair x={1520} y={704} s={0.84} flip />
        <Chair x={1614} y={834} s={1.08} flip />

        {/* 5) 三盏熄灭的台灯（沿远沿排开，只有罩沿一点暖反光） */}
        <Lamp x={604} y={566} s={0.62} rim={0.18} />
        <Lamp x={880} y={572} s={0.7} rim={0.14} />
        <Lamp x={1140} y={578} s={0.76} rim={0.12} />

        {/* 6) 桌面上的一道窗光楔（从窗口斜落到书附近） */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: 'polygon(-40px 500px, 600px -40px, 1980px 1090px, 720px 1090px)',
            background: `linear-gradient(126deg, ${alpha(C.gold, 0.12)} 0%, ${alpha(C.gold, 0.05)} 38%, ${alpha(C.gold, 0)} 74%)`,
            filter: 'blur(64px)',
            opacity: 0.55 * dusk,
            pointerEvents: 'none',
          }}
        />

        {/* 7) 摊开的书：全画面唯一亮物 */}
        <div
          style={{
            position: 'absolute',
            left: BOOK.x - BOOK.w / 2,
            top: BOOK.y - BOOK.h / 2,
            width: BOOK.w,
            height: BOOK.h,
            transform: `rotate(${BOOK.rot}deg)`,
          }}
        >
          {/* 书落在桌面上的影 */}
          <div
            style={{
              position: 'absolute',
              left: 20,
              top: 30,
              width: BOOK.w,
              height: BOOK.h,
              borderRadius: 3,
              background: alpha(C.bg, 0.78),
              filter: 'blur(24px)',
              transform: 'rotate(1.2deg)',
            }}
          />
          {/* 左页 / 右页 */}
          {[0, 1].map((side) => (
            <div
              key={side}
              style={{
                position: 'absolute',
                left: side === 0 ? 0 : BOOK.w / 2,
                top: 0,
                width: BOOK.w / 2,
                height: BOOK.h,
                background:
                  side === 0
                    ? `linear-gradient(96deg, ${alpha(C.paperDeep, 0.4)} 0%, ${alpha(C.paperMuted, 0.46)} 62%, ${alpha(C.paperDeep, 0.56)} 100%)`
                    : `linear-gradient(96deg, ${alpha(C.paperDeep, 0.56)} 0%, ${alpha(C.paperMuted, 0.46)} 66%, ${alpha(C.paperDeep, 0.42)} 100%)`,
                boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.08)}, 0 ${2}px ${6}px ${alpha(C.ink, 0.10)}`,
              }}
            >
              {/* 字行：暗字，读不出内容（不是可读的书页） */}
              {[0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((r, i) => (
                <div
                  key={r}
                  style={{
                    position: 'absolute',
                    left: side === 0 ? 26 : 20,
                    right: side === 0 ? 20 : 26,
                    top: `${r * 100}%`,
                    height: 3,
                    background: alpha(C.ink, 0.16 + 0.03 * (i % 3)),
                  }}
                />
              ))}
            </div>
          ))}
          {/* 中缝：书脊凹下去的暗与一道高光 */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.w / 2 - 3,
              top: 0,
              width: 6,
              height: BOOK.h,
              background: `linear-gradient(90deg, ${alpha(C.ink, 0.24)} 0%, ${alpha(C.ink, 0.06)} 50%, ${alpha(C.ink, 0.26)} 100%)`,
            }}
          />
          {/* 书页呼吸：窗光在纸面上的一次极缓移动 */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: BOOK.w,
              height: BOOK.h,
              background: `linear-gradient(118deg, ${alpha(C.gold, 0.16)} 0%, ${alpha(C.gold, 0.04)} 42%, ${alpha(C.gold, 0)} 66%)`,
              opacity: 0.16 + 0.2 * pageGlow,
              mixBlendMode: 'screen',
            }}
          />
          {/* 页口卷曲：外缘压两道暗，纸才不是平板 */}
          <div
            style={{
              position: 'absolute',
              left: -3,
              top: 6,
              width: 10,
              height: BOOK.h - 12,
              background: `linear-gradient(90deg, ${alpha(C.ink, 0.3)} 0%, ${alpha(C.ink, 0)} 100%)`,
              filter: 'blur(4px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -3,
              top: 6,
              width: 10,
              height: BOOK.h - 12,
              background: `linear-gradient(270deg, ${alpha(C.ink, 0.26)} 0%, ${alpha(C.ink, 0)} 100%)`,
              filter: 'blur(4px)',
            }}
          />
          {/* 页口：一叠纸的厚度 */}
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 1,
                top: BOOK.h - 2 + i * 2.2,
                width: BOOK.w - 2,
                height: 1,
                background: alpha(C.paper, 0.24 - i * 0.06),
              }}
            />
          ))}
        </div>

        {/* 书周围桌面被照亮的一小片（让书"在光里"而不是"贴上去"） */}
        <div
          style={{
            position: 'absolute',
            left: BOOK.x - 300,
            top: BOOK.y - 210,
            width: 600,
            height: 400,
            background: `radial-gradient(ellipse at 52% 46%, ${alpha(C.gold, 0.07)} 0%, ${alpha(C.gold, 0.02)} 44%, ${alpha(C.gold, 0)} 70%)`,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />

        {/* 8) 浮尘：只在光带里漂 */}
        {motes.map((m, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: m.x + m.dx * mote,
              top: m.y + m.dy * mote,
              width: m.r * 2,
              height: m.r * 2,
              borderRadius: '50%',
              background: alpha(C.gold, m.op),
              filter: 'blur(0.6px)',
              mixBlendMode: 'screen',
            }}
          />
        ))}

        {/* 9) 暗角：把注意力压回桌面中央 */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(112% 96% at 58% 62%, ${alpha(C.bg, 0)} 42%, ${alpha(C.bg, 0.52)} 76%, ${alpha(C.bg, 0.9)} 100%)`,
            pointerEvents: 'none',
          }}
        />
      </div>

      <CaptionInk cue="s07" />
    </AbsoluteFill>
  );
};

export default S07;
