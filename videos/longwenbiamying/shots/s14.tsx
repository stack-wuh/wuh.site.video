import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { PortraitSketch } from '../components/PortraitSketch';
import { alpha } from '../components/ink';
import { C, COMP, EASE, EL, FN } from '../motion-tokens';

/**
 * s14 · 270f · 2055–2325「“重华大孝”是舜，“武穆精忠”是岳飞 / 每一句背后，一个典故」（双 cue）
 *
 * 分层：G04a 版框页（底图）→ 左右两列竖排四字（刀刻墨字）→ 裂开露画像（PortraitSketch 线稿）
 *       → 中间竖分隔线 2px（6–20 从中心向两端生长）。
 * 版式：两列竖排如对联，左「重华大孝」右「武穆精忠」，中线 x=960。
 * 节奏：左列先裂（6–16）→ 舜像；右列后裂（30–40）→ 岳飞像。
 * 资产：G04a-v1.jpg 已定稿；画像为代码线稿（art-direction §6.1 s10 无 AI 人像）。
 * 转场：入 cut / 出 dipP 12，归 ShotShell。纪律：裂开是平移不是爆炸；本镜无朱、无白闪。
 *
 * v2 时长重映射：旧 72f 内容压进 raw 6–252（f = (raw−6)×71/246），窗口外保持首/末帧；270f 不变。
 * P1-D（导播复审，节奏/噪声）：
 * - 双小像错峰揭示：两像各在旧内容口径上后移 20f（raw 口径 +20f），即左像 raw≈61 起、右像 raw≈144 起，
 *   左像落定正好落在 cue1 尾（143）、右像在 cue2 窗（155–246）内完成，不再「两像同时在场」地挤开头。
 * - 竖分隔线保留，但墨从 ruleInk 0.14 降到 0.08（减弱一档），不与双 cue 抢层级；几何不动（页面中线对称）。
 * - 裂字语法（±28px 平移）、列位、270f 时长均未改。
 */
const COLS = [
  { chars: ['重', '华', '大', '孝'], x: 520, split: 6, portrait: 10, variant: 'shun' as const },
  { chars: ['武', '穆', '精', '忠'], x: 1400, split: 30, portrait: 34, variant: 'yue' as const },
];

/** P1：两像各后移 20f（raw 口径）；旧内容帧口径 +20×71/246 ≈ +5.77 内容帧 */
const PORTRAIT_DELAY = 20 * (71 / 246);

const CHAR_SIZE = 84;
const CHAR_GAP = 16;
const COL_TOP = 308;

const S10: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 6) * 71) / 246));

  // 竖分隔线：从中心向两端生长（2px，P1 墨 0.08；保留分隔但降一档，不抢双 cue）
  const divQ = FN.p(f, 6, 20, EASE.INKOUT);
  const divLen = 370;

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Plate src="longwenbiamying/frames/G04a-v1.jpg" opacity={0.92} />

      {/* 中线：两段 line，各从 (960,540) 向外生长 */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }} aria-hidden>
        <line
          x1={960}
          y1={540}
          x2={960}
          y2={540 - divLen}
          stroke={alpha(C.ink, 0.08)}
          strokeWidth={2}
          strokeDasharray={divLen}
          strokeDashoffset={divLen * (1 - divQ)}
        />
        <line
          x1={960}
          y1={540}
          x2={960}
          y2={540 + divLen}
          stroke={alpha(C.ink, 0.08)}
          strokeWidth={2}
          strokeDasharray={divLen}
          strokeDashoffset={divLen * (1 - divQ)}
        />
      </svg>

      {COLS.map((col) => {
        const crack = EL.splitCrack(f, col.split, 9);
        const portrait = COMP.portraitFade(f, col.portrait + PORTRAIT_DELAY, 24);
        // 4 分钟版：裂口放大到 ~123px，让小像真正落在两半之间（原 56px 会让线稿压在字上）
        const half = crack.half * 2.2;
        return (
          <div key={col.chars.join('')}>
            {/* 画像在字后 */}
            <div style={{ position: 'absolute', left: col.x, top: 520, transform: 'translate(-50%, -50%)' }}>
              <PortraitSketch variant={col.variant} size={300} opacity={Number(portrait.opacity ?? 0)} style={portrait} />
            </div>

            {/* 竖排四字：上半 −half、下半 +half；裂开时字压暗到 0.72 让线稿透出 */}
            <div
              style={{
                position: 'absolute',
                left: col.x,
                top: COL_TOP,
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: CHAR_GAP,
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: CHAR_SIZE,
                lineHeight: 1,
                color: C.ink,
                opacity: 1 - 0.28 * crack.seam,
              }}
            >
              {col.chars.map((ch, i) => (
                <span key={ch} style={{ transform: `translateY(${i < 2 ? -half : half}px)` }}>
                  {ch}
                </span>
              ))}
            </div>

            {/* 裂缝：1px shadowInk 横线 */}
            <div
              style={{
                position: 'absolute',
                left: col.x - CHAR_SIZE * 0.62,
                top: COL_TOP + CHAR_SIZE * 2 + CHAR_GAP - 1,
                width: CHAR_SIZE * 1.24,
                height: 1,
                background: alpha(C.ink, 0.18),
                opacity: crack.seam,
              }}
            />
          </div>
        );
      })}

      <DustField seed="s10-dust" count={8} goldRatio={0.1} wind={0.6} blend="multiply" />
      <CaptionInk cue="s14" />
    </AbsoluteFill>
  );
};

export default S10;
