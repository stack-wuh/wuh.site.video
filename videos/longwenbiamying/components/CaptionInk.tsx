import type { CSSProperties, FC } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { colors, fontFamilies } from '../../../brand/tokens';
import { CAPTION_CUES, hanziCount } from '../shots/caption-cues';

/**
 * 本片专用字幕（替换品牌 Caption）：无黑底条、无描边、无半透明底板（art-direction §3.4）。
 *
 * - 亮底（纸面）用 `ink`；暗底（暖黑）用 `paper`；现代亮面用 `ink`；
 * - 6f 淡入 / 6f 淡出，y +6 → 0，不弹跳、不打字机；
 * - `Noto Sans SC 400`，字号按汉字数 40 / 36 / 32px，最多两行，行高 1.55；
 * - 安全窗由 `caption-cues.ts` 保证（入镜 +12f / 出镜 −12f），转场期自动缺席。
 *
 * 句读金点：art-direction 只允许「终场落版最后一句的句读用 gold 8px 圆点」，
 * 落在 s23 的落版文字（X30）里，不落在旁白字幕上；如需复用可传 `goldDot`（默认关）。
 */

type Props = {
  /** 镜号，与 caption-cues 的键一致（s01–s22；s23 无字幕） */
  cue: string;
  /** 终场落版句读金点（gold 8px 圆点，不是金色文字）；默认 false */
  goldDot?: boolean;
};

const FADE = 6;
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const CaptionInk: FC<Props> = ({ cue, goldDot = false }) => {
  const frame = useCurrentFrame();
  const list = CAPTION_CUES[cue];
  if (!list || list.length === 0) return null;
  // 同镜最多 2 条 cue：取当前帧命中的那一条（淡入/淡出各留 6f 余量，两条之间不叠字）
  const record = list.find((c) => frame >= c.start - 6 && frame <= c.end + 6);
  if (!record) return null;
  const { text, start, end, bottom, tone } = record;
  if (frame < start || frame > end) return null;

  const span = end - start + 1;
  const fade = Math.min(FADE, Math.max(2, Math.floor(span * 0.4)));
  const fadeIn = interpolate(frame, [start, Math.max(start + 1, start + fade)], [0, 1], { ...CLAMP, easing: undefined });
  const fadeOut = interpolate(frame, [Math.max(start, end - fade), end], [1, 0], { ...CLAMP, easing: undefined });
  const visible = Math.min(fadeIn, fadeOut);
  const n = hanziCount(text);
  const fontSize = n > 56 ? 32 : n > 32 ? 36 : 40;

  const textStyle: CSSProperties = {
    color: tone === 'paper' ? colors.paper : colors.ink,
    fontFamily: fontFamilies.sans,
    fontWeight: 400,
    fontSize,
    lineHeight: 1.55,
    letterSpacing: '0.01em',
    opacity: 0.92 * visible,
    transform: `translateY(${(1 - fadeIn) * 6}px)`,
    textShadow: tone === 'paper' ? `0 2px 18px ${colors.bg}` : `0 1px 0 ${colors.paper}8c`,
    textAlign: 'center',
    whiteSpace: 'normal',
    wordBreak: 'keep-all',
    overflowWrap: 'anywhere',
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom }}>
      <div style={{ maxWidth: 1560, padding: '0 60px', textAlign: 'center' }}>
        <span style={textStyle}>{text}</span>
        {goldDot ? (
          <span
            aria-hidden
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              marginLeft: 6,
              borderRadius: 4,
              backgroundColor: colors.gold,
              opacity: 0.92 * visible,
              verticalAlign: 'baseline',
            }}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
