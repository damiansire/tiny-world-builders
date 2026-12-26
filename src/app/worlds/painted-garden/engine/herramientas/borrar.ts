/* Takes away what is seen where the hand goes: plants, houses and pieces of path. */
import { TEXTS } from '../../texts';
import { cosaEn, seAlcanza, type Punta } from '../apuntar';
import type { Cosa } from '../cosas';
import { pasaCerca } from '../contornos';
import { siguiente } from '../sitio';
import { NIVEL, en, lejos } from '../suelo';
import type { Linea, Punto, Resto, Trazo } from '../tipos';
import { BORRA, DE_CAMINO, anillo, type Dicho, type Herramienta, type Taller } from './herramienta';

/** A piece of path that has fewer points goes away too. */
const MINIMO = 6;
/** The hand of a tap shakes: closer than this to where it went down, in pixels, it takes only one thing. */
const TIEMBLA_PX = 18;

export function crearBorrar({ mundo, vista }: Taller): Herramienta {
  const { camino, casas, lineas, semillas, terreno } = mundo;
  /** Where the hand went and is not erased yet. */
  let pasos: Punta[] = [],
    trazo: { readonly desde: Punta; esToque: boolean; tomo: boolean } | null = null;

  /** What stands there: the one in front or, when nothing does, the plants of the ring. A building stays, and hides. */
  function enPie(cosas: readonly Cosa[], q: Punta): readonly Cosa[] {
    const o = cosaEn(cosas, q);
    if (o) return [o];
    return cosas.filter((c) => c.tipo === 'planta' && lejos(c.x, c.y, q.x, q.y) < BORRA);
  }
  const hayCamino = ({ x, y }: Punta): boolean => lineas().some((l) => pasaCerca(l, x, y, BORRA));

  /** What is left of a path: each piece that is out of all the circles. */
  function trozos({ de, desde, puntos }: Linea, cortes: readonly Punta[]) {
    const partes: { readonly puntos: Punto[]; readonly resto: Resto }[] = [],
      obras = vista.cosas().filter((c) => c.tipo === 'obra');
    let sigue = false;
    puntos.forEach((p, k) => {
      const queda = !cortes.some(({ x, y }) => lejos(...p, x, y) < BORRA);
      if (queda && !sigue) partes.push({ puntos: [], resto: { de, desde: desde + k } });
      if (queda) partes[partes.length - 1].puntos.push(p);
      sigue = queda;
    });
    // Nobody could take away a piece that is whole behind a building or a hill.
    return partes.filter(
      (w) =>
        w.puntos.length >= MINIMO && w.puntos.some((p) => seAlcanza(obras, terreno(), p, BORRA)),
    );
  }
  function cortarCamino(cortes: readonly Punta[]): void {
    const enteros = new Map(lineas().map((l) => [l.id, l]));
    let id = siguiente(camino());
    const quedan = camino().flatMap((t): readonly Trazo[] => {
      const linea = enteros.get(t.id);
      if (!linea || !cortes.some((q) => pasaCerca(linea, q.x, q.y, BORRA))) return [t];
      return trozos(linea, cortes).map((w, k) => ({ id: k ? id++ : t.id, ...w }));
    });
    for (const { x, y } of cortes) {
      const sy = vista.seVe(x, y);
      vista.motas.polvo(x, sy, 4, DE_CAMINO);
      if (en(terreno(), x, y) < NIVEL) vista.motas.gotas(x, sy, 4);
    }
    camino.set(quedan);
  }
  /** All the way of a frame at once: each list is written one time, however fast the hand goes. */
  function borrar(): void {
    if (!trazo) return;
    const { desde } = trazo,
      cortes: Punta[] = [],
      fuera = new Set<Cosa>();
    trazo.esToque &&= pasos.every(
      ({ px, py }) => Math.hypot(px - desde.px, py - desde.py) < TIEMBLA_PX,
    );
    let cosas = vista.cosas();
    // While it is a tap that took something, the rest of the way waits. If it was a stroke, nothing was lost.
    while (pasos.length && !(trazo.esToque && trazo.tomo)) {
      const q = pasos.shift()!,
        tocadas = enPie(cosas, q);
      if (tocadas.length) cosas = cosas.filter((c) => c.tipo === 'obra' || !tocadas.includes(c));
      else if (hayCamino(q)) cortes.push(q);
      else continue;
      for (const o of tocadas) fuera.add(o);
      trazo.tomo = true;
    }
    if (cortes.length) cortarCamino(cortes);
    const plantas = new Set<number>(),
      sinCasa = new Set<number>();
    for (const o of fuera)
      if (o.tipo === 'planta') plantas.add(o.id);
      else if (o.tipo === 'casa') sinCasa.add(o.casa.id);
    if (plantas.size) semillas.update((l) => l.filter((s) => !plantas.has(s.id)));
    if (sinCasa.size) casas.update((l) => l.filter((c) => !sinCasa.has(c.id)));
  }

  return {
    pasa(q) {
      vista.pisadas.pisar(q.x, q.y, 34, 0.7);
      trazo ??= { desde: q, esToque: true, tomo: false };
      pasos.push(q);
    },
    avanza: borrar,
    suelta: borrar,
    olvida() {
      pasos = [];
      trazo = null;
    },
    marca(ctx, { x, y }) {
      anillo(ctx, x, vista.seVe(x, y), BORRA + 1, true, true);
    },
    muestra(_ctx, q): Dicho | null {
      if (trazo?.esToque && trazo.tomo) return null;
      const o = enPie(vista.cosas(), q).at(-1);
      if (o?.tipo === 'casa') return [TEXTS.erase.house];
      if (o?.tipo === 'planta') return [TEXTS.plants[o.que]];
      return !o && hayCamino(q) ? [TEXTS.erase.path] : null;
    },
  };
}
