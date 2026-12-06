import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { InkFigure } from '../components/InkFigure';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, DATA, EASE, EL, FN } from '../motion-tokens';

/**
 * s16 · 72f · 1140–1212「四字方块里挤满了人——两千条，一条一条都是人」
 *
 * 分层：G03 纸（底图）→ 640×640 四字方块（2×2 界格，格子内塞人物剪影）
 *       → 方块边框微颤（常驻）→ `1:2000` 数字（20–44，`1` 不滚、`2000` 滚 24f）
 *       → 44–48 整组闪一次（opacity 1→0.35→1）。
 * 镜头：6–54 PUSH-IN 1.000→1.065（origin 方块中心）；方块内容整体缩放、文字不变形。
 * 资产：G03-v1.jpg + 代码剪影（storyboard 未给 G 图，登记为代码替代）。
 * 转场：入 cut / 出 dipP 12，归 ShotShell。
 */
const CELL = 320;

const S16: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 6) * 71) / 156));
  const push = FN.p(f, 6, 54, EASE.SLOW);
  const num = DATA.numRatio(f, 20);
  const flash = FN.p(f, 44, 48, EASE.LINEAR);
  const flashOp = 1 - 0.65 * Math.sin(Math.PI * flash);
  const tremble = EL.borderTremble(f, 's16-border');

  // 三组剪影：16 / 24 / 32 依次挤进来
  const waves = [FN.p(f, 16, 30, EASE.SLOW), FN.p(f, 24, 38, EASE.SLOW), FN.p(f, 32, 46, EASE.SLOW)];
  const cells = [
    { chars: '重', x: 0, y: 0 },
    { chars: '华', x: 1, y: 0 },
    { chars: '大', x: 0, y: 1 },
    { chars: '孝', x: 1, y: 1 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      <AbsoluteFill
        style={{
          transform: `scale(${1 + 0.065 * push})`,
          transformOrigin: '50% 43.5%',
        }}
      >
        {/* 四字方块 */}
        <div
          style={{
            position: 'absolute',
            left: 960 - 320,
            top: 470 - 320,
            width: 640,
            height: 640,
            background: C.paper,
            boxShadow: `0 0 0 1px ${alpha(C.ink, 0.16)}, 8px 10px 0 0 ${C.paperDeep}, 24px 26px 40px ${alpha(C.ink, 0.1)}`,
            ...tremble,
          }}
        >
          {cells.map((cell, ci) => {
            const cellOp = (ci < 2 ? waves[0] : waves[1]);
            return (
              <div
                key={cell.chars}
                style={{
                  position: 'absolute',
                  left: cell.x * CELL,
                  top: cell.y * CELL,
                  width: CELL,
                  height: CELL,
                  borderRight: cell.x === 0 ? `1px solid ${alpha(C.ink, 0.14)}` : 'none',
                  borderBottom: cell.y === 0 ? `1px solid ${alpha(C.ink, 0.14)}` : 'none',
                  overflow: 'hidden',
                }}
              >
                {/* 淡字压底 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 40,
                    textAlign: 'center',
                    fontFamily: fontFamilies.serif,
                    fontWeight: 700,
                    fontSize: 200,
                    lineHeight: 1,
                    color: alpha(C.ink, 0.1),
                  }}
                >
                  {cell.chars}
                </div>
                {/* 剪影两排（每格 8 个，随 wave 挤入） */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 4,
                    height: 150,
                    opacity: 0.86 * cellOp,
                    transform: `translateY(${(1 - cellOp) * 26}px)`,
                  }}
                >
                  {[0, 1].map((row) =>
                    [0, 1, 2, 3].map((col) => (
                      <div
                        key={`${row}-${col}`}
                        style={{
                          position: 'absolute',
                          left: 26 + col * 68 + (row === 0 ? 18 : 0),
                          bottom: row === 0 ? 62 : 0,
                          opacity: 0.55 + 0.12 * ((row * 4 + col) % 3),
                        }}
                      >
                        <InkFigure variant="sit" size={row === 0 ? 52 : 62} />
                      </div>
                    )),
                  )}
                </div>
                {/* 第三组剪影：从边缘再挤出几个 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 6,
                    top: 8,
                    opacity: 0.5 * waves[2],
                    transform: `translateX(${(1 - waves[2]) * -14}px)`,
                  }}
                >
                  <InkFigure variant="stand" size={40} opacity={0.8} />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: 14,
                    opacity: 0.42 * waves[2],
                    transform: `translateX(${(1 - waves[2]) * 14}px)`,
                  }}
                >
                  <InkFigure variant="stand" size={36} opacity={0.8} flip />
                </div>
              </div>
            );
          })}
        </div>

        {/* 1:2000 —— 数量才滚 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 902,
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            alignItems: 'baseline',
            gap: 6,
            fontFamily: fontFamilies.sans,
            fontWeight: 700,
            fontSize: 92,
            lineHeight: 1,
            color: C.ink,
            fontVariantNumeric: 'tabular-nums',
            opacity: flashOp,
          }}
        >
          <span>{num.one}</span>
          <span style={{ opacity: num.colon }}>:</span>
          <span style={{ width: 260, textAlign: 'left', display: 'inline-block' }}>
            {String(num.value).padStart(4, '0')}
          </span>
        </div>
      </AbsoluteFill>

      <DustField seed="s16-dust" count={10} goldRatio={0.1} wind={0.5} blend="multiply" />
      <CaptionInk cue="s25" />
    </AbsoluteFill>
  );
};

export default S16;
