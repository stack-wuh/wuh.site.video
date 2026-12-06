import type { FC } from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { colors } from '../../brand/tokens';
import { LongwenbiamyingAudio } from './LongwenbiamyingAudio';
import { ShotShell } from './components/ShotShell';
import { manifest } from './shots/manifest';
import { shotRegistry } from './shots/registry';

/**
 * 《龙文鞭影》正片装配层：41 镜 / 7200f / 30fps / 五幕（4 分钟版）。
 *
 * 本片**不套 FilmShell**、无 intro / outro（`film.config.json` shell 0/0），
 * 所以 Composition 时长 = `manifest.totalFrames` = 7200。
 * 转场是双端显式的：每镜的 in/out 各自读 manifest，由 ShotShell 在镜内首/尾窗口画遮罩，
 * 逐镜渲染 + concat，无跨镜图层、无 next 推导。
 */
export const Longwenbiamying: FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.bg }}>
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
    <LongwenbiamyingAudio />
  </AbsoluteFill>
);
