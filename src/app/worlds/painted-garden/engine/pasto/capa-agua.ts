/* The third layer: the water, with the sand around it and the shade of its far bank. */
import { curva } from '../contornos';
import { azar } from '../numeros';
import { CZ, N, NIVEL } from '../suelo';
import type { Agua, Campo, Lienzo } from '../tipos';
import { LADO, X0, muestrasDe, type Pedazo } from './pedazo';
import { TIERRA } from './tintas';

/** The lines of the water, already as shapes. */
export interface Orillas {
  readonly borde: Path2D;
  /** The same one, a bit higher: the earth of the bank. */
  readonly ribera: Path2D;
  readonly media: Path2D;
  readonly honda: Path2D;
  /** Everything but the water, a bit lower: the shade that the bank throws on it. */
  readonly sombra: Path2D;
}
export function trazarOrillas({ orilla, media, honda }: Agua): Orillas | null {
  if (!orilla.length) return null;
  const dy = -NIVEL * CZ,
    sombra = curva(orilla, dy + 9);
  sombra.rect(X0, X0, LADO, LADO);
  return {
    borde: curva(orilla, dy),
    ribera: curva(orilla, dy - 6),
    media: curva(media, dy + 2),
    honda: curva(honda, dy + 3),
    sombra,
  };
}

export function pintarAgua(ctx: Lienzo, o: Orillas, z: Campo, pedazo: Pedazo): void {
  if (!hayAgua(z, pedazo)) return;
  ctx.lineJoin = 'round';
  ctx.fillStyle = TIERRA[1];
  ctx.fill(o.ribera);
  ctx.strokeStyle = TIERRA[2];
  ctx.lineWidth = 7;
  ctx.stroke(o.ribera);
  ctx.strokeStyle = '#ecd9ab';
  ctx.lineWidth = 11;
  ctx.stroke(o.borde);
  ctx.save();
  ctx.fillStyle = '#74cdc6';
  ctx.fill(o.borde);
  ctx.clip(o.borde);
  ctx.fillStyle = '#55b6c0';
  ctx.fill(o.media);
  ctx.fillStyle = '#3f9db2';
  ctx.fill(o.honda);
  ctx.fillStyle = 'rgba(36,84,120,.34)';
  ctx.fill(o.sombra, 'evenodd');
  ctx.strokeStyle = '#e9f8ea';
  ctx.lineWidth = 5;
  ctx.stroke(o.borde);
  pintarReflejos(ctx, pedazo);
  ctx.restore();
}
function hayAgua(z: Campo, pedazo: Pedazo): boolean {
  const { i0, i1, j0, j1 } = muestrasDe(pedazo);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) if (z[j * N + i] < NIVEL + 6) return true;
  return false;
}
/** Short lines, always the same ones in the same place. */
function pintarReflejos(ctx: Lienzo, { caja: [x0, y0, x1, y1] }: Pedazo): void {
  const W = 44,
    H = 13;
  ctx.lineCap = 'round';
  for (let j = Math.floor(y0 / H) - 1; j * H < y1 + H; j++)
    for (let i = Math.floor(x0 / W) - 1; i * W < x1 + W; i++) {
      const a = azar(i, j, 31),
        b = azar(i, j, 32);
      if (a < 0.52) continue;
      const x = i * W + b * 40,
        y = j * H + a * 9,
        largo = 5 + b * 13;
      ctx.strokeStyle = a > 0.8 ? 'rgba(233,248,234,.6)' : 'rgba(150,222,214,.55)';
      ctx.lineWidth = 1.6 + a;
      ctx.beginPath();
      ctx.moveTo(x - largo, y);
      ctx.quadraticCurveTo(x, y - 2.4, x + largo, y);
      ctx.stroke();
    }
}
