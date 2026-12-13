import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { InkFigure } from '../components/InkFigure';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, COMP, EL } from '../motion-tokens';

/**
 * s25 · 72f · 1356–1440「两千条典故，被压成一张张索引卡片——随便翻，张张是人」
 *
 * 分层：G04a 纸页（底图）→ 12 张索引卡 4–42 飞入 4×3 网格（LW-CARD-FLY）
 *       → 网格 2.2°→0（4–52，COMP.gridRotate）→ 42–58 翻面波（(row*3+col)%4 错峰 2f，LW-CARD-FLIP）
 *       → 背面小画：人物剪影 + 出处小字。
 * 资产：G04a-v1.jpg + 代码卡片/剪影（storyboard 未给 G/F 图，登记为代码替代）。
 * 转场：入 cut / 出 dipP 12，归 ShotShell。
 * 纪律：卡片 12 张固定 4×3、不换位；翻面只 rotateY，不做 3D 位移。
 */
const CARDS = [
  { chars: '重华大孝', src: '《史记·五帝本纪》', fig: 'sit' as const },
  { chars: '武穆精忠', src: '《宋史·岳飞传》', fig: 'stand' as const },
  { chars: '重华大孝', src: '《龙文鞭影·一东》', fig: 'stand' as const },
  { chars: '武穆精忠', src: '《龙文鞭影·一东》', fig: 'sit' as const },
  { chars: '尧眉八彩', src: '《龙文鞭影·一东》', fig: 'walk' as const },
  { chars: '舜目重瞳', src: '《龙文鞭影·一东》', fig: 'walk' as const },
  { chars: '商王祷雨', src: '《龙文鞭影·一东》', fig: 'sit' as const },
  { chars: '汉祖歌风', src: '《龙文鞭影·一东》', fig: 'stand' as const },
  { chars: '经史子集', src: '典故来源', fig: 'sit' as const },
  { chars: '神话传说', src: '典故来源', fig: 'stand' as const },
  { chars: '名人轶事', src: '典故来源', fig: 'walk' as const },
  { chars: '两千余条', src: '条目体量', fig: 'stand' as const },
];

const CARD_W = 300;
const CARD_H = 170;
const COLS = [300, 740, 1180, 1620];
const ROWS = [250, 520, 790];

const S18: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 6) * 71) / 186));
  const grid = COMP.gridRotate(f, 4, 48);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Plate src="longwenbiamying/frames/G04a-v1.jpg" opacity={0.92} />

      <AbsoluteFill style={{ transform: `${grid.transform}`, transformOrigin: '50% 46%' }}>
        {CARDS.map((card, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const fly = EL.cardFly(f, 4 + i * 2, 18, `s18-card-${i}`);
          const flipStart = 42 + ((row * 3 + col) % 4) * 2;
          const flip = EL.cardFlip(f, flipStart, 10);
          return (
            <div
              key={card.chars}
              style={{
                position: 'absolute',
                left: COLS[col] - CARD_W / 2,
                top: ROWS[row] - CARD_H / 2,
                width: CARD_W,
                height: CARD_H,
                perspective: 1200,
                ...fly,
              }}
            >
              <div style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d', ...flip }}>
                {/* 正面 */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.paper,
                    border: `1px solid ${alpha(C.ink, 0.14)}`,
                    boxShadow: `3px 4px 0 0 ${C.paperDeep}, 10px 14px 22px ${alpha(C.ink, 0.1)}`,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontFamily: fontFamilies.sans,
                      fontSize: 14,
                      color: C.muted,
                      letterSpacing: 1,
                    }}
                  >
                    <span>LWB / {String(i + 1).padStart(2, '0')}</span>
                    <span style={{ color: alpha(C.ink, 0.35) }}>索引</span>
                  </div>
                  <div
                    style={{
                      fontFamily: fontFamilies.serif,
                      fontWeight: 700,
                      fontSize: 46,
                      lineHeight: 1,
                      color: C.ink,
                      letterSpacing: 6,
                    }}
                  >
                    {card.chars}
                  </div>
                  <div style={{ fontFamily: fontFamilies.sans, fontSize: 15, color: C.muted, letterSpacing: 1 }}>
                    {card.src}
                  </div>
                </div>

                {/* 背面：小画 */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: C.paperDeep,
                    border: `1px solid ${alpha(C.ink, 0.14)}`,
                    boxShadow: `3px 4px 0 0 ${C.paperMuted}, 10px 14px 22px ${alpha(C.ink, 0.1)}`,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <InkFigure variant={card.fig} size={54} opacity={0.5} flip={i % 2 === 1} />
                  <div style={{ marginTop: 12, width: 132, height: 1, background: alpha(C.ink, 0.18) }} />
                  <div style={{ marginTop: 9, fontFamily: fontFamilies.sans, fontSize: 12, letterSpacing: 0.5, color: alpha(C.ink, 0.62), lineHeight: 1.6, textAlign: 'center' }}>
                    典出 · {card.src}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>

      <CaptionInk cue="s25" />
    </AbsoluteFill>
  );
};

export default S18;
