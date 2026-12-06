import type { FC, ReactNode } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors } from '../../../brand/tokens';
import { EASE, GRAIN, TRANSITION_FRAMES, type Transition } from '../motion-tokens';

/**
 * 镜容器：负责镜首 / 镜尾转场遮罩（motion-spec §2.6 / §3.4）。
 *
 * 四种 kind（与 manifest 的 in/out 字段一一对应）：
 * - `cut`        无遮罩，切前 2f 静止由镜头内部实现；
 * - `fade`       内容淡入 / 淡出到 `colors.bg`（黑场），背景始终不动；
 * - `dipP`       纸色 `colors.paperDeep` 双端 dip（叠化的本片实现）；
 * - `dipD`       暖黑 `colors.bg` 双端 dip。
 *
 * dip 是**双端窗口**而不是 crossfade：逐镜渲染 + concat，无跨镜图层。
 * 边界帧两侧颜色相等（出镜末帧 = 入镜首帧 = 该 kind 的中介色），所以相邻镜拼接无缝、无白闪。
 */
type Props = {
  children: ReactNode;
  /** 进入本镜的转场（来自 manifest.in） */
  in?: Transition;
  /** 入镜遮罩单侧帧数（来自 manifest.inFrames；缺省取 kind 默认值） */
  inFrames?: number;
  /** 出本镜的转场（来自 manifest.out） */
  out?: Transition;
  /** 出镜遮罩单侧帧数（来自 manifest.outFrames） */
  outFrames?: number;
  /** 本镜时长；缺省用父级 Sequence 的 durationInFrames */
  duration?: number;
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const DIP_COLOR: Record<'dipP' | 'dipD', string> = { dipP: colors.paperDeep, dipD: colors.bg };

/** 基础纸纹：黑场不是 #000，统一叠 bgLift 4% overlay（§3.4 纪律 4） */
const Grain: FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: `linear-gradient(135deg, ${colors.bgLift} 0%, ${colors.bg} 100%)`,
      opacity: GRAIN.opacity,
      mixBlendMode: GRAIN.blend,
    }}
  />
);

export const ShotShell: FC<Props> = ({ children, in: inKind = 'cut', inFrames, out: outKind = 'cut', outFrames, duration }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const total = duration ?? durationInFrames;
  const inSide = Math.max(0, Math.min(total - 1, inFrames ?? TRANSITION_FRAMES[inKind]));
  const outSide = Math.max(0, Math.min(total - 1, outFrames ?? TRANSITION_FRAMES[outKind]));
  // 末帧下标：所有窗口都 ends-at-last-frame，才能保证边界帧满色
  const last = Math.max(1, total - 1);

  // fade：内容透明度（入 EASE-INKOUT / 出 EASE-IN）
  const fadeIn = inKind === 'fade' && inSide > 0 ? interpolate(frame, [0, inSide], [0, 1], { ...CLAMP, easing: EASE.INKOUT }) : 1;
  const fadeOut = outKind === 'fade' && outSide > 0 ? interpolate(frame, [last - outSide, last], [1, 0], { ...CLAMP, easing: EASE.IN }) : 1;
  const contentOpacity = Math.min(fadeIn, fadeOut);

  // dip：整幅遮罩覆盖率（入 1→0 / 出 0→1，边界帧满色）
  const isDipIn = inKind === 'dipP' || inKind === 'dipD';
  const isDipOut = outKind === 'dipP' || outKind === 'dipD';
  const dipIn = isDipIn ? 1 - interpolate(frame, [0, Math.max(1, inSide)], [0, 1], { ...CLAMP, easing: EASE.INKOUT }) : 0;
  const dipOut = isDipOut ? interpolate(frame, [Math.max(0, last - outSide), last], [0, 1], { ...CLAMP, easing: EASE.IN }) : 0;
  const dipCoverage = Math.max(dipIn, dipOut);
  const dipColor = dipOut > 0 ? DIP_COLOR[outKind as 'dipP' | 'dipD'] : DIP_COLOR[inKind as 'dipP' | 'dipD'];

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: contentOpacity }}>{children}</AbsoluteFill>
      <Grain />
      {dipCoverage > 0.001 ? <AbsoluteFill style={{ backgroundColor: dipColor, opacity: dipCoverage, pointerEvents: 'none' }} /> : null}
    </AbsoluteFill>
  );
};
