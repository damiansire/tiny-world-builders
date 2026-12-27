import { Frame } from '../../../kit/frame';
import { paintedGarden } from '../world';
import { cosaEn } from './apuntar';
import { crearCasa } from './herramientas/casa';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { OBRAS } from './planeta';
import type { Casa, Escrito, Punto, Trazo } from './tipos';
import { crearVista } from './vista';

const VACIO: Escrito = { tierra: [], camino: [], casas: [], semillas: [] };
const CASA: Casa = { id: 1, x: -250, y: 100, estilo: 'gema', ancho: 130, pisos: 1, giro: 0 };
const camino = (de: number, a: number, y: (x: number) => number): Trazo => ({
  id: 1,
  puntos: Array.from({ length: Math.round((a - de) / 20) + 1 }, (_, k): Punto => [
    de + k * 20,
    y(de + k * 20),
  ]),
});
const cuadros = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand over the garden', () => {
  let escena: HTMLElement,
    fin = (): void => undefined;
  beforeEach(() => {
    escena = document.createElement('div');
    escena.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(escena);
  });
  afterEach(() => {
    fin();
    escena.remove();
  });

  async function montar(escrito: Partial<Escrito>, herramienta: string) {
    const mundo = crearMundo({ ...VACIO, ...escrito }),
      vista = crearVista(escena, mundo),
      frame = new Frame(paintedGarden),
      mano = crearMano(mundo, vista, frame),
      { lienzo, camara } = vista;
    fin = () => (mano.destroy(), frame.destroy());
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    frame.choose(herramienta);
    await cuadros(2);
    const mueve = (tipo: string, [x, y]: Punto, pointerType = 'mouse', pointerId = 1): void => {
      const { left, top } = lienzo.getBoundingClientRect();
      lienzo.dispatchEvent(
        new PointerEvent(tipo, {
          clientX: left + x,
          clientY: top + y,
          pointerType,
          pointerId,
          buttons: tipo === 'pointermove' ? 1 : 0,
        }),
      );
    };
    return {
      mundo,
      vista,
      frame,
      mano,
      camara,
      mueve,
      /** The pixel where a place is seen, or something that is `alto` over it. */
      pixel([x, y]: Punto, alto = 0): Punto {
        const { cam } = camara;
        return [
          (x - cam.x) * cam.z + cam.W / 2,
          (vista.seVe(x, y) - alto - cam.y) * cam.z + cam.H / 2,
        ];
      },
      async trazo([ax, ay]: Punto, [bx, by]: Punto, pasos = 10): Promise<void> {
        mueve('pointerdown', [ax, ay]);
        for (let k = 1; k <= pasos; k++)
          mueve('pointermove', [ax + ((bx - ax) * k) / pasos, ay + ((by - ay) * k) / pasos]);
        mueve('pointerup', [bx, by]);
        await cuadros(1);
      },
      /** A finger that shakes a little. */
      tocar([x, y]: Punto): void {
        mueve('pointerdown', [x, y]);
        mueve('pointermove', [x + 4, y]);
        mueve('pointerup', [x + 4, y]);
      },
    };
  }

  it('keeps the view when one of three fingers goes up', async () => {
    const { camara, mueve } = await montar({}, 'mano');
    mueve('pointerdown', [200, 300], 'touch', 1);
    mueve('pointerdown', [300, 300], 'touch', 2);
    mueve('pointerdown', [700, 300], 'touch', 3);
    await cuadros(2);
    const { x, z } = camara.cam;
    mueve('pointerup', [200, 300], 'touch', 1);
    mueve('pointermove', [301, 300], 'touch', 2);
    await cuadros(2);
    expect(camara.cam.z / z).toBeCloseTo(1, 1);
    expect(Math.abs(camara.cam.x - x) * z).toBeLessThan(5);
  });

  it('shows a house where it is going to stand, also on low ground', async () => {
    const taller = await montar({}, 'casa'),
      ctx = document.createElement('canvas').getContext('2d')!,
      pone = vi.spyOn(ctx, 'translate');
    crearCasa(taller).muestra(ctx, { x: -500, y: 340, sy: 340, px: 0, py: 0 }, 0, false);
    expect(pone.mock.calls[0]).toEqual([-500, taller.vista.seVe(-500, 340)]);
  });

  it('erases the flowers in front of a house, and not the house', async () => {
    const { mundo, pixel, tocar } = await montar(
      { casas: [CASA], semillas: [{ id: 1, x: -250, y: 160 }] },
      'borrar',
    );
    const [{ que, x, y }] = mundo.plantas();
    expect(que).toBe('cantero');
    tocar(pixel([x, y], 16));
    expect(mundo.semillas()).toEqual([]);
    expect(mundo.casas()).toEqual([CASA]);
  });

  it('erases a tree, and not the path that was behind it', async () => {
    const antes = [camino(-420, -80, () => 80)],
      { mundo, pixel, tocar } = await montar(
        { camino: antes, semillas: [{ id: 1, x: -250, y: 150, que: 'roble' }] },
        'borrar',
      );
    tocar(pixel([-250, 150], 62));
    expect(mundo.semillas()).toEqual([]);
    expect(mundo.camino()).toBe(antes);
    tocar(pixel([-250, 80]));
    expect(mundo.camino().length).toBe(2);
  });

  it('puts no floor on a house that is behind a tree', async () => {
    const { mundo, pixel, tocar } = await montar(
      { casas: [CASA], semillas: [{ id: 1, x: -250, y: 225, que: 'roble' }] },
      'casa',
    );
    tocar(pixel([-250, 225], 90));
    expect(mundo.casas()[0].pisos).toBe(1);
    tocar(pixel([-250, 100], 20));
    expect(mundo.casas()[0].pisos).toBe(2);
  });

  it('erases a whole row of flowers in one stroke, also from far, and one with a tap', async () => {
    const semillas = Array.from({ length: 14 }, (_, k) => ({
        id: k + 1,
        x: -430 + k * 27,
        y: 120,
      })),
      { mundo, camara, pixel, mueve, tocar } = await montar({ semillas }, 'borrar');
    camara.acercar(0.1, 450, 300, true);
    const [x0, y] = pixel([-450, 120], 4),
      [x1] = pixel([-60, 120], 4);
    expect(mundo.plantas().length).toBe(14);
    tocar(pixel([mundo.plantas()[6].x, 120], 4));
    expect(mundo.semillas().length).toBe(13);
    mueve('pointerdown', [x0, y]);
    for (let x = x0; x <= x1; x += 5) mueve('pointermove', [x, y]);
    mueve('pointerup', [x1, y]);
    expect(mundo.semillas()).toEqual([]);
  });

  it('does not erase the path that a building hides', async () => {
    const { x, y, r } = OBRAS[1],
      antes = [camino(x - 260, x + 260, () => y - r)],
      { mundo, vista, pixel, mueve } = await montar({ camino: antes }, 'borrar'),
      [px, py] = pixel([x, y - r]);
    expect(cosaEn(vista.cosas(), { x, sy: vista.seVe(x, y - r) })?.tipo).toBe('obra');
    mueve('pointerdown', [px - 30, py]);
    mueve('pointermove', [px + 30, py]);
    mueve('pointerup', [px + 30, py]);
    expect(mundo.camino()).toBe(antes);
    // Without what is seen of it, nobody could take away the rest.
    for (const lado of [-1, 1]) {
      mueve('pointerdown', pixel([x + lado * 260, y - r]));
      mueve('pointermove', pixel([x + lado * r * 0.93, y - r]));
      mueve('pointerup', pixel([x + lado * r * 0.93, y - r]));
    }
    expect(mundo.camino()).toEqual([]);
  });

  it('sows nothing that the eraser cannot take away', async () => {
    const { mundo, frame, pixel, tocar, trazo } = await montar({}, 'plantar'),
      { x, y } = OBRAS.find((o) => o.id === 'mercado')!,
      /** A pixel of the picture of the market. What is sown there falls behind it. */
      sobre = (lado: number, alto: number): Punto => [
        pixel([x + lado, y])[0],
        pixel([x, y], alto)[1],
      ];
    // All of this one would be hidden.
    tocar(sobre(-10, 80));
    expect(mundo.semillas()).toEqual([]);
    for (const alto of [110, 135, 160]) for (const lado of [-60, -10, 40]) tocar(sobre(lado, alto));
    expect(mundo.semillas().length).toBeGreaterThan(2);
    frame.choose('borrar');
    await cuadros(1);
    for (let alto = 260; alto > 80; alto -= 18) await trazo(sobre(-190, alto), sobre(190, alto));
    expect(mundo.semillas()).toEqual([]);
  });

  it('draws no path that the eraser cannot take away', async () => {
    const { mundo, frame, pixel, trazo } = await montar(
      { tierra: [{ x: -250, y: 130, alto: 120 }] },
      'camino',
    );
    // All of this one is behind the market.
    await trazo(pixel([182, -735]), pixel([262, -735]));
    expect(mundo.camino()).toEqual([]);
    // Some of this one is behind the hill: it goes away with what is seen of it.
    await trazo(pixel([-250, -110]), pixel([-250, 330]));
    expect(mundo.camino().length).toBe(1);
    frame.choose('borrar');
    await cuadros(1);
    await trazo(pixel([-250, -130]), pixel([-250, 350]), 40);
    expect(mundo.camino()).toEqual([]);
  });

  it('does nothing with a finger that was still waiting when it was cancelled', async () => {
    const { mundo, mano, frame, pixel, mueve } = await montar({}, 'plantar'),
      donde = pixel([-250, 130]),
      alCancelar = [() => mano.cancel(), () => frame.choose('casa')];
    for (const cancela of alCancelar) {
      mueve('pointerdown', donde, 'touch', 1);
      cancela();
      await new Promise((ok) => setTimeout(ok, 160));
      mueve('pointerup', donde, 'touch', 1);
      expect(mundo.foto()).toEqual(VACIO);
    }
  });

  it('ends where it was when the button went up out of the page', async () => {
    const { mundo, mano, frame, vista, camara, mueve } = await montar({}, 'camino'),
      { left, top } = vista.lienzo.getBoundingClientRect();
    const vuelve = (x: number, y: number): boolean =>
      vista.lienzo.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: left + x,
          clientY: top + y,
          pointerType: 'mouse',
          pointerId: 1,
        }),
      );
    mueve('pointerdown', [200, 420]);
    mueve('pointermove', [330, 420]);
    vuelve(600, 200);
    expect(mano.canUndo()).toBe(true);
    const [hasta] = camara.aMundo(330, 420);
    for (const [x] of mundo.camino()[0].puntos) expect(x).toBeLessThan(hasta + 1);
    frame.choose('mano');
    await cuadros(2);
    mueve('pointerdown', [200, 420]);
    mueve('pointermove', [260, 420]);
    const { x } = camara.cam;
    vuelve(600, 200);
    vuelve(640, 200);
    await cuadros(2);
    expect(camara.cam.x).toBeCloseTo(x, 6);
  });

  it('begins another stroke when nobody saw how the last one ended', async () => {
    const { mundo, mano, mueve, trazo } = await montar({}, 'camino');
    mueve('pointerdown', [200, 420]);
    mueve('pointermove', [330, 420]);
    await trazo([200, 520], [330, 520]);
    expect(mundo.camino().length).toBe(2);
    mano.undo();
    expect(mundo.camino().length).toBe(1);
  });

  it('shows a long bridge while one of its ends is seen', async () => {
    const { mundo, vista, camara } = await montar(
        { tierra: [0, 1, 2, 3, 4].map((k) => ({ x: -640 + k * 130, y: 60, alto: -78 })) },
        'mano',
      ),
      puente = vi.spyOn(vista.estampas, 'puente');
    mundo.camino.set([camino(-900, 140, () => 60)]);
    const largo = mundo.puentes().find((p) => p.bx - p.ax > 420)!;
    expect(largo).toBeDefined();
    camara.acercar(9, 450, 300, true);
    const [derecha, medio] = camara.aMundo(900, 300),
      { z } = camara.cam;
    camara.arrastrar((derecha - largo.ax - 12) * z, (medio - 60) * z);
    await cuadros(4);
    expect(camara.aMundo(900, 0)[0]).toBeLessThan((largo.ax + largo.bx) / 2 - 190);
    puente.mockClear();
    await cuadros(4);
    expect(puente).toHaveBeenCalled();
  });

  it('leaves where it was what it does not erase of a path, and writes once for each frame', async () => {
    const { mundo, pixel, mueve } = await montar(
      { camino: [camino(-440, 340, (x) => 60 + 45 * Math.sin((x + 440) * 0.0375))] },
      'borrar',
    );
    const [{ puntos }] = mundo.lineas(),
      estaban = new Set(puntos.map(String)),
      escribe = vi.spyOn(mundo.camino, 'set');
    mueve('pointerdown', pixel(puntos[0]));
    await cuadros(2);
    for (let k = 4; k <= 32; k += 4) {
      escribe.mockClear();
      mueve('pointermove', pixel(puntos[k]));
      await cuadros(2);
      expect(escribe.mock.calls.length).toBeLessThan(3);
    }
    mueve('pointerup', pixel(puntos[32]));
    const quedan = mundo.lineas().flatMap((l) => l.puntos);
    expect(quedan.length).toBeGreaterThan(40);
    expect(quedan.length).toBeLessThan(puntos.length - 30);
    expect(quedan.every((p) => estaban.has(String(p)))).toBe(true);
  });
  it('does not tell what was erased while its notice waited', async () => {
    const { mundo, vista, frame, trazo } = await montar({}, 'camino'),
      cuenta = vi.spyOn(frame, 'tell');
    const pasan = async (segundos: number): Promise<void> => {
      for (let s = 0; s < segundos; s += 0.25) vista.tiempos.avanzar(0.25);
      await cuadros(2);
    };
    // Its lamps are told first, and the grass around it waits for its turn.
    await trazo([200, 330], [700, 330]);
    await pasan(0);
    expect(cuenta).toHaveBeenCalledTimes(1);
    frame.choose('borrar');
    await cuadros(2);
    await trazo([180, 330], [720, 330], 40);
    expect(mundo.lineas()).toEqual([]);
    await pasan(4.5);
    expect(cuenta).toHaveBeenCalledTimes(1);
    // Nobody was told about it: it is news again.
    frame.choose('camino');
    await cuadros(2);
    await trazo([200, 330], [700, 330]);
    await pasan(0);
    expect(cuenta).toHaveBeenCalledTimes(2);
  });
});
