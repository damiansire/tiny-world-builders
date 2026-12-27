/* What is seen from here, and in which order it is painted: the farthest first. */
import type { Signal } from '@angular/core';
import type { Camara } from './camara';
import type { Cosa } from './cosas';
import { LUZ, nocheEn } from './luz';
import { R, celdaDe } from './malla';
import { celdaDeFila, puntasDe, type Tramo } from './puentes';
import type { Que } from './tallas';
import type { Tapar } from './tapar';
import { dot, type V3 } from './vector';

/** Something that is painted in its turn. */
export interface Turno {
  readonly orden: number;
  /** One of the things that stand, or somebody who moves. */
  readonly cosa?: Cosa;
  /** A hill in front hides a part of it. */
  readonly tapada?: boolean;
  pintar?(): void;
}
/** Somebody who moves by themselves. */
export interface Viva {
  readonly n: V3;
  readonly h: number;
  readonly alto: number;
  /** Nearer than what stands at the same place. */
  readonly mas: number;
  pintar(): void;
  /** The same, but cut by the hills in front. */
  detras(): void;
}
/**
 * Behind a hill, what moves by itself and shows over the hill goes on in its turn: in the picture of the ground
 * it would stand still. A plant only shows its tips, and a waterfall nothing.
 */
const SE_MUEVE: ReadonlySet<Que> = new Set(['puente', 'fuente', 'baliza', 'remache']),
  /** So does what has a light of its own, but only at night: in that picture the night would fall on it. */
  ALUMBRA: ReadonlySet<Que> = new Set(['casa', 'farol']);
const porOrden = (a: Turno, b: Turno): number => a.orden - b.orden;

export type Orden = ReturnType<typeof crearOrden>;
export function crearOrden(cosas: Signal<readonly Cosa[]>, camara: Camara, tapar: Tapar) {
  const { cam, ver, cerca } = camara;
  /** What stands: it only changes with the view or with the world. */
  const fijas = {
    /** Past the rim, but tall enough to peep over it. */
    atras: [] as Turno[],
    delante: [] as Turno[],
    /** Behind a hill, for each step that can hide something. */
    tapadas: [[], [], [], []] as Turno[][],
  };
  let vista = -1,
    de: unknown = null;

  function ordenDe({ h, alto, puente, atras = 0, adelante = 0 }: Cosa, z: number): number {
    // What floats lies flat on the water: a bridge and all the rest go over it, also next to the rim, where the
    // order of a bridge is below 0.
    if (h < 0) return -R;
    // Somebody who gets onto a bridge by its far end has to be in front of it already.
    if (puente && !adelante)
      return (
        Math.min(
          cerca(puente.puente.filas[puente.desde].p),
          cerca(puente.puente.filas[puente.hasta].p),
        ) *
          (R + h) -
        8
      );
    return (R + h + alto * 0.22) * z - atras * Math.sqrt(1 - z * z) * 0.6 + adelante;
  }
  const tapaUnTramo = (tramo: Tramo): boolean =>
    puntasDe(tramo).some((i) => {
      const { p, abajo } = tramo.puente.filas[i];
      return cerca(p) > 0 && tapar.deLugar(p, celdaDeFila(tramo.puente, i), abajo) > 0;
    });
  function mirar(): typeof fijas {
    if (vista === cam.ver && de === cosas()) return fijas;
    vista = cam.ver;
    de = cosas();
    const { atras, delante, tapadas } = fijas,
      { W, H, E, cx, cy } = cam;
    for (const l of [atras, delante, ...tapadas]) l.length = 0;
    for (const cosa of cosas()) {
      const { n, h, alto, pie, puente, bulto, que } = cosa,
        [x, y, z] = ver(n);
      if (z < 0 && (R + h + alto * 1.15) * Math.sqrt(1 - z * z) < R - pie * -z) continue;
      const px = cx + x * (R + h) * E,
        py = cy - y * (R + h) * E,
        m = (alto + bulto + 40) * E * (puente ? 3 : 1);
      if (px < -m || px > W + m || py < -m || py > H + m) continue;
      const orden = ordenDe(cosa, z);
      if (z < 0) {
        atras.push({ orden, cosa });
        continue;
      }
      const k = puente ? 0 : tapar.deLugar(n, cosa.c, h),
        tapada = puente ? tapaUnTramo(puente) : k > 0;
      if (!tapada || SE_MUEVE.has(que) || (ALUMBRA.has(que) && nocheEn(dot([x, y, z], LUZ)) > 0))
        delante.push({ orden, cosa, tapada });
      else
        tapadas[k].push({
          orden,
          cosa: { ...cosa, deDia: true, firma: `${cosa.firma}|deDia` },
        });
    }
    for (const l of [atras, delante, ...tapadas]) l.sort(porOrden);
    return fijas;
  }
  return {
    mirar,
    /** The ones that stand with the ones that move among them. */
    con(vivas: readonly Viva[]): { readonly atras: Turno[]; readonly delante: Turno[] } {
      const { atras, delante } = mirar(),
        detras: Turno[] = [],
        aqui: Turno[] = [];
      for (const v of vivas) {
        const z = cerca(v.n);
        if (z < 0 && (R + v.h + v.alto) * Math.sqrt(1 - z * z) < R) continue;
        const orden = (R + v.h) * z + v.mas,
          tapada = z > 0 && tapar.deLugar(v.n, celdaDe(v.n), v.h) > 0;
        (z < 0 ? detras : aqui).push({
          orden,
          pintar: () => (tapada ? v.detras() : v.pintar()),
        });
      }
      return {
        atras: detras.length ? [...atras, ...detras].sort(porOrden) : atras,
        delante: aqui.length ? [...delante, ...aqui].sort(porOrden) : delante,
      };
    },
  };
}
