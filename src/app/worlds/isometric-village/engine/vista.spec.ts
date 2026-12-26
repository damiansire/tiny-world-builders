import { Frame } from '../../../kit/frame';
import type { MountedWorld } from '../../../kit/world';
import { isometricVillage } from '../world';
import { crearMano } from './mano';
import { bloque, celda } from './mapa';
import { crearMundo, type Mundo } from './mundo';
import { crearVista, type Vista } from './vista';

describe('the view', () => {
  /** Whether somebody asks for less movement, which can change at any time. */
  let calma: { matches: boolean };
  let escena: HTMLElement, frame: Frame, mundo: Mundo, vista: Vista, mano: MountedWorld;
  let cuadro: FrameRequestCallback, ms: number;
  beforeEach(() => {
    calma = { matches: true };
    vi.spyOn(window, 'matchMedia').mockReturnValue(calma as MediaQueryList);
    // The frames are given here, or this would take as long as what it tells.
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
      cuadro = f;
      return 1;
    });
    ms = 1000;
    escena = document.createElement('div');
    escena.style.cssText = 'position: fixed; inset: 0; width: 600px; height: 400px';
    document.body.append(escena);
    frame = new Frame(isometricVillage);
    mundo = crearMundo({ terreno: new Map(), caminos: new Set(), casas: [], semillas: new Set() });
    vista = crearVista(escena, mundo);
    mano = crearMano(mundo, vista, frame);
  });
  afterEach(() => {
    mano.destroy();
    frame.destroy();
    escena.remove();
    vi.restoreAllMocks();
  });
  /** Frames of a screen, for some seconds. The world hears of its changes between two of them. */
  async function pasan(segundos: number): Promise<void> {
    for (const fin = ms + segundos * 1000; ms < fin; ms += 1000 / 60) {
      cuadro(ms);
      await Promise.resolve();
    }
  }

  it('has a clock that goes on at the same pace with less movement', async () => {
    for (const matches of [true, false]) {
      calma.matches = matches;
      await pasan(1);
      const antes = vista.tiempos.ahora();
      await pasan(6);
      expect(vista.tiempos.ahora() - antes, `${matches}`).toBeCloseTo(6, 0);
    }
  });
  it('tells what appears as soon with less movement', async () => {
    const dichos: number[] = [];
    vi.spyOn(frame, 'tell').mockImplementation(() => void dichos.push(ms / 1000));
    await pasan(1);
    // A river with a bridge: more than one thing to tell.
    const rio = bloque({ x: 0, y: 5 }, 2, 1);
    mundo.caminos.set(new Set(bloque({ x: -2, y: 5 }, 6, 1)));
    mundo.terreno.set(new Map(rio.map((c) => [c, -1])));
    await pasan(9);
    expect(dichos.length).toBeGreaterThan(1);
    expect(dichos[1] - dichos[0]).toBeLessThan(5);
  });
  it('shows whole, in the same frame, what the hand writes in it', async () => {
    calma.matches = false;
    await pasan(1);
    const c = celda(-6, 3);
    vista.enCadaCuadro({
      avanza: () => mundo.semillas.set(new Set([c])),
      conHerramienta: () => false,
      ocupada: () => false,
      muestra: () => ({ en: null, marcas: [] }),
    });
    cuadro(ms);
    const { clave } = vista.cosas.todas().find((o) => o.planta?.celda === c)!;
    // It has begun to grow: it is not at its whole size for one frame.
    expect(vista.tiempos.postura(clave).talla).toBeLessThan(0.5);
  });
  it('shows the ship of a new house, whatever was chosen before', async () => {
    const todos = vi.spyOn(vista.gente, 'todos'),
      seVen = () => todos.mock.results.at(-1)!.value.length;
    await pasan(20);
    expect(seVen()).toBe(1);
    calma.matches = false;
    mundo.casas.set([{ id: 1, x: -6, y: 2, estilo: 'gema', pisos: 1 }]);
    mundo.caminos.set(new Set([celda(3, 5)]));
    await pasan(4);
    expect(seVen()).toBe(2);
    // Also when it is chosen while another one arrives.
    mundo.casas.update((hs) => [...hs, { id: 2, x: -2, y: 5, estilo: 'gema', pisos: 1 }]);
    await pasan(0.5);
    expect(seVen()).toBe(2);
    calma.matches = true;
    await pasan(4);
    expect(seVen()).toBe(3);
  });
});
