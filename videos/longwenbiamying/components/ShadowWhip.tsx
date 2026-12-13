import { useId, type FC, type ReactElement } from 'react';
import { AbsoluteFill } from 'remotion';
import { C } from '../motion-tokens';

/**
 * ShadowWhip —— 「鞭影」（v3 导演口径：只见鞭影，不见鞭）。
 *
 * 语义：鞭子本身在画外（不出现实体），只有它投在纸面上的一道**虚焦墨影**。
 *       龙文马看见这道影子就自己跑起来——不用打在身上。影子是「引路的那道光」，不是抽下来的鞭。
 *
 * 因此本组件的所有视觉都在「影子」这一侧：
 * - 三层叠画：外晕（更宽更虚）、主体、内芯（窄而实一点）——合起来像纸面接收到的投影，不是墨线；
 * - 根部厚、梢部细（真鞭投影的锥度），沿二次贝塞尔采样成 N 段，逐段变宽；
 * - 全局 multiply（纸面阴影的正确混合），可选 `screen` 用于影子化成光的段落（s10/s37 收梢）；
 * - `progress` 从根部向梢部揭示（影子扫入/收起），`drift` 让整道影平移。
 *
 * 物理口径（v3.1，导演 2026-12-13 二次修正）：**鞭影是阳光投在地上的影，所以永远躺在地面**——
 *   `from/to` 的 y 必须落在蹄线附近（s09 y≈870–900、s10 y≈800–830），绝不允许高过马蹄，
 *   更不允许悬在马头上方。影子沿地面近乎平铺（bow 0.02–0.06），根部落在画外（暗示鞭子在画外）。
 * 纪律：不出现 handle、不出现鞭梢高光、不做「抽打」位移；影子的运动只有一个动机——移动到哪里，马就跟到哪里。
 */
export type ShadowWhipProps = {
  /** 影子根部（通常落在画外或画面边缘，暗示鞭子在画外） */
  from: [number, number];
  /** 影子梢部（马看到的那一端） */
  to: [number, number];
  /** 拱度：弦长的倍数，正数向上拱（纸面透视下的自然弯） */
  bow?: number;
  /** 根部宽度 px（默认 54；梢部收到约 8%） */
  thickness?: number;
  /** 整层不透明度（纸面阴影建议 0.16–0.26） */
  opacity?: number;
  /** 虚焦半径 px（默认 7；影子越远越虚） */
  blur?: number;
  /** 0–1，从根部向梢部揭示 */
  progress?: number;
  /** 整道影的额外平移 px */
  drift?: [number, number];
  /** 叠画层数：2 = 快速剪影（省性能），3 = 有内芯（默认） */
  layers?: 2 | 3;
  /** 混合：纸面阴影用 multiply；化成光时用 screen */
  blend?: 'multiply' | 'screen';
  /** 影子的“呼吸”抖动 px（默认 0） */
  wobble?: number;
  /**
   * S 形弯（鞭身躺在地上时自身的弯）：>0 时改用三次贝塞尔，
   * 控制点沿法线一正一反偏移 sBend·弦长；0 = 原二次弧。真鞭影用 0.04–0.09。
   */
  sBend?: number;
  /** 梢部残厚比例（0–1）。真鞭影给 0.06–0.12：根粗梢尖，才看得出来是“一条鞭的影” */
  taper?: number;
};

type Pt = [number, number];

/** 二次贝塞尔采样（弦中点上拱 bow·L）；sBend≠0 时走三次 S 弯 */
const sample = (from: Pt, to: Pt, bow: number, sBend = 0, n = 56): Pt[] => {
  const [x0, y0] = from;
  const [x3, y3] = to;
  const dx = x3 - x0;
  const dy = y3 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const pts: Pt[] = [];
  if (sBend === 0) {
    const cx = (x0 + x3) / 2;
    const cy = (y0 + y3) / 2 - len * bow;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const mt = 1 - t;
      pts.push([mt * mt * x0 + 2 * mt * t * cx + t * t * x3, mt * mt * y0 + 2 * mt * t * cy + t * t * y3]);
    }
    return pts;
  }
  // 法线（点到直线方向的左手侧）
  const nx = -dy / len;
  const ny = dx / len;
  const b = len * sBend;
  const c1: Pt = [x0 + dx * 0.34 + nx * b, y0 + dy * 0.34 + ny * b];
  const c2: Pt = [x0 + dx * 0.68 - nx * b * 1.15, y0 + dy * 0.68 - ny * b * 1.15];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const mt = 1 - t;
    const a = mt * mt * mt;
    const bb = 3 * mt * mt * t;
    const cc = 3 * mt * t * t;
    const dd = t * t * t;
    pts.push([a * x0 + bb * c1[0] + cc * c2[0] + dd * x3, a * y0 + bb * c1[1] + cc * c2[1] + dd * y3]);
  }
  return pts;
};

export const ShadowWhip: FC<ShadowWhipProps> = ({
  from,
  to,
  bow = 0.26,
  thickness = 34,
  opacity = 0.22,
  blur = 7,
  progress = 1,
  drift = [0, 0],
  layers = 3,
  blend = 'multiply',
  wobble = 0,
  sBend = 0,
  taper = 0.3,
}) => {
  // SVG filter id 必须全片唯一（同镜多次叠画时不能撞）
  const uid = useId().replace(/[:]/g, '');
  const softId = `sw-soft-${uid}`;
  const coreId = `sw-core-${uid}`;

  const pts = sample(from, to, bow, sBend);
  const segs = pts.slice(1).map((p, i) => {
    const a = pts[i];
    const d = Math.hypot(p[0] - a[0], p[1] - a[1]);
    return { a, b: p, d };
  });
  const total = segs.reduce((s, x) => s + x.d, 0) || 1;

  // 沿影子方向做一次缓慢的横向呼吸（wobble），整道影一起动，不做逐段抖动（那会像电波）
  const wob = wobble
    ? Math.sin(progress * Math.PI * 2.2) * wobble
    : 0;
  const nx = -(to[1] - from[1]) / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1);
  const ny = (to[0] - from[0]) / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1);

  let acc = 0;
  const draw = (wScale: number, opScale: number, filterId: string) => {
    acc = 0;
    const out: ReactElement[] = [];
    segs.forEach((s, i) => {
      const t0 = acc / total;
      acc += s.d;
      const t1 = acc / total;
      const q = Math.min(1, Math.max(0, (progress - t0) / Math.max(1e-4, t1 - t0)));
      if (q <= 0) return;
      const tMid = (t0 + t1) / 2;
      // 影子的“带”感：根部最厚，梢部收到 ~38%（不再收到发丝——发丝会读成铅笔线）
      const widthK = 1 - (1 - taper) * tMid;
      const w = thickness * widthK * wScale;
      const op = opacity * opScale * (1 - 0.25 * tMid) * q;
      if (w < 0.6 || op < 0.002) return;
      const dx = drift[0] + nx * wob;
      const dy = drift[1] + ny * wob;
      out.push(
        <path
          key={i}
          d={`M${s.a[0] + dx},${s.a[1] + dy} L${s.b[0] + dx},${s.b[1] + dy}`}
          stroke={C.ink}
          strokeWidth={w}
          strokeLinecap="round"
          opacity={op}
          filter={`url(#${filterId})`}
        />
      );
    });
    return out;
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: blend }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id={softId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation={blur * 1.35} />
          </filter>
          <filter id={coreId} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={blur * 0.42} />
          </filter>
        </defs>
        {/* 外晕：影子的边界，最虚、最宽 */}
        <g>{draw(1.55, 0.42, softId)}</g>
        {/* 主体：影子的“实” */}
        <g>{draw(1, 0.78, softId)}</g>
        {/* 内芯：给影子一点“墨重”的核心（仍远粗于线，不构成描边） */}
        {layers === 3 ? <g>{draw(0.34, 0.5, coreId)}</g> : null}
      </svg>
    </AbsoluteFill>
  );
};
