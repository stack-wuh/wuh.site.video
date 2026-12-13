/* 镜 18 · 更像一本——典故速查手册 · 局部帧 [0,150) · 150f
 *
 * 分层：G03 纸面（满幅底图）→ 14 张索引纸片（PaperCard 窄条 150×200，四字竖排 28px）
 *       → 每片右下 1 颗 4px 朱点（每片 ≤1 点，朱面积合计 <0.02%，远低于 0.5% 上限）
 *       → 13 片自右向左高速掠过（位移模糊 1.6px，仅运动段）→ 第 14 片翻落停在 (1100,600)。
 * 0f 硬切（入 cut）；出镜 dipD 12f 由 ShotShell 负责，本文件不画转场遮罩。
 *
 * 关键帧：2–106 纸片连续掠过（起始 2+i*2.4f、行程 46+i*2.4f，逐片减速 = 时间上的速度衰减，
 * 相邻片首尾相接成一条索引带）；74–116 最后一片自右上翻落、减速落定 (1100,600)（EASE-INKOUT），
 * 116–130 落定微颤后静止；116–150 收势（P1 返工，解决末段空镜）：
 *   ① 三张「余片」70/78/86f 起从左右两缘极缓滑入、134–150f 停住（64f EASE-SLOW，opacity 顶到
 *      ~0.5、scale 0.94，停位 x=132 / 1792 / 196，都不进主体区、不盖落定片的朱点）；
 *   ② 116–136f 一道极淡纸面余光（LightWash bloom paper 5%，20f 正弦包络）压在落定片上方。
 * 尾帧：最后一片停在纸面偏右、朱点朝下，左右两缘各停一张虚位余片，纸上有一层未散的光。
 * seed：s18-strip-<i>-y / -rot / -rot0（每片固定一次，只用 random('seed')）；
 *       余片沿用同批 seed（s18-strip-<i>-y / -rot0）不引入新随机源。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { LightWash } from '../components/LightWash';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

/** 索引词条（《龙文鞭影·一东》真实条目 + 三条体量词；开篇四句只在 s11 出现一次） */
const PHRASES = [
  '重华大孝',
  '武穆精忠',
  '商王祷雨',
  '汉祖歌风',
  '太宗怀鹞',
  '桓典乘骢',
  '嘉宾赋雪',
  '圣祖吟虹',
  '经史子集',
  '神话传说',
  '名人轶事',
  '尧眉八彩',
  '舜目重瞳',
  '两千余条',
] as const;

const CARD = { w: 150, h: 200, charSize: 28 } as const;
/** 掠过带：所有纸片自画框右外 (2100) 进、到画框左外 (−400) 出 */
const FLOW = { startX: 2100, endX: -400 } as const;
/** 第 14 片（索引 13）落定位置/角度 */
const LAND = { x: 1100, y: 600, rot: -3 } as const;

/** 余片（116–150f 收势）：只在两缘极缓停住，不进主体区、不盖落定片的朱点 */
const RESIDUAL = [
  { phrase: '经史子集', x: 132, y: 252, rot: -7, from: -120, start: 70 },
  { phrase: '尧眉八彩', x: 1792, y: 700, rot: 6.5, from: 2040, start: 78 },
  { phrase: '圣祖吟虹', x: 196, y: 780, rot: 3.5, from: -140, start: 86 },
] as const;

/** 移动中的纸片：2px 位移模糊，落定后归零（只对运动段） */
const motionBlur = (moving: boolean): string | undefined => (moving ? 'blur(2px)' : undefined);

const S18: FC = () => {
  const f = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" />

      {/* 余片收势：左右两缘各一张极缓滑入、142f 停住（压在主索引带之下，不抢主体） */}
      {RESIDUAL.map((r) => {
        const q = FN.p(f, r.start, r.start + 64, EASE.SLOW);
        const x = r.from + (r.x - r.from) * q;
        const op = 0.5 * FN.p(f, r.start + 6, r.start + 40, EASE.SLOW);
        return (
          <div
            key={`residual-${r.phrase}`}
            style={{
              position: 'absolute',
              left: x,
              top: r.y,
              transform: `translate(-50%, -50%) rotate(${r.rot}deg) scale(0.94)`,
              opacity: op,
              filter: 'blur(0.4px)',
            }}
          >
            <PaperCard width={CARD.w} height={CARD.h} chars={r.phrase} layout="column" charSize={CARD.charSize} />
          </div>
        );
      })}

      {PHRASES.map((phrase, i) => {
        const isLast = i === PHRASES.length - 1;

        // 每片固定的纵向/旋转差异（确定性随机）
        const yBase = 470 + (random(`s18-strip-${i}-y`) - 0.5) * 170;
        const rot0 = (random(`s18-strip-${i}-rot0`) - 0.5) * 9;
        const yDrift = (random(`s18-strip-${i}-rot`) - 0.5) * 40;

        let x: number;
        let y: number;
        let rot: number;
        let scale = 1;
        let blur: string | undefined;

        if (isLast) {
          // 最后一片：从右上方翻落，减速落定在 (1100,600)，落定后 1.5f 微颤
          const landQ = FN.p(f, 74, 116, EASE.INKOUT);
          const settleQ = FN.p(f, 116, 130, EASE.SETTLE);
          const overshoot = (1 - settleQ) * 2.2 * Math.sin(Math.PI * landQ);
          x = 2200 + (LAND.x - 2200) * landQ;
          y = 430 + (LAND.y - 430) * landQ + overshoot;
          rot = 9 + (LAND.rot - 9) * landQ;
          scale = 1.04 - 0.04 * landQ;
          blur = landQ < 0.97 ? 'blur(1.4px)' : undefined;
        } else {
          // 掠过片：起始 2+i*2.4f，行程 46+i*2.4f（越往后越慢 = 时间上的速度衰减；相邻片首尾相接成一条索引带）
          const start = 2 + i * 2.4;
          const dur = 46 + i * 2.4;
          const q = FN.p(f, start, start + dur, EASE.SLOW);
          x = FLOW.startX + (FLOW.endX - FLOW.startX) * q;
          y = yBase + yDrift * q;
          rot = rot0 + (rot0 * 0.4 - rot0) * q;
          blur = motionBlur(q > 0.01 && q < 0.995);
        }

        return (
          <div
            key={phrase}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`,
              filter: blur,
            }}
          >
            <PaperCard width={CARD.w} height={CARD.h} chars={phrase} layout="column" charSize={CARD.charSize}>
              {/* 每片右下唯一朱点：4px，朱面积 ≤0.5% */}
              <div
                style={{
                  position: 'absolute',
                  right: 16,
                  bottom: 16,
                  width: 4,
                  height: 4,
                  borderRadius: 2,
                  background: C.seal,
                  opacity: 0.9,
                }}
              />
            </PaperCard>
          </div>
        );
      })}

      {/* 收势余光：116–136f 一道极淡纸面反光（paper 5%，20f 包络），只提亮、不盖朱点 */}
      <LightWash
        mode="bloom"
        color="paper"
        from={[LAND.x - 30, LAND.y - 10]}
        width={560}
        opacity={0.05 * Math.sin(Math.PI * FN.p(f, 116, 136, EASE.INKOUT))}
        blur={96}
      />

      <CaptionInk cue="s16" />
    </AbsoluteFill>
  );
};

export default S18;