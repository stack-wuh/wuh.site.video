/* 镜 39 · 重印本内页目录页 · 局部帧 [0,165) · 165f（全片 F6675–6840）
 *
 * 分层：G04b 空白版框纸页（满幅，实测外框 x104–1816 / y89–929、内框 x122–1798 / y107–911）
 *   + X 目录字（4 列 × 8 行四字句 = 32 句 / 16 联；Serif 700 / 34px / 行高 1.9 / 墨 82%）
 *   + 页边索引编号（Sans 400 / 14px / 墨 45%，8 枚，逐行对齐）
 *   + 缓降 1.000→1.045 + 极淡扫描光 + 纸纹吃光。
 * 入场 dipD 12f / 出镜 cut 由 ShotShell 负责，本文件不自叠转场遮罩。
 *
 * 目录文案取《龙文鞭影》卷一「一东」原文前 16 联（公有领域，逐字校对维基文库），按
 * 「四字一句、两句一联」排：每行 4 句 = 2 联，行内第 2–3 句之间留联距，右页边编号对齐行心。
 * 版式：文字块 left 230 / top 252 / 行距 64.6 / 句列 x 230·470·750·990（句宽 140），
 * 目录占版心左 2/3，右侧留白 + 页边编号（x1680）。
 *
 * 关键帧：10–130 缓降 scale 1.000→1.045（EASE-SLOW，100%→96% 相机下降口径）；
 * 24–120 极淡扫描光（纸色 sweep，峰值 7%）；0–165 纸纹（overlay 2.2%）+ 边角微暗；
 * 130–165 停稳（BREATHE amp0.5）。尾帧：目录页停稳、纸纹吃光。
 * seed：s39-glow-phase。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 页边索引编号（8 枚，逐行对齐；重印本目录页码） */
const INDEX_NUMBERS = ['001', '006', '012', '019', '025', '031', '038', '044'] as const;

/** 目录 8 行 × 4 句（每行 2 联）——《龙文鞭影》卷一「一东」8 行 16 联（自「重华大孝」起，开篇四句另见 s11） */
const ROWS: readonly (readonly string[])[] = [
  ['重华大孝', '武穆精忠', '尧眉八彩', '舜目重瞳'],
  ['商王祷雨', '汉祖歌风', '秀巡河北', '策据江东'],
  ['太宗怀鹞', '桓典乘骢', '嘉宾赋雪', '圣祖吟虹'],
  ['邺仙秋水', '宣圣春风', '恺崇斗富', '浑濬争功'],
  ['王伦使虏', '魏绛和戎', '恂留河内', '何守关中'],
  ['曾除丁谓', '皓折贾充', '田骄贫贱', '赵别雌雄'],
  ['王戎简要', '裴楷清通', '子尼名士', '少逸神童'],
  ['巨伯高谊', '许叔阴功', '代雨李靖', '止雹王崇'],
] as const;

/** 版式（1920×1080）：句列 x 留联距（第 2–3 句 140px，其余 100px） */
const TYPE = {
  top: 252,
  pitch: 64.6,
  size: 34,
  colX: [230, 470, 750, 990] as const,
  indexX: 1680,
} as const;

const S39: FC = () => {
  const frame = useCurrentFrame();

  // 10–130 缓降：相机 100%→96% ≈ 纸面 scale 1.000→1.045（G 层 ≤1.06）
  const descend = 1 + 0.045 * FN.p(frame, 10, 130, EASE.SLOW);
  // 24–120 极淡扫描光：纸色 sweep，峰值 7%
  const sweepQ = FN.p(frame, 24, 120, EASE.SLOW);
  const sweepPeak = 0.07 * Math.sin(Math.PI * sweepQ);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${descend})`, ...FN.breathe(frame) }}>
        <Plate src="longwenbiamying/frames/G04b-v1.jpg" />

        {/* 目录字：8 行 × 4 句，Serif 700 / 34px / 行高 1.9 / 墨 82%（印刷微差由纸纹吃光） */}
        {ROWS.map((row, r) =>
          row.map((phrase, c) => (
            <span
              key={`${r}-${c}-${phrase}`}
              style={{
                position: 'absolute',
                left: TYPE.colX[c],
                top: TYPE.top + r * TYPE.pitch,
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: TYPE.size,
                lineHeight: `${TYPE.pitch}px`,
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
                color: alpha(C.ink, 0.82),
              }}
            >
              {phrase}
            </span>
          )),
        )}

        {/* 页边索引编号：Sans 400 / 14px / 墨 45%，逐行对齐（右侧页边） */}
        {INDEX_NUMBERS.map((num, r) => (
          <span
            key={num}
            style={{
              position: 'absolute',
              left: TYPE.indexX,
              top: TYPE.top + r * TYPE.pitch,
              fontFamily: fontFamilies.sans,
              fontWeight: 400,
              fontSize: 14,
              lineHeight: `${TYPE.pitch}px`,
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
              color: alpha(C.ink, 0.45),
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {num}
          </span>
        ))}
      </AbsoluteFill>

      {/* 极淡扫描光：纸色 sweep 自左上掠过（只提亮，不加冷色） */}
      <LightWash
        mode="sweep"
        color="paper"
        from={[-160, 20]}
        to={[1900, 1040]}
        width={230}
        opacity={sweepPeak}
        progress={sweepQ}
        blur={40}
      />

      {/* 纸纹吃光：静态竖纤维 2.2% overlay + 边角轻微压暗（近景纸面吃光） */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.022,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.ink} 0 1px, transparent 1px 6px)`,
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: `radial-gradient(ellipse 1200px 880px at 50% 47%, transparent 56%, ${alpha(C.ink, 0.08)} 100%)`,
        }}
      />

      <CaptionInk cue="s36" />
    </AbsoluteFill>
  );
};

export default S39;