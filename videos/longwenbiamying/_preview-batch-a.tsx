/* 临时预览入口（QA 用，交付前删除）——batch A 四镜单帧渲染 */
import type { FC } from 'react';
import { Composition, registerRoot } from 'remotion';
import '../../brand/fonts';
import { ShotShell } from './components/ShotShell';
import S05 from './shots/s05';
import S06 from './shots/s06';
import S07 from './shots/s07';
import S08 from './shots/s08';

const S05C: FC = () => (
  <ShotShell in="cut" inFrames={0} out="cut" outFrames={0} duration={150}>
    <S05 />
  </ShotShell>
);
const S06C: FC = () => (
  <ShotShell in="cut" inFrames={0} out="cut" outFrames={0} duration={150}>
    <S06 />
  </ShotShell>
);
const S07C: FC = () => (
  <ShotShell in="cut" inFrames={0} out="dipD" outFrames={12} duration={150}>
    <S07 />
  </ShotShell>
);
const S08C: FC = () => (
  <ShotShell in="dipD" inFrames={12} out="fade" outFrames={14} duration={150}>
    <S08 />
  </ShotShell>
);

const Root: FC = () => (
  <>
    <Composition id="PA-s05" component={S05C} durationInFrames={150} fps={30} width={1920} height={1080} />
    <Composition id="PA-s06" component={S06C} durationInFrames={150} fps={30} width={1920} height={1080} />
    <Composition id="PA-s07" component={S07C} durationInFrames={150} fps={30} width={1920} height={1080} />
    <Composition id="PA-s08" component={S08C} durationInFrames={150} fps={30} width={1920} height={1080} />
  </>
);

registerRoot(Root);