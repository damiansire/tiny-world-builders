import { TAU, type Lienzo } from '../../../drawings/pincel';
import { crearCamara } from './camara';
import { crearCosas, type Cosa } from './cosas';
import { caja, crearFotos } from './fotos';
import { CELDAS, celda, vueltasDe } from './malla';
import { crearMundo } from './mundo';
import { enCelda } from './lugares';
import { crearPaisaje } from './paisaje';
import { angulo, cruz, ejeAngulo, girarQ, norma, tangente } from './vector';
import { crearVolumen } from './volumen';

/** One of each thing, with houses of every kind and height. */
function deTodo() {
  const mundo = crearMundo(),
    libre = [...vueltasDe(enCelda(-1000, 0), 14).flat()];
  mundo.casas.update((hs) => [
    ...hs,
    ...(['gema', 'hongo', 'taller'] as const).flatMap((estilo, i) =>
      [1, 2, 3, 4].map((pisos) => {
        const c = libre[i * 40 + pisos * 9];
        return {
          id: 100 + i * 10 + pisos,
          c,
          estilo,
          pisos,
          ancho: 118,
          giro: tangente(celda[c], [pisos - 2.5, 1, i - 1]),
        };
      }),
    ),
  ]);
  // The highest steps that a path can have.
  const [alta] = vueltasDe(enCelda(1000, 0), 1)[1];
  mundo.tierra.update((t) => t.map((n, c) => (c === alta ? 3 : c === enCelda(1000, 0) ? 0 : n)));
  mundo.camino.update((s) => new Set([...s, enCelda(1000, 0), alta]));
  mundo.semillas.update(
    (s) => new Set([...s, ...Array.from({ length: CELDAS / 3 }, (_, i) => i * 3)]),
  );
  const camara = crearCamara();
  camara.medir(800, 600, 1);
  camara.acercar(0.45);
  const cosas = crearCosas(mundo, crearPaisaje(mundo), camara)();
  return { camara, volumen: crearVolumen(camara), cosas: cosas.filter((c) => !c.viva) };
}
const vista = (k: number) =>
  girarQ(ejeAngulo(norma([Math.sin(k), Math.cos(k * 2), 0.3]), k * 2.1), ejeAngulo([1, 0, 0], k));

/** Whether something is painted outside of its box. The papers are squares, and it stands in the middle. */
function seSale({ camara, volumen }: ReturnType<typeof deTodo>, c: Cosa, ctx: Lienzo): boolean {
  const lado = ctx.canvas.width,
    [x, y] = camara.en(c.n, c.h),
    [x0, y0, w, h] = caja(camara, c);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, lado, lado);
  volumen.desde(x - lado / 2, y - lado / 2, () => {
    volumen.pararse(ctx, c.n, c.f, c.h, c.escala);
    c.pintar(volumen, 0, Infinity);
  });
  volumen.recto();
  ctx.clearRect(lado / 2 + x0, lado / 2 + y0, w, h);
  const { data } = ctx.getImageData(0, 0, lado, lado);
  // The alpha is the highest byte.
  return new Uint32Array(data.buffer).some((v) => v > 0x0fffffff);
}
const papel = (lado: number): Lienzo => {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = lado;
  return lienzo.getContext('2d', { willReadFrequently: true })!;
};

describe('the pictures of what stands', () => {
  it('have room for the whole thing, from anywhere', () => {
    const todo = deTodo(),
      { camara, cosas } = todo,
      porClase = new Map<string, typeof cosas>();
    for (const c of cosas) {
      const clase =
          c.que + (c.casa ? c.casa.estilo + c.casa.pisos : c.que === 'escalera' ? c.alto : ''),
        lista = porClase.get(clase) ?? [];
      if (lista.length < 2) porClase.set(clase, [...lista, c]);
    }
    expect(porClase.size).toBeGreaterThan(20);
    expect([...porClase.keys()]).toContain('escalera118');
    const ctx = papel(440),
      cortadas = new Set<string>();
    for (let k = 0; k < 14; k++) {
      camara.poner(vista(k));
      for (const [clase, lista] of porClase)
        for (const c of lista)
          if (camara.cerca(c.n) >= -0.4 && seSale(todo, c, ctx)) cortadas.add(clase);
    }
    expect([...cortadas]).toEqual([]);
  });

  it('have room for the light of a round house at night, wherever its door is', () => {
    const todo = deTodo(),
      { camara, volumen } = todo,
      hongo = todo.cosas.find((c) => c.casa?.estilo === 'hongo' && c.casa.ancho < 110)!,
      ctx = papel(1200),
      // On the side of the night, and lying down: its door can look up or down the screen.
      alli = norma([0.85, 0, 0.53]),
      lleva = ejeAngulo(norma(cruz(hongo.n, alli)), angulo(hongo.n, alli));
    // As near as it begins on a screen with many pixels.
    camara.medir(2560, 1440, 2);
    camara.acercar(camara.zoomInicial());
    const salidas: number[] = [];
    for (let k = 0; k < 24; k++) {
      camara.poner(girarQ(ejeAngulo(alli, (k * TAU) / 24), lleva));
      if (seSale(todo, hongo, ctx)) salidas.push(k);
    }
    expect(volumen.f.noche).toBeGreaterThan(0.4);
    expect(salidas).toEqual([]);
  });

  it('are where the thing is, taken now or some time ago', () => {
    const { camara, volumen, cosas } = deTodo(),
      fotos = crearFotos(camara, volumen),
      ctx = document.createElement('canvas').getContext('2d')!,
      puesta = vi.spyOn(ctx, 'setTransform');
    camara.poner(vista(3));
    const c = cosas.find((x) => x.casa && camara.cerca(x.n) > 0.3)!;
    expect(fotos.poner(ctx, c, 640)).toBe(false);
    expect(fotos.renovar([c])).toBe(false);
    camara.poner(girarQ(ejeAngulo(norma([0.4, 1, 0.2]), 0.12), camara.cam.q));
    // No time for all of them: the old one has to do.
    const reloj = vi.spyOn(performance, 'now');
    let ms = 0;
    reloj.mockImplementation(() => (ms += 1000));
    const otras = cosas.filter((x) => x !== c && x.planta).slice(0, 5);
    // The new ones first, and then this one again.
    while (fotos.renovar([...otras, c]));
    camara.poner(girarQ(ejeAngulo(norma([0.4, 1, 0.2]), 0.12), camara.cam.q));
    expect(fotos.renovar([...otras, c])).toBe(true);
    reloj.mockRestore();
    expect(fotos.poner(ctx, c, 640)).toBe(true);
    const [a, b, , , x, y] = puesta.mock.lastCall as unknown as number[],
      [fx, fy] = camara.en(c.n, c.h);
    expect(Math.hypot(x - fx, y - fy)).toBeLessThan(1e-6);
    expect(Math.hypot(a - 1, b)).toBeLessThan(0.2);
    // At rest they are all taken again, and laid without any matrix.
    expect(fotos.renovar([c])).toBe(false);
    fotos.poner(ctx, c, 640);
    expect(puesta.mock.lastCall as unknown).toEqual([1, 0, 0, 1, 0, 0]);
    fotos.destruir();
  });

  it('are never from too long ago, though the big things that have none are many', () => {
    const { camara, volumen, cosas } = deTodo(),
      fotos = crearFotos(camara, volumen),
      sacadas = vi.fn(),
      chicas = cosas
        .filter((c) => c.planta)
        .slice(0, 40)
        .map((c) => ({ ...c, pintar: sacadas })),
      // So near that no picture is worth it.
      grandes = cosas.filter((c) => c.casa).map((c) => ({ ...c, bulto: 4000 }));
    vi.spyOn(performance, 'now').mockReturnValue(0);
    const todas = [...grandes, ...chicas];
    camara.poner(vista(1));
    fotos.renovar(todas);
    expect(sacadas).toHaveBeenCalledTimes(chicas.length);
    sacadas.mockClear();
    // A quarter of a turn: each one is taken again every fifteen degrees or so.
    for (let k = 0; k < 40; k++) {
      camara.poner(girarQ(ejeAngulo([0, 1, 0], Math.PI / 2 / 40), camara.cam.q));
      fotos.renovar(todas);
    }
    expect(sacadas.mock.calls.length).toBeGreaterThan(chicas.length * 5);
    vi.restoreAllMocks();
    fotos.destruir();
  });

  it('take the time that they have, though there are big things among them that need none', () => {
    const { camara, volumen, cosas } = deTodo(),
      fotos = crearFotos(camara, volumen),
      sacadas = vi.fn(),
      chicas = cosas
        .filter((c) => c.planta)
        .slice(0, 60)
        .map((c) => ({ ...c, pintar: sacadas })),
      grandes = cosas
        .slice(0, 60)
        .map((c, k) => ({ ...c, clave: `big ${k}`, bulto: 4000, pintar: sacadas })),
      todas = [...grandes, ...chicas];
    // Each one takes a millisecond, and there are three while it turns.
    vi.spyOn(performance, 'now').mockImplementation(() => sacadas.mock.calls.length);
    camara.poner(vista(1));
    fotos.renovar(todas);
    const enCada: number[] = [];
    for (let k = 0; k < 30; k++) {
      camara.poner(girarQ(ejeAngulo([0, 1, 0], 0.05), camara.cam.q));
      sacadas.mockClear();
      fotos.renovar(todas);
      enCada.push(sacadas.mock.calls.length);
    }
    expect(new Set(enCada)).toEqual(new Set([3]));
    // One that is new takes the place of an old one.
    camara.poner(girarQ(ejeAngulo([0, 1, 0], 0.05), camara.cam.q));
    sacadas.mockClear();
    fotos.renovar([
      ...todas,
      ...chicas.slice(0, 2).map((c) => ({ ...c, clave: `${c.clave} new` })),
    ]);
    expect(sacadas).toHaveBeenCalledTimes(3);
    vi.restoreAllMocks();
    fotos.destruir();
  });

  it('are more again in a fast turn after a slow one, though a sheet with only one takes long', () => {
    const { camara, volumen, cosas } = deTodo(),
      fotos = crearFotos(camara, volumen),
      sacadas = vi.fn(),
      hojas = vi.spyOn(OffscreenCanvas.prototype, 'transferToImageBitmap'),
      todas = cosas
        .filter((c) => c.planta)
        .slice(0, 60)
        .map((c) => ({ ...c, pintar: sacadas }));
    vi.spyOn(performance, 'now').mockImplementation(
      () => hojas.mock.calls.length * 1.2 + sacadas.mock.calls.length * 0.4,
    );
    const girar = (cuanto: number): number => {
      camara.poner(girarQ(ejeAngulo([0, 1, 0], cuanto), camara.cam.q));
      const antes = sacadas.mock.calls.length;
      fotos.renovar(todas);
      return sacadas.mock.calls.length - antes;
    };
    camara.poner(vista(1));
    fotos.renovar(todas);
    for (let k = 0; k < 40; k++) expect(girar(0.003)).toBe(1);
    const rapido = Array.from({ length: 20 }, () => girar(0.05));
    // Four of them and their sheet take less than three milliseconds.
    expect(rapido.at(-1)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...rapido)).toBeLessThan(7);
    vi.restoreAllMocks();
    fotos.destruir();
  });

  it('do not stop the page the first time', () => {
    const { camara, volumen, cosas } = deTodo(),
      fotos = crearFotos(camara, volumen),
      sacadas = vi.fn(),
      hojas = vi.spyOn(OffscreenCanvas.prototype, 'transferToImageBitmap'),
      todas = cosas.slice(0, 60).map((c) => ({ ...c, pintar: sacadas }));
    // Each one takes two milliseconds.
    vi.spyOn(performance, 'now').mockImplementation(() => sacadas.mock.calls.length * 2);
    camara.poner(vista(1));
    let cuadros = 1,
      antes = 0;
    for (; fotos.renovar(todas, true); cuadros++) {
      expect(sacadas.mock.calls.length - antes).toBeLessThan(10);
      antes = sacadas.mock.calls.length;
    }
    expect(cuadros).toBeGreaterThan(5);
    // All the ones of a frame go in the same sheet.
    expect(hojas).toHaveBeenCalledTimes(cuadros);
    vi.restoreAllMocks();
    // After that, one that is new does not wait.
    fotos.renovar(cosas);
    const ctx = document.createElement('canvas').getContext('2d')!;
    expect(cosas.every((c) => fotos.poner(ctx, c, 640))).toBe(true);
    fotos.destruir();
  });

  it('are the same in a sheet with others as each one alone', { timeout: 60_000 }, () => {
    const { camara, volumen, cosas } = deTodo(),
      [junta, sola] = [papel(500), papel(500)],
      faltan = new Set<string>();
    for (const k of [0, 3, 5]) {
      camara.poner(vista(k));
      const fotos = crearFotos(camara, volumen),
        estas = cosas.filter((c) => camara.cerca(c.n) > 0.05);
      fotos.renovar(estas);
      for (const c of estas) {
        const [x, y] = camara.en(c.n, c.h),
          X = Math.round(x) - 250,
          Y = Math.round(y) - 250;
        for (const g of [junta, sola]) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, 500, 500);
        }
        // The canvas is a window over the scene, with the thing in its middle.
        camara.cam.cx -= X;
        camara.cam.cy -= Y;
        const puesta = fotos.poner(junta, c, 640);
        camara.cam.cx += X;
        camara.cam.cy += Y;
        if (!puesta) continue;
        volumen.desde(X, Y, () => {
          volumen.pararse(sola, c.n, c.f, c.h, c.escala, c.deDia);
          c.pintar(volumen, 0, Infinity);
        });
        const [a, b] = [junta, sola].map((g) => g.getImageData(0, 0, 500, 500).data);
        let otros = 0;
        for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 100) otros++;
        if (otros > 60) faltan.add(`${c.que} ${c.casa?.estilo ?? ''} ${otros}`);
      }
      fotos.destruir();
    }
    expect([...faltan]).toEqual([]);
  });
});
