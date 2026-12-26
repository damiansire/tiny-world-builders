/* What a seed becomes. It is asked for each plant of the garden, and for the one that is still in the hand. */
import { azar } from './numeros';
import { OBRAS } from './planeta';
import { NIVEL, en, lejos } from './suelo';
import type { Campo, Casa, Especie, Medidas, Planta, Semilla } from './tipos';

const ALTAS: ReadonlySet<Especie> = new Set<Especie>([
  'pino',
  'roble',
  'cerezo',
  'manzano',
  'dorado',
  'sauce',
]);
/** From this height up, only pines. */
const ARRIBA = 40;

/** What grows there, next to the ones that are already there. On a path or under a house, nothing. */
export function brotar(
  { id, x, y, que: querria }: Semilla,
  terreno: Campo,
  { d }: Medidas,
  casas: readonly Casa[],
  vecinas: readonly Planta[],
): Planta | null {
  const z = en(terreno, x, y),
    camino = en(d, x, y);
  if (
    camino < 3 ||
    casas.some((c) => lejos(c.x, c.y, x, y) < c.ancho * 0.56) ||
    OBRAS.some((o) => lejos(o.x, o.y, x, y) < o.r * 0.7)
  )
    return null;
  const suerte = azar(id, 21),
    apretada = vecinas.some((p) => ALTAS.has(p.que) && lejos(p.x, p.y, x, y) < 62),
    orilla =
      Math.min(
        en(terreno, x + 34, y),
        en(terreno, x - 34, y),
        en(terreno, x, y + 28),
        en(terreno, x, y - 28),
      ) < NIVEL;

  function segunElLugar(): Especie {
    if (z < NIVEL - 1) return 'nenufar';
    if (querria && querria !== 'nenufar' && (querria !== 'junco' || orilla)) return querria;
    if (orilla) return suerte < 0.2 && !apretada ? 'sauce' : 'junco';
    if (z > ARRIBA) return apretada ? 'piedra' : 'pino';
    if (casas.some((c) => lejos(c.x, c.y, x, y) < c.ancho * 0.6 + 62)) return 'cantero';
    if (camino < 58) return apretada ? 'arbusto' : 'cerezo';
    if (apretada) return 'arbusto';
    return suerte < 0.4 ? 'roble' : suerte < 0.76 ? 'manzano' : 'dorado';
  }
  let que = segunElLugar();
  // Nothing tall in front of a house: it would hide it.
  if (
    ALTAS.has(que) &&
    casas.some((c) => Math.abs(x - c.x) < c.ancho * 0.72 && y > c.y && y < c.y + 118)
  )
    que = suerte < 0.6 ? 'cantero' : 'arbusto';
  // Another kind is another plant: it grows again.
  return { clave: `s${id}${que}`, id, x, y, que };
}

export function loQueCrece(
  semillas: readonly Semilla[],
  terreno: Campo,
  pasto: Medidas,
  casas: readonly Casa[],
): readonly Planta[] {
  const plantas: Planta[] = [];
  for (const s of semillas) {
    const planta = brotar(s, terreno, pasto, casas, plantas);
    if (planta) plantas.push(planta);
  }
  return plantas;
}
