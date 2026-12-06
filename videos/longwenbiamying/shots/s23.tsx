import type { CSSProperties, FC, ReactNode } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { InkFigure } from '../components/InkFigure';
import { alpha } from '../components/ink';
import { C, COMP, EASE, FN } from '../motion-tokens';

/**
 * s14 · 96f · 972–1068「成语 / 古装剧 / 历史科普 / 四字句——典故它早收完了」
 *
 * 结构：4 组 × 24f，用 4 个 Sequence 在镜内快切（0/24/48/72 硬切、无遮罩、无跨镜图层）。
 * 每组：0–4 弹入（scale 0.94→1、x +18→0、BACK）→ 4–18 hold + 微推 1.03 → 18–24 退出（x −12、opacity→0）。
 * 组底一律亮纸（ink 字幕可读）；信息提示 chip 在每组 +6f 用 `COMP.cardPop` 弹出。
 * 资产：无 G/F 依赖，纯代码 UI（art-direction §6.3 s14 现代四组）。
 * 转场：入 cut / 出 dipP 10，归 ShotShell。
 */

const GroupFrame: FC<{ children: ReactNode; bg: string }> = ({ children, bg }) => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 96f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(95, Math.max(0, ((rawFrame - 16) * 95) / 268));
  const pop = FN.p(f, 0, 4, EASE.BACK);
  const hold = FN.p(f, 4, 18, EASE.DRIFT);
  const out = FN.p(f, 18, 24, EASE.IN);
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

/** 组 2：古装剧（剧照画框 + 字幕条） */
const G2: FC = () => (
  <GroupFrame bg={C.paperMuted}>
    <div style={{ position: 'absolute', left: 960, top: 470, transform: 'translate(-50%, -50%)' }}>
      <div
        style={{
          position: 'relative',
          width: 980,
          height: 552,
          background: `linear-gradient(160deg, ${C.paper} 0%, ${C.paperDeep} 100%)`,
          boxShadow: `0 26px 46px ${alpha(C.ink, 0.16)}`,
          overflow: 'hidden',
        }}
      >
        {/* 光从左上斜切 */}
        <div
          style={{
            position: 'absolute',
            left: -180,
            top: -120,
            width: 620,
            height: 760,
            background: `linear-gradient(104deg, ${alpha(C.paper, 0.7)}, transparent 70%)`,
            transform: 'rotate(10deg)',
          }}
        />
        {/* 两个人影 */}
        <div style={{ position: 'absolute', left: 300, bottom: 78 }}>
          <InkFigure variant="stand" size={300} opacity={0.62} />
        </div>
        <div style={{ position: 'absolute', left: 610, bottom: 82 }}>
          <InkFigure variant="stand" size={286} opacity={0.5} flip />
        </div>
        {/* 字幕条 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '14px 24px',
            background: alpha(C.paper, 0.86),
            borderTop: `1px solid ${alpha(C.ink, 0.1)}`,
            fontFamily: fontFamilies.serif,
            fontSize: 30,
            color: C.ink,
            letterSpacing: 2,
            textAlign: 'center',
          }}
        >
          大人，这典故，臣妾熟。
        </div>
      </div>
    </div>
    <Chip text="古装剧" style={{ left: 330, top: 180 }} />
  </GroupFrame>
);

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

const S14: FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.paper }}>
    {[0, 1, 2, 3].map((g) => (
      <Sequence key={g} from={g * 24} durationInFrames={24} name={`s14-g${g + 1}`}>
        {g === 0 ? <G1 /> : g === 1 ? <G2 /> : g === 2 ? <G3 /> : <G4 />}
      </Sequence>
    ))}
    <CaptionInk cue="s23" />
  </AbsoluteFill>
);

export default S14;
