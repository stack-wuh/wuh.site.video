/* 镜 03 · 它写在明代，流传了四百年 · 局部帧 [0,150) · 150f（v2 4 分钟版）
 *
 * 分层：G03 宣纸（满幅底）+ G04a 刻本页（page edge 页边层，带纸边投影）+ X 代码字「明」64px。
 * 入场 dipP 12f / 出镜 dipD 12f 由 ShotShell 负责；本文件不自叠转场遮罩。
 *
 * 偏差登记（Lead 2026-11-29 裁定）：G04a 版框实测（1920 坐标）外框 x105..1816 / y90..929、
 * 内框 x122..1799 / y107..912、竖界行 340/547/754/960/1167/1374/1581，与 art-direction
 * 「1560×840 / left180 / top120」不符；本镜按实测定位（「明」落第 5 列列心 x=1063.5），
 * 镜内 local consts 不引 motion-tokens 的通用版框。
 *
 * 关键帧：0–12 dipP；10–82 PAN-H（x 0→−52、rot 0→−0.25°、scale 1.03，EASE-SLOW）；
 * 12–58 LIGHT-SWEEP（宽 560、104°、screen、opacity 0.18）；「明」36–48 受光 ink .82→.95→.90，
 * 纸面同时提亮 3%；58 光带离画；78–90 dipD。
 * seed：s03-dust-* / s03-light-phase（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

/** G04a 实测：8 竖列列心（1920 坐标），第 5 列 x=1063.5 落「明」 */
const MING = { x: 1063.5, y: 500, size: 96 } as const;

/** 版心淡墨列（《龙文鞭影》一东前四句），只做纸面层次，不抢「明」 */
const COLUMNS = [
  { x: 700, chars: '商王祷雨汉祖歌风' },
  { x: 862, chars: '重华大孝武穆精忠' },
  { x: 1226, chars: '经史子集典故两千' },
  { x: 1388, chars: '秀巡河北策据江东' },
  { x: 540, chars: '尧眉八彩舜目重瞳' },
  { x: 1548, chars: '太宗怀鹞桓典乘骢' },
] as const;

/** 光带：104° 长轴、560px 厚；中心从左上扫到右下 */
const SWEEP_DEG = 104;
const SWEEP_LEN = 2200;

const S03: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(89, Math.max(0, ((rawFrame - 18) * 89) / 114));
  const pan = FN.p(frame, 10, 82, EASE.SLOW);
  const sweepQ = FN.p(frame, 12, 58, EASE.SLOW);

  // 光带中心沿对角移动（左上 → 右下），长轴固定 104°
  const dirX = Math.cos((SWEEP_DEG * Math.PI) / 180);
  const dirY = Math.sin((SWEEP_DEG * Math.PI) / 180);
  const cx = -520 + 2900 * sweepQ;
  const cy = 60 + 1150 * sweepQ;
  const half = SWEEP_LEN / 2;
  const from: [number, number] = [cx - dirX * half, cy - dirY * half];
  const to: [number, number] = [cx + dirX * half, cy + dirY * half];
  const envIn = Math.min(1, sweepQ / 0.18);
  const envOut = Math.min(1, (1 - sweepQ) / 0.26);
  const sweepOpacity = 0.18 * Math.max(0, Math.min(envIn, envOut));

  // 「明」受光：36–42 抬升、42–48 回落到 0.90
  const lit = FN.p(frame, 36, 42, EASE.SETTLE);
  const settleBack = FN.p(frame, 42, 48, EASE.SETTLE);
  const mingOpacity = 0.82 + 0.13 * lit - 0.05 * settleBack;
  const paperLift = 0.03 * FN.p(frame, 36, 48, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      {/* 纸底 + 页边层（page edge）：panel 整体 1.10 缩放兜住横移余量 */}
      <div style={{ position: 'absolute', inset: 0, transform: 'scale(1.10)' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translateX(${-52 * pan}px) rotate(${-0.25 * pan}deg) scale(1.03)`,
          }}
        >
          <Plate src="longwenbiamying/frames/G03-v1.jpg" />
          {/* G04a 页边层：略偏移 + 纸边投影，读作「一张泛黄书页压在纸上」 */}
          <div
            style={{
              position: 'absolute',
              left: 14,
              top: -12,
              width: 1920,
              height: 1080,
              boxShadow: `0 14px 44px ${C.ink}1F`,
            }}
          >
            <Plate src="longwenbiamying/frames/G04a-v1.jpg" />
          </div>

          {/* LIGHT-SWEEP：线性渐变光带（screen），从左上斜切到右下 */}
          <LightWash
            mode="sweep"
            color="gold"
            from={from}
            to={to}
            width={560}
            blur={26}
            progress={1}
            opacity={sweepOpacity}
          />

          {/* 纸面提亮 3%（受光时） */}
          <AbsoluteFill style={{ pointerEvents: 'none', opacity: paperLift, mixBlendMode: 'screen', background: C.paper }} />

          {/* 版心淡墨列：给白页一点印刷层次（墨 16%，只在光线附近略提） */}
          {COLUMNS.map((col) => (
            <div
              key={col.x}
              style={{
                position: 'absolute',
                left: col.x,
                top: 300,
                transform: 'translateX(-50%)',
                writingMode: 'vertical-rl',
                fontFamily: fontFamilies.serif,
                fontWeight: 400,
                fontSize: 46,
                lineHeight: 1.9,
                letterSpacing: 9,
                color: C.ink,
                opacity: 0.28 + 0.08 * lit,
                whiteSpace: 'nowrap',
              }}
            >
              {col.chars}
            </div>
          ))}

          {/* 代码字「明」：96px，落第 5 列列心；受光 ink 明暗变化 */}
          <div
            style={{
              position: 'absolute',
              left: MING.x,
              top: MING.y,
              transform: 'translate(-50%, -50%)',
              fontFamily: fontFamilies.serif,
              fontWeight: 700,
              fontSize: MING.size,
              lineHeight: 1,
              color: C.ink,
              opacity: mingOpacity,
              textShadow: `0 1px 0 ${C.paper}66`,
            }}
          >
            明
          </div>
        </div>
      </div>

      {/* 浮尘：纸面 multiply，12 颗 */}
      <DustField seed="s03-dust" count={12} goldRatio={0.15} wind={0.8} blend="multiply" opacity={0.55} />

      <CaptionInk cue="s03" />
    </AbsoluteFill>
  );
};

export default S03;
