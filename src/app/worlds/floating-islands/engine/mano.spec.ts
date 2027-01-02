import { Frame } from '../../../kit/frame';
import { floatingIslands } from '../world';
import { INICIO } from './inicio';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { ALTO, K, enCampo } from './suelo';
import type { Escrito } from './tipos';
import { crearVista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand on the islands', () => {
  let stage: HTMLElement, end: () => void;
  async function open(tool: string, inicio = INICIO) {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(floatingIslands);
    if (frame.tool() !== tool) frame.choose(tool);
    const mundo = crearMundo(inicio),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    end = () => {
      mano.destroy();
      frame.destroy();
      stage.remove();
    };
    await frames(3);
    const { left, top } = lienzo.getBoundingClientRect();
    const send = (type: string, x: number, y: number, mas: PointerEventInit = {}) =>
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: left + x,
          clientY: top + y,
          pointerId: 1,
          pointerType: 'mouse',
          buttons: +(type !== 'up'),
          ...mas,
        }),
      );
    /** Where a place of the ground is in the stage. The islands float a little. */
    const at = (x: number, y: number, z: number): [number, number] => {
      const { cam } = vista.camara;
      return [500 + (x - cam.x) * cam.e, 320 + (y * K - z - cam.y) * cam.e];
    };
    return { mundo, mano, cam: vista.camara.cam, lienzo, send, at };
  }
  /** One terrace on one island. */
  const TERRACE: Escrito = {
    ...{ agua: [], camino: [], casas: [], semillas: [] },
    tierra: [
      { puntos: [[0, 0, 520]], signo: 1, nivel: 0 },
      { puntos: [[0, 0, 330]], signo: 1, nivel: 1 },
    ],
  };
  const finger = (pointerId: number): PointerEventInit => ({ pointerId, pointerType: 'touch' });
  afterEach(() => end());

  it('drags the view with the hand tool by default', async () => {
    const { cam, mano, send } = await open('mano');
    const before = cam.x;
    send('down', 400, 300);
    send('move', 480, 300);
    send('up', 480, 300);
    expect(before - cam.x).toBeGreaterThan(20);
    expect(mano.canUndo()).toBe(false);
  });

  it('goes on with the two fingers that stay, of three or more', async () => {
    const { cam, send } = await open('tierra');
    send('down', 200, 300, finger(1));
    send('down', 300, 300, finger(2));
    send('down', 800, 300, finger(3));
    send('down', 850, 500, finger(4));
    const { x, e } = cam;
    send('up', 200, 300, finger(1));
    send('move', 301, 300, finger(2));
    send('up', 301, 300, finger(2));
    send('move', 801, 300, finger(3));
    expect(cam.e / e).toBeCloseTo(1, 1);
    expect(Math.abs(cam.x - x)).toBeLessThan(3);
  });

  it('stops the view where it is grabbed', async () => {
    const { cam, lienzo, send } = await open('tierra');
    const { left, top } = lienzo.getBoundingClientRect();
    const wheel = () =>
      lienzo.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -120, clientX: left + 200, clientY: top + 200 }),
      );
    wheel();
    await frames(3);
    send('down', 200, 200, { button: 2 });
    const held = { ...cam };
    await frames(12);
    expect(cam).toEqual(held);
    // And the wheel does not take it away from the hand.
    wheel();
    const now = { ...cam };
    expect(now.e).toBeGreaterThan(held.e);
    expect(now.x + (200 - 500) / now.e).toBeCloseTo(held.x + (200 - 500) / held.e);
    await frames(6);
    expect(cam).toEqual(now);
  });

  it('ends a stroke where the button was let go, although nobody saw it', async () => {
    const { mundo, mano, send } = await open('camino');
    send('down', 420, 330);
    send('move', 520, 330);
    send('up', 520, 330);
    const seen = mundo.foto().camino;
    mano.undo();
    send('down', 420, 330);
    send('move', 520, 330);
    send('move', 900, 330, { buttons: 0 });
    expect(mano.canUndo()).toBe(true);
    const done = mundo.foto();
    // The path ends in the same place as the one that was let go in sight.
    expect(done.camino).toEqual(seen);
    send('move', 950, 330, { buttons: 0 });
    await frames(3);
    send('up', 950, 330);
    expect(mundo.foto()).toEqual(done);
    mano.undo();
    expect(mano.canUndo()).toBe(false);
  });

  it('begins another stroke when the first one was let go and nobody saw it', async () => {
    const { mundo, mano, send } = await open('camino');
    send('down', 420, 330);
    send('move', 520, 330);
    send('down', 420, 430);
    expect(mano.canUndo()).toBe(true);
    const first = mundo.foto();
    send('move', 520, 430);
    send('up', 520, 430);
    mano.undo();
    expect(mundo.foto()).toEqual(first);
    mano.undo();
    expect(mano.canUndo()).toBe(false);
  });

  it('lets the view go with the button, although nobody saw it', async () => {
    const { cam, send } = await open('tierra');
    const before = cam.x;
    send('down', 400, 300, { button: 2, buttons: 2 });
    send('move', 440, 300, { buttons: 2 });
    const { x } = cam;
    expect(before - x).toBeGreaterThan(10);
    send('move', 700, 300, { buttons: 0 });
    await frames(3);
    expect(cam.x).toBeCloseTo(x, 0);
  });

  it('bites a terrace under the pointer, although the ground is no longer there', async () => {
    const { mundo, send, at } = await open('loma', TERRACE);
    send('down', ...at(60, 0, ALTO));
    for (let k = 1; k <= 8; k++) {
      send('move', ...at(60 - k * 15, 0, ALTO));
      await frames(1);
    }
    send('up', ...at(-60, 0, ALTO));
    const bite = mundo.tierra().at(-1)!;
    expect(mundo.tierra().length).toBe(3);
    expect([bite.nivel, bite.signo]).toEqual([1, -1]);
    expect(bite.puntos.length).toBeGreaterThan(3);
    // It went back as far as the terrace is high. The rest is how much the island floats.
    for (const [, y] of bite.puntos) expect(Math.abs(y)).toBeLessThan(40);
  });

  it.each([15, 30, 50])(
    'pulls a terrace from its wall, %i over its foot, and does not bite it',
    async (over) => {
      const { mundo, send, at } = await open('loma', TERRACE),
        front = (): number => {
          let y = 0;
          while (enCampo(mundo.suelo().loma, 0, y) > 0) y++;
          return y;
        },
        edge = front(),
        [x, sy] = at(0, edge, over);
      send('down', x, sy);
      // A hand that trembles does nothing.
      send('move', x + 1, sy - 1);
      await frames(1);
      expect(mundo.tierra().length).toBe(2);
      for (let k = 1; k <= 6; k++) {
        send('move', x, sy + k * 6);
        await frames(1);
      }
      send('up', x, sy + 36);
      expect(mundo.tierra().at(-1)!.signo).toBe(1);
      expect(front()).toBeGreaterThan(edge + 40);
    },
  );

  it('bites the middle of an island with land, instead of raising a terrace', async () => {
    const flat: Escrito = {
      agua: [],
      camino: [],
      casas: [],
      semillas: [],
      tierra: [{ puntos: [[0, 0, 520]], signo: 1, nivel: 0 }],
    };
    const { mundo, send, at } = await open('tierra', flat);
    send('down', ...at(0, 0, 0));
    send('up', ...at(0, 0, 0));
    const bite = mundo.tierra().at(-1)!;
    expect(mundo.tierra().length).toBe(2);
    expect([bite.nivel, bite.signo]).toEqual([0, -1]);
  });

  it('raises a terrace on flat land with hill', async () => {
    const flat: Escrito = {
      agua: [],
      camino: [],
      casas: [],
      semillas: [],
      tierra: [{ puntos: [[0, 0, 520]], signo: 1, nivel: 0 }],
    };
    const { mundo, send, at } = await open('loma', flat);
    send('down', ...at(0, 0, 0));
    send('up', ...at(0, 0, 0));
    const hill = mundo.tierra().at(-1)!;
    expect(mundo.tierra().length).toBe(2);
    expect([hill.nivel, hill.signo]).toEqual([1, 1]);
  });

  it('does not create an island in the void with hill', async () => {
    const { mundo, mano, send, at } = await open('loma', TERRACE);
    send('down', ...at(900, 0, 0));
    send('up', ...at(900, 0, 0));
    expect(mano.canUndo()).toBe(false);
    expect(mundo.tierra().length).toBe(2);
  });

  it('stretches the shore up to the pointer, also from a terrace that is beside it', async () => {
    const { mundo, send, at } = await open('tierra', {
        ...TERRACE,
        tierra: [
          { puntos: [[0, 0, 300]], signo: 1, nivel: 0 },
          { puntos: [[0, 0, 330]], signo: 1, nivel: 1 },
        ],
      }),
      { loma, tierra } = mundo.suelo();
    // The first place of the terrace at its back.
    let back = -400;
    while (enCampo(loma, 0, back) <= 2) back++;
    expect(enCampo(tierra, 0, back)).toBeLessThan(34);
    const [x, sy] = at(0, back, ALTO),
      /** The ground that is seen where the pointer ends. */
      far = back - ALTO / K - 100;
    send('down', x, sy);
    for (let k = 1; k <= 8; k++) {
      send('move', x, sy + ((at(0, far, 0)[1] - sy) * k) / 8);
      await frames(1);
    }
    send('up', x, at(0, far, 0)[1]);
    expect(mundo.tierra().at(-1)!.nivel).toBe(0);
    expect(enCampo(mundo.suelo().tierra, 0, far + 40)).toBeGreaterThan(0);
  });

  it('draws a path down the wall of a terrace, and it does not come back', async () => {
    const { mundo, send, at } = await open('camino', TERRACE),
      { loma } = mundo.suelo();
    let edge = 0;
    while (enCampo(loma, 0, edge) > 0) edge++;
    const [x, from] = at(0, edge - 120, ALTO),
      [, to] = at(0, edge + 90, 0);
    send('down', x, from);
    for (let k = 1; k <= 24; k++) {
      send('move', x, from + ((to - from) * k) / 24);
      await frames(1);
    }
    send('up', x, to);
    const { puntos } = mundo.camino().at(-1)!;
    expect(puntos.at(-1)![1] - puntos[0][1]).toBeGreaterThan(170);
    puntos.slice(1).forEach(([, y], k) => expect(y).toBeGreaterThan(puntos[k][1]));
  });

  it('erases one thing for each click, although the hand trembles', async () => {
    const { mundo, send } = await open('borrar');
    let taken = 0;
    for (let y = 20; y < 640; y += 24)
      for (let x = 20; x < 1000; x += 24) {
        const before = mundo.foto();
        send('down', x, y);
        send('move', x + 3, y + 2);
        send('up', x + 3, y + 2);
        const now = mundo.foto(),
          plants = before.semillas.length - now.semillas.length,
          others = (['casas', 'camino', 'agua'] as const).filter((k) => now[k] !== before[k]);
        taken += plants;
        expect(plants + others.length).toBeLessThan(2);
        mundo.volver(before);
      }
    expect(taken).toBeGreaterThan(10);
  });
});
