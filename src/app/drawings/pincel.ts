/** What the drawings on a canvas share: the ink of the journey and how a shape is outlined with it. */

export type Lienzo = CanvasRenderingContext2D;

export const TINTA = '#2b1b33';
export const TAU = Math.PI * 2;

export function escalon(desde: number, hasta: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - desde) / (hasta - desde)));
  return t * t * (3 - 2 * t);
}

/** Arrives a little too far and comes back. */
export function salePasado(t: number): number {
  const c = 1.70158;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

/** Some color between two, both as `#rrggbb`: `t` goes from 0 to 1. */
export function mezclarColor(a: string, b: string, t: number): string {
  const de = (c: string): number[] => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)),
    hasta = de(b);
  return `rgb(${de(a)
    .map((v, k) => Math.round(v + (hasta[k] - v) * t))
    .join(',')})`;
}

/** The shape that is open now, with ink around and its color inside. */
export function figura(ctx: Lienzo, relleno: string, ancho = 2.6): void {
  ctx.lineWidth = ancho;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = relleno;
  ctx.fill();
}

export function bola(ctx: Lienzo, x: number, y: number, r: number, relleno: string): void {
  ctx.fillStyle = relleno;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function poligono(ctx: Lienzo, puntos: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  for (const [x, y] of puntos) ctx.lineTo(x, y);
  ctx.closePath();
}
