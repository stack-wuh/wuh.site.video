import type { FC } from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { colors } from '../../brand/tokens';
import { FilmShell } from '../../brand/ident/FilmShell';
import type { FilmMeta } from '../../brand/ident/identity';
import { LongwenbiamyingAudio } from './LongwenbiamyingAudio';
import { ShotShell } from './components/ShotShell';
import { manifest } from './shots/manifest';
import { shotRegistry } from './shots/registry';

/**
 * 《龙文鞭影》正片装配层：FilmShell（片头 120 + 正片 7200 + 片尾 180 = 7500）
 *  + 41 镜 / 7200f / 30fps / 五幕（4 分钟版）。
 *
 * 2026-12-06 导演指令：把家族 Intro / End 接进本片（此前 film.config shell 0/0）；
 * Composition 时长由 `scripts/shots.mjs sync` 按 film.config 的 shell 重新生成。
 * 转场是双端显式的：每镜的 in/out 各自读 manifest，由 ShotShell 在镜内首/尾窗口画遮罩，
 * 逐镜渲染 + concat，无跨镜图层、无 next 推导。
 */
const META: FilmMeta = {
  title: '龙文鞭影',
  subtitle: '四分钟 · 明代启蒙读物',
  episode: '中国典故索引',
  credits: [],
};

export const Longwenbiamying: FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.bg }}>
    <FilmShell meta={META} contentFrames={manifest.totalFrames}>
      {manifest.shots.map((shot) => {
      const Shot = shotRegistry[shot.id];
      return (
        <Sequence key={shot.id} from={shot.startFrame} durationInFrames={shot.durationFrames} name={shot.id}>
          <ShotShell in={shot.in} inFrames={shot.inFrames} out={shot.out} outFrames={shot.outFrames} duration={shot.durationFrames}>
            <Shot />
          </ShotShell>
        </Sequence>
      );
      })}
    </FilmShell>
    <LongwenbiamyingAudio />
  </AbsoluteFill>
);
