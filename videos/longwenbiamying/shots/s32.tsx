/* 镜 32 · 搜《三字经》，联想词是满的 · 局部帧 [0,150) · 150f（全片 F5505–5655）
 *
 * 分层（全代码暖纸 UI / storyboard X12，与 s31 同一版式参数；禁 logo / 真人脸 / 冷光）：
 *   P  暖纸屏：C.paper → C.paperDeep 微渐变 + 左上柔光 + 四角压暗
 *   X1 搜索框：与 s31 同尺寸（圆角 10 / 1px 墨 12% 边 / 自绘放大镜）
 *   X2 输入「三字经」：8f 起、错峰 8f、3f/字（27f 打完）
 *   X3 联想词 8 条（serif 26 墨 70%）：40–98f 自下而上密集滚入，末尾停住；满屏对拍 s31 的空
 *   X4 光标：2px 墨条，20f 周期方波（COMP.caretBlink）
 *
 * 入场 cut 0f / 出镜 cut 0f 由 ShotShell 负责（manifest s32），本文件不自叠转场遮罩。
 *
 * 版式口径：与 s31 完全同一套 1440×810 设计坐标（×1.3333 铺满 + 1.6% 慢推）；
 * 「同版式」靠参数一致，不抽共享组件（§1.10）。
 * 对拍设计：0–40f 联想区仍是 s31 尾帧那 5 条空横线，输入完成后第 40f 起词条把空行填满 ——
 * 前镜的「空」与后镜的「满」在同一机位、同一灰度上被看见。
 *
 * 关键帧：0–8 chrome 起；8–27 输入「三字经」；40–98 八条联想词错峰滚入（6f 间隔、16f、
 * y +46→0）；98–150 停住（光标 blink，词条满屏）。
 * seed：无 —— 纯确定性 UI，无粒子 / 无随机。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { alpha } from '../components/ink';
import { C, COMP, EASE, FN } from '../motion-tokens';

/** 设计画布 1440×810 → 画幅 1920×1080（×1.3333）：与 s31 同一取景口径 */
const SCALE = 4 / 3;

/** 搜索框（设计坐标）：与 s31 逐值一致 */
const FIELD = { x: 128, y: 84, w: 1184, h: 116 } as const;
/** 联想区（设计坐标）：8 条 52px 词条（与 s31 的 5 条空行同一行距） */
const LIST = { x: 128, w: 1184, headY: 258, top: 296, rowH: 52 } as const;
/** 设计画布底部提示 */
const FOOT = { x: 132, y: 752 } as const;

const CHARS = ['三', '字', '经'] as const;

/** 8 条联想词：全是《三字经》的商品化入口，没有一条通向这本旧书 */
const SUGG = [
  '三字经 全文',
  '三字经 原文 注音',
  '人之初 性本善',
  '三字经 朗读 童声',
  '三字经 讲解 三分钟',
  '三字经 儿歌',
  '三字经 教案',
  '三字经 背诵 跟读',
] as const;

const S32: FC = () => {
  const f = useCurrentFrame();

  // 前 5 条空行从 0f 就在（= s31 尾帧同版式），第 40f 起才有词滚进来
  const push = FN.p(f, 0, 150, EASE.SLOW);
  const chrome = FN.p(f, 0, 8, EASE.INKOUT);
  const focus = FN.p(f, 6, 16, EASE.INKOUT);
  const blink = COMP.caretBlink(f, 20);
  const placeholder = 1 - FN.p(f, 4, 8, EASE.IN);

  const chars = CHARS.map((ch, i) => ({ ch, op: FN.charOpacity(f, 8, i, 8, 3) }));
  const shown = chars.reduce((sum, c) => sum + c.op, 0);
  const clearOp = Math.min(1, shown) * FN.p(f, 8, 16, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paperDeep, overflow: 'hidden' }}>
      {/* 暖纸屏底 + 左上柔光 + 四角压暗（与 s31 同色同向） */}
      <AbsoluteFill
        style={{ background: `linear-gradient(168deg, ${C.paper} 0%, ${C.paper} 34%, ${C.paperDeep} 100%)` }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 980px 720px at 15% 4%, ${alpha(C.paper, 0.7)}, transparent 62%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            `radial-gradient(ellipse 1180px 860px at 52% 46%, transparent 56%, ${alpha(C.ink, 0.08)} 100%)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1440,
          height: 810,
          transform: `scale(${SCALE})`,
          transformOrigin: '0 0',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `scale(${1 + 0.016 * push})`,
            transformOrigin: '50% 50%',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: chrome,
              transform: `translateY(${(1 - chrome) * 4}px)`,
            }}
          >
            {/* 搜索框 */}
            <div
              style={{
                position: 'absolute',
                left: FIELD.x,
                top: FIELD.y,
                width: FIELD.w,
                height: FIELD.h,
                borderRadius: 10,
                border: `1px solid ${alpha(C.ink, 0.12 + 0.06 * focus)}`,
                backgroundColor: C.paper,
                boxShadow: `inset 0 1px 0 ${alpha(C.paper, 0.9)}, 0 10px 26px ${alpha(C.ink, 0.05)}`,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: 34,
                paddingRight: 28,
              }}
            >
              <svg width={26} height={26} viewBox="0 0 26 26" style={{ flexShrink: 0 }}>
                <circle cx={11} cy={11} r={7.5} fill="none" stroke={alpha(C.ink, 0.45)} strokeWidth={2} />
                <line
                  x1={16.5}
                  y1={16.5}
                  x2={23}
                  y2={23}
                  stroke={alpha(C.ink, 0.45)}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </svg>

              <div
                style={{
                  position: 'relative',
                  marginLeft: 18,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: fontFamilies.serif,
                  fontWeight: 400,
                  fontSize: 34,
                  lineHeight: 1,
                  letterSpacing: '0.02em',
                  color: alpha(C.ink, 0.8),
                }}
              >
                {chars.map((c) => (
                  <span key={c.ch} style={{ display: c.op > 0.001 ? 'inline-block' : 'none', opacity: c.op }}>
                    {c.ch}
                  </span>
                ))}
                <span
                  style={{
                    display: 'inline-block',
                    width: 2,
                    height: 36,
                    marginLeft: 2,
                    borderRadius: 1,
                    backgroundColor: alpha(C.ink, 0.9),
                    opacity: blink,
                    zIndex: 2,
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 4,
                    opacity: placeholder,
                    color: alpha(C.ink, 0.3),
                    whiteSpace: 'nowrap',
                    zIndex: 1,
                  }}
                >
                  搜一个典故
                </span>
              </div>

              <div style={{ position: 'relative', width: 22, height: 22, marginLeft: 'auto', opacity: 0.4 * clearOp }}>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 10,
                    width: 22,
                    height: 1.5,
                    backgroundColor: alpha(C.ink, 0.8),
                    transform: 'rotate(45deg)',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 10,
                    width: 22,
                    height: 1.5,
                    backgroundColor: alpha(C.ink, 0.8),
                    transform: 'rotate(-45deg)',
                  }}
                />
              </div>
            </div>

            {/* 联想区小标（与 s31 同位同字，空白 vs 满屏在这一行下面发生） */}
            <div
              style={{
                position: 'absolute',
                left: LIST.x + 4,
                top: LIST.headY,
                fontFamily: fontFamilies.sans,
                fontWeight: 400,
                fontSize: 16,
                letterSpacing: '0.16em',
                color: alpha(C.ink, 0.42),
              }}
            >
              猜你想搜
            </div>

            {/* 8 条联想词：自下而上密集滚入（容器裁切，读到「滚」而不是「弹」） */}
            <div
              style={{
                position: 'absolute',
                left: LIST.x,
                top: LIST.top,
                width: LIST.w,
                height: SUGG.length * LIST.rowH,
                overflow: 'hidden',
              }}
            >
              {SUGG.map((text, i) => {
                const start = 40 + i * 6;
                const q = FN.p(f, start, start + 16, EASE.INKOUT);
                // 前 5 行的横线从 0f 就在（= s31 尾帧的空行）；第 6 行起连横线一起滚进来
                const lineOp = i < 5 ? 0.08 : 0.08 * q;
                return (
                  <div
                    key={text}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: i * LIST.rowH,
                      width: LIST.w,
                      height: LIST.rowH,
                      overflow: 'hidden',
                      borderBottom: `1px solid ${alpha(C.ink, lineOp)}`,
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: 0,
                        height: LIST.rowH,
                        display: 'flex',
                        alignItems: 'center',
                        fontFamily: fontFamilies.serif,
                        fontWeight: 400,
                        fontSize: 26,
                        letterSpacing: '0.01em',
                        color: alpha(C.ink, 0.7),
                        opacity: q,
                        transform: `translateY(${(1 - q) * 46}px)`,
                      }}
                    >
                      {text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 底部提示（与 s31 一致） */}
            <div
              style={{
                position: 'absolute',
                left: FOOT.x,
                top: FOOT.y,
                fontFamily: fontFamilies.sans,
                fontWeight: 400,
                fontSize: 14,
                letterSpacing: '0.08em',
                color: alpha(C.ink, 0.3),
              }}
            >
              按回车，开始搜索
            </div>
          </div>
        </div>
      </div>

      <CaptionInk cue="s32" />
    </AbsoluteFill>
  );
};

export default S32;
