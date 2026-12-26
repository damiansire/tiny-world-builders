/*
 * The ground is one big painting in four layers: earth, paths, water and grass. It is only painted where
 * something changed, and since every stroke has its chance from its place, the new piece fits in the old one.
 */
import { TAU } from '../../../../drawings/pincel';
import { crearHoja, soltarHoja } from '../lienzo';
import { azar } from '../numeros';
import { CZ, NIVEL, R, TECHO } from '../suelo';
import type { Caja, Lienzo } from '../tipos';
import { pintarAgua, type Orillas } from './capa-agua';
import { pintarCaminos, type Caminos } from './capa-caminos';
import { pintarTierra } from './capa-tierra';
import { crearPinceles, type Pinceles } from './matas';
import { LADO, X0, type Pedazo } from './pedazo';
import { CORTA, NADA, type Prado, type Suelo } from './prado';
import { LARGO } from './tintas';

/** How far from its foot a tuft gets: up and, when it falls over an edge, to any side. If not, the rest is close to it. */
const LARGO_DE_MATA = 41,
  A_LOS_LADOS = 32,
  AL_PIE = 8;

/** Everything that the ground shows. */
export interface PorPintar extends Suelo, Caminos {
  readonly orillas: Orillas | null;
}

/** The flower of a tuft, on top of its blades. */
export function ponerFlor(ctx: Lienzo, p: Prado, pinceles: Pinceles, k: number): void {
  const alto = p.clase[k] === CORTA ? 6 : 15 * p.talla[k],
    y = p.Y[k] - p.Z[k] * CZ - alto;
  pinceles.flor(ctx, p.X[k], y, p.flor[k], azar(k, 15) > 0.5, 0.8 + azar(k, 16) * 0.45);
}

export type Pintura = ReturnType<typeof crearPintura>;
/** `S` is how many pixels each unit has. */
export function crearPintura(S: number, prado: Prado) {
  const hoja = crearHoja(LADO * S, LADO * S),
    { ctx, tela } = hoja,
    pinceles = crearPinceles(S);

  function pintarPasto(suelo: Suelo, { caja: [x0, y0, x1, y1] }: Pedazo, boceto: boolean): void {
    const { X, Y, Z, clase, tono, flujo, variante, talla, giro, flor } = prado,
      [desde, hasta] = prado.entre(
        y0 - LARGO_DE_MATA + NIVEL * CZ,
        y1 + LARGO_DE_MATA + TECHO * CZ,
      );
    for (let k = desde; k < hasta; k++) {
      const x = X[k];
      if (x < x0 - LARGO_DE_MATA || x > x1 + LARGO_DE_MATA) continue;
      prado.mirar(k, suelo);
      if (clase[k] === NADA || (boceto && k & 1)) continue;
      const y = Y[k] - Z[k] * CZ;
      if (y > y1 + LARGO_DE_MATA || y < y0 - (giro[k] ? LARGO_DE_MATA : AL_PIE)) continue;
      if (!giro[k] && (x < x0 - A_LOS_LADOS || x > x1 + A_LOS_LADOS)) continue;
      const e = talla[k] * (boceto ? 1.24 : 1),
        corta = clase[k] === CORTA;
      if (giro[k]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(giro[k]);
        pinceles.mata(ctx, 0, 0, corta, tono[k], variante[k], flujo[k], e);
        ctx.restore();
      } else pinceles.mata(ctx, x, y, corta, tono[k], variante[k], flujo[k], e);
      if (flor[k] >= 0) ponerFlor(ctx, prado, pinceles, k);
    }
  }

  return {
    tela,
    S,
    pinceles,
    /** With `boceto`, half of the tufts and a bit bigger: it is what is seen while the ground is pulled. */
    pintar(que: PorPintar, [ax, ay, bx, by]: Caja, boceto = false): void {
      // In whole pixels: between two pieces no line is left.
      const pixel = (x: number): number =>
          Math.min(tela.width, Math.max(0, Math.round((x - X0) * S))),
        px = pixel(ax),
        py = pixel(ay),
        pw = pixel(bx) - px,
        ph = pixel(by) - py;
      if (pw <= 0 || ph <= 0) return;
      const caja: Caja = [X0 + px / S, X0 + py / S, X0 + (px + pw) / S, X0 + (py + ph) / S],
        [x0, y0, x1, y1] = caja,
        pedazo: Pedazo = {
          caja,
          toca: (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m,
        };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.clearRect(px, py, pw, ph);
      ctx.setTransform(S, 0, 0, S, -X0 * S, -X0 * S);
      ctx.fillStyle = LARGO[1];
      ctx.beginPath();
      ctx.arc(0, 0, R - 5, 0, TAU);
      ctx.fill();
      pintarTierra(ctx, pinceles, que, pedazo);
      pintarCaminos(ctx, pinceles, que, pedazo);
      if (que.orillas) pintarAgua(ctx, que.orillas, que.z, pedazo);
      pintarPasto(que, pedazo, boceto);
      ctx.restore();
    },
    destruir(): void {
      soltarHoja(hoja);
      pinceles.destruir();
    },
  };
}
