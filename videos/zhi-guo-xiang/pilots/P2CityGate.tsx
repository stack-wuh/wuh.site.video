/* P2 · 城楼试点（v13 3D 资产接入验证，240f）
 *
 * 这一段只证明三件事：
 *   ① Blender 出的 city-gate.glb / city-wall.glb 能被 InkStage 加载、按槽名换水墨材质；
 *   ② 资产的尺寸/原点契约对（城台与城墙同高 9m，接缝不用手对齐）；
 *   ③ 近景推镜时水墨管线不吃瘪（描边/雾/纸纹照常压在真模型上）。
 *
 * 资产契约见 scripts/blender/build_city_assets.py 头注释；导入实现见 components/three/inkAssets.ts。
 */
import type { FC } from 'react';
import * as THREE from 'three';
import { colors } from '../../../brand/tokens';
import type { InkSlotTable } from '../components/three/inkAssets';
import { inkifyModel } from '../components/three/inkAssets';
import type { InkStageCtx } from '../components/three/InkStage';
import { InkStage } from '../components/three/InkStage';
import { makeInkMaterial } from '../components/three/inkShader';

const SLOTS: InkSlotTable = {
  /* UV 单位 ≈ 3m（Blender 盒式投影 1/3），所以 mapScale≈1 就相当于 3m 一块砖/一片瓦 */
  'ink-stone': { tint: '#ded7c9', map: 'paper', mapScale: [1.2, 1.2], lightGain: 2.0, ambient: 0.3 },
  'ink-wall': { tint: '#f6f1e6', map: 'city-brick', mapScale: [0.9, 0.5], lightGain: 2.1, ambient: 0.26 },
  'ink-roof': { tint: '#d8cfbb', map: 'roof-tile', mapScale: [5, 1.2], lightGain: 2.0, ambient: 0.24 },
  'ink-wood': { tint: '#6b4f3a', map: 'paper', mapScale: [1, 1], lightGain: 1.6, ambient: 0.22 },
  'ink-detail': { tint: '#8a6e5c', map: 'paper', mapScale: [1.4, 1.4], lightGain: 1.0, ambient: 0.2 },
};

/** 镜头：从城外 14m 外推到 16m 内，全程仰角逐渐压低——先见城，再进城门 */
const camAt = (f: number) => {
  const t = Math.min(1, Math.max(0, f / 239));
  const e = t * t * (3 - 2 * t); // smoothstep
  return {
    pos: new THREE.Vector3(
      -6 + 8 * e,
      11.5 - 2.6 * e,
      26 - 30 * e,
    ),
    look: new THREE.Vector3(
      0.5 * e,
      10.6 - 0.4 * e,
      -34,
    ),
  };
};

const buildScene = (ctx: InkStageCtx) => {
  const { scene, camera } = ctx;

  /* 地面：一片深色，雾会把它吃掉（沿用 P1 的口径） */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(230, 160),
    makeInkMaterial({ matcap: ctx.matcap, tint: new THREE.Color('#cfc8ba'), lightGain: 1.15, ambient: 0.3 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, -34);
  scene.add(ground);

  const gate = ctx.models['city-gate'];
  if (gate) {
    inkifyModel(gate, SLOTS, ctx);
    gate.position.set(0, 0, -30);
    scene.add(gate);
  }

  const wall = ctx.models['city-wall'];
  if (wall) {
    for (const sx of [-1, 1]) {
      /* 墙段 36m：x = ±29.6 让它与城台（±11.8）在 11.6 处收口 */
      /* 先 inkify 原件再 clone：clone(true) 共享材质引用，两侧墙只换一次 shader */
      const seg = sx < 0 ? wall : wall.clone(true);
      if (sx < 0) inkifyModel(seg, SLOTS, ctx);
      seg.position.set(sx * 29.6, 0, -30);
      scene.add(seg);
    }
  }

  return (f: number) => {
    const { pos, look } = camAt(f);
    camera.position.copy(pos);
    camera.lookAt(look);
  };
};

export const P2CityGate: FC = () => (
  <InkStage
    models={[
      '/zhi-guo-xiang/three/city-gate.glb',
      '/zhi-guo-xiang/three/city-wall.glb',
    ]}
    textures={[
      '/zhi-guo-xiang/three/ink-matcap.png',
      '/zhi-guo-xiang/three/paper-grain.png',
      '/zhi-guo-xiang/three/city-brick.jpg',
      '/zhi-guo-xiang/three/roof-tile.jpg',
    ]}
    background={colors.paper}
    fogDensity={0.06}
    fogHeight={2.0}
    edgeStrength={1.0}
    bleed={0.6}
    vignette={0.35}
    paperStrength={0.12}
    paperScale={[2.8, 1.6]}
    exposure={1.22}
    build={buildScene}
  />
);

export default P2CityGate;