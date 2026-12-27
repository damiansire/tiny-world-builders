/*
 * Erase: it takes what is seen under the hand, one thing for each touch, and the whole stroke takes only things
 * like the first one. A house does not go with a path.
 */
import { TEXTS } from '../../texts';
import { tam } from '../camara';
import { altoDelPuente } from '../pliegues';
import { ROJA, tintaDeCasa } from '../tinta';
import type { Punto, Tramo } from '../tipos';
import { planoEn } from './casa';
import {
  piezaEn,
  temblor,
  type Dicho,
  type Herramienta,
  type Punta,
  type Taller,
} from './herramienta';

const T = TEXTS.erase;
/** How near the hand a step of a path goes. */
const CERCA = 44;
type Cosa =
  | { readonly que: 'casa' | 'planta'; readonly id: number }
  | { readonly que: 'camino'; readonly pasos: readonly Punto[] };

export function crearBorrar(taller: Taller): Herramienta {
  const { mundo, vista } = taller,
    { casas, camino, semillas, abierto } = mundo;
  let solo: Cosa['que'] | null = null,
    /** Where it last took something: a hand that trembles there does not want what was behind. */
    ida: Punta | null = null;
  const sinCasas = new Set<number>(),
    sinSemillas = new Set<number>(),
    sinPasos = new Set<Punto>();

  function senda(x: number, z: number): Cosa | null {
    const pasos = camino().flatMap((t) =>
      t.puntos.filter((p) => Math.hypot(p[0] - x, p[1] - z) < CERCA),
    );
    return pasos.length ? { que: 'camino', pasos } : null;
  }
  /** On the flat page there is only ink. */
  function marcaEn(q: Punta): Cosa | null {
    const casa = planoEn(taller, q);
    if (casa) return { que: 'casa', id: casa.id };
    const { camara } = vista;
    let brote: Cosa | null = null,
      cerca = 1;
    for (const { id, x, z } of semillas()) {
      const [u, v] = camara.pr(x, z, q.h),
        s = tam(z) * camara.cam.Z,
        d = Math.hypot((q.X - u) / (26 * s), (q.Y - v + 10 * s) / (24 * s));
      if (d < cerca) [brote, cerca] = [{ que: 'planta', id }, d];
    }
    return brote ?? senda(q.x, q.z);
  }
  /** What there is under the hand. What nobody wrote is not taken, and hides what is behind. */
  function cosaEn(q: Punta): Cosa | null {
    if (!abierto()) return marcaEn(q);
    // The path is seen through the air between two things, and wins to what is only beside the hand.
    const p = vista.sobre(q.X, q.Y, ['banderines']) ?? null,
      suelo = p ? null : senda(q.x, q.z);
    if (suelo) return suelo;
    const o = p ?? piezaEn(taller, q, ['casa', 'planta'], ['banderines']);
    switch (o?.tipo) {
      case 'casa':
        return { que: 'casa', id: o.casa.id };
      case 'planta':
        return { que: 'planta', id: o.semilla };
      case 'escalera':
        return senda(o.escalera.x, o.escalera.z);
      case 'puente':
      case 'baranda': {
        const { puente } = o,
          lejos = puente.puntos.map(([x, z], k) => {
            const [X, Y] = vista.camara.pr(x, z, altoDelPuente(puente, k));
            return Math.hypot(X - q.X, Y - q.Y);
          });
        return senda(...puente.puntos[lejos.indexOf(Math.min(...lejos))]);
      }
      default:
        return null;
    }
  }

  /** What is left of a path without some of its steps. */
  function partir(t: Tramo): Tramo[] {
    if (!t.puntos.some((p) => sinPasos.has(p))) return [t];
    const partes: Punto[][] = [[]];
    for (const p of t.puntos)
      if (sinPasos.has(p)) partes.push([]);
      else partes[partes.length - 1].push(p);
    return partes.filter((l) => l.length > 1).map((puntos) => ({ puntos }));
  }
  return {
    porEncima: true,
    sigue(q): Dicho {
      const quieta = ida && Math.hypot(q.X - ida.X, q.Y - ida.Y) < temblor(q);
      let c = quieta ? null : cosaEn(q);
      // A path that is being erased goes on behind a tree.
      if (solo === 'camino' && !quieta && c?.que !== solo) c = senda(q.x, q.z);
      if (c && (solo ??= c.que) === c.que) {
        ida = q;
        if (c.que === 'camino') for (const p of c.pasos) sinPasos.add(p);
        else (c.que === 'casa' ? sinCasas : sinSemillas).add(c.id);
      }
      return [solo ? T[solo] : T.none];
    },
    suelta({ x, z }) {
      if (!solo) return [T.none, true];
      if (sinCasas.size) casas.update((l) => l.filter((c) => !sinCasas.has(c.id)));
      if (sinSemillas.size) semillas.update((l) => l.filter((s) => !sinSemillas.has(s.id)));
      if (sinPasos.size) camino.update((l) => l.flatMap(partir));
      if (abierto()) vista.aire.soltar(x, z, vista.alto(x, z), ['#fff6e4', '#e6d6b6'], 10);
      return true;
    },
    olvida() {
      solo = ida = null;
      sinCasas.clear();
      sinSemillas.clear();
      sinPasos.clear();
    },
    asoma(q) {
      const c = cosaEn(q);
      return c && [T[c.que]];
    },
    tinta(c, P) {
      c.strokeStyle = ROJA;
      c.lineCap = 'round';
      c.lineWidth = 5;
      c.beginPath();
      const cruz = (x: number, z: number, r: number): void => {
        const [u, v] = P(x, z, vista.alto(x, z));
        c.moveTo(u - r, v - r * 0.6);
        c.lineTo(u + r, v + r * 0.6);
        c.moveTo(u + r, v - r * 0.6);
        c.lineTo(u - r, v + r * 0.6);
      };
      for (const p of sinPasos) cruz(...p, 11);
      for (const s of semillas()) if (sinSemillas.has(s.id)) cruz(s.x, s.z, 13);
      c.stroke();
      for (const o of casas())
        if (sinCasas.has(o.id)) tintaDeCasa(c, P, o, vista.alto(o.x, o.z), ROJA);
    },
  };
}
