import { Frame } from '../../../kit/frame';
import { curvedHorizon } from '../world';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { crearVista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand on the horizon', () => {
  it('forgets a finger that was about to begin when another tool is chosen', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    frame.choose('borrar');
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    lienzo.setPointerCapture = () => undefined;
    // It arrives turning: how far it got would depend on how fast this computer is.
    vista.giro.llegar();
    await frames(4);
    const { left, top } = lienzo.getBoundingClientRect();
    const send = (type: string) =>
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: left + 500,
          clientY: top + 500,
          pointerId: 1,
          pointerType: 'touch',
        }),
      );
    const antes = mundo.foto();
    for (const deja of [() => frame.choose('tierra'), () => mano.cancel()]) {
      send('down');
      deja();
      await new Promise((ok) => setTimeout(ok, 150));
      send('up');
      expect(mundo.foto()).toEqual(antes);
      expect(mano.canUndo()).toBe(false);
    }
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('ends a stroke where the button was let go, although nobody saw it', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    frame.choose('camino');
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    lienzo.setPointerCapture = () => undefined;
    vista.giro.llegar();
    await frames(4);
    const { left, top } = lienzo.getBoundingClientRect();
    const send = (type: string, x: number, buttons: number) =>
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: left + x,
          clientY: top + 600,
          pointerId: 1,
          pointerType: 'mouse',
          buttons,
        }),
      );
    send('down', 300, 1);
    send('move', 420, 1);
    send('move', 900, 0);
    expect(mano.canUndo()).toBe(true);
    const hecho = mundo.foto();
    send('move', 950, 0);
    await frames(3);
    send('up', 950, 0);
    expect(mundo.foto()).toEqual(hecho);
    mano.undo();
    expect(mano.canUndo()).toBe(false);
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('erases one plant for each click, although the hand trembles', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    frame.choose('borrar');
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    vista.giro.llegar();
    await frames(4);
    const { left, top } = lienzo.getBoundingClientRect();
    const send = (type: string, x: number, y: number) =>
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: left + x,
          clientY: top + y,
          pointerId: 1,
          pointerType: 'mouse',
          buttons: +(type !== 'up'),
        }),
      );
    let taken = 0;
    for (let y = 200; y < 640; y += 24)
      for (let x = 20; x < 1000; x += 24) {
        const before = mundo.foto();
        send('down', x, y);
        send('move', x + 3, y + 2);
        send('up', x + 3, y + 2);
        const plants = before.semillas.length - mundo.semillas().length;
        taken += plants;
        expect(plants).toBeLessThan(2);
        mundo.volver(before);
      }
    expect(taken).toBeGreaterThan(10);
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('counts two clicks that come before the next frame as two', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    lienzo.setPointerCapture = () => undefined;
    vista.giro.llegar();
    vista.giro.llegar();
    const click = (x: number, y: number) => {
      const { left, top } = lienzo.getBoundingClientRect();
      for (const [type, buttons] of [
        ['down', 1],
        ['up', 0],
      ] as const)
        lienzo.dispatchEvent(
          new PointerEvent('pointer' + type, {
            clientX: left + x,
            clientY: top + y,
            pointerId: 1,
            pointerType: 'mouse',
            buttons,
          }),
        );
    };
    const pisos = () => mundo.casas().reduce((n, h) => n + h.pisos, 0);
    let floors = 0,
      taken = 0;
    for (const tool of ['casa', 'borrar']) {
      frame.choose(tool);
      await frames(4);
      for (let y = 200; y < 640; y += 40)
        for (let x = 20; x < 1000; x += 40) {
          const before = mundo.foto(),
            [houses, high] = [mundo.casas().length, pisos()];
          click(x, y);
          const one = mundo.foto();
          click(x, y);
          if (tool === 'casa' && one.casas.length === houses && pisos() > high) {
            floors++;
            const highest = Math.max(...mundo.casas().map((h) => h.pisos));
            expect(pisos() - high === 2 || highest === 4).toBe(true);
          }
          if (one.casas.length < houses) taken++;
          // Each step back takes back something.
          while (mano.canUndo()) {
            const now = mundo.foto();
            mano.undo();
            expect(mundo.foto()).not.toEqual(now);
          }
          expect(mundo.foto()).toEqual(before);
        }
    }
    expect(floors).toBeGreaterThan(3);
    expect(taken).toBeGreaterThan(3);
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('says why a quick tap is refused, also where the last one made something', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    frame.choose('casa');
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    lienzo.setPointerCapture = () => undefined;
    vista.giro.llegar();
    vista.giro.llegar();
    await frames(4);
    let refused = 0;
    for (let x = 60; x < 1000 && !refused; x += 80) {
      const before = mundo.casas();
      let houses = before;
      for (let k = 0; k < 6; k++) {
        const { left, top } = lienzo.getBoundingClientRect();
        for (const type of ['down', 'up'])
          lienzo.dispatchEvent(
            new PointerEvent('pointer' + type, {
              clientX: left + x,
              clientY: top + 460,
              pointerId: 1,
              pointerType: 'touch',
            }),
          );
        await frames(2);
        if (mundo.casas() === houses) break;
        houses = mundo.casas();
      }
      if (houses !== before) {
        refused++;
        expect(frame.label()?.bad).toBe(true);
      }
      while (mano.canUndo()) mano.undo();
    }
    expect(refused).toBeGreaterThan(0);
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('goes to a side with Shift and the wheel, in whichever way the system tells it', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon);
    const mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { cam } = vista.camara;
    vista.giro.llegar();
    await frames(4);
    for (const way of [{ deltaY: 100 }, { deltaX: 100 }]) {
      const { u, v } = cam;
      vista.lienzo.dispatchEvent(new WheelEvent('wheel', { shiftKey: true, ...way }));
      await frames(4);
      expect(Math.abs(cam.u - u)).toBeGreaterThan(20);
      expect(Math.abs(cam.v - v)).toBeLessThan(1);
    }
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
  it('does not tell what was taken away while its notice waited', () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(curvedHorizon),
      told = vi.spyOn(frame, 'tell'),
      { camino, ...inicio } = crearMundo().foto(),
      nada = camino.map(() => 0),
      mundo = crearMundo({ ...inicio, camino: nada, semillas: [] }),
      vista = crearVista(stage, mundo),
      cuadro = vi.spyOn(vista, 'enCadaCuadro'),
      mano = crearMano(mundo, vista, frame);
    const pasan = (segundos: number): void => {
      vista.tiempos.avanzar(segundos);
      cuadro.mock.calls[0][0].avanza();
    };
    // The bridges are told first, and the rest waits for its turn.
    mundo.camino.set(camino);
    pasan(0.1);
    expect(told).toHaveBeenCalledTimes(1);
    pasan(4.5);
    expect(told).toHaveBeenCalledTimes(2);
    mundo.camino.set(nada);
    pasan(4.5);
    expect(told).toHaveBeenCalledTimes(2);
    // Nobody was told about it: it is news again.
    mundo.camino.set(camino);
    pasan(0.1);
    expect(told).toHaveBeenCalledTimes(3);
    mano.destroy();
    frame.destroy();
    stage.remove();
  });
});
