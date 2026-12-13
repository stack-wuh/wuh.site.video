import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s09 · 180f · 1200–1380「“龙文”，是好马。“鞭影”，是鞭子的影子」
 *
 * 导演口径（v3，2026-12-13）：「鞭影」不是把马和鞭子并置在两个地方——
 * 是**鞭子根本没落下来**，马只看见那道影子，就自己动起来。这一镜只立「看见」，不跑。
 *
 * 所以画面里**没有鞭子**：
 * - 只有一道投在纸上的虚焦墨影，从画外（右上）扫进来，梢部停在马吻前——
 *   影子的根部始终在画外，这正是「鞭在画外、影在纸上」的写法；
 * - 马看见影子后：颈/身倾前 → 前蹄离地那一下 → 向前踏出半步（自驱的第一个动作）；
 * - 全程无接触、无抽打位移、无鞭哨后的整道横移（影子只“引路”）。
 *
 * 分层：G03 纸底 → 马 F01c-v2（transparent PNG，multiply）→ 影子 ShadowWhip（multiply）
 *       → 蹄尘（DustField multiply）→ 字幕。
 * 转场：入 fade·14f / 出 dipP·10f（ShotShell 负责）。
 * 纪律：影子用纸面阴影的正确混合（multiply）与虚焦，不用墨线；马只前移 34px（半步），不跑出画。
 */
const S09: FC = () => {
  const f = useCurrentFrame();

  /* 马：站姿（F01c-v2 透明底的侧身昂首），落位与 s05 旧版一致的右偏构图 */
  const HORSE = { dx: 90, dy: -20, scale: 0.66 } as const;

  // 呼吸：极缓 1.004（48f 周期），只作用在纵向，别让马整体抖
  const breath = 1 + 0.004 * Math.sin((f / 48) * Math.PI * 2);

  /* 影子 1：从画外右上扫入，梢部落在马吻前上方（马朝右、鼻端≈1221,349） */
  const sweep = FN.p(f, 22, 64, EASE.INKOUT);
  const shadowProgress = FN.p(f, 22, 70, EASE.SLOW);
  const shadowIn = FN.p(f, 22, 30, EASE.INKOUT);
  // 影子悬停后的“被举着的呼吸”（2.5px，慢），到 120f 后收一点
  const hover = 1 - 0.18 * FN.p(f, 120, 150, EASE.SLOW);

  /* 马的自驱反应（三重叠加，越靠后越主动） */
  // ① 看见：颈身倾前（rotate 抬起 + 前移 6px），70–104
  const see = FN.p(f, 70, 104, EASE.SLOW);
  // ② 前蹄离地：身体抬 3px（前轻后重→用轻微 scaleY + translateY），100–118
  const lift = FN.p(f, 100, 118, EASE.INKOUT);
  // ③ 自己踏出半步：112–164，前移 34px；此后停住（它只是在等影子动，不是被赶着走）
  const step = FN.p(f, 112, 164, EASE.SETTLE);

  const horseX = HORSE.dx + 6 * see + 34 * step;
  const horseY = HORSE.dy - 3 * lift * (1 - 0.4 * step);

  // 蹄尘：半步落定时才扬起（164 左右），之前只有极淡的呼吸
  const dustKick = FN.p(f, 108, 140, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      {/* 马：先于影子入画就位（这一镜它本来就在那儿） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${horseX}px, ${horseY}px) scale(${HORSE.scale})`,
          transformOrigin: '50% 82%',
        }}
      >
        <Plate src="longwenbiamying/elements/F01c-v2.png" blend="multiply" opacity={0.97} style={{ transform: `scaleY(${breath})` }} />
      </div>

      {/* 影子：鞭在画外，只有影子在纸上。扫入 → 悬停 → 微微“被举着”地呼吸 */}
      <ShadowWhip
        from={[2110, 40]}
        to={[1246, 372]}
        bow={0.3}
        thickness={62}
        opacity={0.225 * shadowIn * hover}
        blur={8}
        progress={shadowProgress}
        drift={[-18 * (1 - sweep), 6 * (1 - sweep)]}
        wobble={2.4}
      />

      {/* 影子与马之间不给任何连线/接触；影子的梢部比马吻高 20px，像举在它眼前 */}
      <div
        style={{
          position: 'absolute',
          left: 1246,
          top: 372,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${C.paper} 0%, ${C.paper}00 62%)`,
          opacity: 0.5 * shadowIn,
          transform: 'translate(-50%, -50%)',
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />

      {/* 蹄尘：马尾/蹄下的纸尘，半步落下时一扬即收 */}
      <DustField seed="s09-dust" count={10} goldRatio={0.08} wind={0.35} blend="multiply" opacity={0.28 + 0.5 * dustKick} />

      <CaptionInk cue="s09" />
    </AbsoluteFill>
  );
};

export default S09;
