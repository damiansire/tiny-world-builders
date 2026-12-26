/*
 * What is seen of each piece. The rules answer all at once, but nobody could follow it: first the piece that was
 * touched changes, and then the ones that depend on it, like a wave.
 */
import { adornosDe, type Adorno } from './adornos';
import { loQueTardaEnArmarse, partesDeCasa, type Casa } from './casa';
import { contorno, type Lazo } from './contorno';
import { MAX_NIVEL } from './mapa';
import type { Mundo } from './mundo';
import type { Terreno } from './suelo';
import { celdas, type Celda } from './tablero';
import type { Dibujo } from './tipos';

/** In seconds: until the wave leaves, what it takes for each unit of the way, and how long a sprout grows. */
const SALE = 0.1,
  POR_UNIDAD = 0.0011;
export const TARDA_UN_BROTE = 0.5;
/** How high the piece that was touched jumps, and the ones that follow. */
const SALTO = 13,
  SALTITO = 9;
/** In seconds: how long a jump is in the air, and how long it takes to settle. */
const AIRE = 0.34,
  CAE = 0.2;

export interface PiezaVista {
  readonly c: Celda;
  /** What is seen of it, maybe not yet what is written. */
  d: Dibujo;
  adornos: readonly Adorno[];
  salto: { readonly t: number; readonly alto: number } | null;
  /** Its house is being put together. */
  nace: { readonly t: number; readonly casa: Casa; readonly desde: number; readonly dura: number } | null; // prettier-ignore
  /** When what grows on it began to, or -1. */
  brote: number;
}
export interface Llegada {
  readonly v: PiezaVista;
  readonly antes: Dibujo;
  readonly tocada: boolean;
}
/** Who depends on whom: from the piece that was touched to one that is going to change. */
export interface Hilo {
  readonly a: number;
  readonly b: number;
  readonly t: number;
  readonly dura: number;
}
interface Espera {
  readonly i: number;
  readonly d: Dibujo;
  readonly t: number;
  readonly tocada: boolean;
}
export type Oleada = ReturnType<typeof crearOleada>;

export function crearOleada(mundo: Mundo, quieto: () => boolean) {
  let habia = mundo.dibujos(),
    esperan: Espera[] = [],
    lazos: readonly (readonly Lazo[])[] | null = null;
  const tocadas = new Set<number>(),
    hilos: Hilo[] = [],
    dibujos = [...habia],
    adornos = celdas.map((c) => adornosDe(c, dibujos[c.id]));
  const vistas = celdas.map((c): PiezaVista => ({
    c,
    d: dibujos[c.id],
    adornos: adornos[c.id],
    salto: null,
    nace: null,
    brote: -1,
  }));

  function masCercana({ x, y }: Celda): { a: number; lejos: number } {
    let mejor = { a: -1, lejos: Infinity };
    for (const a of tocadas) {
      const lejos = Math.hypot(celdas[a].x - x, celdas[a].y - y);
      if (lejos < mejor.lejos) mejor = { a, lejos };
    }
    return mejor;
  }
  function cambia(i: number, d: Dibujo, t: number): void {
    // Only the last word counts: a late change of an earlier touch would bring back what is no longer there.
    esperan = esperan.filter((e) => e.i !== i);
    if (d === vistas[i].d) return;
    const tocada = tocadas.has(i),
      { a, lejos } = masCercana(celdas[i]);
    if (tocada || a < 0 || quieto()) {
      esperan.push({ i, d, t, tocada });
      return;
    }
    const dura = SALE + lejos * POR_UNIDAD;
    esperan.push({ i, d, t: t + dura, tocada });
    hilos.push({ a, b: i, t, dura });
  }
  function llega({ i, d, tocada }: Espera, t: number): Llegada {
    const v = vistas[i],
      antes = v.d,
      crece = !!d.volumen && (antes.volumen?.pisos ?? 0) < d.volumen.pisos;
    v.d = dibujos[i] = d;
    v.adornos = adornos[i] = adornosDe(v.c, d);
    if (antes.nivel !== d.nivel) lazos = null;
    // Whatever was being put together is not that any more.
    v.nace = null;
    if (!quieto()) {
      v.salto = { t, alto: tocada ? SALTO : SALTITO };
      if (d.brota && d.brota !== antes.brota) v.brote = t;
      if (crece) {
        const casa = partesDeCasa(v.c, d),
          desde = antes.volumen?.pisos ?? 0;
        v.nace = { t, casa, desde, dura: loQueTardaEnArmarse(casa, desde) };
      }
    }
    return { v, antes, tocada };
  }

  const terreno: Terreno = {
    dibujos,
    adornos,
    get lazos() {
      lazos ??= Array.from({ length: MAX_NIVEL + 1 }, (_, n) =>
        contorno((i) => dibujos[i].nivel >= n),
      );
      return lazos;
    },
  };

  return {
    vistas,
    terreno,
    hilos,
    /** The hand wrote on it: it does not wait for anybody. */
    tocar(i: number): void {
      tocadas.add(i);
    },
    /** Once in each frame. It gives the pieces that changed in this one. */
    avanzar(t: number): Llegada[] {
      const hoy = mundo.dibujos();
      if (hoy !== habia) hoy.forEach((d, i) => d !== habia[i] && cambia(i, d, t));
      habia = hoy;
      tocadas.clear();
      for (const v of vistas) {
        if (v.salto && t - v.salto.t > AIRE + CAE) v.salto = null;
        if (v.nace && t - v.nace.t > v.nace.dura) v.nace = null;
        if (v.brote >= 0 && t - v.brote > TARDA_UN_BROTE) v.brote = -1;
      }
      if (!esperan.length) return [];
      const listas = esperan.filter((e) => e.t <= t);
      esperan = esperan.filter((e) => e.t > t);
      return listas.map((e) => llega(e, t));
    },
    /** Something is still on its way. */
    corre: (): boolean =>
      esperan.length > 0 || vistas.some((v) => v.salto || v.nace || v.brote >= 0),
  };
}

/** The piece goes up, comes down, and gets a bit flat when it lands. */
export function saltando(v: PiezaVista, t: number): { dy: number; sx: number; sy: number } | null {
  if (!v.salto) return null;
  const s = t - v.salto.t;
  if (s < 0 || s > AIRE + CAE) return null;
  if (s < AIRE) {
    const u = Math.sin((s / AIRE) * Math.PI);
    return { dy: v.salto.alto * u, sx: 1 - 0.035 * u, sy: 1 + 0.06 * u };
  }
  const u = Math.sin(((s - AIRE) / CAE) * Math.PI);
  return { dy: 0, sx: 1 + 0.045 * u, sy: 1 - 0.07 * u };
}
