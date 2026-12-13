/* 镜 12 · 押韵编排，读起来像顺口溜 · 局部帧 [0,150) · 150f（v2 4 分钟版）
 *
 * 分层：G04a 刻本单页（同页延续）+ X 四列四字（同 s07 末帧状态、全部点亮）+ 16 条页底波形。
 * 0f 硬切（入 cut）；出镜 dipP 12f 由 ShotShell 负责。页位继承 s07 末帧：本镜内容层写死
 * translateY(−34px) scale(1.10)（与 s07 收尾 transform 完全一致），不跨文件共享状态。
 *
 * 关键帧：24/48 两记鼓点（锚点 600/624）→ 整块弹 + SHAKE-MICRO ±1px/6f 衰减；字块 y 振幅 ≤6px
 * 不破行距；60–72 dipP。
 * seed：s08-bars-phase。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

/** 同 s07 末帧：页位继承（y=−34、scale 1.10） */
const PAGE = { dy: -34, scale: 1.1 } as const;

const GRID = { charSize: 64, pitch: 86.4, blockTop: 327, centerX: 960 } as const;

const COLUMNS = [
  // 押韵样本取一东「商王祷雨，汉祖歌风」（忠/风 同属东韵）
  { text: '商王祷雨', x: GRID.centerX + 1.5 * GRID.pitch },
  { text: '汉祖歌风', x: GRID.centerX + 0.5 * GRID.pitch },
  { text: '重华大孝', x: GRID.centerX - 0.5 * GRID.pitch },
  { text: '武穆精忠', x: GRID.centerX - 1.5 * GRID.pitch },
] as const;

const COL_H = GRID.pitch * 4;

/** 页底波形：16 条，高 18–64px、周期 24f、相位 i×0.55、ink 0.3 */
const BARS = 16;
const BAR_BASE = 855;
const BAR_X0 = 240;
const BAR_STEP = 96;

/** 24/48 两拍 SHAKE-MICRO：±1px、6f 衰减 */
const beatShake = (frame: number, beat: number): number => {
  if (frame < beat) return 0;
  const decay = 1 - FN.p(frame, beat, beat + 6, EASE.LINEAR);
  return decay * Math.sin((frame - beat) * Math.PI);
};

const S08: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(71, Math.max(0, ((rawFrame - 6) * 71) / 138));
  const amp = FN.p(frame, 8, 16, EASE.INKOUT);
  const shakeX = beatShake(frame, 24) + beatShake(frame, 48);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${shakeX}px, ${PAGE.dy}px) scale(${PAGE.scale})`,
        }}
      >
        <Plate src="longwenbiamying/frames/G04a-v1.jpg" />

        {COLUMNS.map((col, i) => {
          const phase = (frame / 24) * Math.PI * 2 + i * 0.8;
          const dy = Math.sin(phase) * 6 * amp;
          const sy = 1 + 0.012 * Math.sin(phase);
          return (
            <div key={col.text}>
              {/* 金 underlay 8%（延续 s07 全亮状态） */}
              <div
                style={{
                  position: 'absolute',
                  left: col.x - GRID.charSize / 2,
                  top: GRID.blockTop,
                  width: GRID.charSize,
                  height: COL_H,
                  background: C.gold,
                  opacity: 0.08,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: col.x - GRID.pitch / 2,
                  top: GRID.blockTop,
                  width: GRID.pitch,
                  height: COL_H,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  transform: `translateY(${dy}px) scaleY(${sy})`,
                  transformOrigin: '50% 100%',
                }}
              >
                {col.text.split('').map((ch) => (
                  <span
                    key={ch}
                    style={{
                      width: GRID.pitch,
                      height: GRID.pitch,
                      fontFamily: fontFamilies.serif,
                      fontWeight: 700,
                      fontSize: GRID.charSize,
                      lineHeight: `${GRID.pitch}px`,
                      textAlign: 'center',
                      color: C.ink,
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          );
        })}

        {/* 16 条页底波形：一条线，不是全屏频谱 */}
        {Array.from({ length: BARS }, (_, i) => {
          const h = 18 + 46 * Math.abs(Math.sin((frame / 24) * Math.PI * 2 + i * 0.55));
          return (
            <div
              key={`bar-${i}`}
              style={{
                position: 'absolute',
                left: BAR_X0 + i * BAR_STEP,
                top: BAR_BASE - h,
                width: 10,
                height: h,
                background: C.ink,
                opacity: 0.3,
              }}
            />
          );
        })}
      </div>

      <CaptionInk cue="s10" />
    </AbsoluteFill>
  );
};

export default S08;
