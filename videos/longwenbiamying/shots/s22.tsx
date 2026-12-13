import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, COMP, EASE, EL, FN } from '../motion-tokens';

/**
 * s22 · 72f · 1068–1140「四字一句，押韵——跟今天的口诀、歌词、洗脑循环，同一个逻辑」
 *
 * 分层：G03 纸（底图）→ 四块「四字积木」2×2 扣合（10/18/26/34，LW-BLOCK-SNAP）
 *       → 34–46 整组收一下 → 手机 40–54 升起，屏幕里 12 条波形（48–72）。
 * 资产：G03-v1.jpg；积木/手机/波形全代码。
 * 转场：入 dipP 10 / 出 cut，归 ShotShell。
 * 纪律：连续弹入只用 SNAP（blockSnap），不用 POP 果冻感。
 */
const BLOCKS = [
  { text: '四字一句', x: 760, y: 330, tab: true },
  { text: '两句一联', x: 1160, y: 330, tab: false },
  { text: '上下对仗', x: 760, y: 470, tab: true },
  { text: '还 押 韵', x: 1160, y: 470, tab: false },
];

const S15: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 16) * 71) / 158));

  // 34–46 整组轻微回弹
  const groupQ = FN.p(f, 34, 46, EASE.SLOW);
  const groupScale = 1.02 - 0.02 * groupQ;

  // 手机：40–54 升起
  const phone = COMP.uiSlide(f, 40);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      <div style={{ position: 'absolute', inset: 0, transform: `scale(${groupScale})`, transformOrigin: '50% 42%' }}>
        {BLOCKS.map((b, i) => {
          const snap = EL.blockSnap(f, 10 + i * 8);
          return (
            <div key={b.text} style={{ position: 'absolute', left: b.x, top: b.y, ...snap }}>
              <PaperCard width={300} height={120} chars={b.text} layout="row" charSize={44} />
              {/* 扣合凸榫（右） */}
              {b.tab ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 300 - 72,
                    top: -18,
                    width: 26,
                    height: 36,
                    background: C.paper,
                    boxShadow: `4px 4px 0 0 ${C.paperDeep}`,
                  }}
                />
              ) : null}
              {/* 积木分隔线：像乐高颗粒的浅槽 */}
              <div
                style={{
                  position: 'absolute',
                  left: -150,
                  top: -60,
                  width: 300,
                  height: 120,
                  border: `1px solid ${alpha(C.ink, 0.1)}`,
                  pointerEvents: 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* 手机：洗脑循环波形 */}
      <div style={{ position: 'absolute', left: 1530, top: 500, ...phone }}>
        <div
          style={{
            width: 240,
            height: 360,
            background: C.ink,
            borderRadius: 44,
            padding: 9,
            boxShadow: `0 22px 34px ${alpha(C.ink, 0.22)}`,
          }}
        >
          <div style={{ position: 'relative', width: '100%', height: '100%', background: C.paper, borderRadius: 34, overflow: 'hidden' }}>
            {/* 灵动岛 + 状态栏（iPhone 识别符号） */}
            <div style={{ position: 'absolute', left: '50%', top: 7, width: 66, height: 18, marginLeft: -33, borderRadius: 10, backgroundColor: C.ink }} />
            <div style={{ position: 'absolute', left: 13, top: 8, fontFamily: fontFamilies.sans, fontSize: 11, fontWeight: 600, color: alpha(C.ink, 0.72) }}>9:41</div>
            <div style={{ position: 'absolute', right: 13, top: 10, display: 'flex', alignItems: 'center', gap: 3 }}>
              {[5, 7, 9, 11].map((h, i) => (
                <div key={i} style={{ width: 2, height: h, borderRadius: 1, backgroundColor: alpha(C.ink, 0.62) }} />
              ))}
              <div style={{ width: 16, height: 8, border: `1.2px solid ${alpha(C.ink, 0.62)}`, borderRadius: 2, marginLeft: 3 }} />
            </div>
            <div style={{ padding: '30px 14px 6px', fontFamily: fontFamilies.sans, fontSize: 13, color: C.muted, letterSpacing: 1 }}>
              洗脑循环 · 单曲
            </div>
            <div style={{ padding: '2px 14px', fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 24, color: C.ink }}>
              四字一句
            </div>
            {/* 12 条波形 */}
            <div style={{ position: 'absolute', left: 14, right: 14, top: 130, height: 110, display: 'flex', alignItems: 'flex-end', gap: 5 }}>
              {EL.waveBars(f, 48, 12, 18).map((v, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${18 + v * 82}px`,
                    background: alpha(C.ink, 0.35 + 0.4 * v),
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <DustField seed="s15-dust" count={8} goldRatio={0.12} wind={0.6} blend="multiply" />
      <CaptionInk cue="s22" />
    </AbsoluteFill>
  );
};

export default S15;
