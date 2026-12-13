import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { GroundCast } from '../components/GroundCast';
import { Plate } from '../components/Plate';
import { ShadowWhip } from '../components/ShadowWhip';
import { C, EASE, FN } from '../motion-tokens';

/**
 * s09 · 180f · 1200–1380「“龙文”，是好马。“鞭影”，是鞭子的影子」
 *
 * 导演口径（v3.1，2026-12-13）：「鞭影」是**阳光投在地上的影**——它只可能在地面上，
 * 不可能高过马头，更不是把马和鞭子并置成两个物件。龙文马看见地上的那道影子，自己就动起来，
 * 鞭子从头到尾没有落在它身上。这一镜只立「看见」，不跑。
 *
 * 物理与构图：
 * - 蹄线在 y≈850（F01c-v2 实测 bbox x363–1316 / y102–1027，scale .66、dy −129），
 *   地面影的 y 全程锁在 870–905——**低于蹄线才叫贴地**，绝不向上飘；
 * - 影子从画外左侧沿地面扫入（光在左上、影落右下，符合全片单光源），
 *   梢部从马腹下“漏”出来，停在前蹄前方 ~110px：马看见的是“地上多了一道影”；
 * - 影子画在马之前（它投在地上），马站在它上面 → 被马腿自然遮挡，成立。
 *
 * 自驱三重反应：① 低头看见（78–116，颈身倾前 +6px、视线向下）→
 *               ② 前蹄离地（116–136，身体前轻 +3px）→ ③ 自己踏出半步（136–180，前移 30px）。
 *
 * 分层：G03 纸 → 马（F01c-v2 multiply）→ 地面影（ShadowWhip multiply）→ 蹄尘 → 字幕。
 * 转场：入 fade·14f / 出 dipP·10f。
 */
const S09: FC = () => {
  const f = useCurrentFrame();

  // 蹄线：bbbox y1027 → 显示 y = 885.6 + 0.66*(1027−885.6) − 129 ≈ 850
  const HORSE = { dx: 90, dy: -129, scale: 0.66 } as const;
  const breath = 1 + 0.004 * Math.sin((f / 48) * Math.PI * 2);

  /* 地面影：从画外左侧扫入，贴地滑行，梢部最后停在前蹄前 ~110px */
  const enter = FN.p(f, 18, 34, EASE.INKOUT); // 出现
  const slide = FN.p(f, 24, 84, EASE.SLOW); // 梢部推进 900 → 1400
  const tipX = 900 + 500 * slide;
  const shadowOp = 0.32 * enter;
  // 影梢的一记“空抽”：扬起 → 拍回地面（只在地面附近，绝不越马蹄高度太多）
  const snapUp = FN.p(f, 56, 66, EASE.INKOUT) * (1 - FN.p(f, 66, 78, EASE.IN));
  const tipY = 884 - 54 * snapUp;
  const land = FN.p(f, 66, 78, EASE.IN); // 拍到地上的那一下
  // 抽完极轻的余颤
  const tremble = 1 + 0.008 * Math.sin((f / 9) * Math.PI * 2) * enter * (1 - land);

  /* 马的自驱反应 */
  const see = FN.p(f, 78, 116, EASE.SLOW); // ① 低头看见：身/颈倾前
  const lift = FN.p(f, 116, 136, EASE.INKOUT); // ② 前蹄离地
  const step = FN.p(f, 136, 176, EASE.SETTLE); // ③ 自己踏出半步
  const horseX = HORSE.dx + 16 * see + 46 * step;
  const horseY = HORSE.dy - 5 * lift * (1 - 0.4 * step);
  const lean = 3.4 * see - 1.1 * lift + 0.6 * step; // 低头看地 → 抬蹄回收 → 起势

  const dustKick = FN.p(f, 128, 170, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />
      {/* 左上斜射的日光：影子成立的前提（有光，才有投在地上的影） */}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(124deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.18) 26%, rgba(255,255,255,0) 58%)',
          mixBlendMode: 'screen',
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />

      {/* 1) 马自己投在地上的长影：先把“光从左上来、这里是地”立住 */}
      <GroundCast
        src="longwenbiamying/elements/F01c-v2.png"
        dx={HORSE.dx}
        dy={HORSE.dy}
        scale={HORSE.scale}
        flatten={0.2}
        skew={-50}
        shiftX={250}
        shiftY={-34}
        blur={9}
        opacity={0.16}
      />
      {/* 1b) 蹄下接触影：最实的一小块，把蹄“钉”在地上 */}
      <div
        style={{
          position: 'absolute',
          left: 1000,
          top: 850,
          width: 480,
          height: 56,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}3a 0%, ${C.ink}00 70%)`,
          filter: 'blur(10px)',
          mixBlendMode: 'multiply',
          opacity: 0.85,
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* 2) 地面影：鞭在画外左上方（光在左上），影投在地上 = 一截握柄影 + 一条 S 弯曲的梢影 */}
      {/* 2a 握柄影：只在左缘露出短短一截，最厚最实——它说明“东西在画外”，不是凭空一道线 */}
      <ShadowWhip from={[-160, 906]} to={[214, 894]} bow={0} thickness={74} opacity={shadowOp * 1.15} blur={9} progress={1} />
      {/* 2b 梢影：贴地 S 弯、根粗梢细；56–78f 空抽一记 → 拍地扬尘，鞭子始终在画外 */}
      <ShadowWhip
        from={[192, 896]}
        to={[tipX * tremble, tipY]}
        bow={0}
        sBend={0.05}
        thickness={48}
        opacity={shadowOp}
        blur={7}
        progress={1}
        wobble={1.2}
      />
      {/* 2c 影梢拍地的那一下：一星尘土从影梢起（不是从鞭子起） */}
      <div
        style={{
          position: 'absolute',
          left: tipX * tremble,
          top: tipY + 6,
          width: 260,
          height: 90,
          borderRadius: '50%',
          background: `radial-gradient(ellipse at 50% 50%, ${C.ink}30 0%, ${C.ink}00 70%)`,
          filter: 'blur(12px)',
          mixBlendMode: 'multiply',
          opacity: land * 0.9,
          transform: `translate(-30%, -50%) scale(${0.7 + 0.5 * land})`,
        }}
      />

      {/* 3) 马：它本来就在那儿；看见影之后才动 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${horseX}px, ${horseY}px) scale(${HORSE.scale}) rotate(${lean.toFixed(3)}deg)`, 
          transformOrigin: '50% 82%',
        }}
      >
        <Plate src="longwenbiamying/elements/F01c-v2.png" blend="multiply" opacity={0.97} style={{ transform: `scaleY(${breath})` }} />
      </div>

      {/* 4) 蹄尘：半步落下时一扬即收 */}
      <DustField seed="s09-dust" count={10} goldRatio={0.06} wind={0.35} blend="multiply" opacity={0.24 + 0.45 * dustKick} />

      <CaptionInk cue="s09" />
    </AbsoluteFill>
  );
};

export default S09;
