import { Frame } from '../../../kit/frame';
import type { MountedWorld } from '../../../kit/world';
import { TEXTS } from '../texts';
import { curvedSea } from '../world';
import { lejos } from './esfera';
import { ALDEA, OBRAS, en, esDeObra } from './inicio';
import { crearMano } from './mano';
import { crearMundo, type Mundo } from './mundo';
import type { Pixel } from './puntero';
import { altoEn } from './suelo';
import { crearVista, type Vista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
/** On the meadow of the first island, where a house fits, and its height. */
const MEADOW = [150, -170, 15] as const;

describe.each(['mouse', 'touch'])('the hand on the sea, with %s', (pointerType) => {
  let stage: HTMLElement, frame: Frame, world: MountedWorld, mundo: Mundo, vista: Vista;
  beforeEach(async () => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    frame = new Frame(curvedSea);
    mundo = crearMundo();
    vista = crearVista(stage, mundo);
    world = crearMano(mundo, vista, frame);
    // A pointer that no hand moves cannot be captured.
    vista.lienzo.setPointerCapture = () => undefined;
    frame.choose('casa');
    await frames(2);
    // The eye is already there: on a slow machine its way takes too long.
    vista.mirada.mirar(9, true);
    expect(vista.mirada.seMueve(true)).toBe(false);
  });
  afterEach(() => {
    world.destroy();
    frame.destroy();
    stage.remove();
  });

  let buttons = 0;
  function pointer(type: string, [x, y]: Pixel, more: PointerEventInit = {}): void {
    const { left, top } = vista.lienzo.getBoundingClientRect(),
      at = { clientX: left + x, clientY: top + y };
    if (type !== 'pointermove') buttons = type === 'pointerdown' ? 1 : 0;
    vista.lienzo.dispatchEvent(
      new PointerEvent(type, { ...at, pointerId: 1, pointerType, buttons, ...more }),
    );
  }
  function wheel([x, y]: Pixel, deltaY: number): void {
    const { left, top } = vista.lienzo.getBoundingClientRect(),
      at = { clientX: left + x, clientY: top + y };
    vista.lienzo.dispatchEvent(new WheelEvent('wheel', { ...at, deltaY }));
  }
  function pixel(x: number, y: number, alto: number): Pixel {
    const { camara } = vista;
    camara.ver(en(x, y), alto);
    return [camara.P.x / camara.cam.dpr, camara.P.y / camara.cam.dpr];
  }
  async function tap(q: Pixel): Promise<void> {
    pointer('pointermove', q);
    pointer('pointerdown', q);
    await frames(2);
    pointer('pointerup', q);
    await frames(2);
  }

  it('adds floors to a house, and says why it cannot have another one', async () => {
    const [x, y, alto] = MEADOW,
      had = mundo.casas().length;
    await tap(pixel(x, y, alto));
    expect(mundo.casas().length).toBe(had + 1);
    const wall = pixel(x, y, alto + 45);
    for (const floors of [2, 3, 3]) {
      await tap(wall);
      expect(mundo.casas().at(-1)!.pisos).toBe(floors);
    }
    // The finger is up already, and it can still be read.
    expect(frame.label()).toMatchObject({ text: TEXTS.house.top, bad: true });
  });

  it('says why not also when the taps are so quick that no frame is painted in between', async () => {
    const [x, y, alto] = MEADOW,
      quick = async (q: Pixel): Promise<void> => {
        for (const type of ['pointermove', 'pointerdown', 'pointerup']) pointer(type, q);
        await frames(2);
      };
    await quick(pixel(x, y, alto));
    const wall = pixel(x, y, alto + 45);
    for (const floors of [2, 3]) {
      await quick(wall);
      expect(mundo.casas().at(-1)!.pisos).toBe(floors);
      // Nothing is said where something was just made.
      expect(frame.label()).toBeNull();
    }
    await quick(wall);
    expect(mundo.casas().at(-1)!.pisos).toBe(3);
    expect(frame.label()).toMatchObject({ text: TEXTS.house.top, bad: true });
  });

  it('does nothing in the open sea when it is dragged down', async () => {
    const { tocar, cam } = vista.camara,
      before = mundo.tierra(),
      isOpen = ([x, y]: Pixel) => {
        const p = tocar(x * cam.dpr, y * cam.dpr);
        return !!p && altoEn(p, mundo.islas()) === 0 && !esDeObra(p, 150);
      };
    let q: Pixel = [450, 420];
    for (let k = 0; k < 400 && !isOpen(q); k++) q = [40 + ((k * 97) % 820), 180 + ((k * 61) % 260)];
    expect(isOpen(q)).toBe(true);
    frame.choose('tierra');
    await frames(2);
    pointer('pointermove', q);
    pointer('pointerdown', q);
    for (const down of [30, 90]) {
      pointer('pointermove', [q[0], q[1] + down]);
      await frames(4);
      expect(frame.label()?.text).toBe(TEXTS.land.becomes[0]);
      expect(mundo.tierra()).toBe(before);
    }
    pointer('pointerup', [q[0], q[1] + 90]);
    await frames(2);
    expect(mundo.tierra()).toBe(before);
    expect(world.canUndo()).toBe(false);
  });

  it('does not move the ground of a building that stays, and says so before anybody touches it', async () => {
    const before = mundo.tierra(),
      { p, radio } = OBRAS[1],
      [x, y] = ALDEA.xy(p),
      // On the building, and beside it: a tap there would also take its ground.
      places = [pixel(x, y - radio + 20, 15), pixel(x, y - radio - 60, 15)];
    frame.choose('tierra');
    await frames(2);
    for (const q of places) {
      pointer('pointermove', q);
      await frames(2);
      expect(
        vista.apuntar.suelo(q[0] * vista.camara.cam.dpr, q[1] * vista.camara.cam.dpr),
      ).toBeTruthy();
      if (pointerType === 'mouse')
        expect(frame.label()).toMatchObject({ text: TEXTS.land.built, bad: true });
      pointer('pointerdown', q);
      for (const up of [40, 90, 140]) {
        pointer('pointermove', [q[0], q[1] - up]);
        await frames(4);
        expect(frame.label()).toMatchObject({ text: TEXTS.land.built, bad: true });
        expect(mundo.tierra()).toBe(before);
      }
      pointer('pointerup', [q[0], q[1] - 140]);
      await frames(2);
      expect(mundo.tierra()).toBe(before);
    }
  });

  it('erases one thing with a hand that trembles', async () => {
    const path = mundo.camino()[1],
      p = path.pts[4],
      seed = { id: 99999, p };
    mundo.semillas.update((l) => [...l, seed]);
    frame.choose('borrar');
    await frames(2);
    vista.camara.ver(p, 15);
    const { P, cam } = vista.camara,
      [x, y]: Pixel = [P.x / cam.dpr, P.y / cam.dpr];
    pointer('pointerdown', [x, y]);
    // A finger may be the first of two.
    await vi.waitUntil(() => !mundo.semillas().includes(seed), 8000);
    for (const [dx, dy] of [
      [2, 1],
      [-1, 3],
      [3, -2],
    ])
      pointer('pointermove', [x + dx, y + dy]);
    await frames(2);
    expect(mundo.camino()[1]).toBe(path);
    pointer('pointermove', [x + 14, y]);
    await frames(2);
    expect(mundo.camino()[1]).not.toBe(path);
    pointer('pointerup', [x + 14, y]);
  });

  it('says that a peak only goes down when a tap does nothing there', async () => {
    const [x, y] = MEADOW,
      had = mundo.tierra();
    frame.choose('tierra');
    for (const [high, h, isPeak] of [
      [3.05, 108, false],
      [4.05, 158, true],
    ] as const) {
      mundo.tierra.set([...had, { id: 99997, p: en(x, y), r: 120, alto: high, baja: false }]);
      await frames(2);
      const before = mundo.tierra(),
        q = pixel(x, y, h);
      if (pointerType === 'mouse') {
        pointer('pointermove', q);
        await frames(2);
        expect(frame.label()?.text).toBe(isPeak ? TEXTS.land.peak : TEXTS.land.both);
      }
      await tap(q);
      expect(mundo.tierra() === before).toBe(isPeak);
      expect(world.canUndo()).toBe(!isPeak);
      if (!isPeak) world.undo();
    }
  });

  it('never brings land out of the water with the eraser', async () => {
    const [x, y, alto] = MEADOW,
      p = en(x, y),
      had = mundo.tierra();
    frame.choose('borrar');
    // Sunk until it is a lake, and only a bit lower than it was.
    for (const [hasta, h] of [
      [0.1, 0],
      [0.9, alto],
    ]) {
      const sinks = { id: 99998, p, r: 90, alto: hasta, baja: true };
      mundo.tierra.set([...had, sinks]);
      await frames(2);
      expect(altoEn(p, mundo.islas())).toBeCloseTo(hasta, 1);
      const before = mundo.tierra();
      await tap(pixel(x, y, h));
      expect(mundo.tierra()).toContain(sinks);
      if (hasta > 0.5) continue;
      expect(mundo.tierra()).toBe(before);
      expect(world.canUndo()).toBe(false);
      if (pointerType === 'mouse') expect(frame.label()?.text).toBe(TEXTS.erase.nothing);
    }
  });

  it('erases nothing through a building that stays', async () => {
    const { p, id } = OBRAS[0],
      obra = () => vista.cosas().find((s) => s.clave === id)!;
    await vi.waitUntil(() => obra().hoja(), 8000);
    const before = mundo.foto();
    frame.choose('borrar');
    await frames(2);
    for (const h of [10, 40, 70, 100, 130]) {
      vista.camara.ver(p, obra().alto + h);
      const { P, cam } = vista.camara;
      await tap([P.x / cam.dpr, P.y / cam.dpr]);
      if (pointerType === 'mouse') expect(frame.label()?.text).toBe(TEXTS.land.built);
    }
    expect(mundo.foto()).toEqual(before);
    expect(world.canUndo()).toBe(false);
  });

  it('holds the ground: the view waits, and the wheel does not take it away', async () => {
    const { cam, tocar } = vista.camara,
      q: Pixel = [300, 380],
      under = () => tocar(q[0] * cam.dpr, q[1] * cam.dpr, 10)!;
    // The view is still coming when the hand arrives.
    wheel(q, -120);
    await frames(2);
    pointer('pointerdown', q);
    pointer('pointermove', [q[0] + 10, q[1]]);
    pointer('pointermove', q);
    const held = under(),
      high = cam.alto;
    await frames(12);
    expect(cam.alto).toBeCloseTo(high, 5);
    expect(lejos(under(), held)).toBeLessThan(0.01);
    wheel(q, 120);
    await frames(12);
    expect(cam.alto).toBeGreaterThan(high * 1.05);
    expect(lejos(under(), held)).toBeLessThan(0.5);
    pointer('pointerup', q);
  });

  it('gives back the same world when everything is undone, also in a hurry', async () => {
    const before = mundo.foto(),
      [x, y, alto] = MEADOW;
    for (const tool of ['casa', 'tierra', 'plantar', 'borrar']) {
      frame.choose(tool);
      await frames(2);
      // Without waiting for a frame between one and the next.
      for (let k = 0; k < 6; k++) {
        const q = pixel(x + k * 40, y - k * 40, alto);
        pointer('pointerdown', q);
        pointer('pointerup', q);
      }
      await frames(2);
    }
    expect(world.canUndo()).toBe(true);
    for (let k = 0; k < 60 && world.canUndo(); k++) world.undo();
    expect(world.canUndo()).toBe(false);
    const after = mundo.foto();
    for (const key of Object.keys(before) as (keyof typeof before)[])
      expect(after[key]).toBe(before[key]);
  });

  it('lets go when the button of the mouse went up in another window', async () => {
    const mouse: PointerEventInit = { pointerType: 'mouse' },
      back = { ...mouse, buttons: 0 },
      q = pixel(...MEADOW),
      had = mundo.casas().length;
    pointer('pointermove', q, back);
    pointer('pointerdown', q, mouse);
    await frames(2);
    pointer('pointermove', [q[0] + 300, q[1] + 200], back);
    await frames(2);
    expect(mundo.casas().length).toBe(had + 1);
    // Where it was, and not where it came back.
    expect(lejos(mundo.casas().at(-1)!.p, en(MEADOW[0], MEADOW[1]))).toBeLessThan(30);
    expect(world.canUndo()).toBe(true);

    pointer('pointerdown', q, { ...mouse, button: 2, buttons: 2 });
    pointer('pointermove', [q[0] + 40, q[1]], { ...mouse, buttons: 2 });
    const { obra } = vista.mirada;
    pointer('pointermove', [q[0] + 300, q[1]], back);
    pointer('pointermove', [q[0] - 200, q[1]], back);
    expect(vista.mirada.obra).toBe(obra);
    expect(vista.lienzo.style.cursor).toBe('');
  });

  it('forgets a finger that was still waiting, with Escape and with another tool', async () => {
    const finger: PointerEventInit = { pointerId: 7, pointerType: 'touch' },
      before = mundo.foto(),
      q = pixel(...MEADOW);
    for (const leave of [() => world.cancel(), () => frame.choose('plantar')]) {
      frame.choose('casa');
      await frames(2);
      pointer('pointerdown', q, finger);
      leave();
      // More than what a finger waits.
      await new Promise((ok) => setTimeout(ok, 160));
      pointer('pointermove', [q[0] + 20, q[1]], finger);
      pointer('pointerup', [q[0] + 20, q[1]], finger);
      await frames(2);
      expect(mundo.foto()).toEqual(before);
      expect(world.canUndo()).toBe(false);
    }
  });

  it('goes on with the two fingers that stay, of three or more', async () => {
    const { mirada } = vista,
      finger = (pointerId: number): PointerEventInit => ({ pointerId, pointerType: 'touch' });
    pointer('pointerdown', [200, 300], finger(1));
    pointer('pointerdown', [300, 300], finger(2));
    pointer('pointerdown', [800, 300], finger(3));
    pointer('pointerdown', [850, 500], finger(4));
    await frames(2);
    const { z, foco } = mirada;
    pointer('pointerup', [200, 300], finger(1));
    pointer('pointermove', [301, 300], finger(2));
    pointer('pointerup', [301, 300], finger(2));
    pointer('pointermove', [801, 300], finger(3));
    await frames(2);
    expect(mirada.zConstruye).toBeCloseTo(z, 2);
    expect(lejos(mirada.foco, foco)).toBeLessThan(6);
    pointer('pointerup', [801, 300], finger(3));
    pointer('pointerup', [850, 500], finger(4));
    // Almost together, coming closer does not take the view to the ground.
    pointer('pointerdown', [300, 300], finger(5));
    pointer('pointerdown', [318, 300], finger(6));
    pointer('pointermove', [312, 300], finger(6));
    expect(mirada.zConstruye).toBeCloseTo(z, 3);
    pointer('pointerup', [312, 300], finger(6));
    pointer('pointerup', [300, 300], finger(5));
  });
});

it('still says how to sail with a finger when the ship is chosen again', async () => {
  const { matchMedia } = window;
  vi.spyOn(window, 'matchMedia').mockImplementation((q) =>
    q.includes('coarse') ? ({ matches: true } as MediaQueryList) : matchMedia.call(window, q),
  );
  const stage = document.createElement('div'),
    frame = new Frame(curvedSea),
    mundo = crearMundo(),
    world = crearMano(mundo, crearVista(stage, mundo), frame);
  const hints: string[] = [];
  for (const tool of ['navegar', 'tierra', 'navegar', 'navegar']) {
    frame.choose(tool);
    await frames(1);
    hints.push(frame.hint());
  }
  world.destroy();
  frame.destroy();
  vi.restoreAllMocks();
  const { sailWithFinger } = TEXTS;
  expect(hints).toEqual([sailWithFinger, hints[1], sailWithFinger, sailWithFinger]);
  expect(hints[1]).not.toBe(sailWithFinger);
});
