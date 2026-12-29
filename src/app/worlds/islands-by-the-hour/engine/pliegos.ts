/*
 * Sheets: the pictures that are lit in the same frame share one canvas. When none of them is in use any more, the
 * canvas serves for others.
 */
import { nuevoLienzo } from './talleres';

export interface Pliego {
  readonly c: HTMLCanvasElement;
  /** How many of its pixels are of pictures that are still in use. */
  usa: number;
}
interface Medida {
  readonly width: number;
  readonly height: number;
}
export interface Sitio<T> {
  readonly que: T;
  readonly x: number;
  readonly y: number;
}
export interface Reparto<T> {
  readonly sitios: readonly Sitio<T>[];
  readonly w: number;
  readonly h: number;
}
/** How big a sheet is, at most. Something bigger has a bigger one. */
const LADO = 1024;
/** Empty pixels around each one. When it is drawn moved or bigger, the ones beside its edge are looked at too. */
const AIRE = 2;
/** The sides that they can have. With any other one, the canvas of a sheet would hardly serve for the next ones. */
const LADOS = [256, 512, LADO];
/**
 * How many pixels can wait for somebody to use them again, as many as six of the biggest ones have. In one frame that
 * is what is lit and what is left behind: with less, each frame would make new ones.
 */
const EN_ESPERA = 6 * LADO * LADO;

/** Lays them in rows, the highest first, in as many sheets as they need. */
export function repartir<T>(cosas: readonly T[], medida: (que: T) => Medida): Reparto<T>[] {
  const hechos: Reparto<T>[] = [];
  let sitios: Sitio<T>[] = [],
    x = AIRE,
    y = AIRE,
    fila = 0,
    w = 0;
  const cerrar = (): void => {
    if (sitios.length) hechos.push({ sitios, w, h: y + fila });
    sitios = [];
    x = y = AIRE;
    fila = w = 0;
  };
  for (const que of [...cosas].sort((a, b) => medida(b).height - medida(a).height)) {
    const { width, height } = medida(que);
    if (x > AIRE && x + width + AIRE > LADO) {
      y += fila;
      x = AIRE;
      fila = 0;
    }
    if (y > AIRE && y + height + AIRE > LADO) cerrar();
    sitios.push({ que, x, y });
    x += width + AIRE;
    fila = Math.max(fila, height + AIRE);
    w = Math.max(w, x);
  }
  cerrar();
  return hechos;
}

const area = (c: HTMLCanvasElement): number => c.width * c.height;
const lado = (v: number): number => LADOS.find((l) => l >= v) ?? v;

export function crearPliegos() {
  const enUso = new Set<Pliego>();
  let libres: HTMLCanvasElement[] = [];
  return {
    /** One at least this big. What it had before may still be in it. */
    nuevo(ancho: number, alto: number): Pliego {
      const [w, h] = [lado(ancho), lado(alto)],
        // The smallest one. If it is much bigger, it is memory that nobody uses.
        [c = nuevoLienzo(w, h)] = libres
          .filter((x) => x.width >= w && x.height >= h && area(x) <= w * h * 4)
          .sort((a, b) => area(a) - area(b)),
        p = { c, usa: 0 };
      libres = libres.filter((x) => x !== c);
      enUso.add(p);
      return p;
    },
    /** A picture of so many pixels is in it. */
    tomar(p: Pliego, pixeles: number): void {
      p.usa += pixeles;
    },
    /** And now it is not needed any more. */
    soltar(p: Pliego, pixeles: number): void {
      p.usa -= pixeles;
      if (p.usa > 0) return;
      enUso.delete(p);
      libres.push(p.c);
      while (libres.reduce((n, c) => n + area(c), 0) > EN_ESPERA) libres.shift()!.width = 0;
    },
    /** Whether most of what they take is empty: in some there are only one or two pictures left. */
    sobran(): boolean {
      let usan = 0,
        ocupan = 0;
      for (const { c, usa } of enUso) {
        usan += usa;
        ocupan += area(c);
      }
      return ocupan > 3 * usan + LADO * LADO;
    },
    /** For now there is nothing to light: the memory of the ones that wait is given back. */
    descansar(): void {
      for (const c of libres.splice(0)) c.width = 0;
    },
    vaciar(): void {
      this.descansar();
      for (const { c } of enUso) c.width = 0;
      enUso.clear();
    },
  };
}
