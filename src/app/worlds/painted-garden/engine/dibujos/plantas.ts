/* Every plant, on its feet at (0, 0). `cual` makes each one a bit different from the next. */
import { TAU, TINTA, bola } from '../../../../drawings/pincel';
import { azar } from '../numeros';
import { CP } from '../suelo';
import type { Especie, Lienzo } from '../tipos';
import { dibujarPino, dibujarSauce } from './arboles';
import { dibujarCantero, dibujarJunco, dibujarNenufar, dibujarPiedra } from './bajas';
import { RAMPAS, copa, redonda, tronco } from './copa';
import { SX, SY, ovalo } from './solido';

interface Dibujo {
  /** How high its crown is, and how wide. */
  readonly alto: number;
  readonly radio: number;
  dibujar(ctx: Lienzo, cual: number): void;
  /** It throws a small shadow, at its feet. */
  readonly baja?: boolean;
  /** It floats: it has no shadow and the wind does not move it. */
  readonly enAgua?: boolean;
}
/** How many different ones there are of each kind. */
export const VARIEDADES = 4;

export const PLANTAS: Readonly<Record<Especie, Dibujo>> = {
  manzano: {
    alto: 60,
    radio: 44,
    dibujar(ctx, cual) {
      tronco(ctx, 7, 34);
      copa(ctx, redonda(cual, 46, 56), RAMPAS.manzano, cual * 13 + 1);
      for (let k = 0; k < 9; k++) {
        const a = azar(k, cual, 41) * TAU,
          d = 0.25 + azar(k, cual, 42) * 0.62,
          x = Math.cos(a) * 42 * d,
          y = -58 + Math.sin(a) * 34 * d;
        bola(ctx, x, y, 5.6, TINTA);
        bola(ctx, x, y, 4.3, '#e0364f');
        bola(ctx, x - 1.4, y - 1.5, 1.4, '#ffb3a8');
      }
    },
  },
  roble: {
    alto: 66,
    radio: 56,
    dibujar(ctx, cual) {
      tronco(ctx, 9, 36, '#7d5a44');
      copa(ctx, redonda(cual, 60, 62, 7), RAMPAS.roble, cual * 17 + 2, { hoja: 3.9 });
    },
  },
  cerezo: {
    alto: 62,
    radio: 50,
    dibujar(ctx, cual) {
      tronco(ctx, 7, 38, '#6d4748', 3);
      const hojas = { hoja: 3.1, espesura: 1.25 };
      copa(ctx, redonda(cual + 2, 54, 60), RAMPAS.cerezo, cual * 19 + 3, hojas);
    },
  },
  dorado: {
    alto: 58,
    radio: 42,
    dibujar(ctx, cual) {
      tronco(ctx, 6, 36, '#6d4c48');
      copa(ctx, redonda(cual + 4, 46, 56), RAMPAS.dorado, cual * 23 + 4);
    },
  },
  arbusto: {
    alto: 18,
    radio: 24,
    baja: true,
    dibujar(ctx, cual) {
      const e = 0.9 + azar(cual, 51) * 0.3;
      copa(
        ctx,
        [
          [-13 * e, -9, 11],
          [12 * e, -8, 12],
          [e, -16, 14],
          [0, -5, 11],
        ],
        RAMPAS.arbusto,
        cual * 29 + 5,
        { hoja: 3 },
      );
      if (cual % 2 === 0) return;
      for (let k = 0; k < 6; k++) {
        const x = (azar(k, cual, 52) - 0.5) * 34,
          y = -10 + (azar(k, cual, 53) - 0.5) * 20;
        bola(ctx, x, y, 3, cual % 3 ? '#ff9fcf' : '#fff3d6');
        bola(ctx, x, y, 1.2, '#ffb52e');
      }
    },
  },
  pino: { alto: 96, radio: 34, dibujar: dibujarPino },
  sauce: { alto: 74, radio: 54, dibujar: dibujarSauce },
  junco: { alto: 34, radio: 12, baja: true, dibujar: dibujarJunco },
  nenufar: { alto: 2, radio: 20, enAgua: true, dibujar: dibujarNenufar },
  cantero: { alto: 16, radio: 22, baja: true, dibujar: dibujarCantero },
  piedra: { alto: 16, radio: 20, baja: true, dibujar: dibujarPiedra },
};

/** What a plant throws on the ground. Its color is the one that `ctx` has. */
export function sombraDePlanta(ctx: Lienzo, que: Especie): void {
  const { alto, radio: r, baja, enAgua } = PLANTAS[que];
  if (enAgua) return;
  if (baja) {
    ovalo(ctx, 5, 3, r * 1.08, r * 0.66);
    ctx.fill();
    return;
  }
  if (que === 'pino') {
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.quadraticCurveTo(0, 32, 26, 14);
    ctx.lineTo(alto * SX * 1.25, alto * SY * 1.25);
    ctx.lineTo(16, -20);
    ctx.quadraticCurveTo(-14, -26, -26, 10);
    ctx.fill();
    return;
  }
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(alto * SX, alto * SY);
  ctx.stroke();
  const x = (alto + 14) * SX,
    y = (alto + 14) * SY;
  ctx.beginPath();
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU,
      px = x + Math.cos(a) * r * 0.7,
      py = y + Math.sin(a) * r * 0.56;
    ctx.moveTo(px + r * 0.44, py);
    ctx.arc(px, py, r * 0.44, 0, TAU);
  }
  ctx.fill();
  // Light comes through the leaves: the shadow has holes.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = 0.55;
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4 + r,
      d = r * (0.25 + 0.13 * k);
    ovalo(
      ctx,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * CP,
      3.5 + (k % 3) * 1.8,
      3 + (k % 2) * 1.4,
      a,
    );
    ctx.fill();
  }
  ctx.restore();
}
