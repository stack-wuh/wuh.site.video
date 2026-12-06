# 3D 资产（v13 · Blender → GLB → InkStage）

《致郭襄》v12 的水墨 3D 舞台里，城墙/城楼还是 `pilots/P1Fireworks.tsx` 手写的 box + 四棱锥；
v13 起改成 **Blender 无头脚本建模 → 导出 GLB → three.js/Remotion 加载**，本目录是这条链路的源文件与口径。

## 产出物

| 文件 | 内容 | 面数 | 体积 |
|---|---|---|---|
| `public/zhi-guo-xiang/three/city-gate.glb` | 城台（收分台体 + 券门洞 + 垛口）+ 城楼（台明 / 栏杆 / 檐柱 / 格子窗 / 腰檐 / 匾额 / 斗拱 / 重檐庑殿顶） | 10.9k tris | 436 KB |
| `public/zhi-guo-xiang/three/city-wall.glb` | 36m 城墙段（收分墙身 + 外侧垛口 + 内侧女墙） | 264 tris | 20 KB |
| `videos/zhi-guo-xiang/assets/3d/city-assets.blend` | 源文件（两个资产同场景，可继续手改后重导） | — | — |
| `out/asset-preview/*.png` | Cycles CPU 预览：3/4 总览、正立面、券门近景、城楼细部 | — | — |

尺寸口径：城台高 **9m = 城墙高**，两者同高所以摆位不用手对齐；城楼顶约 23.6m。

## 资产契约（改这里 = 同时改三个文件）

1. **单位米；glTF Y-up；原点在资产底面中心，底面 y=0**——three.js 里 `obj.position.set(x, 0, z)` 即落地；
2. **材质槽名是语义槽**：`ink-stone / ink-wall / ink-roof / ink-wood / ink-detail`。
   GLB 里的颜色只服务 Blender 预览，**不进正片**；导入端按槽名换水墨 `ShaderMaterial`；
3. **自带盒式投影 UV**（1 UV 单位 ≈ 3m），导入端 `mapScale≈1` 就是 3m 一块砖/一片瓦；
4. **单件 < 60k 三角面**（静态门在 `scripts/check-glb.mjs`）。

## 复跑

```bash
# 建模 + 导出 + 预览（Blender 4.5 LTS 便携装在 .tools/，不进仓库）
.tools/Blender.app/Contents/MacOS/Blender -b --factory-startup \
  -P scripts/blender/build_city_assets.py -- --preview

# 只重出预览（不重导 GLB）：加 --preview-only
# 换预览分辨率：--res=1920x1080

# 静态门：GLB 结构 / 槽名 / 原点 / 面数
node scripts/check-glb.mjs
```

本机是 Intel Mac（x86_64），只能用 Blender **4.5 LTS**——5.x 起官方只发 arm64 包。
`download.blender.org` 在代理下走不通，DMG 从清华镜像取：
`https://mirrors.tuna.tsinghua.edu.cn/blender/release/Blender4.5/blender-4.5.10-macos-x64.dmg`。

## 导入端

- `components/three/inkAssets.ts`：`loadInkModel()` + `inkifyModel()`（按槽名换材质、同槽共用实例、DoubleSide）；
- `components/three/InkStage.tsx`：`models={[...]}` 新增入口，与贴图共用同一个 `delayRender` 计数；
- `pilots/P2CityGate.tsx`：`ZhiGuoXiang-P2` 240f 试点——城外推镜到城门前。

## 水墨 look-dev 口径（P2 试点调出来的）

墨阶在 shader 里是 `mix(ink, paper, lum)`，`lum` 一半来自 matcap——**正立面天然吃不到多少光**
（固定光方向 `(0.45,0.8,0.35)`），所以白天大远景要把 `lightGain` 抬到 1.8~2.1 才不发灰。
合成末端新增三个可调口径（`InkStage` props，默认值保持 P1 原样）：

| prop | 默认 | P2 取值 | 作用 |
|---|---|---|---|
| `paperStrength` | 0.85 | 0.12 | 纸纹 multiply 强度；0.85 会把纸白压成米黄 |
| `exposure` | 1.0 | 1.22 | 合成末端提亮 |
| `paperScale` | `[7.5, 4.2]` | `[2.8, 1.6]` | 纸纹平铺次数；7.5×4.2 在 1080p 白天远景里会出横向摩尔纹 |

另外 `blood`/`vignette` 在白天场景要压：P2 用 `vignette=0.35`、`fogDensity=0.06`（远地面才会落到雾里）。

## 踩过的坑（改脚本前先看）

- **布尔门洞用 `FAST` solver**：`EXACT` 在这堆互相穿插的松散体上会把实体删成 36 个面（实测），FAST 正常；布尔后必须 `recalc_normals()`，否则 FAST 留下的翻面在 Cycles 里渲成黑块；
- **别让面共面**：垛口/女墙的底面压在马道顶面（z 完全相等）会 z-fighting 出黑条；一律让底部沉进墙里 0.1~0.15m；
- **预览别留原件**：`do_preview` 里复制城墙做两翼时，x=0 的原件如果不 `hide_render`，会和城台穿模出一排黑条；
- **导入端 mapScale**：UV 是 3m 单位，按 P1 的 `[26, 2.2]` 直接抄会变成 20 倍重复的摩尔纹（首版就栽在这）；
- **本机渲染随机段错误**：`remotion still/render` 会 exit 139（仓库文档有记），实测同一命令重试 1–2 次必过；
  240 帧片段是第 3 次尝试跑完的，脚本 `.tmp/still.sh` 是带看门狗的重试壳（不进仓库）。