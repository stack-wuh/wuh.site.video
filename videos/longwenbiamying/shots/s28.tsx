/* 镜 30 · 手指犹豫了一下，伸向书 · 局部帧 [0,210) · 210f（v2 4 分钟版）（全片 F1530–1620）
 *
 * 分层（§6.1 映射 30 镜 X28 的 23 镜口径）：
 *   G11 暗场手与手机（暖黑底、右手握深灰屏手机，满幅 cover）
 *   X 手机屏 UI（暖纸色典故提问，局部静态 radial 屏光）+ 右缘代码书页叠（书页边缘 68–78 上翘 2px）
 *
 * 入场 dipP 12f / 出镜 dipP 12f 由 ShotShell 负责（§3.2 B21-B22），本文件不自叠转场遮罩。
 *
 * 资产替代登记（Lead 2026-11-29 批准）：
 * - **真实手部图层缺 F 资产**（art-direction §1.2 无「伸向书的手」），故「手指犹豫」以镜位两段式
 *   漂移表现：26–38f x 0→−10px（12f）→ 38–50f 停住 ±0.5px 颤（8f 周期）→ 50–68f x −10→−34px
 *   （18f，EASE-INKOUT，落定 f68 = 锚 1598）；镜头向右侧的书靠近（负 x = 取景右移），不启用未登记的 F05a。
 * - 「手边的书」用右缘代码书页叠替代（书本以 s20 的旧暖纸读本语汇：深墨封面板 + 3 层纸页边），
 *   68–78f 顶页上翘 2px（COMP.pageLift）。不引入品牌之外的实物素材。
 * - iPhone 机身（墨壳 + 灵动岛 + 状态栏）用代码画，实拍机身整体压在同一墨壳之下：
 *   〝-30/+60〞外扩 30px 恰好盖住实拍机身的钛灰边与右缘高光，只露出手。
 * - 手机屏 UI 用代码画（§6.3 偏差登记 30：App 真界面→全代码 UI 暖纸色），屏光 4300K 暖白
 *   （paper + gold，不用蓝/冷白），无屏幕反光（§5 陷阱）。
 *
 * 关键帧：6–66 相机 PULL-BACK scale 1.26→1.04，origin 手机屏中心 (960,420)（§5 写 1.00，
 * 本镜收到 1.04：68f 后仍有 −34px 右移，1.00 时左缘会露 34px 黑边；1.04 余量 = 34px 平移覆盖，
 * 收尾取景差 4% 需风格门确认）；
 * 屏 UI 全程常显（避免实拍机身先露）；20 手入画（由拉镜自然揭示）；26–68 两段式犹豫（见上）；
 * 68–78 书页边缘上翘 2px + shadow；78–90 dipP（ShotShell）。
 * seed：s21-tremble-phase（§6.2，只用于相位偏移，不引入随机时间）。
 */
import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CameraRig } from '../../../brand/film-kit/CameraRig';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { alpha } from '../components/ink';
import { LightWash } from '../components/LightWash';
import { Plate } from '../components/Plate';
import { C, COMP, EASE, FN } from '../motion-tokens';

/** 手机屏实测（1920 坐标）：左上 (759,141)，357×778；屏中心 (937,430)；iPhone 圆角 44 */
const SCREEN = { x: 759, y: 141, w: 357, h: 778, cx: 937, cy: 430 } as const;

/** 右缘书页叠（1920 坐标）：露出画框右/下缘，微转 −2° */
const BOOK = { x: 1520, y: 800, w: 440, h: 360, rot: -6 } as const;

const S21: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 90f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const frame = Math.min(89, Math.max(0, ((rawFrame - 18) * 89) / 186));

  // 6–66 拉镜 1.26→1.04（收到 1.04 以承载 68f 后 34px 右移，见头注），origin 手机屏中心（§5）
  const pull = FN.p(frame, 6, 66, EASE.SLOW);
  const scale = 1.26 - 0.22 * pull;

  // 两段式犹豫：26–38 x 0→10（12f）；50–68 x 10→34（18f，EASE-INKOUT）
  const seg1 = FN.p(frame, 26, 38, EASE.INKOUT);
  const seg2 = FN.p(frame, 50, 68, EASE.INKOUT);
  // 38–50 停住：±0.5px 颤（8f 周期），两端 2f 包络避免切点跳变
  const holdEnv = FN.p(frame, 38, 40, EASE.INKOUT) * (1 - FN.p(frame, 48, 50, EASE.INKOUT));
  const wobble = Math.sin((frame / 8) * Math.PI * 2 + FN.seedPhase('s21-tremble-phase')) * 0.5 * holdEnv;
  const cam = { scale, x: -(10 * seg1 + 24 * seg2) + wobble, y: 0, rot: 0, origin: '50% 38.9%' };

  // 8–22 屏 UI 淡入
  const uiIn = 1; // 全帧常显：导演 2026-12-13「全部都用苹果手机」——实拍机身挖孔不得先露一帧
  // 68–78 书页边缘上翘 2px
  const lift = COMP.pageLift(frame, 68, 10);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <CameraRig cam={cam}>
        <Plate src="longwenbiamying/frames/G11-v1.jpg" />

        {/* 局部暖白屏光（GLOW amp0.4 / 60f；小面积静态 radial，不铺全屏） */}
        <LightWash mode="bloom" color="paper" from={[SCREEN.cx, SCREEN.cy]} width={240} opacity={0.16 * FN.glow(frame, 60).opacity} blur={34} />

        {/* 机身：深色边框环（衬出屏幕，读成设备而不是白卡） */}
        <div
          style={{
            position: 'absolute',
            left: SCREEN.x - 30,
            top: SCREEN.y - 30,
            width: SCREEN.w + 60,
            height: SCREEN.h + 60,
            borderRadius: 66,
            backgroundColor: C.ink,
            boxShadow: `0 26px 48px ${alpha(C.ink, 0.32)}, inset 0 0 0 1px ${alpha(C.paper, 0.06)}`,
            opacity: uiIn,
          }}
        />
        {/* X 手机屏 UI：典故提问（暖纸色，无蓝/无冷白/无反光） */}
        <div
          style={{
            position: 'absolute',
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            height: SCREEN.h,
            opacity: uiIn,
            borderRadius: 44,
            background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paper} 74%, ${C.paperDeep} 100%)`,
            boxShadow: `inset 0 0 0 1px ${alpha(C.ink, 0.08)}, inset 0 0 60px ${alpha(C.ink, 0.06)}`,
          }}
        />
        {/* iPhone 识别符号：灵动岛 + 状态栏（全代码，墨色；不引入冷白/蓝光） */}
        <div
          style={{
            position: 'absolute',
            left: SCREEN.cx - 53,
            top: SCREEN.y + 16,
            width: 106,
            height: 30,
            borderRadius: 16,
            backgroundColor: C.ink,
            opacity: uiIn,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: SCREEN.x + 30,
            top: SCREEN.y + 24,
            fontSize: 15,
            letterSpacing: '0.04em',
            fontFamily: fontFamilies.sans,
            fontWeight: 600,
            color: alpha(C.ink, 0.72),
            opacity: uiIn,
          }}
        >
          9:41
        </div>
        <div
          style={{
            position: 'absolute',
            left: SCREEN.x + SCREEN.w - 92,
            top: SCREEN.y + 26,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            opacity: uiIn,
          }}
        >
          {[6, 9, 12, 15].map((h, i) => (
            <div key={i} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: alpha(C.ink, 0.62) }} />
          ))}
          <div style={{ width: 22, height: 10, border: `1.5px solid ${alpha(C.ink, 0.62)}`, borderRadius: 2.5, marginLeft: 4 }} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: SCREEN.h,
            opacity: 0.85 * uiIn,
            fontFamily: fontFamilies.sans,
            fontWeight: 400,
            color: alpha(C.ink, 0.86),
            textAlign: 'center',
            lineHeight: 1.55,
          }}
        >
          <div style={{ fontSize: 22, letterSpacing: '0.02em' }}>这一句，出自哪本书？</div>
          <div style={{ height: 18 }} />
          <div style={{ fontSize: 18, opacity: 0.55 }}>《龙文鞭影》</div>
          <div style={{ height: 6 }} />
          <div style={{ fontSize: 18, opacity: 0.4 }}>《幼学琼林》</div>
        </div>

        {/* 手边的书：右下角平放的书（书页厚度 + 深墨封面 + 竖题签），只露一角，不做画框 */}
        <div style={{ position: 'absolute', left: BOOK.x, top: BOOK.y, transform: `rotate(${BOOK.rot}deg)` }}>
          {/* 纸页块：右/下各露 3 层纸边 */}
          {[0, 1, 2].map((i) => (
            <div
              key={`page-${i}`}
              style={{
                position: 'absolute',
                left: 6 + i * 3,
                top: 8 + i * 4,
                width: BOOK.w,
                height: BOOK.h,
                borderRadius: 3,
                backgroundColor: i === 2 ? C.paperDeep : C.paperMuted,
                ...(i === 0 ? { boxShadow: `0 22px 38px ${alpha(C.ink, 0.24)}` } : {}),
                ...lift,
              }}
            />
          ))}
          {/* 封面 */}
          <div style={{ position: 'absolute', left: 0, top: 0, width: BOOK.w, height: BOOK.h, borderRadius: 3, backgroundColor: C.ink, boxShadow: `0 14px 28px ${alpha(C.ink, 0.26)}` }} />
          {/* 题签：竖排、细边、纸上压一道浅影（与 s20 的读本同一语汇） */}
          <div
            style={{
              position: 'absolute',
              left: 40,
              top: 58,
              width: 52,
              height: 146,
              border: `1px solid ${alpha(C.paper, 0.3)}`,
              backgroundColor: C.paperDeep,
              opacity: 0.92,
            }}
          />
        </div>
      </CameraRig>

      <CaptionInk cue="s28" />
    </AbsoluteFill>
  );
};

export default S21;
