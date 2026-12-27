/* Rectangles of the screen: what has to be painted again. */
import type { Rect } from './tipos';

export const tocan = (a: Rect, b: Rect): boolean =>
  a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
export function junta(a: Rect, b: Rect): Rect {
  const x = Math.min(a[0], b[0]),
    y = Math.min(a[1], b[1]);
  return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
}
/** Few instead of many: those that touch become one. They are on whole pixels of the canvas. */
export function unir(cajas: readonly Rect[], ancho: number, alto: number, dpr: number): Rect[] {
  const r: Rect[] = [];
  for (const [x, y, w, h] of cajas) {
    if (x > ancho || y > alto || x + w < 0 || y + h < 0) continue;
    const x0 = Math.floor((x - 1) * dpr) / dpr,
      y0 = Math.floor((y - 1) * dpr) / dpr;
    let q: Rect = [
      x0,
      y0,
      Math.ceil((x + w + 1) * dpr) / dpr - x0,
      Math.ceil((y + h + 1) * dpr) / dpr - y0,
    ];
    for (let k = r.length - 1; k >= 0; k--)
      if (tocan(r[k], q)) {
        q = junta(r[k], q);
        r.splice(k, 1);
        k = r.length;
      }
    r.push(q);
  }
  return r;
}
