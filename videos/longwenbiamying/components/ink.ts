/**
 * 纸墨工具：把 `brand/tokens` 的 hex 转成带透明度的 rgba 字符串。
 *
 * 场景里禁止内联色值（task-3 验收：无内联 hex），需要半透明墨/纸/朱时一律走这里，
 * 保证颜色仍然只有一个来源（`brand/tokens.ts` → `motion-tokens.ts` 的 `C`）。
 */
export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
