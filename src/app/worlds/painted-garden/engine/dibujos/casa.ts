/* A house seen from this camera. It is made of pieces that arrive one by one, from the ground up. */
import { limitar } from '../../../../drawings/azar';
import { poligono } from '../../../../drawings/pincel';
import { azar, salta } from '../numeros';
import { PISO, ZOCALO, fondoDe, radioDe } from '../porte';
import { CP, CZ } from '../suelo';
import type { Caja, Casa, Lienzo, Punto } from '../tipos';
import { piezasDeCaja } from './casa-caja';
import { piezasDeHongo } from './casa-hongo';
import type { Pieza } from './pared';
import { SX, SY, envolver, girar, ovalo } from './solido';

/** Between the arrival of one piece and the next, and what each one takes. In seconds. */
const ENTRE_PIEZAS_S = 0.055,
  TARDA_S = 0.44;

/** What is known of a house without drawing it, looked up once for each one. */
export function crearCasas() {
  const ya = new WeakMap<Casa, readonly Pieza[]>();
  function piezas(c: Casa): readonly Pieza[] {
    let p = ya.get(c);
    if (!p) ya.set(c, (p = c.estilo === 'hongo' ? piezasDeHongo(c) : piezasDeCaja(c)));
    return p;
  }
  return {
    /** How long it takes to put itself together, in seconds. */
    tarda: (c: Casa): number => piezas(c).length * ENTRE_PIEZAS_S + TARDA_S,
    /** Where the smoke comes out, from the middle of its floor. */
    chimenea(c: Casa): Punto {
      const { x, y } = piezas(c).find((p) => p.humo)!;
      return [x, y - 12];
    },
    /** `edad` is how long ago it began to put itself together, in seconds. */
    dibujar(ctx: Lienzo, c: Casa, edad = Infinity): void {
      piezas(c).forEach((pieza, k) => {
        const p = limitar((edad - k * ENTRE_PIEZAS_S) / TARDA_S, 0, 1);
        if (p <= 0) return;
        if (p >= 1) {
          pieza.dibujar(ctx);
          return;
        }
        const { x, y } = pieza,
          falta = pieza.quieta ? 0 : 1 - salta(p),
          suya = azar(k, c.id, 9) - 0.5;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, p * 3);
        ctx.translate(x + suya * 170 * falta, y - 150 * falta);
        ctx.rotate(suya * 2.2 * falta);
        ctx.scale(1 + falta * 0.25, 1 + falta * 0.25);
        ctx.translate(-x, -y);
        pieza.dibujar(ctx);
        ctx.restore();
      });
    },
  };
}
export type Casas = ReturnType<typeof crearCasas>;

/** What a house throws on the ground. Its color is the one that `ctx` has. */
export function sombraDeCasa(ctx: Lienzo, { ancho, pisos, estilo, giro }: Casa): void {
  const P = girar(giro),
    alto = pisos * PISO + ZOCALO;
  if (estilo === 'hongo') {
    const r = radioDe(ancho),
      gorro = r + 20,
      cima = alto + (34 + ancho * 0.2) * 0.6;
    ovalo(ctx, 0, 0, r + 12);
    ctx.fill();
    poligono(ctx, [
      [-r * 0.6, r * CP * 0.6],
      [alto * SX - r * 0.6, alto * SY + r * CP * 0.6],
      [alto * SX + r * 0.7, alto * SY - r * CP * 0.6],
      [r * 0.6, -r * CP * 0.6],
    ]);
    ctx.fill();
    ovalo(ctx, alto * SX, alto * SY, gorro);
    ctx.fill();
    ovalo(ctx, cima * SX, cima * SY, gorro * 0.72);
    ctx.fill();
    return;
  }
  const a = ancho / 2,
    b = fondoDe(ancho) / 2,
    gema = estilo === 'gema',
    techo = gema ? 40 + ancho * 0.17 : 26 + ancho * 0.16,
    puntos: Punto[] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      puntos.push(
        P.sombra(x * (a + 8), y * (b + 8), 0),
        P.sombra(x * (a + 12), y * (b + 12), alto),
        gema
          ? P.sombra(x * a * 0.45, y * b * 0.45, alto + techo)
          : P.sombra(x * (a + 12), 0, alto + techo),
      );
  poligono(ctx, envolver(puntos));
  ctx.fill();
}

/** The room that its picture needs, from the middle of its floor. */
export function cajaDeCasa({ ancho, pisos }: Casa): Caja {
  const media = ancho * 0.78 + 34;
  return [-media, -(pisos * PISO + ancho * 0.3 + 95) * CZ - ancho * 0.42, media, ancho * 0.5 + 24];
}
