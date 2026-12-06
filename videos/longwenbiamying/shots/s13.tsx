/* 镜 13 · “粗成四字，诲尔童蒙” · 局部帧 [0,150) · 150f（v2 4 分钟版）
 *
 * 分层：G04a 刻本页（满幅）+ X 八字（Serif 700 / 104px / 两行 4+4，代码字）+ 浮尘。
 * 入场 dipP 12f 由 ShotShell 负责；出镜 cut（末字 56 定、62–72 硬切前保持静止）。
 *
 * 关键帧：10–62 PUSH-SLOW 1.000→1.050（origin 50% 43.5%）；12+i×4（i=0..7）八字依次浮起
 * （每字 16f：y 14→0、scale .96→1、opacity 0→.95、投影 2→7px）；落定后 10f INK-BLEED（scale 1→1.02、
 * 墨迹微晕 blur .35px）；56 末字定（锚点 704）；62–72 硬切。
 * 确定性：浮起/墨晕全部来自 EL.charFloat / EL.inkBleed；墨晕用 mask + 静态 blur（不走 turbulence 类滤镜）。
 * seed：s09-char-0..7。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { C, EASE, EL, FN } from '../motion-tokens';

/** 八字：两行 4+4，字 104px、字距 120、行 y 430/570 */
const CHARS = ['粗', '成', '四', '字', '诲', '尔', '童', '蒙'] as const;
const CHAR_SIZE = 104;
const PITCH = 120;
const CHAR_ROW_Y = [430, 570] as const;
const CHAR_X0 = 780;

const S09: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(71, Math.max(0, ((rawFrame - 6) * 71) / 138));
  const push = 1 + 0.055 * FN.p(frame, 10, 62, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})`, transformOrigin: '50% 43.5%' }}>
        <Plate src="longwenbiamying/frames/G04a-v1.jpg" />

        {CHARS.map((ch, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          const start = 12 + i * 4;
          const q = FN.p(frame, start, start + 16, EASE.INKOUT);
          const bleed = FN.p(frame, start + 16, start + 26, EASE.SLOW);
          return (
            <div
              key={ch}
              style={{ position: 'absolute', left: CHAR_X0 + col * PITCH, top: CHAR_ROW_Y[row], transform: 'translate(-50%, -50%)' }}
            >
              {/* ink-bleed 只作用外层（落定后 10f 外扩 + 微晕），避免覆盖 charFloat 的 opacity/transform */}
              <div
                style={{
                  position: 'relative',
                  width: CHAR_SIZE,
                  height: CHAR_SIZE,
                  transform: `scale(${1 + 0.02 * bleed})`,
                  filter: `blur(${0.35 * bleed}px)`,
                }}
              >
                {/* 静态墨晕：mask + 静态 blur（不用 turbulence 类滤镜 / 逐帧噪声） */}
                <div
                  style={{
                    position: 'absolute',
                    left: -8,
                    top: -8,
                    width: CHAR_SIZE + 16,
                    height: CHAR_SIZE + 16,
                    borderRadius: '50%',
                    background: C.ink,
                    opacity: 0.04 * bleed,
                    filter: 'blur(6px)',
                  }}
                />
                {/* 投影副本：offset 2→7px，随浮起加深 */}
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    display: 'block',
                    width: CHAR_SIZE,
                    height: CHAR_SIZE,
                    fontFamily: fontFamilies.serif,
                    fontWeight: 700,
                    fontSize: CHAR_SIZE,
                    lineHeight: 1,
                    textAlign: 'center',
                    color: C.ink,
                    opacity: 0.12 * q,
                    transform: `translate(${1 + 2 * q}px, ${2 + 5 * q}px)`,
                  }}
                >
                  {ch}
                </span>
                <span
                  style={{
                    display: 'block',
                    width: CHAR_SIZE,
                    height: CHAR_SIZE,
                    fontFamily: fontFamilies.serif,
                    fontWeight: 700,
                    fontSize: CHAR_SIZE,
                    lineHeight: 1,
                    textAlign: 'center',
                    color: C.ink,
                    textShadow: `0 ${2 + 5 * q}px ${4 + 8 * q}px ${C.ink}33`,
                    ...EL.charFloat(frame, start, 16),
                  }}
                >
                  {ch}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* DUST-2：12 颗，纸面 multiply */}
      <DustField seed="s09-dust" count={12} goldRatio={0.15} wind={0.8} blend="multiply" opacity={0.55} />

      <CaptionInk cue="s13" />
    </AbsoluteFill>
  );
};

export default S09;
