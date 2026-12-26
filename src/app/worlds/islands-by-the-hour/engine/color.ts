/* Colors as three numbers, so that two of them can be mixed. */
export type Color = readonly [r: number, g: number, b: number];
export const BLANCO: Color = [255, 255, 255];

/** From '#rrggbb' or '#rgb'. */
export function numeros(c: string): Color {
  const s = c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c,
    parte = (k: number) => parseInt(s.slice(k, k + 2), 16);
  return [parte(1), parte(3), parte(5)];
}
export const css = (c: Color, a = 1): string => `rgba(${c.map(Math.round).join()},${a})`;
export const mezclar = (a: Color, b: Color, u: number): Color => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
];
/** What a light of color `m` leaves of a color. */
export const por = (c: Color, m: Color): Color => [
  (c[0] * m[0]) / 255,
  (c[1] * m[1]) / 255,
  (c[2] * m[2]) / 255,
];
/** Any color that a drawing uses, with how much is seen of it. */
export function leer(c: string): { readonly color: Color; readonly a: number } | null {
  if (c.startsWith('#')) return { color: numeros(c), a: 1 };
  const n = c.startsWith('rgb') ? c.match(/[\d.]+/g)?.map(Number) : null;
  return n ? { color: [n[0], n[1], n[2]], a: n[3] ?? 1 } : null;
}
