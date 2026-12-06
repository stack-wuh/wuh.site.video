/* 镜 28 · 新版来了，旧版还在 · 局部帧 [0,84) · 84f（全片 F1356–1440）
 *
 * 分层（§6.1 映射 26 镜 X24 的 23 镜口径）：
 *   G08 版本封面叠层（四本线装书 25° 斜排：深墨褐 / 赭褐 / 旧黄残破 / 灰褐较新）
 *   新封面 = G08 的裁切副本（柔边 mask 圈住最右「较新」那本，独立 slide 40→0 入场）
 *   X = 金桥（旧书题签 → 新书题签）+ 8 颗 spark + 六字「传统文化读本」+ 光晕
 *
 * 入场 dipP 12f / 出镜 fade 12f 由 ShotShell 负责（§2.6 / §3.2 B19-B20），本文件不自叠转场遮罩。
 *
 * 偏差登记（Lead 2026-11-29 裁定）：
 * - 资产无「两本并排」的合成件，故用 G08 全幅 + 同图裁切副本表现「新版来了」；坐标按实测
 *   （1920 坐标）：旧书题签中心 (1045,398)、新书题签中心 (1533,398)、书 4 封面中心 (1560,560)。
 * - 六字位置按实测亮度选在书 4 上方亮区（中心 (1550,88)，实测 mean 200 / p10 199），
 *   墨字浮在光里而不贴封面（§5 陷阱）；Serif 400 / 48px / 字距 0.02em / 横排（Lead 裁定）。
 * - 光桥 16–40f 用自绘 SVG（6px 金线 + blur8 screen 0.3 辉光层），8 颗 spark 用 seed
 *   s19-spark-0..7 沿二次贝塞尔落点（§6.2），不用 LightWash.bridge 的等距版。
 *
 * 关键帧：0–12 dip 交由 ShotShell；12–60 相机 TRACK-LR x 0→−70（EASE-SLOW，scale 1.09 见下）；
 * 20–44 新封面 translateX 40→0 + opacity 0→1（EASE-SLOW）；16–40 光桥 draw；18–32 八颗 spark；
 * 40–64 六字逐字写入（4f/字、错峰 3f、ink 0.9）；72–84 fade（ShotShell）。
 * 覆盖余量说明：x 0→−70 在 scale 1.04 下会让右缘露出约 34px 黑边（G 层实测），故本镜固定
 * scale 1.09 = 平移覆盖系数（仅此一镜；G 推拉上限 1.06 约束的是推拉，本镜无推拉），
 * 等效素材上采样 2.2%（2048→2093，模组合成 1920 画幅），远低于 s04 的起拉 1.30。若审核要求严格 1.06，可把
 * 横移降到 −55px（1.06 下可覆盖）——动效参数一处改动即可。
 *
 * seed：s19-spark-0..7（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

/** 新封面裁切副本：柔边 mask 圈住书 4（中心 81.2% / 51.8%），只盖封面区，不做全屏 blur */
const NEW_COVER_MASK = `radial-gradient(ellipse 400px 520px at 81.2% 51.8%, ${C.ink} 55%, transparent 88%)`;

/** 光桥：旧书题签 → 新书题签，向上拱 92px（二次贝塞尔） */
const BRIDGE_FROM: [number, number] = [1045, 398];
const BRIDGE_TO: [number, number] = [1533, 398];
const BRIDGE_CTRL: [number, number] = [1290, 306];
const BRIDGE_D = `M ${BRIDGE_FROM[0]} ${BRIDGE_FROM[1]} Q ${BRIDGE_CTRL[0]} ${BRIDGE_CTRL[1]} ${BRIDGE_TO[0]} ${BRIDGE_TO[1]}`;
/** 路径长度（二次贝塞尔近似：|P0C|+|CP1| 的中点修正），仅用于 dash 生长 */
const BRIDGE_LEN = 560;

/** 六字：Serif 400 / 48px / 字距 0.02em / 横排，中心 (1550,88) */
const TEXT = '传统文化读本';
const TEXT_SIZE = 48;
const TEXT_CENTER: [number, number] = [1550, 88];

const bezierAt = (t: number): [number, number] => {
  const u = 1 - t;
  return [
    u * u * BRIDGE_FROM[0] + 2 * u * t * BRIDGE_CTRL[0] + t * t * BRIDGE_TO[0],
    u * u * BRIDGE_FROM[1] + 2 * u * t * BRIDGE_CTRL[1] + t * t * BRIDGE_TO[1],
  ];
};

const S19: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(71, Math.max(0, ((rawFrame - 18) * 71) / 204));

  // 12–60 横移 −70px（EASE-SLOW，§5）；scale 1.09 为 −70px 平移覆盖余量（见头注）
  const track = FN.p(frame, 12, 60, EASE.SLOW);
  const cam = { scale: 1.09, x: -70 * track, y: 0, rot: 0 };

  // 20–44 新封面入场（LW-COVER-SLIDE）
  const coverQ = FN.p(frame, 20, 44, EASE.SLOW);

  // 16–40 光桥 draw（24f，EASE-INKOUT）
  const bridgeQ = FN.p(frame, 16, 40, EASE.INKOUT);

  // 40–64 六字逐字写入（4f/字、错峰 3f，ink 0.9）
  const charStyle = (i: number) => {
    const q = FN.charOpacity(frame, 40, i, 3, 4);
    return { opacity: 0.9 * q, transform: `translateY(${(1 - q) * 3}px)` };
  };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        <Plate src="longwenbiamying/frames/G08-v1.jpg" />

        {/* 新版封面：G08 裁切副本，只盖书 4（20–44f 落位） */}
        <Plate
          src="longwenbiamying/frames/G08-v1.jpg"
          opacity={coverQ}
          style={{
            transform: `translateX(${(1 - coverQ) * 40}px)`,
            maskImage: NEW_COVER_MASK,
            WebkitMaskImage: NEW_COVER_MASK,
          }}
        />

        {/* X 光桥：6px 金线 + blur8 screen 0.3 辉光层（§5，金不是白） */}
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
            <path
              d={BRIDGE_D}
              fill="none"
              stroke={C.gold}
              strokeWidth={18}
              strokeLinecap="round"
              opacity={0.3 * bridgeQ}
              filter="blur(8px)"
              style={{ mixBlendMode: 'screen' }}
            />
            <path
              d={BRIDGE_D}
              fill="none"
              stroke={C.gold}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={BRIDGE_LEN}
              strokeDashoffset={BRIDGE_LEN * (1 - bridgeQ)}
              opacity={0.9}
            />
          </svg>

          {/* 8 颗 spark：seed 落点（18–32f，沿桥面亮起后轻微上浮） */}
          {Array.from({ length: 8 }).map((_, i) => {
            const t = 0.06 + random(`s19-spark-${i}`) * 0.88;
            const [x, y] = bezierAt(t);
            const start = 18 + i * 2;
            const q = FN.p(frame, start, start + 14, EASE.INKOUT);
            const size = 3 + random(`s19-spark-${i}-size`) * 2.5;
            return (
              <div
                key={`s19-spark-${i}`}
                style={{
                  position: 'absolute',
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: C.gold,
                  opacity: 0.65 * Math.sin(Math.PI * q),
                  transform: `translateY(${-8 * q}px)`,
                  mixBlendMode: 'screen',
                }}
              />
            );
          })}
        </AbsoluteFill>
      </CameraRig>

      {/* 六字背后的光（局部静态 radial，GLOW；20–44f 起） */}
      <LightWash mode="bloom" color="gold" from={TEXT_CENTER} width={240} opacity={0.14 * coverQ} blur={30} />

      {/* X 六字「传统文化读本」：浮在光里，不贴封面 */}
      <div
        style={{
          position: 'absolute',
          left: TEXT_CENTER[0],
          top: TEXT_CENTER[1],
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          transform: 'translate(-50%, -50%)',
          fontFamily: fontFamilies.serif,
          fontWeight: 400,
          fontSize: TEXT_SIZE,
          lineHeight: 1,
          letterSpacing: '0.02em',
          color: C.ink,
          whiteSpace: 'pre',
        }}
      >
        {TEXT.split('').map((ch, i) => (
          <span key={`${ch}-${i}`} style={{ display: 'inline-block', ...charStyle(i) }}>
            {ch}
          </span>
        ))}
      </div>

      <CaptionInk cue="s28" />
    </AbsoluteFill>
  );
};

export default S19;
