import { INICIO, NADA } from './inicio';
import { crearMundo, type Mundo } from './mundo';
import { crearOleada } from './oleada';
import { loQueEnsucia, pintarSuelo, type Caja, type Terreno } from './suelo';
import { alrededor } from './tablero';
import { MARCO, crearTerreno } from './terreno';
import type { Escrito, Lienzo, Mano } from './tipos';

const E = 0.5;
function crearPintura(terreno: Terreno) {
  const lienzo = new OffscreenCanvas(MARCO.w * E, MARCO.h * E),
    ctx = lienzo.getContext('2d', { willReadFrequently: true })!;
  ctx.setTransform(E, 0, 0, E, -MARCO.x * E, -MARCO.y * E);
  return { ctx, pintar: (caja: Caja) => pintarSuelo(ctx as unknown as Lienzo, terreno, caja) };
}
/** The dots of the ground, painted box by box in that order. */
function pintar(terreno: Terreno, cajas: readonly Caja[]): Uint8ClampedArray {
  const { ctx, pintar } = crearPintura(terreno);
  cajas.forEach(pintar);
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
}
const partes = (columnas: number, filas: number): Caja[] => {
  const w = MARCO.w / columnas,
    h = MARCO.h / filas;
  return Array.from({ length: columnas * filas }, (_, k) => ({
    x: MARCO.x + (k % columnas) * w,
    y: MARCO.y + Math.floor(k / columnas) * h,
    w,
    h,
  }));
};

/** On whole dots, like the picture of the ground does it. */
const enPuntos = ({ x, y, w, h }: Caja): Caja => {
  const abajo = (v: number, o: number) => o + Math.floor((v - o) * E) / E,
    [x0, y0] = [abajo(x, MARCO.x), abajo(y, MARCO.y)];
  return {
    x: x0,
    y: y0,
    w: abajo(x + w, MARCO.x) + 1 / E - x0,
    h: abajo(y + h, MARCO.y) + 1 / E - y0,
  };
};
/**
 * How many dots are not the same, together with the one beside or below. A dot alone is how an edge was softened;
 * a seam, or something that nobody painted again, is never one dot.
 */
function distintos(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  const ancho = Math.floor(MARCO.w * E) * 4,
    // What is nearly transparent is nearly not seen, of any color.
    otro = (k: number): boolean =>
      [0, 1, 2].some((c) => Math.abs(a[k + c] * a[k + 3] - b[k + c] * b[k + 3]) > 40 * 255);
  let n = 0;
  for (let k = 0; k < a.length - ancho; k += 4)
    if (otro(k) && (otro(k + 4) || otro(k + ancho))) n++;
  return n;
}

describe('the ground', () => {
  it('is the same painted whole or in parts: no seam is left where something changed', () => {
    const abrupto = INICIO.map((m, i) => ({ ...m, nivel: (i * 5) % 6 }));
    for (const escrito of [INICIO, abrupto]) {
      const { terreno } = crearOleada(crearMundo(escrito), () => true),
        entero = pintar(terreno, [MARCO]);
      expect(entero.some((v) => v > 0)).toBe(true);
      expect(distintos(entero, pintar(terreno, partes(4, 5).map(enPuntos)))).toBe(0);
    }
  });

  /** Writes those changes one after the other. The ground painted by parts has to be the one painted whole. */
  function seguir(
    cambios: (manos: Mundo['manos']) => Iterable<readonly [i: number, m: Mano]>,
    escrito: Escrito = INICIO,
  ): number {
    const mundo = crearMundo(escrito),
      oleada = crearOleada(mundo, () => true),
      { ctx, pintar } = crearPintura(oleada.terreno);
    pintar(MARCO);
    const leer = (g: typeof ctx) => g.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    let t = 0,
      cambian = 0;
    for (const [i, m] of cambios(mundo.manos)) {
      oleada.tocar(i);
      mundo.manos[i].set(m);
      const llegan = oleada.avanzar(++t);
      cambian += llegan.length;
      for (const { v, antes } of llegan) pintar(enPuntos(loQueEnsucia(v.c, antes, v.d)));
      const deNuevo = crearPintura(oleada.terreno);
      deNuevo.pintar(MARCO);
      expect(distintos(leer(ctx), leer(deNuevo.ctx)), `change ${t}, on piece ${i}`).toBe(0);
    }
    return cambian;
  }

  it('is up to date if only what changed is painted again', { timeout: 60_000 }, () => {
    const cambian = seguir(function* (manos) {
      for (let k = 0; k < 40; k++) {
        const i = (k * 37 + 11) % manos.length,
          m = manos[i]();
        if (m.que === 'obra') continue;
        const nueva: Mano[] = [
          { ...m, nivel: (m.nivel + 1 + (k % 3)) % 6 },
          { ...m, que: 'casa', estilo: 'hongo', pisos: 1 + (k % 6), semilla: false },
          { ...m, que: 'camino', semilla: false },
          { ...m, que: '', semilla: true },
        ];
        yield [i, nueva[k % 4]];
      }
    });
    expect(cambian).toBeGreaterThan(40);
  });

  it('is up to date in the squares beside a building', { timeout: 60_000 }, () => {
    const esObra = (i: number) => INICIO[i].que === 'obra',
      solas = INICIO.map((m, i) => (esObra(i) ? m : { ...NADA, nivel: m.nivel }));
    // The piece across the corner does not change with these, and a part of the square is on it.
    const pares = [[64, 172], [148, 150]]; // prettier-ignore
    for (const [borrada, enfrente] of pares) {
      const js = alrededor.find((l) => l.includes(borrada) && l.includes(enfrente))!,
        { nivel } = INICIO[js.find(esObra)!],
        con = (que: 'camino' | ''): Mano => ({ ...NADA, nivel, que });
      seguir(function* () {
        for (const i of js.filter((j) => !esObra(j))) yield [i, con('camino')];
        yield [borrada, con('')];
        yield [borrada, con('camino')];
      }, solas);
    }
  });

  it('is painted at once the first time, that is less work, and then in strips', () => {
    const suelo = crearTerreno(crearOleada(crearMundo(INICIO), () => true)),
      rellenar = vi.spyOn(OffscreenCanvasRenderingContext2D.prototype, 'fill'),
      trazos = (hacer: () => void): number => {
        rellenar.mockClear();
        hacer();
        return rellenar.mock.calls.length;
      };
    const primera = trazos(() => suelo.afinar(0.5));
    expect(suelo.ocupado()).toBe(false);
    // The rock is painted again here.
    suelo.afinar(0.6);
    const tiras: number[] = [];
    for (let t = 1; suelo.ocupado(); t++) tiras.push(trazos(() => suelo.avanzar(t, true)));
    expect(tiras.length).toBeGreaterThan(5);
    expect(Math.max(...tiras)).toBeLessThan(primera / 2);
    expect(primera).toBeLessThan(tiras.reduce((a, b) => a + b) * 0.7);
    vi.restoreAllMocks();
    suelo.destruir();
  });
});
