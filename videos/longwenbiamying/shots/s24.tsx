import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, COMP, EASE, EL, FN } from '../motion-tokens';

/**
 * s24 · 72f · 1284–1356「我用手机搜『重华大孝』——搜索引擎答的和古书一模一样」
 *
 * 机身：墨壳（与 s28 同款 iPhone 语言：长圆角 44、纸面内屏、灵动岛、9:41、信号、电池）
 * 分层：G04a 古书页（4–28 LW-PAGE-DISSOLVE 溶解）→ 手机搜索界面 12–32 升起（COMP.uiRise）
 *       → 搜索框逐字写入「重华大孝」36–48（4f/字，COMP.textWrite）→ 结果卡 52 弹出（cardPop）
 *       → 卡片内容 56 起淡入；古页 12f 起 30% multiply 常驻，做「古今融合」底。
 * 资产：G04a-v1.jpg；手机 UI 纯代码（storyboard 未给 G/F 图，登记为代码替代）。
 * 转场：入 dipP 12 / 出 cut，归 ShotShell。
 * 纪律：搜索框 4 字逐字写入、不整句滑入；结果卡只弹一次；古页只留 30% 不叠满。
 */
const SEARCH = ['重', '华', '大', '孝'];

const S17: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 72f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(71, Math.max(0, ((rawFrame - 18) * 71) / 216));
  const shown = COMP.textWrite(f, 36, 4);
  const caret = COMP.caretBlink(f, 16);
  const card = COMP.cardPop(f, 52);
  const body = FN.p(f, 44, 56, EASE.SLOW);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      {/* 古书页：溶解 + 残留幽灵 */}
      <div style={{ position: 'absolute', inset: 0, ...EL.pageDissolve(f, 4, 22) }}>
        <Plate src="longwenbiamying/frames/G04a-v1.jpg" opacity={1} />
      </div>
      <Plate src="longwenbiamying/frames/G04a-v1.jpg" opacity={0.18 * FN.p(f, 12, 24)} blend="multiply" />

      {/* 手机搜索界面 */}
      <div style={{ position: 'absolute', left: 540, top: 92, width: 840, height: 752, ...COMP.uiRise(f, 12, 20) }}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            background: C.ink,
            borderRadius: 44,
            boxShadow: `0 30px 60px ${alpha(C.ink, 0.24)}, inset 0 0 0 1px ${alpha(C.paper, 0.08)}`,
            overflow: 'hidden',
          }}
        >
          {/* 机身内屏：纸面（墨壳 10px 边 + 内圆角 34，与 s28 同款 iPhone 机身） */}
          <div
            style={{
              position: 'absolute',
              inset: 10,
              borderRadius: 34,
              background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paper} 76%, ${C.paperDeep} 100%)`,
              boxShadow: `inset 0 0 40px ${alpha(C.ink, 0.05)}`,
            }}
          />
          {/* 灵动岛（iPhone 识别符号；全代码、墨色） */}
          <div
            style={{
              position: 'absolute',
              left: 420 - 53,
              top: 14,
              width: 106,
              height: 30,
              borderRadius: 16,
              backgroundColor: C.ink,
            }}
          />
          {/* 状态栏 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '18px 34px 6px',
              fontFamily: fontFamilies.sans,
              fontSize: 18,
              color: C.muted,
            }}
          >
            <span>9:41</span>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ width: 18, height: 10, border: `1px solid ${alpha(C.ink, 0.35)}`, borderRadius: 2 }} />
              <span style={{ width: 22, height: 12, border: `1px solid ${alpha(C.ink, 0.35)}`, borderRadius: 2 }} />
            </span>
          </div>

          {/* 搜索框 */}
          <div
            style={{
              margin: '18px 30px 0',
              height: 76,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '0 22px',
              background: C.paperDeep,
              borderRadius: 20,
              border: `1px solid ${alpha(C.ink, 0.1)}`,
            }}
          >
            {/* 放大镜 */}
            <svg width="26" height="26" viewBox="0 0 26 26" style={{ flexShrink: 0 }}>
              <circle cx="11" cy="11" r="7.5" fill="none" stroke={alpha(C.ink, 0.5)} strokeWidth="2" />
              <line x1="16.5" y1="16.5" x2="23" y2="23" stroke={alpha(C.ink, 0.5)} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div style={{ display: 'flex', alignItems: 'center', fontFamily: fontFamilies.sans, fontSize: 38, color: C.ink }}>
              {SEARCH.map((ch, i) => (
                <span key={ch} style={{ opacity: shown > i ? 1 : 0 }}>
                  {ch}
                </span>
              ))}
              <span
                style={{
                  display: 'inline-block',
                  width: 3,
                  height: 40,
                  marginLeft: 2,
                  background: C.ink,
                  opacity: 0.75 * caret,
                }}
              />
            </div>
          </div>

          {/* 分类行 */}
          <div
            style={{
              display: 'flex',
              gap: 30,
              padding: '16px 34px 0',
              fontFamily: fontFamilies.sans,
              fontSize: 20,
              letterSpacing: 1,
            }}
          >
            <span style={{ color: C.ink, borderBottom: `2px solid ${C.ink}`, paddingBottom: 6 }}>全部</span>
            <span style={{ color: C.muted }}>百科</span>
            <span style={{ color: C.muted }}>图片</span>
            <span style={{ color: C.muted }}>古籍</span>
          </div>

          {/* 结果卡 */}
          <div style={{ margin: '18px 30px 0', ...card }}>
            <div
              style={{
                border: `1px solid ${alpha(C.ink, 0.12)}`,
                background: C.paper,
                padding: '26px 28px',
                boxShadow: `0 14px 26px ${alpha(C.ink, 0.08)}`,
              }}
            >
              <div style={{ opacity: body }}>
                <div style={{ fontFamily: fontFamilies.sans, fontSize: 18, color: C.muted, letterSpacing: 2 }}>
                  百科 · 蒙学
                </div>
                <div style={{ marginTop: 10, fontFamily: fontFamilies.serif, fontWeight: 700, fontSize: 46, color: C.ink, letterSpacing: 4 }}>
                  重华大孝
                </div>
                <div style={{ marginTop: 12, fontFamily: fontFamilies.serif, fontSize: 24, lineHeight: 1.7, color: alpha(C.ink, 0.8) }}>
                  「重华」即虞舜之名，舜父顽母嚚，仍以孝闻。后世以「重华大孝」为蒙学典例，与「武穆精忠」对举。
                </div>
                <div style={{ marginTop: 14, fontFamily: fontFamilies.sans, fontSize: 19, color: C.muted, letterSpacing: 1 }}>
                  《史记·五帝本纪》· 舜
                </div>
              </div>
            </div>
          </div>

          {/* 底部搜索建议 */}
          <div
            style={{
              margin: '18px 34px 0',
              fontFamily: fontFamilies.sans,
              fontSize: 19,
              color: C.muted,
              opacity: body * 0.9,
              lineHeight: 2,
            }}
          >
            相关搜索：武穆精忠 · 龙文鞭影 · 蒙学四字
          </div>
        </div>
      </div>

      <CaptionInk cue="s24" />
    </AbsoluteFill>
  );
};

export default S17;
