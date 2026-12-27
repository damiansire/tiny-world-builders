import { crearMundo } from './mundo';
import { G, altoDe, mitadDe } from './casa';
import type { NombreDeCasa, Punto } from './tipos';
import { crearVista } from './vista';

describe('the houses from outside', () => {
  const W = 900,
    ALTO = 640;
  let escena: HTMLElement;
  beforeEach(() => {
    // Then nothing moves by itself.
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    escena = document.createElement('div');
    escena.style.cssText = `position: fixed; left: 0; top: 0; width: ${W}px; height: ${ALTO}px`;
    document.body.append(escena);
  });
  afterEach(() => {
    escena.remove();
    vi.restoreAllMocks();
  });

  it(
    'are painted and touched with the nearest one over the others',
    { timeout: 60_000 },
    async () => {
      const mundo = crearMundo(),
        vista = crearVista(escena, mundo),
        { lienzo } = vista,
        ctx = lienzo.getContext('2d')!;
      const crecer = (ids: readonly NombreDeCasa[]): void =>
        mundo.casas.update((l) => l.map((c) => (ids.includes(c.id) ? { ...c, cols: 7 } : c)));
      /** On the walls of a house, with some air to its edges. */
      const enElMuro = (id: NombreDeCasa, [x, y]: Punto): boolean => {
        const casa = mundo.hogar(id).casa(),
          [a, b] = vista.aLaCasa(id, x, y);
        return Math.abs(a) < mitadDe(casa) + G - 4 && b < -30 && b > 10 - altoDe(casa);
      };
      /** The picture, once nothing changes in it. */
      const foto = async (): Promise<ImageData> => {
        let antes = '';
        await vi.waitFor(() => {
        const ahora = lienzo.toDataURL();
        const igual = ahora === antes;
        antes = ahora;
        expect(igual).toBe(true);
      }, { timeout: 25_000, interval: 700 }); // prettier-ignore
        return ctx.getImageData(0, 0, lienzo.width, lienzo.height);
      };
      await vi.waitFor(() => expect(vista.mirada.pantalla.w).toBe(W));
      crecer(['gema']);
      const sola = await foto();
      crecer(['hongo', 'taller']);
      const juntas = await foto(),
        e = lienzo.width / W;
      for (const otra of ['hongo', 'taller'] as const) {
        const pisa: Punto[] = [];
        for (let x = 3; x < W; x += 3)
          for (let y = 3; y < ALTO; y += 6)
            if (enElMuro('gema', [x, y]) && enElMuro(otra, [x, y])) pisa.push([x, y]);
        expect(pisa.length, otra).toBeGreaterThan(20);
        expect(new Set(pisa.map((q) => vista.casaEn(...q))), otra).toEqual(new Set(['gema']));
        const cambia = pisa.map(([x, y]) => {
          const k = 4 * (Math.round(y * e) * lienzo.width + Math.round(x * e));
          return [0, 1, 2].reduce((suma, c) => suma + Math.abs(sola.data[k + c] - juntas.data[k + c]), 0); // prettier-ignore
        });
        expect(cambia.sort((a, b) => a - b)[cambia.length >> 1], otra).toBeLessThan(9);
      }
      vista.destruir();
    },
  );
});
