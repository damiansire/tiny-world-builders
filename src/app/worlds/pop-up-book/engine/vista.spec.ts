import { crearMundo } from './mundo';
import { PAGINA } from './pagina';
import { crearVista } from './vista';

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

describe('the pictures of the book', () => {
  let end: () => void;
  async function open(mundo = crearMundo(), calm = true, before?: (stage: HTMLElement) => unknown) {
    // As on a phone: the size of the cut-outs goes on when the one of the big pictures does not.
    vi.stubGlobal('devicePixelRatio', 2);
    // The breeze shakes the trees, and to shake one paints it again.
    vi.stubGlobal('matchMedia', () => ({ matches: calm }));
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 500px; height: 320px';
    document.body.append(stage);
    const vista = crearVista(stage, mundo);
    end = () => {
      vista.destruir();
      stage.remove();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    };
    const still = () =>
      vi.waitFor(() => expect(vista.enMarcha()).toBe(false), { timeout: 15000, interval: 50 });
    await before?.(stage);
    await still();
    return {
      stage,
      vista,
      still,
      /** To that zoom, until everything has been painted again. */
      async zoom(Z: number) {
        vista.camara.acercar(Z / vista.camara.meta.Z, 250, 160);
        await wait(1800);
      },
    };
  }
  type Opened = Awaited<ReturnType<typeof open>>;
  afterEach(() => end());

  const NOW: readonly (readonly [what: string, change: (o: Opened) => Promise<void>])[] = [
    [
      'the view comes near',
      async ({ vista, still, zoom }) => {
        vista.alternar();
        await still();
        await zoom(0.7);
      },
    ],
    [
      'the window grows',
      async ({ vista, stage, still }) => {
        vista.alternar();
        await still();
        stage.style.width = '1000px';
        stage.style.height = '640px';
        await wait(1200);
      },
    ],
    [
      'it is flattened as soon as the view comes near',
      async ({ vista, still, zoom }) => {
        const near = zoom(0.7);
        vista.alternar();
        await near;
        await still();
      },
    ],
  ];
  for (const [what, change] of NOW)
    it(`are of the size of now when the book opens after ${what}`, async () => {
      const opened = await open(),
        { vista, still } = opened;
      await change(opened);
      vista.alternar();
      await still();
      const sizes = new Set<number>(),
        now = Math.min(1.5, vista.camara.resolucion()),
        draw = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
      vista.camara.mover(30, 0);
      await wait(300);
      for (const [img, , , w] of draw.mock.calls as unknown as [HTMLCanvasElement, ...number[]][])
        // Without a width, it is one that was let go meanwhile.
        if (w > 1500 && img.width) sizes.add(img.width / w);
      expect(sizes.size).toBeGreaterThan(0);
      for (const e of sizes) expect(Math.abs(e / now - 1)).toBeLessThan(0.05);
    }, 40000);

  it('have the ink that the roll uncovers, also when the window grows before the book is ready', async () => {
    const draw = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
    await open(undefined, false, async (stage) => {
      await wait(60);
      stage.style.width = '1000px';
      stage.style.height = '640px';
    });
    const widths = (draw.mock.calls as unknown as unknown[][]).map((c) => c[3]);
    expect(widths).toContain(PAGINA.ancho);
  }, 40000);

  it('are painted again when only the cut-outs are old', async () => {
    // Only trees: painting what the wind moves asks for all the others too.
    const semillas = Array.from({ length: 40 }, (_, id) => ({
        id,
        x: (id % 8) * 90 - 315,
        z: 250 + Math.floor(id / 8) * 120,
      })),
      { vista, zoom } = await open(crearMundo({ terreno: [], camino: [], casas: [], semillas }));
    await zoom(0.8);
    await zoom(1.05);
    const seen = vista.piezas.orden().filter(({ recorte, pantalla: [x, y, w, h] }) => {
      return recorte && x < 500 && x + w > 0 && y < 320 && y + h > 0;
    });
    expect(seen.length).toBeGreaterThan(2);
    for (const { p, recorte } of seen) expect(recorte!.e, p.id).toBe(vista.papel.escala());
  }, 40000);
});
