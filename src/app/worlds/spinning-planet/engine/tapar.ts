/* What is behind a hill. The ground is flat drawing, so this has to be asked: it does not come out by itself. */
import { computed } from '@angular/core';
import type { Camara } from './camara';
import { CELDAS, R, celda, celdaDe, vecinas } from './malla';
import type { Mundo } from './mundo';
import { ALTURA, HUNDE, escalonDe } from './relieve';
import type { V3 } from './vector';

/** From a foot towards who looks, a hill is looked for from the first one on, in steps smaller than a cell. */
const PRIMERO = 16,
  PASO = 24;
/** The highest hill hides a foot that is next to the rim from this far, in cells. */
const VUELTAS = 9;

export type Tapar = ReturnType<typeof crearTapar>;
export function crearTapar(mundo: Mundo, { cam, ver, desver }: Camara) {
  /** The highest step around each cell. Where nothing is higher, there is nothing to ask. */
  const cerca = computed(() => {
    const tierra = mundo.tierra(),
      m = new Int8Array(CELDAS);
    for (let k = 1; k < ALTURA.length; k++) {
      const ya = new Uint8Array(CELDAS);
      let frente: number[] = [];
      for (let c = 0; c < CELDAS; c++) if (tierra[c] === k) frente.push(c);
      for (const c of frente) ya[c] = 1;
      for (let i = 0; i < VUELTAS && frente.length; i++) {
        const siguiente: number[] = [];
        for (const x of frente)
          for (const v of vecinas[x])
            if (!ya[v]) {
              ya[v] = 1;
              siguiente.push(v);
            }
        frente = siguiente;
      }
      for (let c = 0; c < CELDAS; c++) if (ya[c]) m[c] = k;
    }
    return m;
  });
  /** The step of the ground that hides a foot, or 0. */
  function deLugar(n: V3, c: number, h: number): number {
    const tierra = mundo.tierra(),
      nivel = escalonDe(tierra, c);
    const mayor = cerca()[c];
    if (mayor <= nivel) return 0;
    const [x, y, z] = ver(n),
      r = R + h + 4,
      X = x * r,
      Y = y * r;
    let q = c;
    for (let d = z * r + PRIMERO; ; d += PASO) {
      const l = Math.sqrt(X * X + Y * Y + d * d);
      // Over the highest one there is nothing else to look for.
      if (l - R >= ALTURA[mayor as 0]) return 0;
      q = celdaDe(desver([X / l, Y / l, d / l]), q);
      const k = escalonDe(tierra, q);
      if (k > nivel && ALTURA[k as 0] > l - R) return k;
    }
  }

  /** Of each cell, whether its ground is behind a hill: 0 or 1, and -1 until somebody asks. */
  const ocultas = new Int8Array(CELDAS);
  let vista = -1,
    de: Int8Array | null = null;
  /** It is worked out once for each view, and only for the cells that are asked. */
  function celdas(): (c: number) => boolean {
    const mayor = cerca(),
      tierra = mundo.tierra();
    if (vista !== cam.ver || de !== mayor) {
      vista = cam.ver;
      de = mayor;
      ocultas.fill(-1);
    }
    return (c) => {
      if (ocultas[c] < 0) {
        const nivel = escalonDe(tierra, c),
          z = mayor[c] > nivel ? ver(celda[c])[2] : 0;
        ocultas[c] =
          z > 0 && z < 0.9 && deLugar(celda[c], c, tierra[c] < 0 ? -HUNDE : ALTURA[nivel as 0])
            ? 1
            : 0;
      }
      return ocultas[c] > 0;
    };
  }
  return { deLugar, celdas };
}
