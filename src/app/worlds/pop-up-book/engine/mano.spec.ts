import { TestBed } from '@angular/core/testing';
import { Frame } from '../../../kit/frame';
import { popUpBook } from '../world';
import { fino } from './lineas';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { crearVista } from './vista';

describe('the hand on the book', () => {
  let end: () => void;
  async function open(tool: string) {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(popUpBook);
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
    await vi.waitFor(() => expect(vista.enMarcha()).toBe(false), { timeout: 12000 });
    const send = (type: string, x: number, y: number, more: PointerEventInit = {}) => {
      const { left, top } = lienzo.getBoundingClientRect();
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: left + x,
          clientY: top + y,
          pointerId: 1,
          pointerType: 'mouse',
          buttons: type === 'up' ? 0 : 1,
          ...more,
        }),
      );
    };
    return { frame, mano, mundo, vista, send };
  }
  const finger = (pointerId: number): PointerEventInit => ({ pointerId, pointerType: 'touch' });
  const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  afterEach(() => end());

  it('holds the view with the fingers that stay, when one of them goes', async () => {
    const { vista, send } = await open('tierra'),
      { meta } = vista.camara;
    send('down', 200, 300, finger(1));
    send('down', 600, 300, finger(2));
    send('down', 850, 500, finger(3));
    send('move', 100, 300, finger(1));
    let before = { ...meta };
    send('move', 851, 500, finger(3));
    expect(meta.x).toBeCloseTo(before.x, 0);
    before = { ...meta };
    send('up', 100, 300, finger(1));
    send('move', 601, 300, finger(2));
    expect(meta.Z / before.Z).toBeCloseTo(1, 1);
    expect(Math.abs(meta.x - before.x)).toBeLessThan(4);
    before = { ...meta };
    send('up', 601, 300, finger(2));
    send('move', 852, 500, finger(3));
    expect(meta.Z).toBe(before.Z);
    expect(Math.abs(meta.x - before.x)).toBeLessThan(4);
  }, 15000);

  it('stops the view where it is grabbed', async () => {
    const { vista, send } = await open('tierra'),
      { cam } = vista.camara;
    const wheel = (): void => {
      const { left, top } = vista.lienzo.getBoundingClientRect();
      vista.lienzo.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -120, clientX: left + 300, clientY: top + 300 }),
      );
    };
    wheel();
    await wait(60);
    send('down', 300, 300, { button: 2 });
    const held = { ...cam };
    await wait(200);
    expect(cam).toEqual(held);
    // And the wheel does not take it away from the hand.
    wheel();
    const now = { ...cam };
    expect(now.Z).toBeGreaterThan(held.Z);
    await wait(200);
    expect(cam).toEqual(now);
  }, 15000);

  it('forgets a finger that had not begun when its stroke is cancelled', async () => {
    const { frame, mano, mundo, send } = await open('tierra'),
      before = mundo.foto();
    send('down', 480, 440, finger(1));
    mano.cancel();
    await wait(200);
    send('up', 480, 440, finger(1));
    expect(mundo.foto()).toEqual(before);
    // Nor does it write with the tool that comes next.
    send('down', 480, 440, finger(1));
    frame.choose('plantar');
    TestBed.tick();
    await wait(200);
    send('up', 480, 440, finger(1));
    expect(mundo.foto()).toEqual(before);
  }, 15000);

  it('ends where it was last seen when its button goes up out of the page', async () => {
    const { frame, mundo, vista, send } = await open('tierra'),
      before = mundo.terreno().length;
    send('down', 440, 440);
    send('move', 500, 440);
    const [x] = [vista.mirar(500, 440).x];
    send('move', 800, 300, { buttons: 0 });
    expect(mundo.terreno().length).toBe(before + 1);
    expect(mundo.terreno().at(-1)!.puntos.at(-1)![0]).toBeCloseTo(x, 0);
    // And it does not go on.
    send('move', 820, 320, { buttons: 0 });
    expect(mundo.terreno().length).toBe(before + 1);
    frame.choose('tierra');
    TestBed.tick();
    expect(frame.tool()).toBe('');
    const { meta } = vista.camara;
    send('down', 440, 440);
    send('move', 470, 440);
    const held = { ...meta };
    send('move', 700, 440, { buttons: 0 });
    expect(meta).toEqual(held);
  }, 15000);

  it('erases what is seen under it, and one thing for each click', async () => {
    const { mundo, vista, send } = await open('borrar'),
      seen = { planta: 0, casa: 0, obra: 0 };
    for (let y = 100; y < 600; y += 20)
      for (let x = 20; x < 1000; x += 20) {
        const before = mundo.foto(),
          p = vista.sobre(x, y, ['banderines']);
        send('down', x, y);
        // A hand that trembles does not want what was behind.
        send('move', x + 3, y + 2);
        send('up', x + 3, y + 2);
        const now = mundo.foto(),
          plants = before.semillas.filter((s) => !now.semillas.includes(s)),
          houses = before.casas.filter((c) => !now.casas.includes(c)),
          paths = before.camino === now.camino ? 0 : 1;
        expect(plants.length + houses.length + paths).toBeLessThan(2);
        if (p?.tipo === 'planta') expect(plants.map((s) => s.id)).toEqual([p.semilla]);
        if (p?.tipo === 'casa') expect(houses.map((c) => c.id)).toEqual([p.casa.id]);
        if (p?.tipo === 'obra' && vista.sobre(x + 3, y + 2) === p) expect(now).toEqual(before);
        if (p && p.tipo in seen) seen[p.tipo as keyof typeof seen]++;
        mundo.volver(before);
      }
    expect(Math.min(...Object.values(seen))).toBeGreaterThan(5);
  }, 30000);

  it('adds a floor only to the house that is seen', async () => {
    const { mundo, vista, send } = await open('casa');
    let trees = 0;
    for (let y = 100; y < 600; y += 20)
      for (let x = 20; x < 1000; x += 20) {
        if (vista.sobre(x, y)?.tipo !== 'planta') continue;
        trees++;
        const before = mundo.casas();
        send('down', x, y);
        send('up', x, y);
        // It may be room for a new one, but the ones that there were stay as they were.
        expect(mundo.casas().slice(0, before.length)).toEqual(before);
        mundo.casas.set(before);
      }
    expect(trees).toBeGreaterThan(5);
  }, 30000);

  it('joins another path also when it ends against a house', async () => {
    const { mundo, vista, send } = await open('camino');
    mundo.volver({
      terreno: [],
      camino: [{ puntos: [-60, 0, 60].map((z) => [-92, 640 + z] as const) }],
      casas: [{ id: 1, x: 0, z: 600, ancho: 110, estilo: 'gema', pisos: 1 }],
      semillas: [],
    });
    const to = (type: string, x: number) => send(type, ...vista.camara.pr(x, 640, 0));
    to('down', -330);
    for (let x = -320; x < 0; x += 10) to('move', x);
    // Its ink has been painted before it ends.
    await wait(80);
    to('up', 0);
    const { puntos } = mundo.camino()[1];
    expect(puntos.at(-1)![0]).toBeCloseTo(-92, 0);
    expect(fino(puntos).at(-1)).toEqual(puntos.at(-1));
  }, 15000);

  it('does not tell what has been erased', async () => {
    const { frame, mundo, vista, send } = await open('camino'),
      told = vi.spyOn(frame, 'tell'),
      to = (type: string, x: number, z: number) => send(type, ...vista.camara.pr(x, z, 0));
    mundo.volver({ terreno: [], camino: [], casas: [], semillas: [] });
    await wait(100);
    // Over a river: the bridge is told first, and its lamps wait.
    mundo.terreno.set([
      {
        sube: -1,
        r: 60,
        puntos: [
          [-300, 400],
          [300, 400],
        ],
      },
    ]);
    await wait(100);
    to('down', 200, 620);
    for (let z = 620; z >= 240; z -= 20) to('move', 200, z);
    to('up', 200, 240);
    await wait(500);
    const { length } = mundo.faroles();
    expect(length).toBeGreaterThan(0);
    expect(told).toHaveBeenCalledTimes(1);
    frame.choose('borrar');
    TestBed.tick();
    to('down', 200, 620);
    for (let z = 620; z >= 240; z -= 20) to('move', 200, z);
    to('up', 200, 240);
    expect(mundo.faroles().length).toBeLessThan(length);
    await wait(5500);
    expect(told).toHaveBeenCalledTimes(1);
  }, 25000);

  it('undoes nothing while the book moves', async () => {
    const { mano, mundo, vista, send } = await open('tierra');
    send('down', 440, 440);
    send('move', 500, 440);
    send('up', 500, 440);
    const written = mundo.foto();
    mano.action!().run();
    mano.undo();
    expect(mundo.foto()).toEqual(written);
    await vi.waitFor(() => expect(vista.enMarcha()).toBe(false), { timeout: 6000 });
    mano.undo();
    expect(mundo.terreno().length).toBe(written.terreno.length - 1);
  }, 15000);

  it('does not leave the stump of a path where it only taps', async () => {
    const { mundo, send } = await open('camino'),
      before = mundo.camino();
    for (let y = 300; y < 600; y += 30)
      for (let x = 40; x < 1000; x += 30) {
        send('down', x, y);
        send('move', x + 3, y + 2);
        send('up', x + 3, y + 2);
      }
    expect(mundo.camino()).toBe(before);
  }, 15000);
});
