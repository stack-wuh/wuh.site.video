import type { FC } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fontFamilies } from '../../../brand/tokens';
import { CaptionInk } from '../components/CaptionInk';
import { DustField } from '../components/DustField';
import { PaperCard } from '../components/PaperCard';
import { Plate } from '../components/Plate';
import { alpha } from '../components/ink';
import { C, EASE, EL, FN } from '../motion-tokens';

/**
 * s12 · 36f · 864–900「更像一本典故速查手册」
 *
 * 分层：G03 纸（底图）→ 三本并排书（三字经薄 / 百家姓中 / 龙文鞭影厚）
 *       → 厚书封面左移 90px 翻开（8–18）露内页 → 7 枚典故标签从右飞入（18–30）。
 * 资产：G03-v1.jpg；书与标签全代码（art-direction §6.1 s12 无生图需求）。
 * 转场：入 cut / 出 cut（36f 短镜，硬切进硬切出）。
 * 运镜：横移 x 0→−64、scale 1.02→1.06（0–12），短镜只给一段位移。
 */
const BOOKS = [
  { title: '三字经', x: 380, y: 660, w: 190, h: 300, rot: -3.5 },
  { title: '百家姓', x: 592, y: 640, w: 232, h: 352, rot: 1.2 },
  { title: '龙文鞭影', x: 1060, y: 602, w: 330, h: 452, rot: -1 },
];

const TAGS = ['典 故', '经 史', '神 话', '名 人', '押 韵', '对 仗', '速 查'];

const S12: FC = () => {
  const rawFrame = useCurrentFrame();
  // v2 4 分钟版时长重映射：旧 36f 的内容压进本镜净窗口（in+6 → dur−out−6），窗口外保持首/末帧
  const f = Math.min(35, Math.max(0, ((rawFrame - 18) * 35) / 96));

  const camQ = FN.p(f, 0, 12, EASE.SLOW);
  const camX = -64 * camQ;
  const camScale = 1.02 + 0.04 * camQ;

  const open = EL.coverOpen(f, 8, 10);
  const innerQ = FN.p(f, 8, 18, EASE.INKOUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translateX(${camX}px) scale(${camScale})`,
          transformOrigin: '50% 50%',
        }}
      >
        <Plate src="longwenbiamying/frames/G03-v1.jpg" opacity={1} />

        {/* 前两本：薄 / 中 */}
        {BOOKS.slice(0, 2).map((b) => (
          <div key={b.title} style={{ position: 'absolute', left: b.x, top: b.y }}>
            <PaperCard
              width={b.w}
              height={b.h}
              chars={b.title}
              layout="column"
              charSize={34}
              rotate={b.rot}
              style={{ left: -b.w / 2, top: -b.h / 2, border: `1px solid ${alpha(C.ink, 0.12)}` }}
            />
          </div>
        ))}

        {/* 厚书 + 翻开的封面 + 内页 */}
        <div style={{ position: 'absolute', left: BOOKS[2].x, top: BOOKS[2].y }}>
          {/* 内页（被封面遮住，翻开后露出） */}
          <div
            style={{
              position: 'absolute',
              left: -165,
              top: -226,
              width: 330,
              height: 452,
              background: C.paperDeep,
              transform: `scale(${innerQ * 0.04 + 0.96})`,
              boxShadow: `0 18px 30px ${alpha(C.ink, 0.16)}`,
            }}
          >
            {[0, 1, 2, 3].map((r) => (
              <div
                key={r}
                style={{
                  position: 'absolute',
                  left: 22,
                  right: 22,
                  top: 70 + r * 88,
                  height: 1,
                  background: alpha(C.ink, 0.1),
                }}
              />
            ))}
          </div>
          {/* 封面：左移 90px */}
          <PaperCard
            width={330}
            height={452}
            chars="龙文鞭影"
            layout="column"
            charSize={46}
            rotate={-1}
            style={{
              left: -165 + open.x,
              top: -226,
              boxShadow: `8px 8px 0 0 ${C.paperDeep}, ${-14 * open.shadow}px 16px 26px ${alpha(C.ink, 0.18)}`,
              border: `1px solid ${alpha(C.ink, 0.12)}`,
            }}
          />
        </div>

        {/* 七枚典故标签：从右飞入内页（18–30，错峰 2f） */}
        {TAGS.map((tag, i) => {
          const slotX = BOOKS[2].x + (i % 2 === 0 ? -52 : 58);
          const slotY = BOOKS[2].y - 150 + Math.floor(i / 2) * 74;
          const fl = EL.tagFly(f, 18 + i * 2, 13, `s12-tag-${i}`);
          return (
            <div key={tag} style={{ position: 'absolute', left: slotX, top: slotY, transform: 'translate(-50%, -50%)' }}>
              <div style={{ ...fl, position: 'absolute', left: -62, top: -18 }}>
                <div
                  style={{
                    width: 124,
                    height: 36,
                    background: C.paper,
                    boxShadow: `3px 3px 0 0 ${C.paperDeep}, 0 8px 12px ${alpha(C.ink, 0.12)}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: fontFamilies.serif,
                    fontWeight: 700,
                    fontSize: 21,
                    color: C.ink,
                  }}
                >
                  {tag}
                </div>
              </div>
            </div>
          );
        })}

        <DustField seed="s12-dust" count={8} goldRatio={0.12} wind={0.7} blend="multiply" />
      </div>
      <CaptionInk cue="s16" />
    </AbsoluteFill>
  );
};

export default S12;
