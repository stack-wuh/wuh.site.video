/* 镜 01 · 有一本书，你大概率没听过 · 局部帧 [0,120) · 120f（v2 4 分钟版）
 *
 * 分层：G01 暖黑立书（满幅 2048×1152，cover 到 1920×1080）+ X01 竖排四字（代码字，字走代码）。
 * 入场 fade 14f / 出镜 dipD 12f 由 ShotShell 负责（§2.6 / §3.4），本文件不自叠转场遮罩。
 *
 * 偏差登记（Lead 2026-11-29 裁定）：
 * - G01 实际题签实测（1920 坐标）x 762..860 / y 154..741，宽 98 / 高 587 / 中心 (811,447)，
 *   与 art-direction §2「题签 340×980 / 中心 (960,540)」不符；四字按实测拟合：
 *   Serif 700 / 98px / 字间 18px / 单列 / 中心 (811,447)。motion-spec §5 原写 200px 是按假设
 *   题签 340×980 算的，实际资产放不下（四字总高 860 > 题签高 587），按裁定以实测资产为真源。
 * - 封面「虚→实」用静态 6px 模糊副本 + 清晰副本叠化（等效 blur6→0，24f），不做逐帧 blur；
 *   柔边 mask 只盖书封区域（§6.5 不做全屏 blur）。
 *
 * 关键帧：0–14 纸纹起；0–40 书落定（opacity 0→0.92 / scale 1.018→1 / y +10→0，EASE-INKOUT）；
 * 四字起笔 20/30/40/50（各 16f INK-REVEAL 上→下）；66 落定；66–72 末字 ±1px 微震；78–90 dipD（ShotShell）。
 * seed：s01-title-0..3 / s01-dust / s01-jitter（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { C, COMP, EASE, EL, FN } from '../motion-tokens';

/** G01 实测书封范围（1920 坐标）：x 695..1256 / y 128..952，用柔边 mask 把「虚→实」锁在封面内 */
const COVER_MASK = `radial-gradient(ellipse 370px 480px at 50% 50%, ${C.ink} 56%, transparent 86%)`;

/** X01 题签实测：单列四字 98px、字间 18px、中心 (811,447) */
const TITLE = { x: 811, centerY: 447, size: 98, gap: 18 } as const;
const TITLE_CHARS = ['龙', '文', '鞭', '影'] as const;
const TITLE_BLOCK_H = TITLE.size * 4 + TITLE.gap * 3;

const S01: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(89, Math.max(0, ((rawFrame - 20) * 89) / 82));
  const settle = COMP.settleBook(frame, 0, 40);
  const blurToSharp = 1 - FN.p(frame, 0, 24, EASE.INKOUT);
  const grainIn = FN.p(frame, 0, 14, EASE.INKOUT);
  const jitter = frame >= 66 ? Math.sin((frame / 12) * Math.PI * 2 + FN.seedPhase('s01-jitter')) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 书 + 封面「虚→实」；BREATHE 常驻（amp 0.5） */}
      <div style={{ position: 'absolute', inset: 0, ...FN.breathe(frame) }}>
        <div style={{ position: 'absolute', inset: -40, ...settle }}>
          <Plate src="longwenbiamying/frames/G01-v1.jpg" />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: blurToSharp,
              filter: 'blur(6px)',
              maskImage: COVER_MASK,
              WebkitMaskImage: COVER_MASK,
            }}
          >
            <Plate src="longwenbiamying/frames/G01-v1.jpg" />
          </div>
        </div>
      </div>

      {/* 纸纹层：黑场不是纯黑，0–14f 起 */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03 * grainIn,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      {/* X01 竖排四字：逐字 INK-REVEAL（上→下），66 落定 / 66–72 末字微震 */}
      <div
        style={{
          position: 'absolute',
          left: TITLE.x,
          top: TITLE.centerY - TITLE_BLOCK_H / 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: TITLE.gap,
          transform: 'translateX(-50%)',
        }}
      >
        {TITLE_CHARS.map((ch, i) => (
          <span
            key={ch}
            style={{
              width: TITLE.size,
              fontFamily: fontFamilies.serif,
              fontWeight: 700,
              fontSize: TITLE.size,
              lineHeight: 1,
              textAlign: 'center',
              color: C.ink,
              ...EL.inkReveal(frame, 20 + i * 10, 16),
              transform: i === TITLE_CHARS.length - 1 ? `translateX(${jitter}px)` : undefined,
            }}
          >
            {ch}
          </span>
        ))}
      </div>

      {/* DUST-1：20 颗，暗底 screen */}
      <DustField seed="s01-dust" count={20} goldRatio={0.25} wind={0.6} blend="screen" opacity={0.55} />

      <CaptionInk cue="s01" />
    </AbsoluteFill>
  );
};

export default S01;
