/* The blades that move now, over the painted ones. The rest of the meadow costs nothing. */
import { limitar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import { azar } from '../numeros';
import { CZ, G, N, O, R, TECHO, lejos } from '../suelo';
import type { Caja, Lienzo } from '../tipos';
import {
  CON_BRISA,
  DE_LEJOS,
  MATAS,
  inclinacion,
  trazarViva,
  type Mata,
  type Pinceles,
} from './matas';
import { ponerFlor } from './pintura';
import {
  COLUMNAS,
  CORTA,
  FILAS,
  H_CELDA,
  NADA,
  W_CELDA,
  columnaDe,
  filaDe,
  type Prado,
} from './prado';
import { DE_CORTO, DE_TIERRA, LARGO, PINCELES, TONOS } from './tintas';
import { empuje, llegaA, type Aire, type Ondas, type Pisadas } from './viento';

/** All of them, only the ones that the wind moves, or only the ones that something touches. */
export type Cuales = 'todas' | 'viento' | 'tocadas';
/** Under this wind, or this push, a blade is where it was painted. */
const SE_NOTA = 0.03,
  SE_MUEVE = 0.07;
/** From this far, wider blades; from this far, half of the tufts. */
const LEJOS = 0.8,
  MUY_LEJOS = 0.62;
/** How far in front of somebody the grass covers the feet. */
const TAPA = 13;

export type Vivas = ReturnType<typeof crearVivas>;
export function crearVivas(prado: Prado, pinceles: Pinceles, pisadas: Pisadas, ondas: Ondas) {
  const { X, Y, Z, clase, tono, flujo, variante, talla, giro, flor, celdas } = prado,
    { aX, aY } = pisadas;

  /** `cerca` is how many pixels a unit has. */
  function pintar(ctx: Lienzo, vista: Caja, cerca: number, aire: Aire, cuales: Cuales): void {
    /** One shape for each green: what costs is filling many small ones. */
    const formas = Array.from({ length: DE_TIERRA }, () => new Path2D()),
      aplastadas = new Path2D(),
      conFlor: number[] = [],
      { t } = aire;

    function mover(k: number, mata: Mata, pisada: boolean, enOnda: readonly number[]): void {
      const x = X[k],
        y = Y[k],
        s = aire.sopla(x, y);
      let ux = s * (0.42 + 0.2 * Math.sin(t * 6 + x * 0.045 + y * 0.03)),
        uy = s * 0.12,
        aplasta = 0;
      if (pisada) {
        const g = Math.round((y - O) / G) * N + Math.round((x - O) / G);
        ux += aX[g] * 1.15;
        uy += aY[g] * 0.9;
        aplasta = Math.hypot(aX[g], aY[g]);
      }
      for (const cual of enOnda) {
        const o = ondas.lista()[cual],
          d = lejos(x, y, o.x, o.y),
          w = d > 1 ? empuje(o, d) / d : 0;
        ux += (x - o.x) * w;
        uy += (y - o.y) * w * 0.8;
      }
      const fuerza = Math.abs(ux) + Math.abs(uy);
      if (fuerza < SE_MUEVE) return;
      const corta = clase[k] === CORTA,
        sy = y - Z[k] * CZ,
        e = talla[k],
        cg = Math.cos(giro[k]),
        sg = Math.sin(giro[k]),
        lado = inclinacion(flujo[k]),
        verde = corta ? DE_CORTO : 0,
        // Bent grass shows the light side of its blades.
        claro = tono[k] + (fuerza * 1.5 > 0.35 + azar(k, 17) ? 1 : 0);
      if (aplasta > 0.3 && !corta) {
        aplastadas.moveTo(x + 14, sy - 3);
        aplastadas.ellipse(x, sy - 3, 14, 9, 0, 0, TAU);
      }
      for (const [hx, hy, recto, dy, ancho, suyo] of mata) {
        const dx = recto - lado * dy,
          largo = Math.sqrt(dx * dx + dy * dy) * e,
          a = (dx * cg - dy * sg) * e + ux * largo,
          b = (dx * sg + dy * cg) * e + (uy + Math.min(0.6, ux * ux * 0.4)) * largo,
          // It bends, but it does not get longer.
          m = largo / Math.sqrt(a * a + b * b);
        trazarViva(
          formas[verde + limitar(claro + suyo, 0, TONOS - 1)],
          x + (hx * cg - hy * sg) * e,
          sy + (hx * sg + hy * cg) * e,
          a * m,
          b * m,
          ancho * e,
        );
      }
      if (flor[k] >= 0) conFlor.push(k);
    }

    const [x0, y0, x1, y1] = vista,
      c1 = Math.min(COLUMNAS - 1, columnaDe(x1)),
      f1 = Math.min(FILAS - 1, filaDe(y1 + TECHO * CZ));
    for (let f = Math.max(0, filaDe(y0) - 1); f <= f1; f++)
      for (let c = Math.max(0, columnaDe(x0)); c <= c1; c++) {
        const celda = f * COLUMNAS + c,
          suyas = celdas[celda];
        if (!suyas.length) continue;
        const cx = (c + 0.5) * W_CELDA - R,
          cy = (f + 0.5) * H_CELDA - R,
          pisada = pisadas.celdas[celda] === 1,
          enOnda = ondas.lista().flatMap((o, q) => (llegaA(o, cx, cy) ? [q] : [])),
          tocada = pisada || enOnda.length > 0;
        if (cuales === (tocada ? 'viento' : 'tocadas')) continue;
        if (!tocada && aire.sopla(cx, cy) < SE_NOTA) continue;
        const matas = cerca < LEJOS ? DE_LEJOS : tocada ? MATAS : CON_BRISA;
        for (const k of suyas)
          if (clase[k] !== NADA && (cerca >= MUY_LEJOS || !(k & 1)))
            mover(k, matas[clase[k] === CORTA ? 1 : 0][variante[k]], pisada, enOnda);
      }
    ctx.fillStyle = LARGO[1];
    ctx.fill(aplastadas);
    formas.forEach((forma, k) => {
      ctx.fillStyle = PINCELES[k];
      ctx.fill(forma);
    });
    for (const k of conFlor) ponerFlor(ctx, prado, pinceles, k);
  }

  return {
    pintar,
    /** The tufts in front of whoever walks in the tall grass: they cover the feet. */
    delante(ctx: Lienzo, x: number, y: number, ancho: number): void {
      for (let f = filaDe(y); f <= filaDe(y + TAPA); f++)
        for (let c = columnaDe(x - ancho); c <= columnaDe(x + ancho); c++)
          for (const k of celdas[f * COLUMNAS + c] ?? []) {
            const fuera = Y[k] < y + 1 || Y[k] > y + TAPA || Math.abs(X[k] - x) > ancho;
            if (clase[k] === NADA || fuera) continue;
            const flujoHacia = X[k] < x ? 1 : 3,
              corta = clase[k] === CORTA,
              sy = Y[k] - Z[k] * CZ;
            pinceles.mata(ctx, X[k], sy, corta, tono[k], variante[k], flujoHacia, talla[k] * 0.82);
          }
    },
  };
}
