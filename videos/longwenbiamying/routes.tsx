/* 由 scripts/shots.mjs sync 生成——勿手改；真源 shots-manifest.json（视频单元路由） */
import type { FC } from 'react';
import type { VideoRoute } from '../../src/route';
import { Longwenbiamying } from './Longwenbiamying';
import { LongwenbiamyingAudio } from './LongwenbiamyingAudio';
import { ShotShell } from './components/ShotShell';
import { shotRegistry } from './shots/registry';
import { manifest } from './shots/manifest';

const shotRoute = (id: string): VideoRoute => {
  const entry = manifest.shots.find((s) => s.id === id);
  if (!entry) throw new Error(`manifest 缺镜 ${id}`);
  const Shot = shotRegistry[id];
  const ShotComposition: FC = () => (
    <ShotShell in={entry.in} inFrames={entry.inFrames} out={entry.out} outFrames={entry.outFrames} duration={entry.durationFrames}>
      <Shot />
    </ShotShell>
  );
  return { id: `Longwenbiamying-${id}`, component: ShotComposition, durationInFrames: entry.durationFrames };
};

export const longwenbiamyingRoutes: VideoRoute[] = [
  { id: 'Longwenbiamying', component: Longwenbiamying, durationInFrames: 7200 },
  { id: 'LongwenbiamyingAudio', component: LongwenbiamyingAudio, durationInFrames: 7200 },
  ...manifest.shots.map((s) => shotRoute(s.id)),
];
