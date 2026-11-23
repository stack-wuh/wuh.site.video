/* v12/v13 试点路由（不进正片 manifest）：P1 = S11/S12 烟花 3D 版，P2 = 城楼 GLB 接入验证 */
import type { VideoRoute } from '../../../src/route';
import { P1Fireworks } from './P1Fireworks';
import { P2CityGate } from './P2CityGate';

export const zhiGuoXiangPilotRoutes: VideoRoute[] = [
  { id: 'ZhiGuoXiang-P1', component: P1Fireworks, durationInFrames: 240 },
  { id: 'ZhiGuoXiang-P2', component: P2CityGate, durationInFrames: 240 },
];
