import { alRas, hacia, lejos, mapa, unidad, type V3 } from './esfera';
import { INICIO } from './inicio';
import { crearMundo, type Mundo } from './mundo';
import { crearVista, type Vista } from './vista';

const frames = async (n: number): Promise<void> => {
  for (; n > 0; n--) await new Promise((ok) => requestAnimationFrame(ok));
};
/** With so many frames, all that is still has its picture. */
const TODAS = 90;

describe('the pictures of what is still', () => {
  const abiertas: (() => void)[] = [];
  beforeEach(() => {
    // Without movement: then two frames can only be different because of how they were painted.
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: true,
          media: query,
          addEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
  });
  afterEach(() => {
    abiertas.splice(0).forEach((cerrar) => cerrar());
    vi.restoreAllMocks();
  });

  function abrir(mundo: Mundo, foco: V3, z: number): Vista {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 700px; height: 500px';
    document.body.append(stage);
    const vista = crearVista(stage, mundo);
    abiertas.push(() => {
      vista.destruir();
      stage.remove();
    });
    vista.enCadaCuadro({
      avanza: () => undefined,
      timon: () => null,
      construye: () => true,
      sujeta: () => true,
      pinta: () => undefined,
      ocupada: () => true,
      tapada: () => false,
    });
    mirar(vista, foco, z);
    return vista;
  }
  const alNorte = (foco: V3): V3 => hacia(foco, mapa(foco, [0, 1, 0]).p(0, 900));
  function mirar(vista: Vista, foco: V3, z: number, f = alNorte(foco)): void {
    Object.assign(vista.mirada, { foco, obra: foco, f, z, zConstruye: z, construye: 1 });
  }
  const pixeles = ({ lienzo }: Vista): Uint8ClampedArray =>
    lienzo.getContext('2d')!.getImageData(0, 0, lienzo.width, lienzo.height).data;
  const distintos = (a: Uint8ClampedArray, b: Uint8ClampedArray): number =>
    a.reduce((n, v, k) => n + Number(Math.abs(v - b[k]) > 6), 0);
  /** The same view, all of it painted: the eye goes away and comes back, and for some frames nothing is still. */
  async function dePincel(vista: Vista, foco: V3, z: number, f?: V3): Promise<Uint8ClampedArray> {
    mirar(vista, mapa(foco, [0, 1, 0]).p(300, 0), z);
    await frames(2);
    mirar(vista, foco, z, f);
    await frames(2);
    return pixeles(vista);
  }
  /** Where two views are not the same: the first places, and the colors that they have there. */
  function donde(a: Uint8ClampedArray, b: Uint8ClampedArray, ancho: number): string[] {
    const q: string[] = [];
    for (let k = 0; k < a.length; k += 4)
      if ([0, 1, 2].some((i) => Math.abs(a[k + i] - b[k + i]) > 6))
        q.push(
          `${(k / 4) % ancho},${Math.floor(k / 4 / ancho)}: ${a.slice(k, k + 3)} and ${b.slice(k, k + 3)}`,
        );
    return q.length > 12
      ? [`${q.length} places`, ...q.filter((_, k) => !(k % Math.ceil(q.length / 30)))]
      : [];
  }
  /** Over a town, over a shore, and with the horizon and what is past it. */
  const [casa] = INICIO.casas,
    costa = [...INICIO.tierra].sort((a, b) => lejos(b.p, casa.p) - lejos(a.p, casa.p))[0],
    VISTAS: readonly (readonly [string, V3, number])[] = [
      ['a town', casa.p, 0.05],
      ['the other side', costa.p, 0.2],
      ['far away', casa.p, 0.45],
    ];

  it.each(VISTAS)(
    'are the same as what is painted, over %s',
    { timeout: 60_000 },
    async (_, foco, z) => {
      const vista = abrir(crearMundo(), foco, z),
        estampar = vi.spyOn(vista.lienzo.getContext('2d')!, 'drawImage');
      // The pictures of the buildings are files.
      await vi.waitUntil(() => vista.cosas().every((c) => c.hoja()), { timeout: 20_000 });
      mirar(vista, foco, z);
      await frames(TODAS);
      estampar.mockClear();
      await frames(1);
      // Only what is still goes at its own size: the sea, and then some land.
      const fotos = estampar.mock.calls.filter((dada: readonly unknown[]) => dada.length === 3);
      expect(fotos.length).toBeGreaterThan(1);
      const conFotos = pixeles(vista);
      expect(donde(conFotos, await dePincel(vista, foco, z), vista.lienzo.width)).toEqual([]);
    },
  );

  it(
    'have all of the land up to the horizon, whichever way it is seen',
    { timeout: 60_000 },
    async () => {
      const vista = abrir(crearMundo(), casa.p, 0.2);
      await vi.waitUntil(() => vista.cosas().every((c) => c.hoja()), { timeout: 20_000 });
      let s = 3;
      const azar = (): number => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5,
        lado = (): V3 => unidad([azar(), azar(), azar()]);
      // An island that the horizon cuts right by its middle, and some others.
      const miradas: (readonly [V3, V3, number])[] = [
        [[-0.35599, 0.06058, 0.93252], [0.79044, 0.55181, 0.2659], 0.1339],
      ];
      for (let k = 0; k < 8; k++) {
        const foco = lado();
        miradas.push([foco, alRas(lado(), foco), k % 2 ? 0.05 : 0.7]);
      }
      for (const [foco, f, z] of miradas) {
        mirar(vista, foco, z, f);
        await frames(TODAS / 2);
        const conFotos = pixeles(vista);
        expect(donde(conFotos, await dePincel(vista, foco, z, f), vista.lienzo.width)).toEqual([]);
      }
    },
  );

  it('are taken again when something changes there', { timeout: 60_000 }, async () => {
    const mundo = crearMundo(),
      vista = abrir(mundo, casa.p, 0.05),
      cerca = mapa(casa.p, [0, 1, 0]);
    await vi.waitUntil(() => vista.cosas().every((c) => c.hoja()), { timeout: 20_000 });
    await frames(TODAS);
    const cambios: (() => void)[] = [
      () => mundo.casas.update((l) => l.slice(1)),
      () =>
        mundo.camino.update((l) => [
          ...l,
          { id: 7001, pts: Array.from({ length: 9 }, (_, k) => cerca.p(k * 22 - 90, 70)) },
        ]),
      () =>
        mundo.tierra.update((l) => [
          ...l,
          { id: 7002, p: cerca.p(90, 40), r: 120, alto: 2.4, baja: false },
        ]),
      () => mundo.semillas.update((l) => [...l, { id: 7003, p: cerca.p(-60, 30) }]),
    ];
    for (const cambiar of cambios) {
      const antes = pixeles(vista);
      cambiar();
      await frames(TODAS);
      const conFotos = pixeles(vista);
      expect(distintos(conFotos, antes)).toBeGreaterThan(500);
      expect(donde(conFotos, await dePincel(vista, casa.p, 0.05), vista.lienzo.width)).toEqual([]);
      mirar(vista, casa.p, 0.05);
      await frames(TODAS);
    }
  });
});
