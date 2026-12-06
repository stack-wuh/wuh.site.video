/* 镜 33 · 搜到的，全是三分钟讲完 · 局部帧 [0,150) · 150f（全片 F5655–5805）
 *
 * 分层（全代码暖纸 UI / storyboard X12，禁 logo、禁真人脸、禁品牌名）：
 *   P  暖纸屏：C.paper → C.paperDeep 微渐变 + 左上柔光 + 四角压暗
 *   X1 结果页顶栏：搜索框（圆角 8，「三字经」）+ 右栏结果数（无品牌、无头像）
 *   X2 3×2 缩略网格（380×220）：纸色底 + 1px 线框 + 中央抽象图形（横线 / 圆环，禁止人像）
 *      + 右下时长角标（03:00 这一类）+ 下方标题（serif 22 墨 65%）
 *   X3 末段 92–137 逐格压纸罩（alpha(C.paper,.55)）：缩略灰化降饱和，只留标题
 *
 * 入场 cut 0f / 出镜 cut 0f 由 ShotShell 负责（manifest s33），本文件不自叠转场遮罩。
 *
 * 版式口径：本镜用原生 1920 版式（结果页看的是「整屏」），与 s31/s32 的 1440×810
 * 正俯特写（×1.3333）形成远近差；顶栏的 1px 线框 / 纸色 / 墨阶与前两镜同源。
 *
 * 关键帧：0–12 顶栏起；4–18 结果数起；6–47 六格错峰升起（5f 间隔、16f，y +14→0）；
 * 0–150 全镜 3% 慢推；92–137 逐格灰化（5f 间隔、20f，纸罩 0→.55）；137–150 停（只剩标题清楚）。
 * seed：无 —— 六格抽象图形按格号固定（不用 random，逐格对位可控）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 顶栏（1920 坐标）：搜索框 + 结果数 */
const BAR = { x: 660, y: 92, w: 600, h: 62, r: 8 } as const;
const COUNT = { x: 336, y: 212 } as const;

/** 3×2 网格（1920 坐标）：缩略 380×220、列距 56、行距（标题 + 46） */
const GRID = { left: 334, top: 280, w: 380, h: 220, gapX: 56, gapY: 46, titleH: 34 } as const;

type DecoLine = { x: number; y: number; w: number };
type DecoRing = { cx: number; cy: number; r: number; fill?: boolean };

/** 六格缩略的中央抽象图形：只有横线 / 圆环，没有人像（§1.7 禁人物头像） */
const DECO: { lines: DecoLine[]; ring?: DecoRing }[] = [
  {
    lines: [
      { x: 40, y: 72, w: 250 },
      { x: 40, y: 100, w: 210 },
      { x: 40, y: 128, w: 160 },
    ],
    ring: { cx: 316, cy: 108, r: 32 },
  },
  {
    lines: [
      { x: 196, y: 80, w: 146 },
      { x: 196, y: 108, w: 120 },
      { x: 196, y: 136, w: 96 },
    ],
    ring: { cx: 112, cy: 110, r: 42, fill: true },
  },
  {
    lines: [
      { x: 40, y: 148, w: 300 },
      { x: 40, y: 172, w: 240 },
    ],
    ring: { cx: 190, cy: 96, r: 40 },
  },
  {
    lines: [
      { x: 40, y: 86, w: 180 },
      { x: 40, y: 114, w: 260 },
      { x: 40, y: 142, w: 210 },
    ],
    ring: { cx: 322, cy: 152, r: 26 },
  },
  {
    lines: [
      { x: 40, y: 72, w: 300 },
      { x: 40, y: 100, w: 300 },
      { x: 40, y: 128, w: 300 },
    ],
    ring: { cx: 300, cy: 58, r: 22, fill: true },
  },
  {
    lines: [
      { x: 160, y: 86, w: 180 },
      { x: 160, y: 114, w: 140 },
      { x: 160, y: 142, w: 110 },
    ],
    ring: { cx: 90, cy: 112, r: 38 },
  },
];

/** 六格：全是「N 分钟讲完 / 看懂」的解说视频，没有一格翻开原书 */
const CELLS = [
  { title: '三分钟讲完', time: '03:00' },
  { title: '五分钟看懂', time: '05:12' },
  { title: '三分钟读懂', time: '03:08' },
  { title: '三分钟速览', time: '03:24' },
  { title: '五分钟入门', time: '04:58' },
  { title: '三分钟讲透', time: '02:45' },
] as const;

const cellX = (i: number) => GRID.left + (i % 3) * (GRID.w + GRID.gapX);
const cellY = (i: number) => GRID.top + Math.floor(i / 3) * (GRID.h + GRID.titleH + GRID.gapY);

const S33: FC = () => {
  const f = useCurrentFrame();

  const barIn = FN.p(f, 0, 12, EASE.INKOUT);
  const countIn = FN.p(f, 4, 18, EASE.INKOUT);
  const push = FN.p(f, 0, 150, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paperDeep, overflow: 'hidden' }}>
      {/* 暖纸屏底 + 左上柔光 + 四角压暗（与 s31/s32 同源） */}
      <AbsoluteFill
        style={{ background: `linear-gradient(172deg, ${C.paper} 0%, ${C.paper} 30%, ${C.paperDeep} 100%)` }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 1000px 740px at 12% 3%, ${alpha(C.paper, 0.7)}, transparent 62%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            `radial-gradient(ellipse 1240px 900px at 50% 48%, transparent 56%, ${alpha(C.ink, 0.08)} 100%)`,
        }}
      />

      {/* 结果页内容层：3% 慢推（原生 1920 版式） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${1 + 0.03 * push})`,
          transformOrigin: '50% 48%',
        }}
      >
        {/* 顶栏：搜索框（「三字经」；无品牌、无 logo） */}
        <div
          style={{
            position: 'absolute',
            left: BAR.x,
            top: BAR.y,
            width: BAR.w,
            height: BAR.h,
            borderRadius: BAR.r,
            border: `1px solid ${alpha(C.ink, 0.12)}`,
            backgroundColor: C.paper,
            boxShadow: `inset 0 1px 0 ${alpha(C.paper, 0.9)}, 0 10px 24px ${alpha(C.ink, 0.05)}`,
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 24,
            opacity: barIn,
            transform: `translateY(${(1 - barIn) * -6}px)`,
          }}
        >
          <svg width={22} height={22} viewBox="0 0 26 26" style={{ flexShrink: 0 }}>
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
          <span
            style={{
              marginLeft: 14,
              fontFamily: fontFamilies.serif,
              fontSize: 28,
              lineHeight: 1,
              letterSpacing: '0.02em',
              color: alpha(C.ink, 0.8),
            }}
          >
            三字经
          </span>
        </div>

        {/* 结果数：排在网格左缘上方，只看数量级，不给品牌 */}
        <div
          style={{
            position: 'absolute',
            left: COUNT.x,
            top: COUNT.y,
            fontFamily: fontFamilies.sans,
            fontSize: 15,
            letterSpacing: '0.06em',
            color: alpha(C.ink, 0.45),
            opacity: countIn,
          }}
        >
          约 3,400,000 条结果
        </div>

        {/* 3×2 缩略网格 */}
        {CELLS.map((cell, i) => {
          const q = FN.p(f, 6 + i * 5, 6 + i * 5 + 16, EASE.INKOUT);
          const grey = FN.p(f, 92 + i * 5, 92 + i * 5 + 20, EASE.SLOW);
          const deco = DECO[i];
          return (
            <div
              key={cell.title + cell.time}
              style={{
                position: 'absolute',
                left: cellX(i),
                top: cellY(i),
                width: GRID.w,
                opacity: q,
                transform: `translateY(${(1 - q) * 14}px)`,
              }}
            >
              {/* 缩略：纸底 + 1px 线框 + 抽象图形 + 时长角标 */}
              <div
                style={{
                  position: 'relative',
                  width: GRID.w,
                  height: GRID.h,
                  overflow: 'hidden',
                  border: `1px solid ${alpha(C.ink, 0.1)}`,
                  background: `linear-gradient(160deg, ${C.paper} 0%, ${C.paperMuted} 100%)`,
                }}
              >
                {deco.lines.map((ln, j) => (
                  <div
                    key={`ln-${j}`}
                    style={{
                      position: 'absolute',
                      left: ln.x,
                      top: ln.y,
                      width: ln.w,
                      height: 2,
                      borderRadius: 1,
                      backgroundColor: alpha(C.ink, 0.15),
                    }}
                  />
                ))}
                {deco.ring ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: deco.ring.cx - deco.ring.r,
                      top: deco.ring.cy - deco.ring.r,
                      width: deco.ring.r * 2,
                      height: deco.ring.r * 2,
                      borderRadius: '50%',
                      border: `1.5px solid ${alpha(C.ink, 0.17)}`,
                      backgroundColor: deco.ring.fill ? alpha(C.ink, 0.05) : 'transparent',
                    }}
                  />
                ) : null}
                {/* 时长角标：六格的时间都指向「几分钟」 */}
                <div
                  style={{
                    position: 'absolute',
                    right: 10,
                    bottom: 10,
                    padding: '2px 7px',
                    borderRadius: 3,
                    backgroundColor: alpha(C.ink, 0.7),
                    color: C.paper,
                    fontFamily: fontFamilies.sans,
                    fontSize: 11,
                    letterSpacing: '0.06em',
                  }}
                >
                  {cell.time}
                </div>
                {/* 灰化：纸罩压过缩略（90–137 逐格），标题在罩外，最后只剩标题 */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: C.paper,
                    opacity: 0.55 * grey,
                  }}
                />
              </div>
              {/* 标题：灰化后唯一清楚的东西 */}
              <div
                style={{
                  marginTop: 12,
                  fontFamily: fontFamilies.serif,
                  fontWeight: 400,
                  fontSize: 22,
                  lineHeight: 1.2,
                  letterSpacing: '0.02em',
                  color: alpha(C.ink, 0.65),
                }}
              >
                {cell.title}
              </div>
            </div>
          );
        })}
      </div>

      <CaptionInk cue="s33" />
    </AbsoluteFill>
  );
};

export default S33;