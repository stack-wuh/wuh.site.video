/* 镜 05 · 一本没人翻的书，凭什么值得讲 · 局部帧 [0,150) · 150f（全片 F600–750）
 *
 * 分层：G08 一排旧书（Plate 1.064 = 2048/1920 原生满幅，不额外上采样）
 *      → 暖黑压角（顶/底/右缘渐隐 + 22% 暖黑 multiply，把旧书收成暗书架里的一排）
 *      → 左上 paper bloom 光（打亮书脊顶部与手背）+ 一道斜向薄光带
 *      → 无手（导演 2026-12-13 指示删白描手）：书脊、左上光、浮尘、缓推，把人声留给字幕
 *      → 指尖微光（gold 只当光，按下时 7%）+ DUST-2。
 * 入场 cut / 出镜 cut（manifest s05），本文件不自叠转场。
 *
 * 关键帧：0–10 手淡入（此时指尖还在画外右下）；6–42 指尖入画到 (704,524)（EASE-INKOUT）；
 * 42–90 指尖沿书脊上沿缓滑 −36px（EASE-SLOW，悬停掠过）；92–100 下压 2.2px + 手 scale 1→0.994；
 * 100–112 收回；112–150 指尖停在书脊上沿（缓落定 −3px）。
 * 镜头：x +20→−40（EASE-SLOW，跟手横移 0.4% 画面），G 层 1.064 原生，无推拉。
 * seed：s05-dust（浮尘）；手/光纯时序。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, FN } from '../motion-tokens';

const S05: FC = () => {
  const frame = useCurrentFrame();



  // 镜头轻微跟手横移：x +20 → −40
  const panQ = FN.p(frame, 0, 150, EASE.SLOW);
  const cam = { scale: 1, x: 20 - 60 * panQ, y: 0, rot: 0 };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        {/* 一排旧书：G08 原生尺度满幅 */}
        <Plate src="longwenbiamying/frames/G08-v1.jpg" scale={1.064} />

        {/* 暖黑压角：把明亮的书排收进暗书架（顶 / 底 / 右缘渐隐 + 整体 22% multiply） */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `linear-gradient(180deg, ${alpha(C.bg, 0.97)} 0%, ${alpha(C.bg, 0.78)} 9%, ${alpha(C.bg, 0.34)} 20%, transparent 36%)`,
          }}
        />
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `linear-gradient(0deg, ${alpha(C.bg, 0.96)} 0%, ${alpha(C.bg, 0.62)} 9%, ${alpha(C.bg, 0.12)} 23%, transparent 36%)`,
          }}
        />
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `linear-gradient(270deg, ${alpha(C.bg, 0.55)} 0%, ${alpha(C.bg, 0.12)} 10%, transparent 18%)`,
          }}
        />
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `linear-gradient(90deg, ${alpha(C.bg, 0.55)} 0%, ${alpha(C.bg, 0.1)} 9%, transparent 16%)`,
          }}
        />
        <AbsoluteFill
          style={{ pointerEvents: 'none', backgroundColor: alpha(C.bg, 0.22), mixBlendMode: 'multiply' }}
        />

              </CameraRig>

      {/* 左上光：打亮书脊顶部与手背（screen，局部 bloom + 一道斜向薄光带） */}
      <LightWash mode="bloom" color="paper" from={[330, 180]} width={720} opacity={0.1} blur={92} />
      <LightWash mode="bloom" color="gold" from={[460, 260]} width={430} opacity={0.05} blur={62} />
      <LightWash
        mode="sweep"
        color="paper"
        from={[60, 40]}
        to={[1240, 430]}
        width={230}
        opacity={0.07}
        blur={58}
      />

      {/* DUST-2：14 颗少量浮尘，暗底 screen */}
      <DustField seed="s05-dust" count={14} goldRatio={0.2} wind={0.6} blend="screen" opacity={0.5} />

      <CaptionInk cue="s05" />
    </AbsoluteFill>
  );
};

export default S05;