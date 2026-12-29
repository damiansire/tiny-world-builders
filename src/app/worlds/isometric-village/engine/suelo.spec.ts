import { crearCosas } from './cosas';
import { CELDAS, EN_OBRA, bloque, celda } from './mapa';
import { crearMundo, type Mundo } from './mundo';
import { crearRelieve } from './relieve';
import { crearRemache } from './remache';
import { crearSuelo } from './suelo';

const sueloDe = (m: Mundo) =>
  crearSuelo(m, crearRelieve(m), crearCosas(m, crearRemache().cosa).sombras);
const pixeles = (l: HTMLCanvasElement) =>
  l.getContext('2d')!.getImageData(0, 0, l.width, l.height).data;
/** The longest row or column of pixels that are not the same in both. A loose pixel of a slope can change. */
function costura(uno: HTMLCanvasElement, otro: HTMLCanvasElement): number {
  const [a, b] = [pixeles(uno), pixeles(otro)],
    filas = new Array<number>(uno.height).fill(0),
    columnas = new Array<number>(uno.width).fill(0);
  for (let k = 0; k < a.length; k += 4) {
    if ([0, 1, 2, 3].every((q) => Math.abs(a[k + q] - b[k + q]) < 3)) continue;
    filas[Math.floor(k / 4 / uno.width)]++;
    columnas[(k / 4) % uno.width]++;
  }
  return Math.max(...filas, ...columnas);
}

/** Three squares in a row up to an edge of the land, the last one with nothing beyond it. */
const hastaElBorde = (paso: number) =>
  [...CELDAS]
    .filter((c) => !CELDAS.has(c + paso))
    .map((c) => [c - paso * 2, c - paso, c])
    .find((cs) => cs.every((c) => CELDAS.has(c) && !EN_OBRA.has(c)))!;

describe('the picture of the ground', () => {
  const CAMBIOS: Readonly<Record<string, (m: Mundo) => void>> = {
    'a pond': (m) =>
      m.terreno.update((t) => new Map([...t, ...bloque({ x: 2, y: 4 }, 2).map((c) => [c, -1] as const)])), // prettier-ignore
    'water that falls': (m) =>
      m.terreno.update((t) => new Map([...t, ...[...hastaElBorde(1), ...hastaElBorde(64)].map((c) => [c, -1] as const)])), // prettier-ignore
    'a tall hill': (m) =>
      m.terreno.update((t) => new Map([...t, ...bloque({ x: -9, y: 5 }, 3).map((c) => [c, 4] as const)])), // prettier-ignore
    'a street': (m) =>
      m.caminos.update((cs) => new Set([...cs, ...bloque({ x: 3, y: 9 }, 1, 2), celda(1, 9), celda(2, 9)])), // prettier-ignore
    'a house less': (m) => m.casas.update((hs) => hs.slice(1)),
  };
  // A zoom that does not fall on whole pixels.
  it.each(Object.entries(CAMBIOS))('painted again only around %s, has no seam', (_, cambiar) => {
    const m = crearMundo(),
      retocado = sueloDe(m),
      entero = sueloDe(m);
    retocado.entero(0.6964);
    cambiar(m);
    expect(retocado.retocar()).not.toBeNull();
    entero.entero(0.6964);
    expect(costura(retocado.dibujo, entero.dibujo)).toBeLessThan(60);
    retocado.destruir();
    entero.destruir();
  });

  it('is the same painted in parts at another scale, though something changes meanwhile', () => {
    const m = crearMundo(),
      enPartes = sueloDe(m),
      entero = sueloDe(m);
    enPartes.entero(0.5);
    enPartes.empezar(0.93);
    expect([enPartes.escala(), enPartes.escalaQueViene()]).toEqual([0.5, 0.93]);
    let pasos = 0;
    while (!enPartes.seguir()) {
      pasos++;
      // Half of it is painted already, and it is seen in the old one at once.
      if (pasos === 12) {
        CAMBIOS['a tall hill'](m);
        CAMBIOS['a house less'](m);
        expect(enPartes.retocar()).not.toBeNull();
      }
      expect(pasos).toBeLessThan(200);
    }
    expect(pasos).toBeGreaterThan(12);
    expect(enPartes.falta()).toBe(false);
    entero.entero(0.93);
    // The soft edge of a shape can change a bit where two parts meet. A line would be of two thousand pixels.
    expect(costura(enPartes.dibujo, entero.dibujo)).toBeLessThan(120);
    enPartes.destruir();
    entero.destruir();
  });

  it('is as sharp as before when a zoom goes back before the other one is whole', () => {
    // In the middle of the slab, that is not seen yet; right after it, and with nearly all of the drawing done.
    for (const [hasta, deNuevo] of [
      [1, false],
      [4, true],
      [13, true],
    ] as const) {
      const m = crearMundo(),
        devuelto = sueloDe(m),
        entero = sueloDe(m);
      devuelto.entero(1.4);
      devuelto.empezar(0.9);
      for (let k = 0; k < hasta; k++) expect(devuelto.seguir()).toBe(false);
      devuelto.empezar(1.4);
      expect(devuelto.falta(), `after ${hasta}`).toBe(deNuevo);
      // At the edge of the land, where the side of the slab is seen.
      CAMBIOS['water that falls'](m);
      expect(devuelto.retocar()).not.toBeNull();
      for (let k = 0; devuelto.falta(); k++) {
        devuelto.seguir();
        expect(k).toBeLessThan(200);
      }
      entero.entero(1.4);
      expect(devuelto.escala()).toBe(1.4);
      expect(costura(devuelto.dibujo, entero.dibujo), `after ${hasta}`).toBeLessThan(120);
      devuelto.destruir();
      entero.destruir();
    }
  });
});
