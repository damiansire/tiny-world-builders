/*
 * The pieces that stand on the page. The world says which ones there are; here they stand up when they are
 * new, fold when they are gone, and shake when something brushes them.
 */
import { azar, limitar } from '../../../drawings/azar';
import { escalon, salePasado } from '../../../drawings/pincel';
import { nivel } from './campo';
import { tumba } from './camara';
import { armando, loQueTarda, type Apertura } from './dibujo-casa';
import { enCaja } from './lineas';
import { FIJAS, TOPE } from './pagina';
import { soltar, type Recorte } from './papel';
import {
  dibujarBanderines,
  dibujarBaranda,
  dibujarEscalera,
  dibujarPuente,
  type Pliegue,
} from './pliegues';
import type { Recortes } from './recortes';
import { alturaDe } from './suelo';
import type { Capa } from './hoja';
import type { Campo, Hojas, Linea, Papel, Pieza, Punto, Rect } from './tipos';

interface Animacion {
  readonly de: number;
  /** 1 stands up, and 0 folds and goes. */
  readonly a: 0 | 1;
  readonly t0: number;
  readonly dura: number;
  /** A house that already had these floors. */
  readonly desde?: number;
}
export interface Loma {
  readonly nivel: number;
  readonly lineas: readonly Linea[];
}
/** What the hills in front leave of a piece, as it is seen from one place. */
export interface Asomada {
  readonly desde: readonly unknown[];
  img: HTMLCanvasElement | null;
}
/** What is folded, painted for a size and for a place of the camera. */
export interface Horneado extends Capa {
  readonly e: number;
  readonly x: number;
  /** Between which heights it is. */
  readonly bajo: number;
  readonly alto: number;
}
export interface DePie {
  p: Pieza;
  /** From 0, folded, to 1, standing. */
  o: number;
  h: number;
  readonly talla: number;
  /** Its picture, or how it is folded in the space of the page. */
  recorte: Recorte | null;
  readonly pliegue: Pliegue | null;
  horneado: Horneado | null;
  anim: Animacion | null;
  armando: Apertura | null;
  sube: { readonly de: number; readonly t0: number } | null;
  /** It shakes: for how long, how much it leans now, and how strong it was. */
  mece: { t: number; a: number; readonly fuerza: number } | null;
  /** The sheets in front of it that hide its feet: only the part that is near. */
  delante: readonly Loma[];
  asoma: Asomada | null;
  pantalla: Rect;
}

function pliegueDe(p: Pieza): Pliegue | null {
  switch (p.tipo) {
    case 'puente':
      return dibujarPuente(p.puente);
    case 'baranda':
      return dibujarBaranda(p.puente);
    case 'escalera':
      return dibujarEscalera(p.escalera);
    case 'banderines':
      return dibujarBanderines(p.banderin);
    default:
      return null;
  }
}

/**
 * What is folded on the page is painted in its exact place. A stair that moves a bit keeps its name and does not
 * fold again, but its picture is of the old place.
 */
function dibujo(p: Pieza): string {
  switch (p.tipo) {
    case 'puente':
    case 'baranda':
      return JSON.stringify(p.puente);
    case 'escalera':
      return JSON.stringify(p.escalera);
    case 'banderines':
      return JSON.stringify(p.banderin);
    default:
      return '';
  }
}

export function crearPiezas(
  ahora: () => number,
  recortes: Recortes,
  quieto: () => boolean,
  alPlegarse: (casa: DePie) => void,
) {
  const todas = new Map<string, DePie>();
  let orden: DePie[] = [],
    brisa = 3;

  /** Its picture. A building that is still loading has none. */
  function recorteDe(p: Pieza): Recorte | null {
    switch (p.tipo) {
      case 'obra':
        return recortes.obra(p.obra);
      case 'casa':
        return recortes.casa(p.casa);
      case 'planta':
        return recortes.planta(p.planta, p.semilla);
      case 'cima':
        return recortes.cima(p.ancho);
      case 'farol':
        return recortes.farol();
      case 'fuente':
        return recortes.fuente();
      default:
        return null;
    }
  }
  function nueva(p: Pieza): DePie {
    return {
      p,
      o: 1,
      h: alturaDe(p.nivel),
      talla: p.tipo === 'planta' ? 0.82 + azar(p.semilla * 1.9) * 0.46 : 1,
      recorte: recorteDe(p),
      pliegue: pliegueDe(p),
      horneado: null,
      anim: null,
      armando: null,
      sube: null,
      mece: null,
      delante: [],
      asoma: null,
      pantalla: [0, 0, 0, 0],
    };
  }
  function cuantoTarda(p: Pieza): number {
    if (p.tipo === 'casa') return loQueTarda(p.casa.pisos);
    return pliegueDe(p) ? 0.55 : 0.46;
  }
  /** The same piece with another shape. */
  function cambiar(d: DePie, p: Pieza): DePie {
    const antes = d.p,
      t0 = ahora(),
      q: DePie = { ...nueva(p), o: d.o, h: d.h, anim: d.anim, mece: d.mece, sube: d.sube };
    if (d.anim?.a === 0) q.anim = { de: d.o, a: 1, t0, dura: 0.4 };
    if (antes.firma !== p.firma) {
      if (p.tipo === 'casa' && antes.tipo === 'casa' && p.casa.pisos > antes.casa.pisos) {
        const desde = antes.casa.pisos;
        q.anim = { de: 1, a: 1, t0, dura: loQueTarda(p.casa.pisos, desde), desde };
      } else if (q.pliegue || p.tipo === 'casa') q.anim = { de: 0.75, a: 1, t0, dura: 0.4 };
    } else if (dibujo(antes) === dibujo(p)) q.horneado = d.horneado;
    if (!q.horneado) olvidar(d);
    if (antes.nivel !== p.nivel) q.sube = { de: d.h, t0 };
    return q;
  }
  function vaciar(): void {
    for (const d of todas.values()) olvidar(d);
    todas.clear();
  }
  /** The farthest goes first. */
  function ordenar(): void {
    orden = [...todas.values()].sort((a, b) => b.p.z - a.p.z || (a.p.id < b.p.id ? -1 : 1));
  }

  return {
    orden: () => orden,
    /**
     * What there is now. What is new stands up in a wave that starts at `desde`, where the hand was. With
     * `yaEsta` nothing moves: it was like that when the book opened.
     */
    levantar({ piezas: hay, altura, hojas }: Papel, desde: Punto | null, yaEsta = false): void {
      const vivas = new Set<string>();
      let n = 0;
      if (yaEsta) vaciar();
      for (const p of hay) {
        vivas.add(p.id);
        const d = todas.get(p.id);
        if (d) {
          todas.set(p.id, cambiar(d, p));
          continue;
        }
        const q = nueva(p);
        todas.set(p.id, q);
        if (yaEsta) continue;
        const lejos = desde ? Math.hypot(p.x - desde[0], p.z - desde[1]) : 0,
          espera = desde ? Math.min(0.7, lejos * 0.0011) : Math.min(0.4, n++ * 0.05);
        q.o = 0;
        q.anim = { de: 0, a: 1, t0: ahora() + (quieto() ? 0 : espera), dura: cuantoTarda(p) };
      }
      for (const d of todas.values())
        if (!vivas.has(d.p.id) && d.anim?.a !== 0)
          d.anim = { de: d.o || 1, a: 0, t0: ahora(), dura: 0.24 };
      for (const d of todas.values())
        d.delante = d.pliegue || !laTapan(d.p, altura) ? [] : lomasDelante(d, hojas);
      ordenar();
    },
    /** `vivas`: some of them move. `cambia`: what is still is not the same as before. */
    avanzar(dt: number): { vivas: boolean; cambia: boolean } {
      let vivas = false,
        cambia = false,
        ya = false;
      for (const d of todas.values()) {
        const h = alturaDe(d.p.nivel);
        d.h = h;
        if (d.sube) {
          const u = quieto() ? 1 : escalon(0, 0.3, ahora() - d.sube.t0);
          d.h = d.sube.de + (h - d.sube.de) * u;
          if (u >= 1) d.sube = null;
          cambia = true;
        }
        if (d.mece) {
          const m = d.mece;
          m.t += dt;
          m.a = Math.sin(m.t * 21) * 0.075 * Math.exp(-m.t * 4.2) * m.fuerza;
          if (m.t > 1) d.mece = null;
          vivas = true;
        }
        const a = d.anim;
        if (!a) continue;
        const pasa = ahora() - a.t0,
          u = quieto() ? 1 : limitar(pasa / a.dura, 0, 1);
        vivas = true;
        d.armando = null;
        if (d.p.tipo === 'casa' && a.a && u < 1 && (a.de === 0 || a.desde !== undefined)) {
          d.o = u > 0 ? 1 : 0;
          d.armando = armando(pasa, d.p.casa.pisos, a.desde);
        } else if (a.a) d.o = a.de + (1 - a.de) * (u > 0 ? salePasado(u) : 0);
        else d.o = a.de * (1 - u * u);
        if (u < 1) continue;
        d.anim = null;
        d.o = a.a;
        ya = true;
        if (!a.a) {
          olvidar(d);
          todas.delete(d.p.id);
        } else if (d.p.tipo === 'casa') alPlegarse(d);
      }
      if (ya) ordenar();
      return { vivas, cambia: cambia || ya };
    },
    /** From time to time a breeze crosses the page. */
    soplar(): void {
      const x = -1300 + (ahora() - brisa) * 950;
      for (const d of orden) if (d.p.x > x - 24 && d.p.x <= x) mecer(d, 0.42);
      if (x > 1400) brisa = ahora() + 3 + Math.random() * 4;
    },
    /** A plant is paper: it shakes when the pointer brushes it. */
    rozar(X: number, Y: number): void {
      for (const d of orden) {
        const [x, y, w, h] = d.pantalla;
        if (X > x + 8 && X < x + w - 8 && Y > y + 6 && Y < y + h) mecer(d, 1);
      }
    },
    /** A building that was loading when it was asked for. */
    buscarRecortes(): void {
      for (const d of orden) if (!d.pliegue) d.recorte ??= recorteDe(d.p);
    },
    destruir: vaciar,
  };
}
function olvidar(d: DePie): void {
  if (d.horneado) soltar(d.horneado.img);
  if (d.asoma?.img) soltar(d.asoma.img);
  d.horneado = d.asoma = null;
}
function mecer(d: DePie, fuerza: number): void {
  if (d.p.tipo === 'planta' && !d.mece && !d.anim) d.mece = { t: 0, a: 0, fuerza };
}
/** Until its picture comes, a piece can be as big as this. */
const GRANDE: Rect = [-220, 0, 440, 420];
/** Only where they can hide something of its picture: each point is cut again in every frame that moves. */
function lomasDelante({ p, recorte, talla }: DePie, { pisos }: Hojas): Loma[] {
  const { x, z, nivel: suyo } = p,
    [izq, , ancho, alto] = (recorte?.caja ?? GRANDE).map((n) => n * talla);
  return pisos.flatMap((lineas, k) => {
    if (k <= suyo) return [];
    // To fold, it falls to the reader.
    const hondo = Math.max(alto, (alturaDe(k) - alturaDe(suyo)) / tumba(z)) + 80,
      caja: Rect = [x + izq - 80, z - hondo, x + izq + ancho + 80, z],
      cerca = lineas.map((l) => enCaja(l, caja)).filter((l) => l.length > 2);
    return cerca.length ? [{ nivel: k, lineas: cerca }] : [];
  });
}
/** Half of what is wide at its feet: a hill may be only in front of one of its sides. */
function medio(p: Pieza): number {
  if (p.tipo === 'casa') return p.casa.ancho / 2;
  if (p.tipo === 'obra') return FIJAS.find((o) => o.id === p.obra)!.r;
  return p.tipo === 'cima' ? p.ancho / 2 : 0;
}
/** Looking from the reader to its feet, a higher sheet is in the way. For what floats, the bank is one. */
function laTapan(p: Pieza, f: Campo): boolean {
  const lados = [0, -medio(p), medio(p)];
  for (let k = p.nivel + 1; k <= TOPE; k++) {
    const z = p.z - ((alturaDe(k) - alturaDe(p.nivel)) / tumba(p.z)) * 0.9;
    if (lados.some((x) => nivel(f, p.x + x, z) >= k)) return true;
  }
  return false;
}
