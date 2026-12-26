/* Stars, and the banks of clouds that are in front of them. Their shapes never change: only their colors. */
import { limitar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import { hash } from '../../floating-islands/engine/suelo';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { css, mezclar, type Color } from './color';
import type { LuzDelDia } from './horas';

/** All in the picture of the sky, that is a little bigger than the window. */
interface Banco {
  readonly p: Path2D;
  readonly claros: Path2D;
  readonly cx: number;
  readonly cima: number;
  readonly base: number;
  readonly al: number;
  readonly cerca: number;
}
/** Middle, foot, width, height and how near: thin ones far away, and a sea of them below. */
const BANCOS = [
  [0.72, 0.3, 0.7, 0.06, 0],
  [0.3, 0.37, 0.62, 0.055, 0],
  [0.56, 0.43, 1.1, 0.09, 0.1],
  [0.9, 0.52, 0.8, 0.17, 0.25],
  [0.05, 0.55, 0.85, 0.2, 0.25],
  [0.45, 0.68, 1.5, 0.16, 0.4],
  [0.97, 0.76, 0.9, 0.24, 0.55],
  [0.01, 0.84, 0.95, 0.28, 0.6],
  [0.3, 0.95, 1.1, 0.24, 0.8],
  [0.72, 0.98, 1.3, 0.28, 0.8],
  [0.02, 1.06, 0.9, 0.26, 1],
  [0.5, 1.09, 1.1, 0.2, 1],
  [0.98, 1.07, 0.9, 0.26, 1],
] as const;

export function pintarEstrellas(g: Lienzo, W: number, H: number): void {
  const n = Math.round((W * H) / 4200);
  for (let k = 0; k < n; k++) {
    const y = hash(k, 2, 42) * H;
    g.globalAlpha = (0.35 + hash(k, 4, 42) * 0.65) * (1 - 0.75 * limitar(y / H - 0.2, 0, 1));
    bola(g, hash(k, 1, 42) * W, y, 0.6 + hash(k, 3, 42) ** 5 * 2, k % 7 ? '#fff6e6' : '#ffd9a8');
  }
  g.globalAlpha = 0.95;
  g.fillStyle = '#fff6e6';
  for (let k = 0; k < n / 30; k++) {
    const x = hash(k, 5, 42) * W,
      y = hash(k, 6, 42) * H * 0.7,
      r = 5 + hash(k, 7, 42) * 7;
    g.beginPath();
    for (let a = 0; a < 8; a++) {
      const m = a % 2 ? r * 0.18 : r;
      g.lineTo(x + Math.cos((a * Math.PI) / 4) * m, y + Math.sin((a * Math.PI) / 4) * m);
    }
    g.fill();
  }
}

export const crearBancos = (W: number, H: number, angosto: boolean): Banco[] =>
  BANCOS.map(([u, v, ancho, alto, cerca], k) =>
    banco(
      k,
      u * W,
      v * H,
      ancho * H * (angosto ? 0.62 : 1),
      alto * H * (angosto ? 0.75 : 1),
      cerca,
    ),
  );
/** Round tops over a base that fades away. */
function banco(k: number, cx: number, base: number, an: number, al: number, cerca: number): Banco {
  const p = new Path2D(),
    claros = new Path2D(),
    n = Math.max(5, Math.round(an / (al * 0.36)));
  let cima = base;
  for (let i = 0; i <= n; i++) {
    const s = i / n,
      x = cx + (s - 0.5) * an + (hash(i, k, 410) - 0.5) * al * 0.3,
      sube =
        Math.sin(Math.PI * limitar(s * 0.92 + 0.04, 0, 1)) ** 0.7 * (0.45 + 0.55 * hash(i, k, 411)),
      r = al * (0.14 + 0.34 * sube),
      y = base - al * 0.62 * sube;
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, TAU);
    p.rect(x - r, y, 2 * r, base - y + al * 0.2);
    cima = Math.min(cima, y - r);
    if (hash(i, k, 412) > 0.25) {
      const m = r * (0.5 + 0.2 * hash(i, k, 413)),
        mx = x + r * 0.1,
        my = y + r * 0.55;
      claros.moveTo(mx + m, my);
      claros.arc(mx, my, m, 0, TAU);
    }
  }
  return { p, claros, cx, cima, base: base + al * 0.2, al, cerca };
}

/** `sx`, `sy` is where the light is, and `H`, how tall the picture is. */
export function pintarBanco(
  g: Lienzo,
  l: LuzDelDia,
  { p, claros, cx, cima, base, al, cerca }: Banco,
  [sx, sy]: readonly [number, number],
  H: number,
): void {
  const lejos = (1 - cerca) * 3,
    k = Math.min(2, Math.floor(lejos)),
    cuerpo = mezclar(l.polvo[k], l.polvo[k + 1], lejos - k);
  const pinta = (color: Color, a: number, hasta: number): CanvasGradient => {
    const f = g.createLinearGradient(0, cima, 0, hasta);
    f.addColorStop(0, css(color, a));
    f.addColorStop(0.45, css(color, a * 0.8));
    f.addColorStop(1, css(color, 0));
    return f;
  };
  const dx = sx - cx,
    dy = Math.min(sy, cima - 40) - cima,
    d = Math.hypot(dx, dy) || 1,
    alSol = limitar(1.25 - Math.hypot(dx, sy - cima) / (H * 1.15), 0.12, 1),
    borde = 1.5 + al * 0.022;
  // First in the color of the light; then the cloud itself, a little further from it.
  g.fillStyle = pinta(l.filo, l.filoA * alSol, cima + (base - cima) * 0.8);
  g.fill(p);
  g.save();
  g.translate((-dx / d) * borde, (-dy / d) * borde);
  g.fillStyle = pinta(cuerpo, 0.42 + l.polvoA * 0.9, base);
  g.fill(p);
  g.fillStyle = pinta(mezclar(cuerpo, l.filo, 0.3 * alSol + 0.04), 0.16, base);
  g.translate((dx / d) * al * 0.05, 0);
  g.fill(claros);
  g.restore();
}
