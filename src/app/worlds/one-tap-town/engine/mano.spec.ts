import { Frame } from '../../../kit/frame';
import { TEXTS } from '../texts';
import { oneTapTown } from '../world';
import { INICIO } from './inicio';
import { crearMano } from './mano';
import { altura, ver } from './mapa';
import { crearMundo } from './mundo';
import { follaje } from './plantas';
import { celdas, orden } from './tablero';
import type { Escrito, Mano, Punto } from './tipos';
import { crearVista } from './vista';

const W = 1200,
  H = 700;
const cuadros = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand of the town', () => {
  let limpiar: (() => void)[] = [];
  afterEach(() => {
    limpiar.forEach((f) => f());
    limpiar = [];
  });

  async function montar(escrito: Escrito = INICIO) {
    const escena = document.createElement('div');
    escena.style.cssText = `position: fixed; inset: 0; width: ${W}px; height: ${H}px`;
    document.body.append(escena);
    const frame = new Frame(oneTapTown),
      mundo = crearMundo(escrito),
      vista = crearVista(escena, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo, camara } = vista,
      dicho: string[] = [];
    frame.tell = (n) => void dicho.push(n.text);
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    limpiar.push(() => (mano.destroy(), frame.destroy(), escena.remove()));
    await cuadros(3);
    const { left, top } = lienzo.getBoundingClientRect();
    const evento = (que: string, [x, y]: Punto, dedo = 0, buttons = 1): void => {
      const de = { clientX: left + x, clientY: top + y, pointerId: dedo + 1, buttons };
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + que, { ...de, pointerType: dedo ? 'touch' : 'mouse' }),
      );
    };
    return { frame, mundo, vista, mano, camara, dicho, evento, lienzo };
  }

  it('is one thing on the piece that is seen, if it trembles between down and up', async () => {
    const { frame, mundo, vista, mano, evento } = await montar();
    let probados = 0;
    for (const que of ['borrar', 'casa']) {
      frame.choose(que);
      await cuadros(2);
      for (let k = 0; k < 900; k++) {
        const p: Punto = [30 + ((k * 137) % (W - 60)), 30 + ((k * 59) % (H - 60))],
          dedo = k % 2,
          corre = dedo ? 11 : 4,
          lado = [[corre, 0], [0, corre], [-corre, 0], [0, -corre]][k % 4], // prettier-ignore
          hasta: Punto = [p[0] + lado[0], p[1] + lado[1]],
          bajo = vista.piezaEn(...p);
        // Only where trembling goes to another piece is there something to see.
        if (bajo < 0 || vista.piezaEn(...hasta) === bajo) continue;
        const antes = mundo.foto();
        evento('down', p, dedo);
        evento('move', hasta, dedo);
        if (probados % 9 === 0) await cuadros(1);
        evento('up', hasta, dedo, 0);
        const cambian = mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i]));
        expect(cambian.filter((i) => i !== bajo)).toEqual([]);
        if (cambian.length) mano.undo();
        expect(mundo.foto()).toEqual(antes);
        probados++;
      }
    }
    expect(probados).toBeGreaterThan(60);
  });

  it('touches the tree that is seen, not the piece behind its crown', async () => {
    const { vista, camara } = await montar();
    let copas = 0;
    for (const { c, adornos } of vista.oleada.vistas)
      for (const { planta, x, y, h, e } of adornos) {
        if (!follaje(planta)) continue;
        const [px, py] = ver(x, y, h),
          [sx, sy] = camara.aPantalla([px, py - 70 * e]);
        // It, or something that is in front of it.
        expect(orden.indexOf(vista.piezaEn(sx, sy))).toBeGreaterThanOrEqual(orden.indexOf(c.id));
        copas++;
      }
    expect(copas).toBeGreaterThan(20);
  });

  it('keeps the view where it is when one of three fingers goes up', async () => {
    const { camara, evento } = await montar();
    for (const sale of [1, 2, 3]) {
      const dedos: Punto[] = [[200, 300], [300, 300], [800, 320]]; // prettier-ignore
      dedos.forEach((p, k) => evento('down', p, k + 1));
      const { x, y, z } = camara.cam;
      evento('up', dedos[sale - 1], sale, 0);
      for (const k of [1, 2, 3]) if (k !== sale) evento('move', dedos[k - 1], k);
      expect([camara.cam.x, camara.cam.y, camara.cam.z]).toEqual([x, y, z]);
      for (const k of [1, 2, 3]) if (k !== sale) evento('up', dedos[k - 1], k, 0);
    }
  });

  it('holds what was grabbed: with two moves in a frame, and after the wheel', async () => {
    const { frame, camara, evento, lienzo } = await montar(),
      lejos = (a: Punto, b: Punto) => Math.hypot(a[0] - b[0], a[1] - b[1]) * camara.cam.z;
    evento('down', [500, 300], 1);
    evento('down', [600, 300], 2);
    const medio = camara.aMundo(550, 300);
    for (let k = 1; k <= 12; k++) {
      evento('move', [500 - k * 5, 300], 1);
      if (k % 2) await cuadros(1);
      evento('move', [600 + k * 5, 300], 2);
    }
    expect(lejos(camara.aMundo(550, 300), medio)).toBeLessThan(1);
    evento('up', [440, 300], 1, 0);
    evento('up', [660, 300], 2, 0);

    frame.choose('mover');
    await cuadros(2);
    const { left, top } = lienzo.getBoundingClientRect(),
      en = { clientX: left + 400, clientY: top + 300 };
    for (let k = 0; k < 2; k++)
      lienzo.dispatchEvent(new WheelEvent('wheel', { ...en, deltaY: 240, cancelable: true }));
    evento('down', [400, 300]);
    const agarrado = camara.aMundo(400, 300);
    for (let k = 0; k < 10; k++) {
      evento('move', [400 + (k % 2) * 4, 300]);
      await cuadros(1);
    }
    evento('move', [430, 310]);
    expect(lejos(camara.aMundo(430, 310), agarrado)).toBeLessThan(1);
    evento('up', [430, 310], 0, 0);
  });

  it('tells what there is at the end of the stroke, and not what there was on the way', async () => {
    // A river of one piece, with a meadow at both sides.
    const rio = celdas.find((c) => c.y > 250 && Math.abs(c.x) < 300 && Math.min(...c.lados) >= 0)!,
      vacia: Mano = { nivel: 1, que: '', estilo: 'gema', pisos: 0, semilla: false },
      { frame, mundo, camara, dicho, evento } = await montar(
        INICIO.map((_, i) => ({ ...vacia, nivel: i === rio.id ? 0 : 1 })),
      ),
      medio = (i: number): Punto => camara.aPantalla(ver(celdas[i].x, celdas[i].y));
    frame.choose('camino');
    await cuadros(2);
    evento('down', medio(rio.lados[0]));
    evento('move', medio(rio.id));
    await cuadros(2);
    evento('move', medio(rio.lados[2]));
    await cuadros(2);
    expect(mundo.piezas[rio.id].dibujo().puente).toBe(true);
    evento('up', medio(rio.lados[2]), 0, 0);
    await cuadros(2);
    expect(dicho[0]).toBe(TEXTS.notices.puente);
  });

  it('writes the same pieces with a slow hand and a fast one', { timeout: 60_000 }, async () => {
    const { frame, mundo, mano, evento } = await montar(),
      antes = mundo.foto();
    frame.choose('plantar');
    await cuadros(2);
    /** The same line, in so many moves. */
    const trazo = async ([ax, ay]: Punto, [bx, by]: Punto, partes: number): Promise<number[]> => {
      evento('down', [ax, ay]);
      for (let k = 1; k <= partes; k++) {
        evento('move', [ax + ((bx - ax) * k) / partes, ay + ((by - ay) * k) / partes]);
        await cuadros(1);
      }
      evento('up', [bx, by], 0, 0);
      const cambian = mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i]));
      mano.undo();
      await cuadros(5);
      return cambian;
    };
    // prettier-ignore
    const lineas: [Punto, Punto][] = [[[420, 560], [720, 160]], [[250, 300], [900, 420]], [[760, 180], [330, 520]]];
    for (const [de, a] of lineas) {
      const deUna = await trazo(de, a, 1);
      expect(deUna.length).toBeGreaterThan(5);
      for (const partes of [7, 50]) expect(await trazo(de, a, partes)).toEqual(deUna);
    }
  });

  it('ends a lost stroke where it was seen, not where the mouse comes back', async () => {
    const { frame, mundo, vista, evento } = await montar();
    frame.choose('plantar');
    await cuadros(2);
    const antes = mundo.foto(),
      bajo = vista.piezaEn(600, 420);
    evento('down', [600, 420]);
    evento('move', [602, 421]);
    evento('move', [200, 300], 0, 0);
    await cuadros(2);
    const cambian = mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i]));
    expect(cambian.filter((i) => i !== bajo)).toEqual([]);
  });

  it('ends a lost stroke before it begins another one', async () => {
    const { frame, mundo, vista, mano, camara, evento } = await montar(),
      cambian = () => mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i])),
      antes = mundo.foto(),
      // Two meadows, far from each other.
      prados = celdas
        .filter(({ id }) => antes[id].que === '' && antes[id].nivel === 1 && !antes[id].semilla)
        .map(({ id, x, y }) => ({ id, p: camara.aPantalla(ver(x, y, altura(1))) }))
        .filter(({ id, p }) => vista.piezaEn(...p) === id),
      [{ id: bajoUna, p: una }, { id: bajoOtra, p: otra }] = [prados[0], prados.at(-1)!];
    // The button goes up where the page cannot hear it, and the next thing that is heard is another touch.
    for (const dedo of [0, 1]) {
      frame.choose('plantar');
      await cuadros(2);
      evento('down', una);
      evento('down', otra, dedo);
      evento('up', otra, dedo, 0);
      expect(cambian()).toEqual([bajoUna, bajoOtra].sort((a, b) => a - b));
      mano.undo();
      expect(cambian()).toEqual([bajoUna]);
      mano.undo();

      frame.choose('mover');
      await cuadros(2);
      evento('down', una);
      frame.choose('plantar');
      await cuadros(2);
      evento('down', otra, dedo);
      evento('up', otra, dedo, 0);
      expect(cambian()).toEqual([bajoOtra]);
      mano.undo();
    }
  });

  it('does not hear the mouse while there is a finger', async () => {
    const { frame, mundo, vista, camara, evento } = await montar(),
      antes = mundo.foto(),
      bajo = vista.piezaEn(600, 420);
    for (const que of ['plantar', 'mover']) {
      frame.choose(que);
      await cuadros(2);
      const { x, z } = camara.cam;
      evento('down', [600, 420], 1);
      evento('move', [610, 420], 1);
      evento('move', [200, 300], 0, 0);
      evento('down', [200, 300]);
      evento('up', [200, 300], 0, 0);
      evento('move', [612, 420], 1);
      evento('up', [612, 420], 1, 0);
      expect((x - camara.cam.x) * z).toBeCloseTo(que === 'mover' ? 12 : 0);
    }
    expect(mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i]))).toEqual([bajo]);
  });

  it('keeps the view still under a hand that is writing', async () => {
    const { frame, mundo, vista, mano, camara, evento, lienzo } = await montar();
    frame.choose('plantar');
    await cuadros(2);
    const antes = mundo.foto(),
      ver0 = { ...camara.cam },
      bajo = vista.piezaEn(600, 420);
    evento('down', [600, 420]);
    for (let k = 0; k < 4; k++) mano.pan!(60, 0);
    lienzo.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, cancelable: true }));
    await cuadros(2);
    expect(camara.cam).toEqual(ver0);
    evento('up', [600, 420], 0, 0);
    expect(mundo.foto().flatMap((m, i) => (m === antes[i] ? [] : [i]))).toEqual([bajo]);
    mano.pan!(60, 0);
    expect(camara.cam.x).not.toBe(ver0.x);
  });

  it('writes nothing with a finger that was still waiting when all was cancelled', async () => {
    const { frame, mundo, mano, evento } = await montar(),
      espera = () => new Promise((ok) => setTimeout(ok, 130));
    frame.choose('casa');
    await cuadros(2);
    const antes = mundo.foto();
    for (const cancelar of [() => mano.cancel(), () => frame.choose('borrar')]) {
      evento('down', [600, 420], 1);
      cancelar();
      await espera();
      evento('up', [600, 420], 1, 0);
      await cuadros(1);
      expect(mundo.foto()).toEqual(antes);
      expect(mano.canUndo()).toBe(false);
    }
  });
});
