#!/usr/bin/env node
/* v13 · GLB 资产校验（进正片前的静态门）
 *
 * 只查"导入端会踩的坑"，不查美术：
 *   ① 文件是合法 GLB（magic/版本/chunk 完整）；
 *   ② 材质名必须是约定的语义槽（ink-stone/wall/roof/wood/detail）——导入端按槽名换水墨材质，
 *      槽名拼错不会报错，只会静默退回 default，所以必须在入口挡住；
 *   ③ 原点契约：包围盒底 ≈ y=0（three.js 里直接摆位置，不靠手调 y 偏移）；
 *   ④ 面数预算：单件 < 60k 三角面（1080p 逐帧实时渲染的前提）；
 *   ⑤ POSITION accessor 必须带 min/max（缺了就没法做包围盒/裁剪，也会让 three 报 warning）。
 *
 * 用法：node scripts/check-glb.mjs [file.glb ...]
 *   缺省检查 public/zhi-guo-xiang/three/{city-wall,city-gate}.glb
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SLOTS = new Set(['ink-stone', 'ink-wall', 'ink-roof', 'ink-wood', 'ink-detail']);
const MAX_TRIS = 60_000;
const Y_EPS = 0.2;

const DEFAULTS = [
  'public/zhi-guo-xiang/three/city-wall.glb',
  'public/zhi-guo-xiang/three/city-gate.glb',
];

const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULTS;

const readGlb = (path) => {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('不是 GLB（magic 不符）');
  const version = buf.readUInt32LE(4);
  const total = buf.readUInt32LE(8);
  if (total !== buf.length) throw new Error(`文件长度不符：header ${total} / 实际 ${buf.length}`);
  let off = 12;
  let json = null;
  let bin = null;
  while (off < total) {
    const chunkLen = buf.readUInt32LE(off);
    const chunkType = buf.readUInt32LE(off + 4);
    const body = buf.subarray(off + 8, off + 8 + chunkLen);
    if (chunkType === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
    else if (chunkType === 0x004e4942) bin = body;
    off += 8 + chunkLen;
  }
  if (!json) throw new Error('缺 JSON chunk');
  return { version, json, bin };
};

let failures = 0;
const fail = (file, msg) => {
  failures += 1;
  console.error(`✗ ${file}: ${msg}`);
};

for (const file of files) {
  const abs = resolve(process.cwd(), file);
  let glb;
  try {
    glb = readGlb(abs);
  } catch (err) {
    fail(file, err.message);
    continue;
  }
  const { json } = glb;
  const meshes = json.meshes ?? [];
  const mats = (json.materials ?? []).map((m) => m.name);
  const allowed = mats.filter((n) => SLOTS.has(n));
  const unknown = mats.filter((n) => !SLOTS.has(n));

  let tris = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      const posIdx = prim.attributes?.POSITION;
      if (posIdx == null) {
        fail(file, `mesh ${mesh.name} 的 primitive 缺 POSITION`);
        continue;
      }
      const acc = json.accessors[posIdx];
      if (!acc.min || !acc.max) fail(file, `mesh ${mesh.name} 的 POSITION accessor 缺 min/max`);
      const [x0, y0, z0] = acc.min ?? [0, 0, 0];
      const [x1, y1, z1] = acc.max ?? [0, 0, 0];
      minX = Math.min(minX, x0);
      maxX = Math.max(maxX, x1);
      minY = Math.min(minY, y0);
      maxY = Math.max(maxY, y1);
      minZ = Math.min(minZ, z0);
      maxZ = Math.max(maxZ, z1);
      const indices = prim.indices != null ? json.accessors[prim.indices].count : acc.count;
      tris += indices / 3;
      // 材质槽校验（按 primitive.material 索引）
      const matName = prim.material != null ? mats[prim.material] : '(无)';
      if (!SLOTS.has(matName)) unknown.push(matName);
    }
  }

  const size = `${(maxX - minX).toFixed(1)}×${(maxY - minY).toFixed(1)}×${(maxZ - minZ).toFixed(1)}m`;
  const ok =
    unknown.length === 0 && tris <= MAX_TRIS && Math.abs(minY) <= Y_EPS && allowed.length > 0;

  console.log(
    `${ok ? '✓' : '✗'} ${file}\n` +
      `   尺寸 ${size}  y=${minY.toFixed(2)}..${maxY.toFixed(2)}  三角面 ${tris}` +
      `  材质 [${[...new Set(mats)].join(', ')}]  节点 [${(json.nodes ?? []).map((n) => n.name).join(', ')}]`,
  );

  if (allowed.length === 0) fail(file, `没有任何约定槽名（应为 ${[...SLOTS].join('/')}）`);
  if (unknown.length) fail(file, `出现未约定材质槽：${[...new Set(unknown)].join(', ')}`);
  if (tris > MAX_TRIS) fail(file, `三角面 ${tris} 超预算 ${MAX_TRIS}`);
  if (Math.abs(minY) > Y_EPS) fail(file, `原点契约：底面 y=${minY.toFixed(2)}，应 ≈ 0`);
}

if (failures) {
  console.error(`\n${failures} 项不合格`);
  process.exit(1);
}
console.log('\nGLB 资产契约检查通过');