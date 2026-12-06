/* 镜 35 · 双手合上那本旧书，纸页合拢压出一线浮尘 · 局部帧 [0,150) · 150f（全片 F5955–6105）
 *
 * 分层：G03 宣纸桌面（满幅，暗角压边）+ 代码旧书（深墨封面 + 刻本页 + 纸页侧边）
 *   + F05a 白描手 ×2（右手顺时针 40°、左手镜像逆 40°，前臂出下画框；双手自下两侧收拢）
 *   + 合拢光缝（纸色高光）+ 14 颗确定性浮尘 + 尘场 + 左上纸光。
 * 入场 dipD 12f / 出镜 dipD 12f 由 ShotShell 负责，本文件不自叠转场遮罩。
 *
 * 书（storyboard s21f「近景·正俯，手从两侧收拢，书在画面中」）：
 * - 摊平开本 792×700（左右封面各 396×700、页 384×670），书脊铰链 x=960，书心 y=510。
 * - 右半是一张「翻页卡」：正面 = 右页（纸），背面 = 右封面（墨，空白题签 + 线装针脚 + 磨损），
 *   绕铰链 rotateY 0→−180°（70–100f）；另有一张错后 4f 的纸页薄片先合，读作「纸页合拢」。
 * - 合拢后书落在左半（封面 564–960，脊缝 = 合拢前的铰链线），**102–126f 整本右移 198px 回中**；
 *   书下投影同步从开本中心 960 收到合拢中心 762（宽度 840→470），书落定后投影正好在书下。
 * - 手：右手 40° 斜握，指尖在合拢时贴着封面自由边一起内摆（tipX = 950 + 386·cosθ，从 1336 收到 564，
 *   读作「推上封面」）；左手镜像稳住左封面，封面上盖前松开退出；双手 102–132f 淡出画外。
 * - 浮尘：100f 起从折缝一线压出（14 颗，seed 确定性），向上飘 42f 淡出；书缝高光 96–104 起亮，
 *   118–140 回落到 18% 常驻（读作折缝）。页口 3 道纸色线读「不厚」。
 *
 * 关键帧：0–12 入镜（ShotShell）；0–62 双手入画 → 62 落位；70–100 右半合拢（封面自由边带着右手内摆）；
 * 96–104 书缝高光起；100 合拢瞬间压出浮尘；102–126 书右移回中；102–132 手淡出；
 * 126–150 书落定（BREATHE amp0.5，尘在光里飘）。尾帧：书合拢居中、尘粒在光里。
 * seed：s35-dust-<i>-* / s35-wear-<i>-* / s35-dust（尘场）。
 */
import type { FC } from 'react';
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { fontFamilies } from '../../../brand/tokens';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

/** 书体几何（1920×1080）：摊平开本 792×700，书心 (960,510) */
const BOOK = {
  coverW: 396,
  coverH: 700,
  coverTop: 160,
  leftCoverX: 564,
  hingeX: 960,
  pageW: 384,
  pageH: 670,
  pageTop: 175,
  closeStart: 70,
  closeEnd: 100,
  shiftStart: 96,
  shiftEnd: 122,
  shiftX: 198,
} as const;

/** 手：F05a scale .62 / 右手顺时针 40°；指尖基准 = (824.6, 300.1)，dy 96.7 使指尖落在 y≈540 */
const HAND = { scale: 0.62, rot: 40, tipBaseX: 824.6, tipBaseY: 300.1, dy: 250, pressTipX: 1336, sweep: 386 } as const;
/** 右手入画起点（画面外，指尖 x≈1942） */
const HAND_OUT_DX = 1117.9;
/** 封面合拢前的自由边 x（合拢起点指尖） */
const HAND_PRESS_DX = HAND.pressTipX - HAND.tipBaseX;

/** 刻本页纹：44px 竖列 + 列内 20×15 字块（远看是竖排字，不是坐标纸） */
const PAGE_TEXTURE = [
  `repeating-linear-gradient(90deg, ${C.paper} 0 12px, transparent 12px 32px)`,
  `repeating-linear-gradient(180deg, ${alpha(C.ink, 0.05)} 0 15px, transparent 15px 31px)`,
  `linear-gradient(180deg, ${alpha(C.paper, 0.42)} 0%, ${alpha(C.paper, 0.42)} 100%)`,
].join(',');

/** 页内淡墨字列：远看是刻本四字句，不是坐标纸 */
const PageText: FC<{ opacity?: number }> = ({ opacity = 0.34 }) => (
  <div
    style={{
      position: 'absolute',
      inset: 30,
      display: 'flex',
      flexDirection: 'row-reverse',
      gap: 18,
      fontFamily: fontFamilies.serif,
      fontWeight: 400,
      fontSize: 20,
      lineHeight: 1.85,
      letterSpacing: 4,
      color: C.ink,
      opacity,
      writingMode: 'vertical-rl',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
    }}
  >
    {['粗成四字诲尔童蒙', '重华大孝武穆精忠', '天对地雨对风'].map((s) => (
      <div key={s}>{s}</div>
    ))}
  </div>
);

/** 封面布纹：两组斜向纤维 */
const COVER_TEXTURE = [
  `repeating-linear-gradient(104deg, ${alpha(C.paper, 0.035)} 0 1px, transparent 1px 9px)`,
  `repeating-linear-gradient(14deg, ${alpha(C.paper, 0.022)} 0 1px, transparent 1px 13px)`,
].join(',');

const S35: FC = () => {
  const frame = useCurrentFrame();

  // 0–150 微推 1.000→1.030（近景不静止；BREATHE 常驻）
  const camScale = 1 + 0.03 * FN.p(frame, 0, 150, EASE.SLOW);

  // 合拢：右半铰链 −180°（70–100），纸页薄片错后 4f 先合；102–126 整本右移回中
  const thetaP = FN.p(frame, BOOK.closeStart, BOOK.closeEnd, EASE.SLOW);
  const leafP = FN.p(frame, BOOK.closeStart - 4, BOOK.closeEnd - 4, EASE.SLOW);
  const thetaRad = (Math.PI * thetaP);
  const stageX = BOOK.shiftX * FN.p(frame, BOOK.shiftStart, BOOK.shiftEnd, EASE.SLOW);

  // 右手：0–62 入画 → 70–100 指尖贴着封面自由边内摆（tipX = 950 + 386·cosθ）→ 102–132 淡出画外
  const inP = FN.p(frame, 6, 62, EASE.SLOW);
  const relR = FN.p(frame, 102, 132, EASE.SLOW);
  const dxR =
    HAND_OUT_DX -
    (HAND_OUT_DX - HAND_PRESS_DX) * inP +
    Math.max(-646, HAND.sweep * (Math.cos(thetaRad) - 1)) +
    120 * relR;
  const dyR = HAND.dy + 46 * relR;
  const handR = 1 - FN.p(frame, 104, 128, EASE.INKOUT);

  // 左手：镜像稳住左封面，封面上盖前（88–114）松开退出
  const outL = FN.p(frame, 88, 114, EASE.SLOW);
  const dxL = -HAND_OUT_DX + (HAND_OUT_DX - HAND_PRESS_DX) * inP - 200 * outL;
  const dyL = HAND.dy + 40 * outL;
  const handL = 1 - FN.p(frame, 92, 118, EASE.INKOUT);

  // 书缝：96–104 起亮，118–140 回落到 18% 常驻；flash 只给合拢瞬间
  const seamIn = FN.p(frame, 96, 104, EASE.INKOUT);
  const seamSettle = 1 - 0.55 * FN.p(frame, 118, 140, EASE.SLOW);
  const seamOp = seamIn * seamSettle * 0.92;
  const flash = FN.p(frame, 96, 102, EASE.INKOUT) * (1 - FN.p(frame, 104, 122, EASE.INKOUT));
  // 页口纸页侧边（合拢后才看得见）
  const blockOp = FN.p(frame, 94, 112, EASE.INKOUT);
  // 铰链墨线：合拢过程中褪去
  const hingeCore = 1 - thetaP;
  // 书下投影：开本中心 960 → 合拢中心 762（宽度 840→470）
  const shadowCenter = 960 - 198 * thetaP;
  const shadowW = 840 - 370 * thetaP;

  // 浮尘：100f 起从折缝一线压出（14 颗，位置/速度/延迟全部走 seed）
  const dust = Array.from({ length: 14 }, (_, i) => {
    const seed = `s35-dust-${i}`;
    const x0 = 946 + random(`${seed}-x`) * 20;
    const y0 = 250 + random(`${seed}-y`) * 580;
    const vx = (random(`${seed}-vx`) - 0.5) * 46;
    const vy = -(14 + random(`${seed}-vy`) * 34);
    const size = 1.8 + random(`${seed}-size`) * 3;
    const delay = random(`${seed}-delay`) * 9;
    const gold = random(`${seed}-gold`) < 0.3;
    const t = frame - (BOOK.closeEnd + delay);
    const prog = Math.max(0, Math.min(1, t / 42));
    return {
      key: seed,
      x: x0 + vx * prog,
      y: y0 + vy * prog,
      size,
      gold,
      opacity: t < 0 ? 0 : 0.7 * Math.sin(Math.PI * prog),
    };
  });

  // 封面磨损：7 道极淡划痕（seed 确定性，读旧不读脏）
  const wear = Array.from({ length: 7 }, (_, i) => {
    const seed = `s35-wear-${i}`;
    return {
      key: seed,
      x: 34 + random(`${seed}-x`) * 320,
      y: 40 + random(`${seed}-y`) * 620,
      len: 18 + random(`${seed}-len`) * 46,
      rot: (random(`${seed}-rot`) - 0.5) * 40,
      opacity: 0.03 + random(`${seed}-a`) * 0.05,
    };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${camScale})`, ...FN.breathe(frame) }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" />
        {/* 桌面暖色：uniform multiply 3%（≤6%，不做木纹/渐变） */}
        <AbsoluteFill style={{ backgroundColor: C.accent, opacity: 0.03, mixBlendMode: 'multiply' }} />
        {/* 近景暗角：只压桌面四角，不提亮、不动（书留在亮处） */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `radial-gradient(ellipse 1150px 820px at 50% 48%, transparent 52%, ${alpha(C.ink, 0.08)} 100%)`,
          }}
        />

        {/* 书 + 手（合拢后整体右移回中） */}
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${stageX}px)` }}>
          {/* 书下接触投影：随合拢从开本中心收到合拢中心 */}
          <div
            style={{
              position: 'absolute',
              left: shadowCenter - shadowW / 2,
              top: 845,
              width: shadowW,
              height: 90,
              borderRadius: '50%',
              backgroundColor: C.ink,
              opacity: 0.16,
              filter: 'blur(34px)',
            }}
          />

          {/* 左封面（旧书深墨封面，书脊在右） */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.leftCoverX,
              top: BOOK.coverTop,
              width: BOOK.coverW,
              height: BOOK.coverH,
              backgroundColor: C.ink,
              backgroundImage: COVER_TEXTURE,
              borderRadius: 3,
              boxShadow: `inset 1px 0 0 ${alpha(C.paper, 0.16)}, inset 0 1px 0 ${alpha(C.paper, 0.1)}, 0 16px 36px ${alpha(C.ink, 0.2)}`,
            }}
          />
          {/* 左页（刻本页：纸面 + 版框 + 竖列字块） */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.leftCoverX + 12,
              top: BOOK.pageTop,
              width: BOOK.pageW,
              height: BOOK.pageH,
              backgroundColor: C.paper,
              boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.1)}, inset 0 0 26px ${alpha(C.ink, 0.05)}`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 26,
                backgroundImage: PAGE_TEXTURE,
                boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.09)}`,
              }}
            />
            <PageText opacity={0.34} />
            {/* 书脊侧的页沟影 */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                width: 36,
                height: '100%',
                background: `linear-gradient(270deg, ${alpha(C.ink, 0.26)} 0%, transparent 100%)`,
              }}
            />
          </div>

          {/* 纸页薄片：错后 4f 先合（纸页合拢，最后被封面压住） */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.hingeX,
              top: BOOK.pageTop,
              width: BOOK.pageW,
              height: BOOK.pageH,
              transformOrigin: '0% 50%',
              transformStyle: 'preserve-3d',
              transform: `perspective(1500px) rotateY(${-180 * leafP}deg)`,
              opacity: 0.94,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                backgroundColor: C.paper,
                boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.09)}`,
              }}
            >
              <div style={{ position: 'absolute', inset: 24, backgroundImage: PAGE_TEXTURE }} />
              <PageText opacity={0.3} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 36,
                  height: '100%',
                  background: `linear-gradient(90deg, ${alpha(C.ink, 0.24)} 0%, transparent 100%)`,
                }}
              />
            </div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                backgroundColor: C.paperDeep,
                boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.08)}`,
              }}
            >
              <div style={{ position: 'absolute', inset: 24, backgroundImage: PAGE_TEXTURE }} />
              <PageText opacity={0.3} />
            </div>
          </div>

          {/* 右半翻页卡：正面 = 右页（墨封边内嵌纸页），背面 = 右封面（合上后朝上） */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.hingeX,
              top: BOOK.coverTop,
              width: BOOK.coverW,
              height: BOOK.coverH,
              transformOrigin: '0% 50%',
              transformStyle: 'preserve-3d',
              transform: `perspective(1500px) translateZ(${2.5 * thetaP}px) rotateY(${-180 * thetaP}deg)`,
            }}
          >
            {/* 正面：右页（封面内侧 + 纸页，右/上/下留 12–15px 墨封边） */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                backgroundColor: C.ink,
                backgroundImage: COVER_TEXTURE,
                borderRadius: 3,
                boxShadow: `inset 0 1px 0 ${alpha(C.paper, 0.1)}, 0 16px 36px ${alpha(C.ink, 0.2)}`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 15,
                  width: BOOK.pageW,
                  height: BOOK.pageH,
                  backgroundColor: C.paper,
                  boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.1)}, inset 0 0 26px ${alpha(C.ink, 0.05)}`,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 26,
                    backgroundImage: PAGE_TEXTURE,
                    boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.09)}`,
                  }}
                />
                {/* 书脊侧的页沟影 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: 36,
                    height: '100%',
                    background: `linear-gradient(90deg, ${alpha(C.ink, 0.26)} 0%, transparent 100%)`,
                  }}
                />
              </div>
            </div>
            {/* 背面：右封面外侧（空白题签 + 线装针脚 + 磨损） */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                backgroundColor: C.ink,
                backgroundImage: COVER_TEXTURE,
                borderRadius: 3,
                boxShadow: `inset 1px 0 0 ${alpha(C.paper, 0.14)}, inset 0 1px 0 ${alpha(C.paper, 0.1)}`,
              }}
            >
              {/* 空白题签（旧纸色，无字；s17/s40 的「题签空白」母题） */}
              <div
                style={{
                  position: 'absolute',
                  left: 34,
                  top: 95,
                  width: 80,
                  height: 470,
                  backgroundColor: C.paperDeep,
                  boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.3)}, inset 0 0 14px ${alpha(C.ink, 0.12)}`,
                }}
              />
              {/* 线装针脚（书脊侧 4 道） */}
              {[120, 270, 420, 540].map((y) => (
                <div
                  key={`stitch-${y}`}
                  style={{
                    position: 'absolute',
                    left: 372,
                    top: y,
                    width: 20,
                    height: 2,
                    backgroundColor: alpha(C.paper, 0.34),
                  }}
                />
              ))}
              {/* 封面磨损划痕 */}
              {wear.map((w) => (
                <div
                  key={w.key}
                  style={{
                    position: 'absolute',
                    left: w.x,
                    top: w.y,
                    width: w.len,
                    height: 1,
                    backgroundColor: alpha(C.paper, w.opacity),
                    transform: `rotate(${w.rot}deg)`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* 铰链墨线：摊平时是书脊缝，合拢过程中褪去 */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.hingeX - 1,
              top: BOOK.pageTop,
              width: 2,
              height: BOOK.pageH,
              backgroundColor: alpha(C.ink, 0.3),
              opacity: hingeCore,
            }}
          />

          {/* 合拢书缝：纸色 3px 高光（96–104 起亮，118–140 回落） */}
          <div
            style={{
              position: 'absolute',
              left: BOOK.hingeX - 1.5,
              top: BOOK.coverTop,
              width: 3,
              height: BOOK.coverH,
              backgroundColor: alpha(C.paper, 0.9),
              opacity: seamOp,
              filter: 'blur(0.4px)',
            }}
          />
          {/* 页口纸页侧边：合拢后封面前缘 3 道纸色线（读「不厚」） */}
          {[0, 1, 2].map((i) => (
            <div
              key={`block-${i}`}
              style={{
                position: 'absolute',
                left: BOOK.leftCoverX + 3 + i * 2.5,
                top: BOOK.pageTop,
                width: 1.5,
                height: BOOK.pageH * (1 - i * 0.01),
                backgroundColor: alpha(i === 0 ? C.paper : C.paperDeep, 0.62 - i * 0.15),
                opacity: blockOp,
              }}
            />
          ))}
          {/* 合拢瞬间：折缝处纸色微光（只给 1 拍） */}
          <LightWash
            mode="bloom"
            color="paper"
            from={[BOOK.hingeX, 510]}
            width={260}
            opacity={0.16 * flash}
            blur={40}
          />

          {/* 双手：右手原图顺时针 40°、左手镜像逆 40°（前臂出下画框） */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: handR,
              transform: `translate(${dxR}px, ${dyR}px) rotate(${HAND.rot}deg) scale(${HAND.scale})`,
            }}
          >
            <Img
              src={staticFile('longwenbiamying/elements/F05a-v1.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                mixBlendMode: 'multiply',
                opacity: 0.92,
              }}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: handL,
              transform: `translate(${dxL}px, ${dyL}px) rotate(${-HAND.rot}deg) scale(${HAND.scale}) scaleX(-1)`,
            }}
          >
            <Img
              src={staticFile('longwenbiamying/elements/F05a-v1.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                mixBlendMode: 'multiply',
                opacity: 0.92,
              }}
            />
          </div>
        </div>

        {/* 左上纸光：书页上缘受光（静态 bloom + 极慢呼吸） */}
        <LightWash mode="bloom" color="paper" from={[380, 150]} width={640} opacity={0.1} blur={76} />
        <LightWash mode="bloom" color="gold" from={[300, 120]} width={420} opacity={0.04} blur={56} />
      </AbsoluteFill>

      {/* 浮尘：100f 起从书脊折缝压出一线（world 坐标，不随书右移） */}
      {dust.map((d) => (
        <div
          key={d.key}
          style={{
            position: 'absolute',
            left: d.x - d.size / 2,
            top: d.y - d.size / 2,
            width: d.size,
            height: d.size,
            borderRadius: d.size,
            backgroundColor: d.gold ? C.gold : C.paper,
            mixBlendMode: 'screen',
            opacity: d.opacity,
          }}
        />
      ))}

      {/* 尘场：12 颗环境浮尘（screen 提亮，少量金） */}
      <DustField seed="s35-dust" count={12} goldRatio={0.25} wind={0.5} blend="screen" opacity={0.5} />

      <CaptionInk cue="s35" />
    </AbsoluteFill>
  );
};

export default S35;