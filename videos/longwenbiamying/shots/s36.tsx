/* 镜 36 · 黑场竖排大字「你不知道，它一直在」· 局部帧 [0,150) · 150f（全片 F6105–6255）
 *
 * 分层：暖黑底（非 #000）+ 竖排两列代码大字（Serif 700 / 144px / 字间 12 / 列距 48）+ 纸纹 + 金辉 + 10 颗尘。
 * 入场 dipD 12f / 出镜 fade 14f 由 ShotShell 负责，本文件不自叠转场遮罩；末 30f 只留黑场呼吸。
 *
 * 排字：竖排两列、右起——右列「你不知道，」5 字（144×5 + 12×4 = 768，首字顶 y=156）、
 * 左列「它一直在」4 字（同顶对齐）；块宽 2×144+48=336，块心 x=960。
 *
 * 关键帧：18/22/26/30/34（右列）与 38/42/46/50（左列）逐字 INK-REVEAL（每字 6f，上→下墨迹遮罩）；
 * 50–56 末字落定；56–96 停一拍（GLOW amp0.4 / BREATHE amp0.5 常驻）；
 * 96–116 整块 opacity 1→0；116–150 黑场留白（纸纹 + 12% 金辉 + 尘），出镜 fade 14f（ShotShell）。
 * 无字幕（storyboard s21g「无字幕，大字即信息」），故不渲染 CaptionInk。
 * seed：s36-dust / s36-glow-phase。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { C, EASE, EL, FN } from '../motion-tokens';

/** 竖排两列：右列在前（竖排右起），144px / 字间 12 / 列距 48 / 首字顶 156 */
const TYPE = { size: 144, gap: 12, colGap: 48, top: 156 } as const;
const COLUMNS = [
  { chars: ['你', '不', '知', '道', '，'], start: 18 },
  { chars: ['它', '一', '直', '在'], start: 38 },
] as const;

const S36: FC = () => {
  const frame = useCurrentFrame();

  // 96–116 整块隐；50–56 落定后停一拍
  const out = 1 - FN.p(frame, 96, 116, EASE.IN);
  // 黑场呼吸：金辉只做极弱暖意（12% 峰值，不抢字）
  const glow = FN.glow(frame, 120).opacity;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 竖直两列：右列「你不知道，」/ 左列「它一直在」；逐字 INK-REVEAL（上→下） */}
      <AbsoluteFill style={{ opacity: out, ...FN.breathe(frame) }}>
        {COLUMNS.map((col, ci) => (
          <div
            key={ci}
            style={{
              position: 'absolute',
              top: TYPE.top,
              left: ci === 0 ? 960 + TYPE.colGap / 2 : 960 - TYPE.size - TYPE.colGap / 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: TYPE.gap,
            }}
          >
            {col.chars.map((ch, i) => (
              <span
                key={`${ci}-${ch}-${i}`}
                style={{
                  width: TYPE.size,
                  height: TYPE.size,
                  fontFamily: fontFamilies.serif,
                  fontWeight: 700,
                  fontSize: TYPE.size,
                  lineHeight: 1,
                  letterSpacing: 0,
                  textAlign: 'center',
                  color: C.paper,
                  // 竖排句读：全角逗号在 144 字身内上移右靠，读作竖排标点
                  transform: ch === '，' ? `translate(${TYPE.size * 0.2}px, ${-TYPE.size * 0.24}px)` : undefined,
                  ...EL.inkReveal(frame, col.start + i * 4, 6),
                }}
              >
                {ch}
              </span>
            ))}
          </div>
        ))}
      </AbsoluteFill>

      {/* 字后金辉：静态 radial + GLOW 呼吸（amp0.4 / 120f），12% 上限；字隐则辉光同隐 */}
      <LightWash mode="bloom" color="gold" from={[960, 500]} width={430} opacity={0.12 * glow * out} blur={44} />
      {/* 黑场留白期的左上余光：纸色 5%（无字后画面仍有光与纸纹） */}
      <LightWash mode="bloom" color="paper" from={[320, 150]} width={700} opacity={0.05} blur={92} />

      {/* 静态纸纹：黑场 2–4% 纸纹（不改 bg、非 #000） */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      {/* DUST-4：10 颗，金 0.3（黑场只有 paper / gold，零朱） */}
      <DustField seed="s36-dust" count={10} goldRatio={0.3} wind={0.4} blend="screen" opacity={0.5} />

      {/* 无字幕：storyboard s21g「无字幕，大字即信息」——不渲染 CaptionInk */}
    </AbsoluteFill>
  );
};

export default S36;