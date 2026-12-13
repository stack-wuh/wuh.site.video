import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s10 · 180f · 1380–1560「好马看见鞭影，不用打就跑。这本书，就是那道鞭影」
 *
 * 导演口径（v3，2026-12-13）：自驱力。鞭子自始至终没有落下，也没有抽打动作——
 * 马看见影子，自己起了步，一路追着那道影子跑；影子始终在它前面，它永远追不上，也不需要追上。
 * 「这本书，就是那道鞭影」= 影子最后化成一束光/一道前引的痕：不是力量，是提示。
 *
 * 画面语言：
 * - 全程无鞭子实体，只有深色的虚焦投影（ShadowWhip, multiply）在前引；
 * - 马在后，与影子保持 ~210px 的间距，间距不缩不涨（不是追逐打闹，是被同一道影引着走）；
 * - 100f 起影子开始「化光」：墨影淡出（0.21→0.05），同一条轨迹上起一道极细金线（LightWash arc）——
 *   暗示：影子不是鞭子，是这本书给的那一点光；
 * - 书名轮廓「龙文鞭影」只在纸面上极淡描出（不是发光字），与影子/金线同一方向。
 *
 * 分层：G03 纸 → 书名轮廓 → 马（F01b-v3 奔马 multiply，2 层残影）→ 影子→金线 → 蹄尘 → 字幕。
 * 转场：入 dipP·10f / 出 dipP·10f。
 */
const S10: FC = () => {
  const f = useCurrentFrame();

  // 拉镜：1.04 → 1.00（跟随马起步，慢）
  const cam = 1.045 - 0.045 * FN.p(f, 0, 150, EASE.SLOW);

  // 马：0f 已起步（不是被抽起来，是看见影子的那一瞬就动了），30→150 加速走完画面 1/2
  const runQ = FN.p(f, 8, 160, EASE.IN);
  const horseX = -360 + 880 * runQ;
  const horseY = 46 - 6 * runQ; // 轻微下沉→抬升，读成“跑起来”
  const horseOp = 0.92 * FN.p(f, 4, 18, EASE.INKOUT);

  // 残影（速度感）：两层，只随速度出现，不打散
  const trail = FN.p(f, 30, 120, EASE.SLOW);
  const trails = [
    { x: horseX - 34 * trail, op: 0.22 * trail },
    { x: horseX - 66 * trail, op: 0.1 * trail },
  ];

  // 影子：先于马，始终在前引；梢部比鼻端再前 ~120px；影子根部在画外右上
  const sRootX = 2160 + horseX * 0.42;
  const sTipX = horseX + 640 + 40 * runQ;
  const sTipY = 336 + 24 * runQ;
  const shadowProgress = FN.p(f, 0, 40, EASE.INKOUT);
  // 化光：100–150 墨影让位给金线
  const toLight = FN.p(f, 100, 156, EASE.SLOW);
  const shadowOp = (0.215 - 0.16 * toLight) * FN.p(f, 0, 16, EASE.INKOUT);
  const arcOp = 0.62 * FN.p(f, 104, 150, EASE.INKOUT);
  const arcProgress = FN.p(f, 100, 162, EASE.SLOW);

  // 书名轮廓：60–112 逐字极淡描出，之后保持 0.2（不发光、不做亮度脉冲）
  const OUTLINE = ['龙', '文', '鞭', '影'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam})`, transformOrigin: '52% 58%' }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

        {/* 书名轮廓：只有 1.5px 描边，纸色叠在字里——它是“书上原本就有的字”，不是特效字 */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 236,
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            fontFamily: fontFamilies.serif,
            fontWeight: 700,
            fontSize: 104,
            lineHeight: 1,
            letterSpacing: 22,
            color: 'transparent',
            WebkitTextStroke: `1.5px ${alpha(C.ink, 0.5)}`,
          }}
        >
          {OUTLINE.map((ch, i) => {
            const q = FN.p(f, 56 + i * 4, 96 + i * 4, EASE.INKOUT);
            return (
              <span key={ch} style={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`, opacity: q * 0.42 }}>
                {ch}
              </span>
            );
          })}
        </div>

        {/* 影子：领跑者。它永远走在马前面，马追的是它的位置，不是它的痛 */}
        <ShadowWhip
          from={[sRootX, 96]}
          to={[sTipX, sTipY]}
          bow={0.24}
          thickness={58}
          opacity={shadowOp}
          blur={9}
          progress={shadowProgress}
          wobble={1.8}
        />

        {/* 化光：同一条轨迹上的极细金线（不是鞭、不是弧光特效，是纸上一道被光擦亮的痕） */}
        <LightWash
          mode="arc"
          color="gold"
          from={[1860, 150]}
          to={[1010, 748]}
          curve={0.24}
          width={1.8}
          opacity={arcOp}
          progress={arcProgress}
        />

        {/* 马：起步即跑，残影不描边、不发光 */}
        <div style={{ position: 'absolute', inset: 0, opacity: horseOp }}>
          {trails.map((tr, i) => (
            <Plate key={i} src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.72} x={tr.x} y={horseY} opacity={tr.op} />
          ))}
          <Plate src="longwenbiamying/elements/F01b-v3.png" blend="multiply" scale={0.72} x={horseX} y={horseY} opacity={0.95} />
        </div>

        <DustField seed="s10-dust" count={12} goldRatio={0.12} wind={0.9} blend="multiply" opacity={0.34} />
      </div>

      <CaptionInk cue="s10" />
    </AbsoluteFill>
  );
};

export default S10;
