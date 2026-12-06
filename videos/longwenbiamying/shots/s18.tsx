/* 镜 18 · 更像一本——典故速查手册 · 局部帧 [0,150) · 150f
 *
 * 分层：G03 纸面（满幅底图）→ 14 张索引纸片（PaperCard 窄条 150×200，四字竖排 28px）
 *       → 每片右下 1 颗 4px 朱点（每片 ≤1 点，朱面积合计 <0.02%，远低于 0.5% 上限）
 *       → 13 片自右向左高速掠过（位移模糊 1.6px，仅运动段）→ 第 14 片翻落停在 (1100,600)。
 * 0f 硬切（入 cut）；出镜 dipD 12f 由 ShotShell 负责，本文件不画转场遮罩。
 *
 * 关键帧：2–106 纸片连续掠过（起始 2+i*2.4f、行程 46+i*2.4f，逐片减速 = 时间上的速度衰减，
 * 相邻片首尾相接成一条索引带）；74–116 最后一片自右上翻落、减速落定 (1100,600)（EASE-INKOUT），
 * 116–130 落定微颤后静止；尾帧：最后一片停在纸面偏右，朱点朝下留在纸上。
 * seed：s18-strip-<i>-y / -rot / -rot0（每片固定一次，只用 random('seed')）。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

/** 四字一句的索引词条（取全片用过的典故/体例句） */
const PHRASES = [
  '重华大孝',
  '武穆精忠',
  '粗成四字',
  '诲尔童蒙',
  '四字一句',
  '两句一联',
  '上下对仗',
  '韵脚相协',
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

/** 移动中的纸片：2px 位移模糊，落定后归零（只对运动段） */
const motionBlur = (moving: boolean): string | undefined => (moving ? 'blur(2px)' : undefined);

const S18: FC = () => {
  const f = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" />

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

      <CaptionInk cue="s18" />
    </AbsoluteFill>
  );
};

export default S18;