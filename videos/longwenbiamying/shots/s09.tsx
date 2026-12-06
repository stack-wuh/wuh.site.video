/* 镜 09 · “龙文”，是好马 · 局部帧 [0,180) · 180f（v2 4 分钟版）
 *
 * 分层：G03 纸底（满幅）+ F01c 水墨马（1920×1080 元素，multiply）+ X04 鞭影（全代码，WhipPath）。
 * 0f 硬切（与 s04 黑场形成 17:1 断崖，交接由 ShotShell 的 cut 负责）；出镜 dipP 12f 由 ShotShell 负责。
 * 本镜无字幕区遮挡（§5 s05）：马底抬到 y≈867，字幕区（bottom 120）保持干净。
 *
 * 关键帧：6 鞭哨一颤（±0.8°，周期 14f，3 层拖尾 op .25/.12）；36 张力峰值（锚点 396）；
 * 马鬃 2 层错位 ±2px（周期 36f）、身呼吸 scaleY 1.004（48f）、头 1px；60–72 dipP。
 * seed：s05-whip-phase / s05-mane-*（§6.2）。
 *
 * 鞭影几何（v2 导演 P0′）：不再镜像——显式给 WhipPath from(1810,30)→to(1280,300)，弧向上鼓；
 * tip 落在马吻前上方（马朝右，鼻端≈1186,300），切过马头视线，不悬在画面高处空抽。
 * 绕 handle(1810,30) 旋转 ±0.8° 颤。
 * 底子仍是墨（非金），三股锥度 + 飞白由组件负责。
 */
import type { FC } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { WhipPath } from '../components/WhipPath';
import { C, COMP, EASE, FN } from '../motion-tokens';

/** 马：F01c 侧身、前蹄将抬未抬（P0′ 重出，实心墨蹄）；0.66 缩放 + 右移 90，马跨度≈484–1278、蹄底≈857 */
const HORSE = { dx: 90, dy: -20, scale: 0.66 } as const;

/** 鬃毛 2 层 ghost：只取颈部上方区域（F01c 实测 x950–1320 / y90–400 → 46–65% / 8–35%） */
const MANE_CLIP = 'polygon(46% 8%, 65% 8%, 65% 35%, 46% 35%)';

/** 鞭影 wrapper：绕 handle(1810,30) 做 ±0.8° 颤；tip 指向马吻前上方 */
const Whip: FC<{ angle: number; opacity: number; width?: number }> = ({ angle, opacity, width = 1.15 }) => (
  <div style={{ position: 'absolute', inset: 0, transformOrigin: '1830px 90px', transform: `rotate(${angle}deg)` }}>
    <WhipPath seed="s05-whip-phase" progress={1} width={width} opacity={opacity} from={[1830, 90]} to={[1250, 330]} bow={0.42} dry={0.5} ghost={false} />
  </div>
);

const S05: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(71, Math.max(0, ((rawFrame - 20) * 71) / 144));
  const mainAngle = COMP.whipTremble(frame) * FN.p(frame, 6, 10, EASE.INKOUT);
  const trail2 = COMP.whipTremble(frame - 2) * FN.p(frame - 2, 6, 10, EASE.INKOUT);
  const trail4 = COMP.whipTremble(frame - 4) * FN.p(frame - 4, 6, 10, EASE.INKOUT);
  const breath = 1 + 0.004 * Math.sin((frame / 48) * Math.PI * 2);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, ...FN.breathe(frame) }}>
        <Plate src="longwenbiamying/frames/G03-v1.jpg" />

        {/* 马：F01c 全幅元素 + 呼吸；鬃毛 2 层 ±2px 错位（乘纸底） */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate(${HORSE.dx}px, ${HORSE.dy}px) scale(${HORSE.scale}) scaleY(${breath})`,
          }}
        >
          {[0, 1].map((layer) => (
            <Img
              key={`mane-${layer}`}
              src={staticFile('longwenbiamying/elements/F01c-v2.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                mixBlendMode: 'multiply',
                clipPath: MANE_CLIP,
                transform: `translateX(${COMP.maneDrift(frame, layer)}px)`,
                opacity: 0.32,
              }}
            />
          ))}
          <Img
            src={staticFile('longwenbiamying/elements/F01c-v2.png')}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'multiply' }}
          />
        </div>

        {/* 鞭影：拖尾 2 层 + 主层（全代码 SVG 锥形，绕 handle 颤） */}
        <Whip angle={trail4} opacity={0.12} width={0.72} />
        <Whip angle={trail2} opacity={0.24} width={1.05} />
        <Whip angle={mainAngle} opacity={0.85} width={1.5} />
      </div>

      {/* DUST-2：12 颗，纸面 multiply */}
      <DustField seed="s05-dust" count={12} goldRatio={0.15} wind={0.9} blend="multiply" opacity={0.6} />

      <CaptionInk cue="s09" />
    </AbsoluteFill>
  );
};

export default S05;
