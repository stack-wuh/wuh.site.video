import type { FC } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { C, CLAMP, EASE, FN } from '../motion-tokens';

/**
 * s02 · 90f · 90–180「四个字都认识，连在一起不知道什么意思」
 *
 * 分层：G01 旧书特写（底图）→ 四张 280 纸方块（X，龙/文/鞭/影，竖列开始、飞散成 2×2）
 *       → 每块裂 5 条偏旁碎片 → 碎片聚合成 1200×280 题签条（§3.3）→ 朱色问号落定。
 * 资产：G01-v1.jpg 已定稿；四字/问号/碎片全代码，无缺口。
 * 转场：入 dipD 12 / 出 dipP 12，遮罩全归 ShotShell（本文件不画转场）。
 * 朱面积：问号 240px、seal 填充 + paper 描边，全画面占比 < 0.4%（art-direction §2.2 朱三动机①）。
 */
const S02: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(89, Math.max(0, ((rawFrame - 18) * 89) / 114));

  const camScale = 1 + 0.055 * FN.p(f, 0, 78, EASE.SLOW);

  // 四字方块：竖列 → 2×2（18–32f，逐块错峰 2f）
  const tiles = ['龙', '文', '鞭', '影'].map((ch, i) => {
    const end = [
      { x: 760, y: 380 },
      { x: 1160, y: 380 },
      { x: 760, y: 700 },
      { x: 1160, y: 700 },
    ][i];
    const startX = 960;
    const startY = 540 + (i - 1.5) * 250;
    const q = FN.p(f, 18 + i * 2, 18 + i * 2 + 14, EASE.INKOUT);
    return {
      ch,
      i,
      x: interpolate(q, [0, 1], [startX, end.x], CLAMP),
      y: interpolate(q, [0, 1], [startY, end.y], CLAMP),
      opacity: 1 - FN.p(f, 42, 52, EASE.IN),
    };
  });

  // 偏旁碎片：32–42 外移、44–58 向纸面中心汇聚、52–58 淡出
  const frags = tiles.flatMap((tile) =>
    Array.from({ length: 5 }, (_, j) => {
      const seed = `s02-frag-${tile.i}-${j}`;
      const ang = random(`${seed}-ang`) * Math.PI * 2;
      const len = 18 + random(`${seed}-len`) * 26;
      const wdt = 3 + random(`${seed}-w`) * 3;
      const out = 10 + random(`${seed}-out`) * 14;
      const qOut = FN.p(f, 32, 42, EASE.INKOUT);
      const qConv = FN.p(f, 44, 58, EASE.SLOW);
      const ox = tile.x + Math.cos(ang) * out * qOut;
      const oy = tile.y + Math.sin(ang) * out * qOut;
      return {
        key: `${tile.i}-${j}`,
        x: interpolate(qConv, [0, 1], [ox, 960], CLAMP),
        y: interpolate(qConv, [0, 1], [oy, 540], CLAMP),
        w: wdt,
        h: len,
        rot: (random(`${seed}-rot`) - 0.5) * 10 * qOut,
        opacity: Math.min(FN.p(f, 32, 36, EASE.INKOUT), 1 - FN.p(f, 52, 58, EASE.IN)),
      };
    }),
  );

  // 聚合题签条（art-direction §3.3：1200×280 中心 (960,540)）+ 朱问号（48–56 进；58–64、66–72 两次脉冲）
  const panel = FN.p(f, 42, 50, EASE.INKOUT);
  const qIn = FN.p(f, 48, 56, EASE.INKOUT);
  const pulse = (start: number) => FN.p(f, start, start + 6, EASE.INKOUT) - FN.p(f, start + 6, start + 12, EASE.INKOUT);
  const pulseAmt = Math.max(-0.2, Math.min(1, pulse(58) + pulse(66)));
  const qScale = (0.92 + 0.08 * qIn) * (1 + 0.06 * pulseAmt);
  const qOpacity = qIn * (0.85 + 0.15 * pulseAmt);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${camScale})`, transformOrigin: '50% 50%' }}>
        <Plate src="longwenbiamying/frames/G01-v1.jpg" opacity={1} />

        {/* 四字方块 */}
        {tiles.map((tile) => (
          <div key={tile.ch} style={{ position: 'absolute', left: tile.x, top: tile.y, opacity: tile.opacity }}>
            <PaperCard width={280} height={280} charSize={240} chars={tile.ch} layout="row" />
          </div>
        ))}

        {/* 偏旁碎片 */}
        {frags.map((fr) => (
          <div
            key={fr.key}
            style={{
              position: 'absolute',
              left: fr.x - fr.w / 2,
              top: fr.y - fr.h / 2,
              width: fr.w,
              height: fr.h,
              borderRadius: 1,
              background: C.ink,
              opacity: fr.opacity,
              transform: `rotate(${fr.rot}deg)`,
            }}
          />
        ))}

        {/* 聚合题签条：1200×280，中心 (960,540) */}
        <div style={{ position: 'absolute', left: 960, top: 540, opacity: panel }}>
          <PaperCard
            width={1200}
            height={280}
            layout="row"
            style={{ left: -600, top: -140, transform: `scale(${0.97 + 0.03 * panel})` }}
          />
        </div>

        {/* 朱问号：paper 2px 外描边由底层承担，上层 seal 填充 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 540,
            transform: `translate(-50%, -50%) scale(${qScale})`,
            opacity: qOpacity,
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 240,
            lineHeight: 1,
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              color: 'transparent',
              WebkitTextStroke: `2px ${C.paper}`,
            }}
          >
            ？
          </span>
          <span style={{ position: 'relative', color: C.seal }}>？</span>
        </div>

        <DustField seed="s02-dust" count={20} goldRatio={0.25} wind={1} blend="screen" />
      </div>
      <CaptionInk cue="s02" />
    </AbsoluteFill>
  );
};

export default S02;
