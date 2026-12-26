import { crearCamara } from './camara';
import { hacia, mapa, punto, unidad } from './esfera';
import type { Hojas } from './hojas';
import { crearMundo } from './mundo';
import { crearOrden, type Terraza } from './orden';
import { ALTURA } from './suelo';
import type { Empuje } from './tipos';

const MAR = mapa(unidad([0.3, -0.8, 0.5]), [0, 1, 0]);
/** A hill in front of a house and at its side: some of it is farther than the house, and some of it nearer. */
const CERRO = [
  ...[-180, -120, -60, 0, 60, 120, 180].map((x) => [x, -20] as const),
  ...[40, 100, 160, 220, 280].map((y) => [200, y] as const),
];
const tierra = (r: number): Empuje[] => [
  { id: 1, p: MAR.p(0, 0), r: 700, alto: 1, baja: false },
  ...CERRO.map(([x, y], k) => ({ id: k + 2, p: MAR.p(x, y), r, alto: 2.05, baja: false })),
];

describe('what a hill hides', () => {
  /** A house behind a hill, and how many places of the hill are looked at to paint it. */
  function detrasDeUnaLoma() {
    const camara = crearCamara(),
      { cam } = camara,
      c = new OffscreenCanvas(10, 10).getContext('2d') as unknown as CanvasRenderingContext2D,
      ver = vi.fn(camara.ver),
      corta = vi.spyOn(c, 'clip'),
      mirarDesde = (y: number, alto = 500, a: readonly [number, number] = [0, 900]) => {
        cam.u = MAR.p(0, y);
        cam.f = hacia(cam.u, MAR.p(...a));
        Object.assign(cam, { W: 900, H: 600, cx: 450, cy: 300, foco: 780, alto, cab: 0.7 });
        camara.armar();
      },
      terrazas = (loma: number): Terraza[] =>
        crearMundo({ tierra: tierra(loma), casas: [], camino: [], semillas: [] })
          .islas()
          .flatMap((i) => i.lomas[0])
          .map((pieza) => {
            const [{ P, n }] = pieza,
              ks = Array.from({ length: n }, (_, j) =>
                punto([P[j * 3], P[j * 3 + 1], P[j * 3 + 2]], cam.u),
              );
            return { pieza, lejos: Math.min(...ks), cerca: Math.max(...ks), h1: ALTURA[3] };
          }),
      ordenar = crearOrden({ ...camara, ver }, { pararse: () => undefined } as unknown as Hojas),
      p = MAR.p(0, 100),
      pintar = (de: Terraza[]): number => {
        ver.mockClear();
        corta.mockClear();
        const pie = { p, alto: ALTURA[2], ancho: 60, sube: 120 };
        ordenar(de)(c, { clave: punto(p, cam.u), pie, pintar: () => undefined });
        return ver.mock.calls.length;
      };
    mirarDesde(-400);
    return { mirarDesde, terrazas, pintar, corta };
  }

  it('is looked for once while neither the eye nor the hill change', () => {
    const { mirarDesde, terrazas, pintar, corta } = detrasDeUnaLoma(),
      loma = terrazas(130);
    expect(pintar(loma)).toBeGreaterThan(5);
    expect(corta).toHaveBeenCalledOnce();
    // The same place, in numbers that are new.
    mirarDesde(-400);
    expect(pintar([...loma])).toBe(0);
    expect(corta).toHaveBeenCalledOnce();
    mirarDesde(-399);
    expect(pintar(loma)).toBeGreaterThan(5);
    expect(pintar(terrazas(140))).toBeGreaterThan(5);
    expect(pintar([])).toBe(0);
    expect(corta).not.toHaveBeenCalled();
  });

  it.each([
    ['over its roof', [0, -900]],
    ['at its right', [-900, -150]],
    ['at its left', [900, -150]],
  ] as const)('is nothing when, from high above, the hill is %s on the screen', (_, a) => {
    const { mirarDesde, terrazas, pintar, corta } = detrasDeUnaLoma();
    mirarDesde(-150, 3000, a);
    pintar(terrazas(130));
    expect(corta).not.toHaveBeenCalled();
  });
});
