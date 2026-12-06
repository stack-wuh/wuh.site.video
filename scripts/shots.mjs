#!/usr/bin/env node
/**
 * 镜级 manifest 工具链（shot-spec §2）——帧数唯一机器真源 shots-manifest.json 的三件套：
 *   import  分镜定稿后一次性导入：解析 storyboard 逐镜表 → shots-manifest.json（此后改帧只改 manifest）
 *   sync    manifest → 生成 TS 视图（shots/manifest.ts）+ 镜注册表（shots/registry.ts）+ routes.tsx
 *   check   INV-S1/S2/S6 契约探针：对账、文件存在、生成物一致、与 storyboard 交叉核对（只读）
 * 用法：node scripts/shots.mjs <import|sync|check> [--unit <slug>]（--unit 缺省 site-film，多片共用）
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const cmd = argv[0];
const die = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};
const unitIdx = argv.indexOf('--unit');
const unit = unitIdx >= 0 ? argv[unitIdx + 1] : 'site-film';
if (!unit || unit.startsWith('--')) die('--unit 需要 slug，例如 --unit wuh-site-intro-v2');
const pascal = unit.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('');
const camel = unit.split('-').map((p, i) => (i === 0 ? p : p[0].toUpperCase() + p.slice(1))).join('');
const filmDir = join(root, 'videos', unit);
const storyboardPath = join(root, 'videos', `preprod-${unit}`, 'assets', 'storyboard.md');
const manifestPath = join(filmDir, 'shots-manifest.json');
const configPath = join(filmDir, 'film.config.json');
/** film.config.json 的 shell 声明（intro/outro 帧）：有则 film/audio 路由时长含片头片尾；无则维持 site-film 既有口径 */
const readShell = () => (existsSync(configPath) ? (JSON.parse(readFileSync(configPath, 'utf8')).shell ?? null) : null);
const FPS = 30;

/* ─── 转场（v11 §二）：第 7 列 = 进入本镜的 inbound；outbound = 下一镜 inbound ───
 * 单侧帧数即镜内首/尾遮罩占用：墨洇 20（总 40，v11 起全片唯一软转场）、纸翻 18、飞白 10、硬切 0。
 * durationFrames / startFrame 不因转场改动——转场只在镜内占用（design-v11 §二）。 */
const TRANSITIONS = {
  page: { side: 18, zh: '纸翻' },
  dry: { side: 10, zh: '飞白' },
  ink: { side: 20, zh: '墨洇' },
  cut: { side: 0, zh: '切' },
};
const TRANSITION_SIDE = Object.fromEntries(Object.entries(TRANSITIONS).map(([k, v]) => [k, v.side]));
const isTransition = (v) => Object.hasOwn(TRANSITIONS, v);
/** 中文/英文别名 → page/dry/ink/cut。空值（无该列的老分镜）= cut；无法识别的非空值返回 null（由 validate 决定是否报错） */
const TRANSITION_ALIASES = {
  纸翻: 'page', 翻页: 'page', 翻: 'page', page: 'page', paper: 'page', flip: 'page',
  飞白: 'dry', 干笔: 'dry', dry: 'dry',
  墨洇: 'ink', 洇墨: 'ink', 墨: 'ink', ink: 'ink', bleed: 'ink',
  切: 'cut', 硬切: 'cut', cut: 'cut',
};
function normalizeTransition(raw) {
  const key = String(raw ?? '').trim().toLowerCase();
  if (!key) return 'cut';
  return Object.hasOwn(TRANSITION_ALIASES, key) ? TRANSITION_ALIASES[key] : null;
}

/* ─── 双端显式转场（v12 §二）：第 7 列 = 进入本镜的 in，第 8 列 = 出本镜的 out ───
 * 与上面的「inbound = 下一镜 inbound」旧口径并存：表头注释声明了「出本镜的转场」才启用新格式，
 * 老单元零感知。in/out 都写成 `<kind>·<帧数>f`（cut / fade / dipP / dipD），帧数按镜显式存储。 */
const INOUT_TRANSITIONS = {
  cut: { side: 0, zh: '切' },
  fade: { side: 14, zh: '淡' },
  dipP: { side: 12, zh: '纸色叠' },
  dipD: { side: 12, zh: '暖黑叠' },
};
const INOUT_TRANSITION_SIDE = Object.fromEntries(Object.entries(INOUT_TRANSITIONS).map(([k, v]) => [k, v.side]));
const INOUT_KINDS = Object.keys(INOUT_TRANSITIONS);
const INOUT_ALIASES = {
  切: 'cut', 硬切: 'cut', cut: 'cut',
  淡: 'fade', 淡入: 'fade', 淡出: 'fade', fade: 'fade',
  纸色: 'dipP', 纸叠: 'dipP', 叠化: 'dipP', dipp: 'dipP',
  暖黑: 'dipD', 黑叠: 'dipD', dipd: 'dipD',
};
/** `<kind>·<帧数>f` / `<kind>.<帧数>f` / 单独 kind（取默认帧数）→ { kind, frames }；无法识别返回 null */
function parseInOutTransition(raw) {
  const text = String(raw ?? '').trim().toLowerCase();
  if (!text) return null;
  const token = text.match(/^([a-z]+|[^\s·.．]+)\s*[·.．]\s*(\d+)\s*f?$/);
  if (token) {
    const kind = INOUT_ALIASES[token[1]];
    return kind ? { kind, frames: Number(token[2]) } : null;
  }
  const kind = INOUT_ALIASES[text];
  return kind ? { kind, frames: INOUT_TRANSITIONS[kind].side } : null;
}

/* ─── storyboard 解析（import 一次性入口 + check 交叉核对共用） ─── */
function parseStoryboard(path) {
  if (!existsSync(path)) die(`分镜脚本不存在: ${path}`);
  const text = readFileSync(path, 'utf8');
  const lines = text.split('\n');
  /** 表头注释声明了「进入本镜的转场」才严格校验转场列；老单元第 7 列是尾帧/音效散文，按无转场处理 */
  /** 表头注释声明了「出本镜的转场」→ 双端显式格式（第 7 列 in / 第 8 列 out），旧格式不启用 */
  const strictInOut = text.includes('出本镜的转场');
  const strictTransitions = !strictInOut && text.includes('进入本镜的转场');
  /** 表头注释声明了「资产外键」才解析资产 / 尾帧列；未声明的老分镜零感知（strictTransitions 同构模式） */
  const strictAssets = text.includes('资产外键');
  const acts = [];
  const shots = [];
  for (const line of lines) {
    const act = line.match(/^###\s*Act\s*(\d+)\s*(.*?)（帧\s*(\d+)–(\d+)/);
    if (act) {
      acts.push({ act: Number(act[1]), title: act[2].trim(), startFrame: Number(act[3]), endFrame: Number(act[4]) });
      continue;
    }
    const row = line.match(/^\|\s*(\d+)\s*\|\s*(\d+)f\s*·[^|]*?（(\d+)–(\d+)）\s*\|/);
    if (row && acts.length > 0) {
      const cells = line.split('|').map((c) => c.trim());
      const copy = (cells[5] ?? '').replace(/\[材质?\S*\]|\[材料\S*\]/g, '').replace(/\s+/g, ' ').trim();
      /** 双端格式吃掉两列（in/out），资产列整体后移一列 */
      const shift = strictInOut ? 1 : 0;
      const transitionRaw = strictInOut ? '' : (cells[6] ?? '');
      const inRaw = strictInOut ? (cells[6] ?? '') : '';
      const outRaw = strictInOut ? (cells[7] ?? '') : '';
      const assetRaw = strictAssets ? (cells[7 + shift] ?? '') : '';
      const endFrameRaw = strictAssets ? (cells[8 + shift] ?? '') : '';
      const shot = {
        id: `s${String(Number(row[1])).padStart(2, '0')}`,
        act: acts[acts.length - 1].act,
        title: copy.slice(0, 24) || `Act${acts[acts.length - 1].act}·镜${Number(row[1])}`,
        durationFrames: Number(row[2]),
        cellStart: Number(row[3]),
        cellEnd: Number(row[4]),
        copyRaw: cells[5] ?? '',
        assets: assetRaw.split(/[\s、，,/／]+/).filter(Boolean),
        endFrame: endFrameRaw.trim() || undefined,
        source: `shots/s${String(Number(row[1])).padStart(2, '0')}.tsx`,
      };
      if (strictInOut) {
        const inT = parseInOutTransition(inRaw);
        const outT = parseInOutTransition(outRaw);
        Object.assign(shot, {
          inRaw,
          outRaw,
          in: inT?.kind ?? null,
          inFrames: inT?.frames ?? null,
          out: outT?.kind ?? null,
          outFrames: outT?.frames ?? null,
        });
      } else {
        Object.assign(shot, { transition: normalizeTransition(transitionRaw), transitionRaw });
      }
      shots.push(shot);
    }
  }
  return { acts, shots, strictTransitions, strictAssets, strictInOut };
}

/* ─── 资产登记表（asset-registry.md）：编号三型 C(角色)/S(场景)/P(底图·道具) → 文件（∅ = 未入库） ───
 * 引用即承诺已入库：分镜引用 P 编号而登记表文件为 ∅ 是红；C/S 编号只锚身份与场景，无文件要求。 */
const ASSET_TYPE_NOTE = '登记表行格式：| 编号 | 类型(C/S/P) | 名称 | 文件路径或∅ | 说明 |';
function parseRegistry() {
  const regPath = join(root, 'videos', `preprod-${unit}`, 'assets', 'asset-registry.md');
  if (!existsSync(regPath)) return null;
  const rows = new Map();
  for (const line of readFileSync(regPath, 'utf8').split('\n')) {
    const m = line.match(/^\|\s*([^|\s]+)\s*\|\s*([CSP])\s*\|\s*([^|]*)\|\s*([^|]*)\|/);
    if (!m) continue;
    const [, code, type, name, file] = m;
    if (rows.has(code)) return { error: `编号重复: ${code}（${ASSET_TYPE_NOTE}）` };
    const f = file.trim();
    rows.set(code, { type, name: name.trim(), file: f === '∅' || f === '' ? null : f });
  }
  return { rows, path: regPath };
}
/** 字数硬表：三锚点 (2.5s,20)/(5s,40)/(10s,82) 分段线性内插、向下取整（防音画漂移，ai-director §2.2） */
const narrationCap = (sec) => (sec <= 2.5 ? Math.floor(sec * 8) : sec <= 5 ? Math.floor(20 + (sec - 2.5) * 8) : Math.floor(40 + (sec - 5) * 8.4));

/** 双端显式转场：manifest 的 in/inFrames/out/outFrames 与分镜表 / §4 真源表逐镜对账（INV-S8）。 */
function validateInOut(manifest, parsed, errs, mode) {
  const { shots } = manifest;
  const frameMap = ['in', 'inFrames', 'out', 'outFrames'];
  shots.forEach((s, i) => {
    const p = parsed.shots[i];
    if (s.in === undefined || s.out === undefined) {
      errs.push(`${s.id} manifest 缺 in/out（先跑 import）`);
      return;
    }
    for (const [kindKey, framesKey] of [['in', 'inFrames'], ['out', 'outFrames']]) {
      const kind = s[kindKey];
      const frames = s[framesKey];
      if (!INOUT_KINDS.includes(kind)) errs.push(`${s.id} ${kindKey}「${kind}」不在 ${INOUT_KINDS.join('/')} 值域`);
      if (!Number.isInteger(frames) || frames < 0) errs.push(`${s.id} ${framesKey} 非法：${frames}`);
      if (kind === 'cut' && frames !== 0) errs.push(`${s.id} ${kindKey}=cut 但 ${framesKey}=${frames}（cut 必须 0）`);
      if (kind !== 'cut' && (frames <= 0 || frames > 20)) errs.push(`${s.id} ${kindKey}=${kind} 但 ${framesKey}=${frames}（非 cut 需 1–20f）`);
    }
    if ((s.inFrames ?? 0) + (s.outFrames ?? 0) > s.durationFrames - 1) {
      errs.push(`${s.id} in ${s.inFrames} + out ${s.outFrames} > 时长 ${s.durationFrames}−1（窗口重叠）`);
    }
    if (!p || p.id !== s.id) return;
    for (const key of frameMap) {
      if (p[key] === null) errs.push(`${s.id} 分镜表 ${key}「${String(key.startsWith('in') ? p.inRaw : p.outRaw).trim()}」无法识别（可用 ${INOUT_KINDS.join(' / ')}，写 <kind>·<帧数>f）`);
      else if (p[key] !== s[key]) errs.push(`${s.id} ${key}「${s[key]}」≠ 分镜表「${p[key]}」`);
    }
  });
  const first = shots[0];
  if (first && first.in !== 'cut' && first.in !== 'fade') errs.push(`${first.id} 是首镜，in 必须 cut/fade`);
  const lastShot = shots[shots.length - 1];
  if (lastShot && lastShot.out !== 'fade') errs.push(`${lastShot.id} 是末镜，out 必须 fade（收尾淡出）`);
  for (let i = 1; i < shots.length; i++) {
    const prev = shots[i - 1];
    const cur = shots[i];
    if (prev.out !== 'cut' && cur.in !== 'cut' && prev.out !== cur.in) {
      errs.push(`边界 ${prev.id}→${cur.id}: 前镜 out=${prev.out} 与本镜 in=${cur.in} 中介色不一致`);
    }
  }
  // 手写真源表 transition-expect.json（§3.2 24 边界 / §4 出场列）：存在则逐镜硬断言
  const expectPath = join(filmDir, 'transition-expect.json');
  if (existsSync(expectPath)) {
    const expect = JSON.parse(readFileSync(expectPath, 'utf8'));
    for (const s of shots) {
      const e = expect[s.id];
      if (!e) {
        errs.push(`transition-expect.json 缺 ${s.id}`);
        continue;
      }
      for (const key of frameMap) {
        if (e[key] !== s[key]) errs.push(`${s.id} ${key}「${s[key]}」≠ transition-expect.json「${e[key]}」`);
      }
    }
    for (const id of Object.keys(expect)) {
      if (!shots.some((s) => s.id === id)) errs.push(`transition-expect.json 多出 ${id}`);
    }
  } else if (mode === 'check') {
    errs.push('缺 videos/<unit>/transition-expect.json（双端转场单元必须提供 §3.2 真源表）');
  }
}

/** mode='import'：只挡结构错误（未登记/多场景/字段不一致/字数硬表）——∅ 引用与文件存在性留给 check，
 *  因为分镜（前期）先于资产生成（正式制作）是常态，animatic CI 依赖 manifest 先存在；mode='check'：全量红。 */
function validate(manifest, parsed, mode = 'check') {
  const errs = [];
  const { shots, totalFrames } = manifest;
  shots.forEach((s, i) => {
    const n = i + 1;
    if (s.id !== `s${String(n).padStart(2, '0')}`) errs.push(`镜号不连续: 第 ${n} 项是 ${s.id}`);
    const prefix = shots.slice(0, i).reduce((sum, x) => sum + x.durationFrames, 0);
    if (s.startFrame !== prefix) errs.push(`${s.id} startFrame ${s.startFrame} ≠ 前缀和 ${prefix}`);
    // 转场值域：manifest 只允许 page/dry/ink/cut
    if (s.transition !== undefined && !isTransition(s.transition)) {
      errs.push(`${s.id} transition「${s.transition}」不在 page/dry/ink/cut 值域`);
    }
    if (parsed) {
      const p = parsed.shots[i];
      if (!p || p.id !== s.id) errs.push(`${s.id} 与分镜表第 ${i + 1} 行不对应`);
      else {
        if (p.durationFrames !== s.durationFrames) errs.push(`${s.id} 时长 ${s.durationFrames} ≠ 分镜表 ${p.durationFrames}`);
        if (p.cellStart !== s.startFrame) errs.push(`${s.id} 起帧 ${s.startFrame} ≠ 分镜表 ${p.cellStart}`);
        // 转场真源在分镜表：manifest 必须与第 7 列一致
        if (p.transition === null) {
          if (parsed.strictTransitions) {
            errs.push(`${s.id} 转场值「${String(p.transitionRaw).trim()}」无法识别（可用：${Object.keys(TRANSITION_ALIASES).join(' / ')}）`);
          }
        } else if (s.transition !== undefined && s.transition !== p.transition) {
          errs.push(`${s.id} transition「${s.transition}」≠ 分镜表「${p.transition}」`);
        }
        if (parsed.strictTransitions && s.transition === undefined) errs.push(`${s.id} manifest 缺 transition（先跑 import）`);
      }
    }
  });
  /* ── 双端显式转场（表头声明「出本镜的转场」才激活；INV-S8） ── */
  if (parsed?.strictInOut) validateInOut(manifest, parsed, errs, mode);
  // 转场连续性：s01 无前镜 → inbound 必须硬切；outbound 由下一镜 inbound 推导、末镜恒为切，不落表
  const first = shots[0];
  if (first?.transition !== undefined && first.transition !== 'cut') errs.push(`${first.id} 是首镜，无前镜，inbound 必须为 cut`);
  const sum = shots.reduce((sum, x) => sum + x.durationFrames, 0);
  if (sum !== totalFrames) errs.push(`Σ durationFrames ${sum} ≠ totalFrames ${totalFrames}`);
  /* ── 资产外键 / 尾帧 / 字数硬表（表头声明「资产外键」才激活；INV-3/4/5，strictTransitions 同构） ── */
  if (parsed?.strictAssets) {
    const isCheck = mode === 'check';
    const reg = parseRegistry();
    if (!reg) errs.push('表头声明了资产外键，但缺 videos/preprod-<unit>/assets/asset-registry.md');
    else if (reg.error) errs.push(reg.error);
    else {
      if (isCheck) {
        for (const [code, row] of reg.rows) {
          if (row.file !== null && !existsSync(join(root, row.file))) errs.push(`登记表文件不存在: ${row.file}（${code}）`);
        }
      }
      shots.forEach((s, i) => {
        const p = parsed.shots[i];
        if (!p || p.id !== s.id) return; // 行对应错位由上方既有对账报
        const codes = p.assets ?? [];
        const typeOf = (c) => reg.rows.get(c)?.type;
        const pCodes = codes.filter((c) => typeOf(c) === 'P');
        const sCodes = codes.filter((c) => typeOf(c) === 'S');
        for (const code of codes) {
          if (!reg.rows.has(code)) errs.push(`${s.id} 资产编号「${code}」未登记（asset-registry.md）`);
          else if (isCheck && typeOf(code) === 'P' && reg.rows.get(code).file === null) {
            errs.push(`${s.id} 引用未入库资产「${code}」（登记表文件为 ∅——先入库再引用）`);
          }
        }
        if (sCodes.length > 1) errs.push(`${s.id} 声明了 ${sCodes.length} 个场景编号（每镜一场景，多场景强制拆镜）`);
        const mC = JSON.stringify(s.characterIds ?? []);
        const pC = JSON.stringify(codes.filter((c) => typeOf(c) === 'C'));
        if (mC !== pC) errs.push(`${s.id} characterIds 与登记表解析不一致（重跑 import）`);
        if ((s.environmentId ?? null) !== (sCodes[0] ?? null)) errs.push(`${s.id} environmentId 与分镜表不一致（重跑 import）`);
        const firstPFile = pCodes.length > 0 ? reg.rows.get(pCodes[0]).file : null;
        if ((s.firstFrameAsset ?? null) !== (firstPFile ?? null)) errs.push(`${s.id} firstFrameAsset 与登记表不一致（重跑 import）`);
        if ((s.endFrameDesc ?? undefined) !== p.endFrame) errs.push(`${s.id} endFrameDesc 与分镜表尾帧列不一致（重跑 import）`);
        if (isCheck && s.firstFrameAsset) {
          if (!/-v\d+\.[A-Za-z]+$/.test(s.firstFrameAsset)) errs.push(`${s.id} firstFrameAsset「${s.firstFrameAsset}」缺版本后缀 -vN（换图必改引用，缓存键语义）`);
          if (!existsSync(join(root, s.firstFrameAsset))) errs.push(`${s.id} firstFrameAsset 文件不存在: ${s.firstFrameAsset}`);
        }
        const sec = s.durationFrames / FPS;
        const cap = narrationCap(sec);
        const text = (p.copyRaw ?? '').replace(/（[^）]*）/g, '').replace(/[\s／/]/g, '');
        if (text.length > cap) errs.push(`${s.id} 旁白 ${text.length} 字 > 上限 ${cap}（${sec}s，字数硬表防音画漂移）`);
      });
    }
  }
  if (parsed) {
    const lastEnd = parsed.shots[parsed.shots.length - 1]?.cellEnd;
    if (lastEnd !== totalFrames) errs.push(`分镜表末镜止帧 ${lastEnd} ≠ totalFrames ${totalFrames}`);
    for (const a of parsed.acts) {
      const inAct = shots.filter((s) => s.act === a.act);
      if (inAct.length === 0 || inAct[0].startFrame !== a.startFrame) errs.push(`Act ${a.act} 幕起点与分镜表 ${a.startFrame} 不符`);
      const actSum = inAct.reduce((sum, x) => sum + x.durationFrames, 0);
      if (a.endFrame - a.startFrame !== actSum) errs.push(`Act ${a.act} 幕长 ${a.endFrame - a.startFrame} ≠ Σ ${actSum}`);
    }
  }
  return errs;
}

/* ─── import：storyboard → manifest（一次性） ─── */
function doImport() {
  const parsed = parseStoryboard(storyboardPath);
  if (parsed.shots.length === 0) die('分镜表解析出 0 镜——表格格式可能已变');
  let registry = null;
  if (parsed.strictAssets) {
    registry = parseRegistry();
    if (!registry) die('表头声明了资产外键，但缺 videos/preprod-<unit>/assets/asset-registry.md');
    if (registry.error) die(registry.error);
  }
  let cursor = 0;
  const shots = parsed.shots.map((s) => {
    if (s.cellStart !== cursor) die(`${s.id} 分镜表起帧 ${s.cellStart} 与前镜止帧 ${cursor} 不连续`);
    cursor = s.cellEnd;
    const shot = {
      id: s.id,
      act: s.act,
      title: s.title,
      startFrame: s.cellStart,
      durationFrames: s.durationFrames,
      source: s.source,
    };
    if (parsed.strictInOut) {
      shot.in = s.in ?? 'cut';
      shot.inFrames = s.inFrames ?? INOUT_TRANSITIONS[shot.in].side;
      shot.out = s.out ?? 'cut';
      shot.outFrames = s.outFrames ?? INOUT_TRANSITIONS[shot.out].side;
    } else {
      shot.transition = s.transition ?? 'cut';
    }
    if (parsed.strictAssets) {
      const codes = s.assets ?? [];
      const rows = codes.map((c) => [c, registry.rows.get(c)]);
      const unknown = rows.find(([, r]) => !r);
      if (unknown) die(`${s.id} 资产编号「${unknown[0]}」未登记（asset-registry.md）`);
      const byType = (t) => rows.filter(([, r]) => r.type === t);
      if (byType('S').length > 1) die(`${s.id} 声明了 ${byType('S').length} 个场景编号（每镜一场景，多场景强制拆镜）`);
      shot.characterIds = byType('C').map(([c]) => c);
      shot.environmentId = byType('S')[0]?.[0] ?? null;
      shot.firstFrameAsset = byType('P')[0]?.[1].file ?? null;
      if (s.endFrame) shot.endFrameDesc = s.endFrame;
    }
    return shot;
  });
  const manifest = { film: unit, fps: FPS, totalFrames: cursor, acts: parsed.acts, shots };
  const errs = validate(manifest, parsed, 'import');
  if (errs.length > 0) die(`对账失败 ${errs.length} 处:\n  ${errs.join('\n  ')}`);
  mkdirSync(filmDir, { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  const assetNote = parsed.strictAssets
    ? `（资产列：characterIds×${shots.filter((s) => (s.characterIds ?? []).length > 0).length} / environmentId×${shots.filter((s) => s.environmentId).length} / firstFrameAsset×${shots.filter((s) => s.firstFrameAsset).length} / 尾帧×${shots.filter((s) => s.endFrameDesc).length}）`
    : '';
  console.log(`✅ import: ${shots.length} 镜 / ${parsed.acts.length} 幕 / ${manifest.totalFrames} 帧 → shots-manifest.json${assetNote}`);
}

/* ─── sync：manifest → manifest.ts + registry.ts + routes.tsx ─── */
function doSync() {
  if (!existsSync(manifestPath)) die('shots-manifest.json 不存在——先跑 import');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const shell = readShell();
  const filmDurationExpr = shell ? String(manifest.totalFrames + shell.intro + shell.outro) : 'manifest.totalFrames';
  mkdirSync(join(filmDir, 'shots'), { recursive: true });
  const header = (what) => `/* 由 scripts/shots.mjs sync 生成——勿手改；真源 shots-manifest.json（${what}） */\n`;
  /** 双端显式转场的单元（manifest 每镜带 in/out）走新模板；老单元维持 transition/inbound 旧契约 */
  const inOut = manifest.shots.every((s) => s.in !== undefined && s.out !== undefined);
  const transitionUnion = inOut
    ? INOUT_KINDS.map((k) => `'${k}'`).join(' | ')
    : Object.keys(TRANSITIONS).map((k) => `'${k}'`).join(' | ');
  const tsType = inOut
    ? `{ film: string; fps: number; totalFrames: number; acts: Array<{ act: number; title: string; startFrame: number; endFrame: number }>; shots: Array<{ id: string; act: number; title: string; startFrame: number; durationFrames: number; in: Transition; inFrames: number; out: Transition; outFrames: number; source: string }> }`
    : `{ film: string; fps: number; totalFrames: number; acts: Array<{ act: number; title: string; startFrame: number; endFrame: number }>; shots: Array<{ id: string; act: number; title: string; startFrame: number; durationFrames: number; transition: Transition; source: string; characterIds?: string[]; environmentId?: string | null; firstFrameAsset?: string | null; endFrameDesc?: string }> }`;
  const sideTable = inOut ? INOUT_TRANSITION_SIDE : TRANSITION_SIDE;
  const sideNote = inOut
    ? '/** 转场单侧默认帧数（每镜实际帧数以 manifest 的 inFrames/outFrames 为准）：cut 0 / fade 14 / dipP 12 / dipD 12 */'
    : '/** 转场单侧帧数（总帧 = 2×；cut = 0）：墨洇 20 / 纸翻 18 / 飞白 10。in = 镜首 inbound，out = 下一镜 inbound */';
  writeFileSync(
    join(filmDir, 'shots', 'manifest.ts'),
    header('类型化视图')
      + `export type Transition = ${transitionUnion};\n\n`
      + `${sideNote}\n`
      + `export const TRANSITION_SIDE: Record<Transition, number> = ${JSON.stringify(sideTable, null, 2)};\n\n`
      + `export type Manifest = ${tsType};\n\nexport const manifest: Manifest = ${JSON.stringify(manifest, null, 2)};\n`,
  );
  const imports = manifest.shots.map((s) => `import ${s.id.toUpperCase()} from './${s.id}';`).join('\n');
  const entries = manifest.shots.map((s) => `  ${s.id}: ${s.id.toUpperCase()},`).join('\n');
  writeFileSync(
    join(filmDir, 'shots', 'registry.ts'),
    header('镜组件注册表') + `import type { FC } from 'react';\n${imports}\n\nexport const shotRegistry: Record<string, FC> = {\n${entries}\n};\n`,
  );
  const shotRouteTemplate = inOut
    ? `const shotRoute = (id: string): VideoRoute => {\n  const entry = manifest.shots.find((s) => s.id === id);\n  if (!entry) throw new Error(\`manifest 缺镜 \${id}\`);\n  const Shot = shotRegistry[id];\n  const ShotComposition: FC = () => (\n    <ShotShell in={entry.in} inFrames={entry.inFrames} out={entry.out} outFrames={entry.outFrames} duration={entry.durationFrames}>\n      <Shot />\n    </ShotShell>\n  );\n  return { id: \`${pascal}-\${id}\`, component: ShotComposition, durationInFrames: entry.durationFrames };\n};\n\n`
    : `const shotRoute = (id: string): VideoRoute => {\n  const entry = manifest.shots.find((s) => s.id === id);\n  if (!entry) throw new Error(\`manifest 缺镜 \${id}\`);\n  const next = manifest.shots[manifest.shots.indexOf(entry) + 1];\n  const Shot = shotRegistry[id];\n  const ShotComposition: FC = () => (\n    <ShotShell in={entry.transition} out={next?.transition} duration={entry.durationFrames}>\n      <Shot />\n    </ShotShell>\n  );\n  return { id: \`${pascal}-\${id}\`, component: ShotComposition, durationInFrames: entry.durationFrames };\n};\n\n`;
  writeFileSync(
    join(filmDir, 'routes.tsx'),
    header('视频单元路由')
      + `import type { FC } from 'react';\nimport type { VideoRoute } from '../../src/route';\nimport { ${pascal} } from './${pascal}';\nimport { ${pascal}Audio } from './${pascal}Audio';\nimport { ShotShell } from './components/ShotShell';\nimport { shotRegistry } from './shots/registry';\nimport { manifest } from './shots/manifest';\n\n`
      + shotRouteTemplate
      + `export const ${camel}Routes: VideoRoute[] = [\n  { id: '${pascal}', component: ${pascal}, durationInFrames: ${filmDurationExpr} },\n  { id: '${pascal}Audio', component: ${pascal}Audio, durationInFrames: ${filmDurationExpr} },\n  ...manifest.shots.map((s) => shotRoute(s.id)),\n];\n`,
  );
  rmSync(join(filmDir, 'routes.ts'), { force: true });
  console.log(`✅ sync: manifest.ts + registry.ts + routes.tsx（${manifest.shots.length} 镜）`);
}

/* ─── check：INV-S1/S2/S6 契约探针 ─── */
function doCheck() {
  if (!existsSync(manifestPath)) die('shots-manifest.json 不存在——先跑 import');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const parsed = parseStoryboard(storyboardPath);
  const shell = readShell();
  const filmDurationExpr = shell ? String(manifest.totalFrames + shell.intro + shell.outro) : 'manifest.totalFrames';
  const errs = validate(manifest, parsed);
  for (const s of manifest.shots) {
    if (!existsSync(join(filmDir, s.source))) errs.push(`${s.source} 不存在`);
  }
  const regPath = join(filmDir, 'shots', 'registry.ts');
  if (existsSync(regPath)) {
    const reg = readFileSync(regPath, 'utf8');
    for (const s of manifest.shots) {
      if (!reg.includes(`'./${s.id}'`) || !reg.includes(`${s.id}:`)) errs.push(`registry.ts 缺 ${s.id}（跑 sync 重生成）`);
    }
  }
  const routesPath = join(filmDir, 'routes.tsx');
  if (existsSync(routesPath)) {
    const routes = readFileSync(routesPath, 'utf8');
    // 生成物以 shotRoute(s.id) 模板聚合全部镜级 comp，镜号字面量不在文件内——校验生成器模式本身
    if (!routes.includes(`id: \`${pascal}-\${id}\``)) errs.push(`routes.tsx 缺镜级 comp 前缀 ${pascal}-（跑 sync 重生成）`);
    if (!routes.includes(`component: ${pascal},`)) errs.push(`routes.tsx 缺 film comp ${pascal}（跑 sync 重生成）`);
    if (!routes.includes(`component: ${pascal}Audio,`)) errs.push(`routes.tsx 缺 audio comp ${pascal}Audio（跑 sync 重生成）`);
    if (!routes.includes('...manifest.shots.map((s) => shotRoute(s.id))')) errs.push('routes.tsx 缺 manifest 逐镜遍历（跑 sync 重生成）');
    if (!routes.includes(`durationInFrames: ${filmDurationExpr}`)) errs.push('routes.tsx 缺时长对账（跑 sync 重生成）');
    // 转场透传：分镜表声明了 inbound 列的单元，镜级 comp 必须把 in（本镜 inbound）/out（下一镜 inbound）喂给 ShotShell；
    // 老单元（第 7 列是尾帧/音效散文）维持旧契约，不因共享工具升级而红
    if (parsed.strictInOut) {
      // 双端显式：镜级 comp 必须把本镜 in/inFrames 与 out/outFrames 分别喂给 ShotShell（不再由下一镜推导）
      if (!routes.includes('in={entry.in}')) errs.push('routes.tsx 缺 ShotShell in 透传（跑 sync 重生成）');
      if (!routes.includes('inFrames={entry.inFrames}')) errs.push('routes.tsx 缺 ShotShell inFrames 透传（跑 sync 重生成）');
      if (!routes.includes('out={entry.out}')) errs.push('routes.tsx 缺 ShotShell out 透传（跑 sync 重生成）');
      if (!routes.includes('outFrames={entry.outFrames}')) errs.push('routes.tsx 缺 ShotShell outFrames 透传（跑 sync 重生成）');
      if (!routes.includes('duration={entry.durationFrames}')) errs.push('routes.tsx 缺 ShotShell duration 透传（跑 sync 重生成）');
      if (routes.includes('next?.transition')) errs.push('routes.tsx 仍是旧 inbound 推导（跑 sync 重生成）');
    } else if (parsed.strictTransitions) {
      if (!routes.includes('in={entry.transition}')) errs.push('routes.tsx 缺 ShotShell in 透传（跑 sync 重生成）');
      if (!routes.includes('out={next?.transition}')) errs.push('routes.tsx 缺 ShotShell out 透传（跑 sync 重生成）');
      if (!routes.includes('duration={entry.durationFrames}')) errs.push('routes.tsx 缺 ShotShell duration 透传（跑 sync 重生成）');
    }
  }
  const manifestTsPath = join(filmDir, 'shots', 'manifest.ts');
  if (parsed.strictInOut && existsSync(manifestTsPath)) {
    const mts = readFileSync(manifestTsPath, 'utf8');
    if (!mts.includes('in: Transition')) errs.push('manifest.ts 缺 in 字段（跑 sync 重生成）');
    if (!mts.includes('inFrames: number')) errs.push('manifest.ts 缺 inFrames 字段（跑 sync 重生成）');
    if (!mts.includes('out: Transition')) errs.push('manifest.ts 缺 out 字段（跑 sync 重生成）');
    if (!mts.includes('outFrames: number')) errs.push('manifest.ts 缺 outFrames 字段（跑 sync 重生成）');
    if (!mts.includes('export const TRANSITION_SIDE')) errs.push('manifest.ts 缺 TRANSITION_SIDE（跑 sync 重生成）');
  } else if (parsed.strictTransitions && existsSync(manifestTsPath)) {
    const mts = readFileSync(manifestTsPath, 'utf8');
    if (!mts.includes('transition: Transition')) errs.push('manifest.ts 缺 transition 字段（跑 sync 重生成）');
    if (!mts.includes('export const TRANSITION_SIDE')) errs.push('manifest.ts 缺 TRANSITION_SIDE（跑 sync 重生成）');
  }
  if (errs.length > 0) die(`INV 对账失败 ${errs.length} 处:\n  ${errs.join('\n  ')}`);
  console.log(`✅ check: INV-S1/S2/S6${parsed.strictAssets ? '/S7' : ''}${parsed.strictInOut ? '/S8' : ''} 全绿 —— ${manifest.shots.length} 镜 Σ=${manifest.totalFrames} 帧，与分镜表/幕表/生成物一致${parsed.strictAssets ? '（资产外键/字数硬表/首帧资产已校验）' : ''}${parsed.strictInOut ? '（双端 in/out 与 §3.2 真源表逐镜一致）' : ''}`);
}

switch (cmd) {
  case 'import': doImport(); break;
  case 'sync': doSync(); break;
  case 'check': doCheck(); break;
  default: die('用法: node scripts/shots.mjs <import|sync|check> [--unit <slug>]');
}
