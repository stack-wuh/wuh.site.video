import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s37 · 240f · 6255–6495「它一直在那儿，只是你没注意过」
 *
 * 导演口径（v3，2026-12-13）：鞭影 = 自驱。这一镜是它的收束——
 * 那道影从来没有落下过，它只是先一步走到了前面；马看见它，就一直自己跑下去。
 * 所以画面里：**只有影，没有鞭**；影最后消失，马并不因此停下（它已经不需要被抽了）。
 *
 * 节拍：
 *   0–48  纸面安静，一道影自画外右侧缓缓扫入，悬在中右（“它一直在那儿”）
 *   40–92 马自左下入画（scale 0.42，小），看见影 → 跟着影的方向跑（间距恒定）
 *   96–172 影在前引，马在后跟；两者一起向右缓推
 *   150–200 影变淡、越过画缘消失；马仍继续跑（自驱成立），215 前跑出右缘
 *   196–240 纸面剩一道极淡的影痕；书名轮廓「龙文鞭影」在纸面上慢慢显影（影的来源就是这本书）
 *
 * 分层：G03 纸 → 马（F01b-v3 multiply）→ 影（multiply）→ 影痕 → 书名轮廓 → 蹄尘 → 字幕。
 * 转场：入 fade·14f / 出 fade·12f。
 * 纪律：全片唯一一处“影先消失、马还在跑”，用来立自驱；不做鞭子实体、不做抽打、不做发光字。
 */
const S37: FC = () => {
  const f = useCurrentFrame();

  // 影：入场 → 前引 → 变淡消失
  const shadowIn = FN.p(f, 6, 44, EASE.INKOUT);
  const shadowFade = FN.p(f, 150, 200, EASE.SLOW);
  const shadowOp = (0.2 * shadowIn) * (1 - 0.92 * shadowFade);
  const shadowProgress = FN.p(f, 4, 52, EASE.SLOW);

  // 马：40f 入画，跟随影；影消失后继续跑，速度不减
  const runQ = FN.p(f, 40, 226, EASE.IN);
  const horseX = -420 + 1080 * runQ;
  const horseY = 120 + 26 * runQ;
  const horseOp = 0.94 * FN.p(f, 36, 64, EASE.INKOUT);
  // 影在前：梢部离马鼻端 ~250px（它永远追不上，也不需要追得上）
  const tipX = horseX + 720 - 40 * shadowFade;
  const tipY = 470 + 20 * runQ;
  const rootX = 2140 + 120 * runQ;

  // 残影：只给速度感
  const trail = FN.p(f, 80, 180, EASE.SLOW);
  const trails = [
    { x: horseX - 30 * trail, op: 0.18 * trail },
    { x: horseX - 58 * trail, op: 0.08 * trail },
  ];

  // 影痕：影消失后，纸面上还剩一道没散尽的痕（196–240 慢慢淡）
  const residue = FN.p(f, 186, 232, EASE.SLOW) * 0.08;

  // 书名轮廓：196–236 显影（“它一直在那儿”的答案）
  const titleQ = FN.p(f, 196, 238, EASE.SLOW);
  const OUTLINE = ['龙', '文', '鞭', '影'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

      {/* 影：唯一的前引者 */}
      <ShadowWhip
        from={[rootX, 300]}
        to={[tipX, tipY]}
        bow={0.22}
        thickness={54}
        opacity={shadowOp}
        blur={9}
        progress={shadowProgress}
        wobble={1.6}
      />

      {/* 影消失后残留的一道痕：不是鞭，是纸记住了影 */}
      {residue > 0.001 ? (
        <ShadowWhip
          from={[1840, 372]}
          to={[700, 742]}
          bow={0.22}
          thickness={46}
          opacity={residue}
          blur={14}
          progress={1}
          layers={2}
        />
      ) : null}

      {/* 马：先看见，再自己跑；影没了它也还在跑 */}
      <div style={{ position: 'absolute', inset: 0, opacity: horseOp }}>
        {trails.map((tr, i) => (
          <Plate key={i} src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.42} x={tr.x} y={horseY} opacity={tr.op} />
        ))}
        <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.42} x={horseX} y={horseY} opacity={0.95} />
      </div>

      {/* 书名轮廓：影的来处。极淡、只描边，像印在纸上的原字被侧光擦出来 */}
      <div
        style={{
          position: 'absolute',
          left: 960,
          top: 420,
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          fontFamily: fontFamilies.serif,
          fontWeight: 700,
          fontSize: 132,
          lineHeight: 1,
          letterSpacing: 30,
          color: 'transparent',
          WebkitTextStroke: `1.5px ${alpha(C.ink, 0.52)}`,
          opacity: titleQ,
        }}
      >
        {OUTLINE.map((ch) => (
          <span key={ch}>{ch}</span>
        ))}
      </div>

      <DustField seed="s37-dust" count={12} goldRatio={0.1} wind={0.6} blend="multiply" opacity={0.26} />

      <CaptionInk cue="s37" />
    </AbsoluteFill>
  );
};

export default S37;
