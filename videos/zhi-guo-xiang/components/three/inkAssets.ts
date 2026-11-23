/* v13 · GLB 资产的加载与"水墨化"（导入端契约的唯一实现处）
 *
 * 资产由 scripts/blender/build_city_assets.py 产出，契约见该脚本头注释：
 *   ① 单位米、Y-up、原点在底面中心；② 材质槽名 ink-*；③ 自带盒式投影 UV。
 *
 * 这里只做三件事：
 *   ① loadInkModel()：GLTFLoader 的一次性封装（配合 InkStage 的 delayRender 计数）；
 *   ② inkifyModel()：按槽名把 GLB 的 PBR 材质换成 makeInkMaterial 的水墨 shader，
 *      同一槽名共用一份材质实例——10k 面的城楼只有 5 个 shader，逐帧重渲不炸；
 *   ③ side=DoubleSide：单面几何（屋檐、薄板）从下往上看不能漏背景。
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeInkMaterial } from './inkShader';

export type InkModelCtx = {
  matcap: THREE.Texture;
  paper: THREE.Texture;
  tex: Record<string, THREE.Texture>;
};

export type InkSlot = {
  /** 材质名（对应 brand/tokens 的十六进制色值，禁内联新色） */
  tint?: string | THREE.Color;
  /** 从 ctx.tex 里取的贴图 key（paper / city-brick / roof-tile…） */
  map?: string;
  mapScale?: [number, number];
  lightGain?: number;
  ambient?: number;
  wobble?: number;
};

export type InkSlotTable = Record<string, InkSlot>;

const gltfLoader = new GLTFLoader();

export const loadInkModel = (url: string): Promise<THREE.Group> =>
  new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
    );
  });

/** 按材质槽名换水墨材质；返回同一棵 scene，方便链式摆放 */
export const inkifyModel = (
  root: THREE.Object3D,
  slots: InkSlotTable,
  ctx: InkModelCtx,
): THREE.Group => {
  const cache = new Map<string, THREE.ShaderMaterial>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const src = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const out = src.map((m) => {
      const name = m.name || 'default';
      const hit = cache.get(name);
      if (hit) return hit;
      const cfg = slots[name] ?? slots.default ?? {};
      const map = cfg.map ? (ctx.tex[cfg.map] ?? null) : null;
      const mat = makeInkMaterial({
        matcap: ctx.matcap,
        map,
        tint: cfg.tint ? new THREE.Color(cfg.tint) : new THREE.Color(1, 1, 1),
        mapScale: cfg.mapScale ?? [1, 1],
        lightGain: cfg.lightGain ?? 1.0,
        ambient: cfg.ambient ?? 0.22,
        wobble: cfg.wobble ?? 0.16,
        side: THREE.DoubleSide,
      });
      cache.set(name, mat);
      return mat;
    });
    mesh.material = out.length === 1 ? out[0] : out;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
  });
  return root as THREE.Group;
};