import { Frame } from '../../../kit/frame';
import { floatingIslands } from '../world';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { crearVista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand on the islands', () => {
  let stage: HTMLElement, end: () => void;
  async function open(tool: string) {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(floatingIslands);
    if (frame.tool() !== tool) frame.choose(tool);
    const mundo = crearMundo(),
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
    return { mundo, mano, cam: vista.camara.cam, lienzo, send };
  }
  const finger = (pointerId: number): PointerEventInit => ({ pointerId, pointerType: 'touch' });
  afterEach(() => end());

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
