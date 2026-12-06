/* 镜 41 · 黑场留白收至全黑 · 局部帧 [0,195) · 195f（全片 F7005–7200）
 *
 * 分层：暖黑底（非 #000）+ G03 纸纹极淡（opacity .06 / multiply）+ 左上纸色余光（bloom 5%）+ 静态纸纹 3%。
 * 入场 dipD 12f / 出镜 fade 16f 由 ShotShell 负责，本文件不自叠转场遮罩；末段叠黑场到 0.98 收至近全黑。
 *
 * 关键帧：0–12 入镜（ShotShell）；0–80 留白常驻（BREATHE amp0.5，余光 5%→4.5%）；
 * 80–170 内容整体 opacity 1→0（EASE-SLOW）；130–190 叠 C.bg 黑场 0→0.98；
 * 170–195 近全黑（ShotShell 出镜 fade 16f 收尾）。
 * 无字、无字幕（storyboard s41「仅极淡纸纹与左上余光，无字」）——不渲染 CaptionInk。
 * seed：s41-glow-phase。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, EASE, FN } from '../motion-tokens';

const S41: FC = () => {
  const frame = useCurrentFrame();

  // 80–170 内容整体隐（EASE-SLOW）
  const fade = 1 - FN.p(frame, 80, 170, EASE.SLOW);
  // 130–190 叠黑场到 0.98（尾帧近全黑，但仍是 bg 而非 #000）
  const black = FN.p(frame, 130, 190, EASE.SLOW) * 0.98;
  // 余光：8.5% → 6%，极慢衰减；位置极慢下移 30px（留白不静止）
  const hold = FN.p(frame, 0, 190, EASE.SLOW);
  const bloom = 0.085 - 0.025 * hold;
  const bloomX = 330 + 40 * hold;
  const bloomY = 150 + 30 * hold;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: fade, ...FN.breathe(frame) }}>
        {/* 极淡纸纹：G03 走 multiply，只留纤维与帘纹（10% 才读得出「纸」） */}
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={0.1} blend="multiply" scale={1.02} />
        {/* 左上余光：纸色 bloom + 一点金，宽柔（暗场里唯一的亮） */}
        <LightWash mode="bloom" color="paper" from={[bloomX, bloomY]} width={900} opacity={bloom} blur={110} />
        <LightWash mode="bloom" color="gold" from={[bloomX - 60, bloomY - 30]} width={520} opacity={bloom * 0.3} blur={70} />
      </AbsoluteFill>

      {/* 静态纸纹：黑场 3% 竖纹（不改 bg、非 #000） */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />

      {/* 收黑：C.bg 覆到 0.98（尾帧近全黑） */}
      <AbsoluteFill style={{ backgroundColor: C.bg, opacity: black, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

export default S41;