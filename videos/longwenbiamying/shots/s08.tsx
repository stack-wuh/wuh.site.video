/* 镜 08 · 一本没人翻的书 · 局部帧 [0,150) · 150f（全片 F1050–1200）
 *
 * 分层：暖黑 C.bg + 静态纸纹 3%（黑场不是纯黑）+ 竖排七字「一本没人翻的书」
 *      （Serif 700 / 144px / 单列 / C.paper）+ 左上极淡 paper bloom 光。
 * 入场 dipD 12f / 出镜 fade 14f 由 ShotShell 负责（manifest s08：dipD·12f → fade·14f），
 * 本文件不自叠转场遮罩；首 12f 是入镜窗口，不放大字信息。
 * 无字幕：大字即信息（storyboard-v2.import「文案」列为空），**不写 CaptionInk**。
 *
 * 关键帧：30+i*6（i=0..6）七字逐字亮起（每字 20f，EASE-INKOUT）；86 全亮；
 * 86–100 停一拍（14f ≈ 0.47s）；100–125 整组隐（EASE-IN）；
 * 125–150 纯黑呼吸 25f（150f 镜长下为 25f，规范写 30f 是 180f 口径）。
 * 光：左上 bloom paper 6%（60f 呼吸），不铺全屏、不闪。
 * seed：无随机（纯时序）；呼吸只读确定性 sin。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { LightWash } from '../components/LightWash';
import { C, EASE, FN } from '../motion-tokens';

/** 竖排七字：144px、字间 4px、单列居中（总高 7*144+6*4 = 1032，上下各留 24） */
const TITLE = '一本没人翻的书';
const CHARS = TITLE.split('');
const SIZE = 144;
const GAP = 4;
const BLOCK_H = SIZE * CHARS.length + GAP * (CHARS.length - 1);

const S08: FC = () => {
  const frame = useCurrentFrame();

  // 100–125 整组隐（后半段纯黑呼吸由时序自然留出）
  const out = 1 - FN.p(frame, 100, 125, EASE.IN);
  // 左上余光：6% 上下的慢呼吸（不闪烁）
  const glow = 0.8 + 0.2 * Math.sin((frame / 90) * Math.PI * 2);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* 左上极淡 paper 余光（局部 bloom，不铺满） */}
      <LightWash
        mode="bloom"
        color="paper"
        from={[180, 110]}
        width={520}
        opacity={0.06 * glow}
        blur={80}
      />

      {/* 竖排七字：逐字亮起（30+i*6 起，20f 一字），整组隐在 100–125 */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: (1080 - BLOCK_H) / 2,
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: GAP,
        }}
      >
        {CHARS.map((ch, i) => {
          const appear = FN.p(frame, 30 + i * 6, 30 + i * 6 + 20, EASE.INKOUT);
          return (
            <span
              key={`${ch}-${i}`}
              style={{
                width: SIZE,
                height: SIZE,
                fontFamily: fontFamilies.serif,
                fontWeight: 700,
                fontSize: SIZE,
                lineHeight: 1,
                letterSpacing: 0,
                textAlign: 'center',
                color: C.paper,
                opacity: appear * out,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>

      {/* 静态纸纹：黑场 2–4%（不改 bg 色、非 #000；ShotShell 的 Grain 之外再压一层细纹） */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.03,
          mixBlendMode: 'overlay',
          background: `repeating-linear-gradient(90deg, ${C.paper} 0 1px, transparent 1px 5px)`,
        }}
      />
    </AbsoluteFill>
  );
};

export default S08;
