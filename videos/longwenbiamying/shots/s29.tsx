/* 镜 29 · 这本书还在，不厚 · 局部帧 [0,90) · 90f（全片 F1440–1530）
 *
 * 分层（§6.1 映射 27 镜的 23 镜口径）：
 *   G03 宣纸底（桌面/纸面）+ G12 封面合拢 multiply（新版书平放，柔边 mask 只留书与影）
 *   X 代码摆件：纸色茶杯 + 3 条热气 STEAM + 14 颗金尘 + accent 4% 暖光
 *
 * 入场 fade 14f / 出镜 dipP 12f 由 ShotShell 负责（§3.2 B20-B21），本文件不自叠转场遮罩。
 *
 * 资产替代登记（Lead 2026-11-29 批准）：
 * - storyboard s20 要求「木桌 / 新版书 / 茶」，三者均无登记 G/F 资产（art-direction §7 资产缺口）。
 *   替代：G03 宣纸底打底（不做木纹，避免同色相渐变违规）+ G12「封面合拢」以 multiply 合成作
 *   「新版书平放」（书 4 与 s19 的「较新」封面同一读本语汇）+ 代码纸色茶杯/热气。
 *   资产到位后只换 staticFile（G03→木桌、G12→新版书），动效参数不动（motion-spec §7.3-2）。
 * - accent 暖光：全幅 uniform multiply、强度 4%（≤6% 上限，按强度口径；不做木纹/不铺渐变），
 *   纸面 ΔE00 控制在 ≤2.5（brand 纸色不偏移）。
 * - 坐标（1920 坐标）：G12 书本体实测 x660..1252 / y97..984，缩放 0.72 后书 x673..1169 / y221..860，
 *   再左移 70 → 书落在左半，右半留白；茶杯中心 (1436,660)。
 *
 * 关键帧：10–80 微推 scale 1.000→1.028（EASE-SLOW，§5；落定 f80 = F1520 锚）；
 * 0–90 热气 3 条细带（上升 58px / 90f 循环、sway 6px、opacity 0.10–0.14、blur 2px）；
 * 10–90 金尘 DUST-4 14 颗（gold 0.45）；BREATHE amp0.5 常驻；78–90 dipP（ShotShell）。
 * seed：s20-dust / s20-steam-0..2（§6.2）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, EL, FN } from '../motion-tokens';

/** 茶杯（1920 坐标） */
const CUP = { cx: 1520, cy: 660, saucer: 168, body: 112, tea: 90 } as const;

const S20: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 84f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(83, Math.max(0, ((rawFrame - 20) * 83) / 142));

  // 10–80 微推 1.000→1.028（§5；f80 落定 = F1520）
  const push = FN.p(frame, 10, 80, EASE.SLOW);
  const cam = { scale: 1 + 0.028 * push, x: 0, y: 0, rot: 0 };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        {/* BREATHE amp0.5 常驻（慢镜不静止） */}
        <AbsoluteFill style={FN.breathe(frame)}>
          <Plate src="longwenbiamying/frames/G03-v1.jpg" />

          {/* 书下接触阴影（先落影，再落书） */}
          <div
            style={{
              position: 'absolute',
              left: 890,
              top: 688,
              width: 462,
              height: 56,
              borderRadius: '50%',
              backgroundColor: C.ink,
              opacity: 0.13,
              filter: 'blur(20px)',
            }}
          />
          {/* 新版书平放：G12 封面抠底 v2，转 90° 平放在纸面（书脊/四眼线装朝上） */}
          <Plate src="longwenbiamying/frames/G12-cutout-v2.png" scale={0.505} rotate={-92.5} x={160} y={-10} />
          {/* 页口：书底沿 3 层纸页边（“不厚”要读得出） */}
          {[0, 1, 2].map((i) => (
            <div
              key={`edge-${i}`}
              style={{
                position: 'absolute',
                left: 898 + i * 2,
                top: 678 + i * 5,
                width: 444 - i * 4,
                height: 2,
                backgroundColor: i === 0 ? C.paperMuted : C.paperDeep,
                opacity: 0.9 - i * 0.2,
              }}
            />
          ))}

          {/* accent 暖光：uniform multiply 4%（≤6%，不做木纹/渐变） */}
          <AbsoluteFill style={{ backgroundColor: C.accent, opacity: 0.04, mixBlendMode: 'multiply' }} />

          {/* 茶杯（纸色摆件；书与茶不动）。阴影 → 碟 → 杯柄 → 杯身 → 茶面 → 高光 */}
          <div
            style={{
              position: 'absolute',
              left: CUP.cx - 112,
              top: CUP.cy + 38,
              width: 224,
              height: 74,
              borderRadius: '50%',
              backgroundColor: C.ink,
              opacity: 0.1,
              filter: 'blur(12px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: CUP.cx - CUP.saucer / 2,
              top: CUP.cy - CUP.saucer / 2,
              width: CUP.saucer,
              height: CUP.saucer,
              borderRadius: CUP.saucer,
              backgroundColor: C.paperDeep,
              border: `1px solid ${alpha(C.ink, 0.1)}`,
              boxShadow: `0 8px 22px ${alpha(C.ink, 0.16)}`,
            }}
          />
          {/* 杯柄：右侧小耳（叠在杯身后面，仅露出外圈） */}
          <div
            style={{
              position: 'absolute',
              left: CUP.cx + CUP.body / 2 - 18,
              top: CUP.cy - 36,
              width: 62,
              height: 72,
              borderRadius: '50%',
              border: `11px solid ${C.paperMuted}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: CUP.cx - CUP.body / 2,
              top: CUP.cy - CUP.body / 2,
              width: CUP.body,
              height: CUP.body,
              borderRadius: CUP.body,
              backgroundColor: C.paper,
              border: `1.5px solid ${alpha(C.ink, 0.22)}`,
              boxShadow: `inset 0 2px 6px ${alpha(C.ink, 0.08)}, 0 2px 6px ${alpha(C.ink, 0.09)}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: CUP.cx - CUP.tea / 2,
              top: CUP.cy - CUP.tea / 2,
              width: CUP.tea,
              height: CUP.tea,
              borderRadius: CUP.tea,
              backgroundColor: C.accent,
              opacity: 0.55,
              boxShadow: `inset 0 0 12px ${alpha(C.ink, 0.22)}, inset 0 6px 8px ${alpha(C.paper, 0.5)}`,
            }}
          />
          {/* 茶面一道极淡高光 */}
          <div
            style={{
              position: 'absolute',
              left: CUP.cx - CUP.tea / 2 + 12,
              top: CUP.cy - CUP.tea / 2 + 10,
              width: 34,
              height: 12,
              borderRadius: 8,
              backgroundColor: C.paper,
              opacity: 0.5,
              transform: 'rotate(-18deg)',
              filter: 'blur(2px)',
            }}
          />

          {/* LW-STEAM：3 条细带（上升 58px、sway 6px、opacity 0.10–0.14、blur 2px） */}
          {[0, 1, 2].map((i) => (
            <div
              key={`s20-steam-${i}`}
              style={{
                position: 'absolute',
                left: CUP.cx - 52 + i * 40,
                top: CUP.cy - CUP.body / 2 - 86,
                width: 22,
                height: 86,
                borderRadius: 8,
                background: `linear-gradient(180deg, transparent 0%, ${alpha(C.ink, 0.34)} 60%, transparent 100%)`,
                mixBlendMode: 'multiply',
                ...EL.steam(frame, 0, i),
              }}
            />
          ))}
        </AbsoluteFill>
      </CameraRig>

      {/* DUST-4：14 颗，金 0.45（纸面用 screen 提亮，不引入朱/冷色） */}
      <DustField seed="s20-dust" count={14} goldRatio={0.45} wind={0.5} blend="screen" opacity={0.7} />

      <CaptionInk cue="s29" />
    </AbsoluteFill>
  );
};

export default S20;
