import type { CSSProperties, FC, ReactNode } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, COMP, EASE, FN } from '../motion-tokens';

/**
 * 镜 23 · 你挂在嘴边的成语 / 古装剧 / 历史科普 / 四字句 · 局部帧 [0,300) · 300f（全片 F3615–3915）
 *
 * 结构：4 组 × 67f，镜内 Sequence 快切（from 16 + g*67，duration 67；净窗口本地 16–284），
 * 每组：pop 0–8（BACK，scale 0.94→1、x +18→0）→ hold 8–52（微推 1.03）→ out 55–67（x −12、opacity→0）。
 * 组底一律亮纸（字幕 tone=ink 可读）：组①成语浮窗 / 组③手机刷历史科普 / 组④四字句纸卡，全代码。
 * 组②古装剧重制（P1-A 修复）：G09 古装空房间（屏风/矮几/窗）做剧照底，叠代码层
 * 烛火（暖金光点 + 确定性呼吸）/ 屏风边（右侧深褐屏风入画 + 折痕）/ 右下前景一角衣料
 * （暗褐块 + 褶皱线）；**不用人形图标**（原人形剪影已移除）。
 * 字幕：双 cue（本地 22–129 / 141–278），组切点 83 / 150 / 217 均不落在组内 55–67 退出窗，
 * 字幕带 bottom 120 由 caption-cues 统一，不与剧照字幕条（画框内 y≈570）叠压。
 * 资产：frames/G09-v1.jpg（仅组②）；其余纯代码。
 * 转场：入 dipD 10 / 出 dipP 10，归 ShotShell。
 */

const GroupFrame: FC<{ children: ReactNode; bg: string }> = ({ children, bg }) => {
  const f = useCurrentFrame(); // 组内本地帧 0..66
  const pop = FN.p(f, 0, 8, EASE.BACK);
  const hold = FN.p(f, 8, 52, EASE.DRIFT);
  const out = FN.p(f, 55, 67, EASE.IN);
  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          opacity: Math.min(1, pop * 1.6) * (1 - out),
          transform: `translateX(${(1 - pop) * 18 - 12 * out}px) scale(${(0.94 + 0.06 * pop) * (1 + 0.03 * hold)})`,
          transformOrigin: '50% 46%',
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Chip: FC<{ text: string; style?: CSSProperties }> = ({ text, style }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        ...COMP.cardPop(f, 6),
        display: 'inline-flex',
        alignItems: 'center',
        padding: '10px 20px',
        background: C.paper,
        border: `1px solid ${alpha(C.ink, 0.18)}`,
        boxShadow: `2px 2px 0 0 ${C.paperDeep}`,
        fontFamily: fontFamilies.sans,
        fontWeight: 700,
        fontSize: 22,
        letterSpacing: 2,
        color: C.ink,
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** 组 1：成语弹窗（系统通知 / 词典浮窗） */
const G1: FC = () => (
  <GroupFrame bg={C.paper}>
    <div style={{ position: 'absolute', left: 960, top: 470, transform: 'translate(-50%, -50%)' }}>
      {/* 浮窗 */}
      <div
        style={{
          width: 760,
          background: C.paper,
          border: `1px solid ${alpha(C.ink, 0.14)}`,
          boxShadow: `0 26px 40px ${alpha(C.ink, 0.14)}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '14px 18px',
            borderBottom: `1px solid ${alpha(C.ink, 0.12)}`,
            fontFamily: fontFamilies.sans,
            fontSize: 20,
            color: C.muted,
            letterSpacing: 1,
          }}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 10, height: 10, borderRadius: 5, background: alpha(C.ink, 0.16) }} />
          ))}
          <span style={{ marginLeft: 10 }}>今日成语</span>
        </div>
        <div style={{ padding: '34px 28px 30px', textAlign: 'center' }}>
          <div style={{ fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 128, lineHeight: 1, color: C.ink, letterSpacing: 10 }}>
            守株待兔
          </div>
          <div style={{ marginTop: 22, fontFamily: fontFamilies.sans, fontSize: 24, color: C.muted, letterSpacing: 1 }}>
            典出《韩非子·五蠹》—— 你上周还拿它吐槽同事
          </div>
        </div>
      </div>
    </div>
    <Chip text="成 语" style={{ left: 330, top: 180 }} />
  </GroupFrame>
);

/** 组 2：古装剧重制（剧照画框：G09 古装空房间压成烛光夜内景 + 代码烛火/屏风边/衣角，无人形图标） */
const G2: FC = () => {
  const f = useCurrentFrame();
  const TAU = Math.PI * 2;
  // 烛火呼吸：两条不同周期的 sin 叠加（确定性；不做频闪，只是烛焰的慢抖）
  const flick = 0.86 + 0.1 * Math.sin((f / 4.3) * TAU) + 0.05 * Math.sin((f / 9.7) * TAU + 1.7);
  const lit = FN.p(f, 0, 8, EASE.INKOUT);

  return (
    <GroupFrame bg={C.paperMuted}>
      <div style={{ position: 'absolute', left: 960, top: 450, transform: 'translate(-50%, -50%) rotate(-1.2deg)' }}>
        {/* 剧照画框（1180×664 = 16:9；G09 原图同比，Plate cover 无裁切） */}
        <div
          style={{
            position: 'relative',
            width: 1180,
            height: 664,
            overflow: 'hidden',
            boxShadow: `0 30px 52px ${alpha(C.ink, 0.22)}`,
          }}
        >
          {/* 底：G09 古装空房间（窗 / 矮几 / 空墙），压成烛光夜内景 */}
          <Plate src="longwenbiamying/frames/G09-v1.jpg" />
          <AbsoluteFill style={{ backgroundColor: alpha(C.bg, 0.48) }} />
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background: `linear-gradient(180deg, ${alpha(C.bg, 0.42)} 0%, ${alpha(C.bg, 0.05)} 34%, ${alpha(C.bg, 0.02)} 62%, ${alpha(C.bg, 0.46)} 100%)`,
            }}
          />
          {/* 窗是唯一的外部光：暖纸色 bloom 打亮窗棂与墙上的窗影 */}
          <LightWash mode="bloom" color="paper" from={[150, 210]} width={350} opacity={0.17} blur={72} />
          <LightWash mode="bloom" color="gold" from={[310, 260]} width={450} opacity={0.11} blur={92} />

          {/* 屏风边：右侧深褐屏风入画（墙上的暗影 + 折痕 + 烛光擦边） */}
          <div
            style={{
              position: 'absolute',
              left: 918,
              top: 0,
              width: 100,
              height: 600,
              background: `linear-gradient(90deg, transparent 0%, ${alpha(C.ink, 0.2)} 100%)`,
              filter: 'blur(14px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 988,
              top: -24,
              width: 210,
              height: 604,
              transform: 'skewY(-1.6deg)',
              transformOrigin: '100% 0',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(90deg, ${alpha(C.ink, 0.97)} 0%, ${alpha(C.ink, 0.9)} 42%, ${alpha(C.ink, 0.95)} 100%)`,
              }}
            />
            {/* 屏风框：上横档 + 下横档 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 34,
                height: 7,
                background: `linear-gradient(180deg, ${alpha(C.paper, 0.3)}, ${alpha(C.paper, 0.08)})`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 548,
                height: 12,
                background: `linear-gradient(180deg, ${alpha(C.ink, 0.98)} 0%, ${alpha(C.ink, 0.86)} 40%, ${alpha(C.ink, 0.98)} 100%)`,
                boxShadow: `inset 0 1px 0 ${alpha(C.paper, 0.14)}, 0 6px 16px ${alpha(C.bg, 0.7)}`,
              }}
            />
            {/* 折痕（三道，深浅各一） */}
            {[48, 112, 172].map((x) => (
              <div
                key={`screen-fold-${x}`}
                style={{
                  position: 'absolute',
                  left: x,
                  top: 40,
                  width: 2,
                  height: 508,
                  background: `linear-gradient(180deg, ${alpha(C.paper, 0.12)}, ${alpha(C.paper, 0.02)})`,
                }}
              />
            ))}
            {/* 烛光擦在屏风左缘（竖条暖光，中间亮、两端收） */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 268,
                width: 2,
                height: 286,
                background: `linear-gradient(180deg, transparent, ${alpha(C.gold, 0.42 * flick)}, transparent)`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 300,
                width: 60,
                height: 220,
                background: `linear-gradient(90deg, ${alpha(C.gold, 0.1 * flick)}, transparent)`,
                filter: 'blur(8px)',
              }}
            />
          </div>

          {/* 一角衣料：右下前景衣角（暗褐块 + 褶皱线 + 烛光暖边，只占右下角） */}
          <div
            style={{
              position: 'absolute',
              left: 936,
              top: 512,
              width: 258,
              height: 56,
              background: alpha(C.ink, 0.3),
              filter: 'blur(18px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 862,
              top: 530,
              width: 336,
              height: 150,
              clipPath: 'polygon(100% 0%, 100% 100%, 0% 100%, 40% 24%)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(150deg, ${alpha(C.ink, 0.98)} 0%, ${alpha(C.ink, 0.88)} 54%, ${alpha(C.bg, 0.94)} 100%)`,
              }}
            />
            {/* 受光边：上缘一道暖光（烛在左后方） */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(150deg, ${alpha(C.gold, 0.42)} 0%, transparent 32%)`,
              }}
            />
            {/* 褶皱：暗谷 + 纸色亮脊交替 */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={`cloth-fold-${i}`}
                style={{
                  position: 'absolute',
                  left: 24 + i * 54,
                  top: -24,
                  width: i % 2 === 0 ? 2.5 : 1.5,
                  height: 210,
                  transform: 'rotate(-20deg)',
                  background:
                    i % 2 === 0
                      ? `linear-gradient(180deg, transparent, ${alpha(C.bg, 0.8)}, transparent)`
                      : `linear-gradient(180deg, transparent, ${alpha(C.paper, 0.1)}, transparent)`,
                }}
              />
            ))}
          </div>

          {/* 烛火：矮几右端蜡烛（暖金光点 + 呼吸 + 墙面暖光） */}
          <div style={{ position: 'absolute', left: 628, top: 418, width: 20, height: 78 }}>
            {/* 蜡烛体：受烛光，右缘偏暗 */}
            <div
              style={{
                position: 'absolute',
                left: 5,
                top: 16,
                width: 11,
                height: 58,
                borderRadius: 1,
                background: `linear-gradient(90deg, ${alpha(C.paper, 1)} 0%, ${alpha(C.paperMuted, 1)} 62%, ${alpha(C.paperDeep, 0.95)} 100%)`,
                boxShadow: `0 5px 12px ${alpha(C.bg, 0.55)}`,
              }}
            />
            {/* 蜡面 + 烛芯 */}
            <div style={{ position: 'absolute', left: 5, top: 14, width: 11, height: 4, borderRadius: 2, background: alpha(C.paper, 0.95) }} />
            <div style={{ position: 'absolute', left: 9.4, top: 7, width: 2, height: 9, background: alpha(C.ink, 0.9) }} />
            {/* 焰外晕 */}
            <div
              style={{
                position: 'absolute',
                left: -18,
                top: -26,
                width: 56,
                height: 70,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${alpha(C.gold, 0.5)} 0%, transparent 66%)`,
                filter: 'blur(7px)',
                opacity: lit * flick,
              }}
            />
            {/* 火苗（accent 芯 + gold 边；scaleY 呼吸，origin 在底） */}
            <div
              style={{
                position: 'absolute',
                left: 6,
                top: -4,
                width: 10,
                height: 18,
                borderRadius: '50% 50% 46% 46% / 68% 68% 32% 32%',
                background: `radial-gradient(ellipse at 50% 72%, ${C.accent} 0%, ${C.accent} 30%, ${C.gold} 66%, ${alpha(C.gold, 0)} 100%)`,
                transform: `scaleY(${0.9 + 0.18 * flick})`,
                transformOrigin: '50% 100%',
                opacity: lit,
              }}
            />
          </div>
          {/* 烛光：焰心 / 墙面暖斑 / 桌面近光 */}
          <LightWash mode="bloom" color="gold" from={[640, 430]} width={140} opacity={0.4 * flick * lit} blur={36} />
          <LightWash mode="bloom" color="gold" from={[840, 420]} width={380} opacity={0.2 * flick * lit} blur={92} />
          <LightWash mode="bloom" color="paper" from={[560, 470]} width={150} opacity={0.08 * flick * lit} blur={46} />

          {/* 暗角：把纸色空房间收成「一帧烛光剧照」 */}
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background: `radial-gradient(ellipse 62% 58% at 46% 44%, transparent 34%, ${alpha(C.bg, 0.5)} 100%)`,
            }}
          />

          {/* 剧集字幕条（剧照画框内，假台词；与画外旁白字幕分属两层） */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 46,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: alpha(C.paper, 0.84),
              borderTop: `1px solid ${alpha(C.ink, 0.1)}`,
              fontFamily: fontFamilies.serif,
              fontSize: 26,
              color: C.ink,
              letterSpacing: 2,
            }}
          >
            大人，这典故，臣妾熟。
          </div>
        </div>
      </div>
      <Chip text="古装剧" style={{ left: 1600, top: 150 }} />
    </GroupFrame>
  );
};

/** 组 3：手机刷历史科普 */
const G3: FC = () => {
  const f = useCurrentFrame();
  const cardIn = COMP.cardPop(f, 4);
  return (
    <GroupFrame bg={C.paper}>
      <div style={{ position: 'absolute', left: 960, top: 470, transform: 'translate(-50%, -50%)' }}>
        {/* 手机壳 */}
        <div
          style={{
            position: 'relative',
            width: 330,
            height: 610,
            background: C.ink,
            borderRadius: 34,
            padding: 12,
            boxShadow: `0 26px 46px ${alpha(C.ink, 0.22)}`,
          }}
        >
          <div style={{ position: 'relative', width: '100%', height: '100%', background: C.paper, borderRadius: 24, overflow: 'hidden' }}>
            <div style={{ padding: '18px 18px 10px', fontFamily: fontFamilies.sans, fontSize: 14, color: C.muted, letterSpacing: 1 }}>
              历史 · 推荐
            </div>
            <div style={{ ...cardIn, margin: '10px 16px', border: `1px solid ${alpha(C.ink, 0.12)}`, background: C.paperDeep, padding: 16 }}>
              <div style={{ fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 30, color: C.ink, lineHeight: 1.35 }}>
                唐朝人过年，为什么要喝屠苏酒？
              </div>
              <div style={{ marginTop: 12, fontFamily: fontFamilies.sans, fontSize: 16, color: C.muted, lineHeight: 1.6 }}>
                一个被讲了一千年的小典故。
              </div>
            </div>
            {/* 进度条 */}
            <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16, height: 4, background: alpha(C.ink, 0.12) }}>
              <div style={{ width: `${40 + 40 * FN.p(f, 4, 22, EASE.SLOW)}%`, height: '100%', background: alpha(C.ink, 0.4) }} />
            </div>
          </div>
        </div>
      </div>
      <Chip text="历史科普" style={{ left: 1320, top: 200 }} />
    </GroupFrame>
  );
};

/** 组 4：四字句对应弹出（纸卡 + 出处）—— 卡片内自带四字与出处，避免 PaperCard 单列溢出裁切 */
const G4: FC = () => (
  <GroupFrame bg={C.paperDeep}>
    <div style={{ position: 'absolute', left: 960, top: 470, transform: 'translate(-50%, -50%)' }}>
      <div
        style={{
          width: 760,
          background: C.paper,
          border: `1px solid ${alpha(C.ink, 0.12)}`,
          boxShadow: `6px 6px 0 0 ${alpha(C.ink, 0.1)}, 0 26px 40px ${alpha(C.ink, 0.14)}`,
          padding: '44px 30px 38px',
          textAlign: 'center',
        }}
      >
        <div style={{ fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 118, lineHeight: 1, color: C.ink, letterSpacing: 10 }}>
          重华大孝
        </div>
        <div style={{ marginTop: 26, fontFamily: fontFamilies.sans, fontSize: 26, color: C.muted, letterSpacing: 2 }}>
          《史记·五帝本纪》· 舜
        </div>
      </div>
    </div>
    <Chip text="典 故" style={{ left: 330, top: 180 }} />
  </GroupFrame>
);

const S23: FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.paper }}>
    {[0, 1, 2, 3].map((g) => (
      <Sequence key={g} from={16 + g * 67} durationInFrames={67} name={`s23-g${g + 1}`}>
        {g === 0 ? <G1 /> : g === 1 ? <G2 /> : g === 2 ? <G3 /> : <G4 />}
      </Sequence>
    ))}
    <CaptionInk cue="s23" />
  </AbsoluteFill>
);

export default S23;
