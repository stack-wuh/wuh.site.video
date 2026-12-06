/* 镜 31 · 搜它的句子，联想词是空的 · 局部帧 [0,150) · 150f（全片 F5355–5505）
 *
 * 分层（全代码暖纸 UI / storyboard X12，禁 logo、禁真人脸、禁蓝白冷光）：
 *   P  暖纸屏：C.paper → C.paperDeep 微渐变 + 左上柔光 + 四角压暗（纸 + 墨 + 光）
 *   X1 搜索框：圆角 10 / 1px 墨 12% 边 / 自绘放大镜（SVG 线，不用图标库）
 *   X2 输入文本：逐字「重华大孝」→ 70–88 逐字退格删空 → 95–122 重打
 *   X3 联想区：5 条空白占位（1px 墨 8% 横线，无文字）+「猜你想搜」小标；空白是构图主体
 *   X4 光标：2px 墨条，20f 周期方波（COMP.caretBlink）
 *
 * 入场 cut 0f / 出镜 cut 0f 由 ShotShell 负责（manifest s31），本文件不自叠转场遮罩。
 *
 * 版式口径：UI 按 1440×810 设计坐标实现（规范字号 34 / 26 为设计值），整层 ×1.3333 铺满
 * 1920×1080，再叠 1.6% 慢推 —— 正俯特写的取景系数；s33 结果页用原生 1920 版式，远近有别。
 *
 * 关键帧：0–10 chrome 起（opacity 0→1、y +4→0）；6–18 搜索框聚焦（边 12%→18%）；
 * 10–49 逐字「重华大孝」（错峰 12f、3f/字）；49–70 停一拍；70–88 退格删空（自末字起、
 * 每字 5f、3f 淡出）；88–95 空框 blink；95–122 重打（错峰 8f）；122–150 停，联想区仍空。
 * seed：无 —— 本镜为纯确定性 UI，无粒子 / 无随机（光标走方波）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { alpha } from '../components/ink';
import { C, COMP, EASE, FN } from '../motion-tokens';

/** 设计画布 1440×810 → 画幅 1920×1080（×1.3333）：正俯特写取景系数 */
const SCALE = 4 / 3;

/** 搜索框（设计坐标）：占上 1/3、左右各留 128 */
const FIELD = { x: 128, y: 84, w: 1184, h: 116 } as const;
/** 联想区（设计坐标）：小标 + 5 条 52px 空行 */
const LIST = { x: 128, w: 1184, headY: 258, top: 296, rowH: 52, rows: 5 } as const;
/** 设计画布底部提示 */
const FOOT = { x: 132, y: 752 } as const;

const CHARS = ['重', '华', '大', '孝'] as const;

const S31: FC = () => {
  const f = useCurrentFrame();

  // 正俯慢推 1.6%（EASE-SLOW，全镜），chrome 起 0–10f，搜索框聚焦 6–18f
  const push = FN.p(f, 0, 150, EASE.SLOW);
  const chrome = FN.p(f, 0, 10, EASE.INKOUT);
  const focus = FN.p(f, 6, 18, EASE.INKOUT);
  const blink = COMP.caretBlink(f, 20);
  const placeholder = 1 - FN.p(f, 6, 10, EASE.IN);

  // 逐字：10f 起、错峰 12f；70f 起自末字退格（每字 5f、3f 淡出）；95f 起重打（错峰 8f）
  const chars = CHARS.map((ch, i) => {
    const typed = FN.charOpacity(f, 10, i, 12, 3);
    const delStart = 70 + (CHARS.length - 1 - i) * 5;
    const erased = 1 - FN.p(f, delStart, delStart + 3, EASE.IN);
    const retyped = FN.charOpacity(f, 95, i, 8, 3);
    const op = Math.max(typed * erased, retyped);
    return { ch, op: Math.max(0, Math.min(1, op)) };
  });
  const shown = chars.reduce((sum, c) => sum + c.op, 0);
  const clearOp = Math.min(1, shown) * FN.p(f, 8, 16, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paperDeep, overflow: 'hidden' }}>
      {/* 暖纸屏底：paper → paperDeep 微渐变（§4 s31 口径） */}
      <AbsoluteFill
        style={{ background: `linear-gradient(168deg, ${C.paper} 0%, ${C.paper} 34%, ${C.paperDeep} 100%)` }}
      />
      {/* 左上柔光（纸 + 墨 + 光，不铺动态 radial） */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 980px 720px at 15% 4%, ${alpha(C.paper, 0.7)}, transparent 62%)`,
        }}
      />
      {/* 四角压暗：留白有边界，不塑料 */}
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
              {/* 放大镜（自绘，不用图标库） */}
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

              {/* 输入文本 + 光标 + 占位 */}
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

              {/* 清除钮（自绘两条线，随文本出现） */}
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

            {/* 联想区小标：有标无词，空白才是这一镜的信息 */}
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

            {/* 5 条空白占位：只有 1px 墨 8% 横线，无任何文字 */}
            {Array.from({ length: LIST.rows }).map((_, i) => (
              <div
                key={`row-${i}`}
                style={{
                  position: 'absolute',
                  left: LIST.x,
                  top: LIST.top + i * LIST.rowH,
                  width: LIST.w,
                  height: 1,
                  backgroundColor: alpha(C.ink, 0.08),
                }}
              />
            ))}

            {/* 底部提示 */}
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

      <CaptionInk cue="s31" />
    </AbsoluteFill>
  );
};

export default S31;
