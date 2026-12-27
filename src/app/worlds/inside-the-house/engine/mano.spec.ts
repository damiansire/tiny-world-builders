import { Frame } from '../../../kit/frame';
import { TEXTS } from '../texts';
import { insideTheHouse } from '../world';
import { lugarDe } from './alcance';
import { INICIO } from './inicio';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import type { Cosa, Punto } from './tipos';
import { crearVista } from './vista';

type Quien = 'mouse' | 'touch';

describe('a piece in the hand', () => {
  const W = 390,
    ALTO = 640;
  let escena: HTMLElement;
  let soltar: () => void = () => undefined;
  beforeEach(() => {
    // Then a house opens at once.
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    escena = document.createElement('div');
    escena.style.cssText = `position: fixed; left: 0; top: 0; width: ${W}px; height: ${ALTO}px`;
    document.body.append(escena);
  });
  afterEach(() => {
    soltar();
    escena.remove();
    vi.restoreAllMocks();
  });

  /** A house that is open, and empty: with furniture, a piece goes to the closest place where it fits. */
  async function abierta() {
    const mundo = crearMundo({ ...INICIO, muebles: [], luces: [], ventanas: [] }),
      vista = crearVista(escena, mundo),
      frame = new Frame(insideTheHouse),
      mano = crearMano(mundo, vista, frame),
      { lienzo, mirada } = vista;
    soltar = () => {
      mano.destroy();
      frame.destroy();
    };
    for (const c of escena.querySelectorAll('canvas')) c.style.cssText = 'position: absolute; left: 0; top: 0'; // prettier-ignore
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    const puntero = (type: string, [x, y]: Punto, pointerId = 1, pointerType: Quien = 'touch', buttons = 1): unknown =>
      lienzo.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId, pointerType, buttons })); // prettier-ignore
    await vi.waitFor(() => expect(mirada.pantalla.w).toBe(W));
    mirada.abrir('gema');
    await vi.waitFor(() => expect(frame.current()!.drawer).toBeDefined(), 10_000);
    /** Until it is seen from there. */
    const acercar = async (q: Punto): Promise<void> => {
      const { z } = mirada.cam();
      mirada.acercar(2.5, q);
      mirada.yaEsta();
      await vi.waitFor(() => expect(mirada.cam().z).toBeCloseTo(z * 2.5));
    };
    /** Out of the drawer, the pointer arrives already pressed. */
    const sacar = (q: Punto): void => {
      frame.chooseVariant('mueble', 'cofre');
      puntero('pointermove', q);
      puntero('pointermove', [q[0], q[1] + 1]);
    };
    return { mundo, vista, frame, mano, mirada, puntero, acercar, sacar, elegido: () => frame.variant('mueble') }; // prettier-ignore
  }

  it('stays in it when the view moves under it', { timeout: 30_000 }, async () => {
    const { vista, mano, mirada, acercar, sacar } = await abierta(),
      mostrar = vi.spyOn(vista, 'mostrar');
    await acercar([195, 300]);
    sacar([195, 300]);
    /** Where the middle of the piece is, from side to side of the screen. */
    const dondeEsta = (): number => {
      const r = lugarDe(mostrar.mock.lastCall![0].lleva!.q);
      return vista.aLaPantalla('gema', r.x + r.w / 2, r.y)[0];
    };
    const antes = dondeEsta(),
      [x] = mirada.enElPlano(195, 300);
    mano.pan!(-60, 0);
    await vi.waitFor(() => expect(Math.abs(mirada.enElPlano(195, 300)[0] - x)).toBeGreaterThan(5), 10_000); // prettier-ignore
    // Whole units and the depth of the room move it a bit. Left behind, it would be the 60 of the view.
    await vi.waitFor(() => expect(Math.abs(dondeEsta() - antes)).toBeLessThan(10));
  });

  it('is not put where the page covers the house', { timeout: 30_000 }, async () => {
    const { mundo, puntero, acercar, sacar } = await abierta(),
      cajon = document.createElement('div');
    cajon.style.cssText = `position: fixed; left: 0; top: 500px; width: ${W}px; height: 200px; z-index: 9`;
    document.body.append(cajon);
    await acercar([195, 400]);
    sacar([195, 380]);
    puntero('pointermove', [195, 560]);
    puntero('pointerup', [195, 560]);
    expect(mundo.muebles()).toEqual([]);
    cajon.remove();
    sacar([195, 380]);
    puntero('pointermove', [195, 560]);
    puntero('pointerup', [195, 560]);
    expect(mundo.muebles().length).toBe(1);
  });

  it('goes back to the drawer when it is not put', { timeout: 30_000 }, async () => {
    const { frame, puntero, sacar, elegido, mundo } = await abierta();
    sacar([195, 300]);
    puntero('pointerdown', [100, 200], 2);
    expect(elegido()).toBe('');
    puntero('pointerup', [100, 200], 2);
    puntero('pointerup', [195, 301]);
    sacar([195, 300]);
    puntero('pointercancel', [195, 301]);
    expect(elegido()).toBe('');
    expect(mundo.muebles()).toEqual([]);
    // What was chosen with a tap is not taken away by a second finger.
    frame.chooseVariant('mueble', 'cofre');
    puntero('pointerdown', [195, 300]);
    puntero('pointerdown', [100, 200], 2);
    expect(elegido()).toBe('cofre');
  });

  it('says to a mouse why it was not put, after it was let go', { timeout: 30_000 }, async () => {
    const { frame, puntero, elegido } = await abierta();
    frame.chooseVariant('mueble', 'cofre');
    for (const q of [[195, 300], [195, 301], [8, 40]] as const) puntero('pointermove', q, 1, 'mouse'); // prettier-ignore
    puntero('pointerup', [8, 40], 1, 'mouse', 0);
    // What came out of the drawer goes back to it, and the hand looks again at what is under it.
    await new Promise((ok) => setTimeout(ok));
    expect(elegido()).toBe('');
    expect(frame.label()).toMatchObject({ text: TEXTS.no.fuera, bad: true });
    puntero('pointermove', [8, 44], 1, 'mouse', 0);
    expect(frame.label()).toBeNull();
  });

  it('takes away the last floor, or says why not', { timeout: 30_000 }, async () => {
    const { mundo, vista, frame, puntero } = await abierta(),
      casa = () => mundo.hogar('gema').casa(),
      tocar = (y: number): void => {
        const q = vista.aLaPantalla('gema', 0, y);
        puntero('pointerdown', q);
        puntero('pointerup', q);
      };
    const cofre: Cosa<'cofre'> = { id: 900, casa: 'gema', piso: 1, tipo: 'cofre', x: 200, y: 0, z: 0 }; // prettier-ignore
    mundo.muebles.set([cofre]);
    frame.choose('borrar');
    tocar(-240);
    expect([casa().pisos, frame.label()?.text]).toEqual([2, TEXTS.no.pisoLleno]);
    mundo.muebles.set([]);
    tocar(-240);
    expect(casa().pisos).toBe(1);
  });

  it('makes the house bigger only from the outside of it', { timeout: 30_000 }, async () => {
    const { mundo, vista, frame, mirada, puntero } = await abierta(),
      antes = mundo.casas(),
      q = vista.aLaPantalla('gema', 0, -90);
    frame.choose('cuarto');
    puntero('pointerdown', q);
    puntero('pointerup', q);
    expect(mundo.casas()).toBe(antes);
    expect(mirada.moviendo()).toBeNull();
  });

  it(
    'is not chosen anymore out of the house, however somebody goes out',
    { timeout: 60_000 },
    async () => {
      const salir: Record<string, (c: Awaited<ReturnType<typeof abierta>>) => void> = {
        tocando({ puntero }) {
          puntero('pointerdown', [8, 40]);
          puntero('pointerup', [8, 40]);
        },
        rueda({ vista }) {
          for (let k = 0; k < 4; k++) vista.lienzo.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 })); // prettier-ignore
        },
        pellizco({ puntero }) {
          puntero('pointerdown', [20, 40], 1);
          puntero('pointerdown', [380, 40], 2);
          puntero('pointermove', [220, 40], 1);
          puntero('pointerup', [220, 40], 1);
          puntero('pointerup', [380, 40], 2);
        },
        boton: ({ mano }) => mano.exit!.leave(),
      };
      for (const [como, sale] of Object.entries(salir)) {
        const casa = await abierta();
        casa.frame.chooseVariant('mueble', 'cofre');
        sale(casa);
        await vi.waitFor(() => expect(casa.frame.current()!.drawer, como).toBeUndefined());
        expect(casa.elegido(), como).toBe('');
        soltar();
      }
    },
  );
});
