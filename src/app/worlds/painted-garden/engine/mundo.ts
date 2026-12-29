/**
 * The whole garden: four signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { computed, signal } from '@angular/core';
import { suave } from './contornos';
import { loQueCrece } from './crecer';
import {
  cadaTanto,
  casasCerca,
  cruces,
  crearLagos,
  cuestas,
  deLaPuertaAlCamino,
  dondeSeJuntan,
  enElAgua,
  enSeco,
  loQueMide,
  relieve,
  sinMojar,
  tieneCamino,
} from './derivar';
import { INICIO } from './inicio';
import type { Escrito, Linea, Trazo } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

/** The ground moves in each frame of a pull, and most of the time the same ones are still dry: nothing else moves. */
const mismos = <T>(a: readonly T[], b: readonly T[]): boolean =>
  a.length === b.length && a.every((o, k) => o === b[k]);

/** Each path is smoothed once: drawing a new one leaves the others as they were. */
function crearAlisar(): (t: Trazo) => Linea {
  const ya = new WeakMap<Trazo, Linea>();
  return (t) => {
    let linea = ya.get(t);
    if (!linea) {
      const { id, resto = { de: id, desde: 0 } } = t,
        puntos = t.resto ? t.puntos : suave(t.puntos),
        xs = puntos.map((p) => p[0]),
        ys = puntos.map((p) => p[1]);
      linea = {
        id,
        ...resto,
        puntos,
        caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      };
      ya.set(t, linea);
    }
    return linea;
  };
}

export function crearMundo(inicio: Escrito = INICIO) {
  const alisar = crearAlisar(),
    lagos = crearLagos();

  // --- What the hand writes -------------------------------------------------------------------------
  const tierra = signal(inicio.tierra);
  const camino = signal(inicio.camino);
  const casas = signal(inicio.casas);
  const semillas = signal(inicio.semillas);

  // --- What comes out of it -------------------------------------------------------------------------
  const lineas = computed(() => camino().map(alisar));
  const terreno = computed(() => relieve(tierra(), casas()));
  const agua = computed(() => lagos(terreno()));
  const puentes = computed(() => cruces(lineas(), terreno()));
  const encuentros = computed(() => dondeSeJuntan(lineas()));
  const plazas = computed(() => enSeco(encuentros(), terreno()), { equal: mismos });
  const escalones = computed(() => cuestas(lineas(), terreno(), plazas()));
  const entradas = computed(() => deLaPuertaAlCamino(casas(), lineas()));
  const losas = computed(() => sinMojar(entradas(), terreno()), { equal: mismos });
  const pasto = computed(() => loQueMide(lineas(), plazas(), casas(), losas()));
  const plantas = computed(() => loQueCrece(semillas(), terreno(), pasto(), casas()));
  const faroles = computed(() => cadaTanto(lineas(), terreno(), plazas(), casas(), puentes()));
  const vecinos = computed(() => casas().filter((c) => tieneCamino(c, losas())));
  const guirnaldas = computed(() => casasCerca(casas()));
  const pilotes = computed(() => casas().filter((c) => enElAgua(c, terreno())));

  return {
    tierra,
    camino,
    casas,
    semillas,
    lineas,
    terreno,
    agua,
    puentes,
    plazas,
    escalones,
    losas,
    pasto,
    plantas,
    faroles,
    vecinos,
    guirnaldas,
    pilotes,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      tierra: tierra(),
      camino: camino(),
      casas: casas(),
      semillas: semillas(),
    }),
    volver(f: Escrito): void {
      tierra.set(f.tierra);
      camino.set(f.camino);
      casas.set(f.casas);
      semillas.set(f.semillas);
    },
  };
}
