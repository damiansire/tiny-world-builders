import { limitar } from '../../../drawings/azar';
import { TEXTS } from '../texts';
import { CAMINO, PARED } from './colores';
import { R, giroDe, hacia, ir, lejos, mapa, punto, ronda, unidad, type V3 } from './esfera';
import { crearBorrar } from './herramientas/borrar';
import type { Punta, Taller } from './herramientas/herramienta';
import { INICIO, PASO, en } from './inicio';
import { crearMundo } from './mundo';
import { nivelEn } from './suelo';
import type { Empuje, Escrito, Trazo } from './tipos';
import { crearVista, type Vista } from './vista';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
const MAR = mapa(unidad([0.3, -0.8, 0.5]), [0, 1, 0]);
let id = 1000;
const empuje = (y: number, r: number, alto = 1): Empuje => ({
  id: ++id,
  p: MAR.p(0, y),
  r,
  alto,
  baja: false,
});

describe('what is seen on the ball', () => {
  let stage: HTMLElement, vista: Vista;
  /** Looks north from the south of `y`, near the ground, and nothing moves the eye. */
  async function open(con: Partial<Escrito>, y: number, z = 0.02) {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    const mundo = crearMundo({ tierra: [], casas: [], camino: [], semillas: [], ...con });
    vista = crearVista(stage, mundo);
    const foco = MAR.p(0, y);
    Object.assign(vista.mirada, { foco, obra: foco, f: hacia(foco, MAR.p(0, y + 900)) });
    Object.assign(vista.mirada, { z, zConstruye: z, construye: 1 });
    vista.enCadaCuadro({
      avanza: () => undefined,
      timon: () => null,
      construye: () => true,
      sujeta: () => true,
      pinta: () => undefined,
      ocupada: () => true,
      tapada: () => false,
    });
    await frames(3);
    return { mundo, ...vista.camara };
  }
  /** Whether a pixel is of the grass of a hill, and not of a bush, a wall or a door. */
  function esPasto(x: number, y: number): boolean {
    const c = vista.lienzo.getContext('2d')!,
      [r, g, b] = c.getImageData(Math.round(x), Math.round(y), 1, 1).data;
    return r > 120 && g > r && g - b > 20;
  }
  /** How many pixels are of some colors. */
  function cuantos(colores: readonly string[]): number {
    const { width, height } = vista.lienzo,
      { data } = vista.lienzo.getContext('2d')!.getImageData(0, 0, width, height),
      tonos = new Set(colores.map((t) => parseInt(t.slice(1), 16)));
    let son = 0;
    for (let k = 0; k < data.length; k += 4)
      if (tonos.has((data[k] << 16) | (data[k + 1] << 8) | data[k + 2])) son++;
    return son;
  }
  afterEach(() => {
    vista.destruir();
    stage.remove();
  });

  it.each([
    ['is seen', 1, true],
    ['is behind a peak', 4.4, false],
  ])('finds what stands there only when it %s', async (_, alto, seVe) => {
    const p = MAR.p(0, 190),
      casa = { id: ++id, c: id, p, estilo: 'gema', ancho: 112, pisos: 1 } as const,
      { P, ver } = await open(
        {
          tierra: [empuje(0, 500), empuje(0, 150, alto)],
          casas: [casa],
          semillas: [{ id: ++id, p }],
        },
        -200,
      );
    ver(p, 45);
    const { x, y } = P;
    expect(vista.apuntar.suelo(x, y)!.nivel).toBe(seVe ? 2 : 5);
    expect(vista.apuntar.casa(x, y)?.casa?.id).toBe(seVe ? casa.id : undefined);
    expect(vista.apuntar.plantas(x, y).length).toBe(seVe ? 1 : 0);
  });

  it('hides the foot of a house behind the near part of a hill that goes on farther than it', async () => {
    const loma = (x: number, y: number): Empuje => ({ ...empuje(0, 120, 2.05), p: MAR.p(x, y) }),
      delante = [-180, -120, -60, 0, 60, 120, 180].map((x) => loma(x, -20)),
      alLado = [40, 100, 160, 220, 280].map((y) => loma(200, y)),
      p = MAR.p(0, 100),
      casa = { id: ++id, c: id, p, estilo: 'gema', ancho: 112, pisos: 1 } as const,
      { mundo, cam, P, ver } = await open(
        { tierra: [empuje(0, 700), ...delante, ...alLado], casas: [casa] },
        -100,
        0.05,
      ),
      dentro = (q: V3) =>
        ronda(q, 10, 8).every((o) => nivelEn(o, mundo.islas()) === 3) &&
        punto(q, cam.u) > punto(p, cam.u);
    expect(mundo.islas()[0].lomas[0].length).toBe(1);
    expect(nivelEn(p, mundo.islas())).toBe(2);
    ver(p, 15);
    const { x, y, k } = P;
    let son = 0,
      pasto = 0;
    for (let dx = -40; dx <= 40; dx += 4)
      for (let dy = 0; dy < 60; dy++) {
        const [a, b] = [x + dx * k, y - dy * k],
          suelo = vista.apuntar.suelo(a, b);
        if (suelo?.nivel !== 3 || !dentro(suelo.p)) continue;
        son++;
        if (esPasto(a, b)) pasto++;
      }
    expect(son).toBeGreaterThan(40);
    // Some flowers grow there.
    expect(pasto / son).toBeGreaterThan(0.8);
  });

  it('cuts a house with one line, from side to side: no wall is left under what is hidden', async () => {
    const lomas = Array.from({ length: 24 }, (_, k) => ({
        ...empuje(0, 90 + (k % 4) * 15, k % 3 ? 2.05 : 3.05),
        p: MAR.p(((k * 137) % 700) - 350, ((k * 211) % 520) - 200),
      })),
      casas = Array.from({ length: 30 }, (_, k) => {
        const p = MAR.p(((k * 173) % 760) - 380, ((k * 97) % 600) - 150);
        return { id: ++id, c: id, p, estilo: 'hongo', ancho: 112, pisos: 2 } as const;
      });
    await open({ tierra: [empuje(0, 800), ...lomas], casas }, -260, 0.05);
    const c = vista.lienzo.getContext('2d')!,
      cortes: (readonly number[])[] = [];
    let linea: number[] = [];
    vi.spyOn(c, 'beginPath').mockImplementation(() => {
      linea = [];
      CanvasRenderingContext2D.prototype.beginPath.call(c);
    });
    vi.spyOn(c, 'lineTo').mockImplementation((x, y) => {
      linea.push(x);
      CanvasRenderingContext2D.prototype.lineTo.call(c, x, y);
    });
    vi.spyOn(c, 'clip').mockImplementation(() => {
      cortes.push(linea);
      Reflect.apply(CanvasRenderingContext2D.prototype.clip, c, []);
    });
    await frames(2);
    expect(cortes.length).toBeGreaterThan(10);
    for (const xs of cortes) expect(xs).toEqual(xs.toSorted((a, b) => a - b));
  });

  // From there the hill that is nearer to the eye is over the house on the screen, or at its side.
  it.each([
    [0.6, 200, -1100],
    [0.8, 200, 900],
    [1, 200, -900],
  ])('eats no house of the first village from high above: at %s', async (z, y, haciaX) => {
    await open(INICIO, 0, z);
    const c = vista.lienzo.getContext('2d')!,
      quita: number[] = [];
    let linea: (readonly [number, number])[] = [];
    vi.spyOn(c, 'moveTo').mockImplementation((x, y) => {
      linea = [[x, y]];
      CanvasRenderingContext2D.prototype.moveTo.call(c, x, y);
    });
    vi.spyOn(c, 'lineTo').mockImplementation((x, y) => {
      linea.push([x, y]);
      CanvasRenderingContext2D.prototype.lineTo.call(c, x, y);
    });
    // The shape of a clip goes four times as high as the picture, and between its two sides down to what hides it.
    vi.spyOn(c, 'clip').mockImplementation(() => {
      const [[lado, techo], ...resto] = linea,
        filo = resto.slice(2, -3).map(([, y]) => limitar((4 * y) / techo, 0, 1));
      // Some drawings have a clip of their own.
      if (filo.length > 4 && lado < 0 && resto[0][0] === lado && resto.at(-1)![0] === -lado)
        quita.push(filo.reduce((son, v) => son + v, 0) / filo.length);
      Reflect.apply(CanvasRenderingContext2D.prototype.clip, c, []);
    });
    const foco = en(z < 0.8 ? -200 : 0, y);
    Object.assign(vista.mirada, { foco, obra: foco, f: hacia(foco, en(haciaX, y)) });
    await frames(3);
    expect(punto(vista.mirada.foco, foco)).toBeCloseTo(1, 9);
    expect(Math.max(0, ...quita)).toBeLessThan(0.3);
  });

  it('keeps whole the wall of a house that has a slope at its side', async () => {
    const p = MAR.p(0, 0),
      loma = [-200, -130, -60, 10, 80, 150].map((y) => ({
        ...empuje(0, 120, 2.05),
        p: MAR.p(-110, y),
      })),
      casa = { id: ++id, c: id, p, estilo: 'gema', ancho: 112, pisos: 1 } as const,
      { mundo, P, ver } = await open(
        { tierra: [empuje(0, 700), ...loma], casas: [casa] },
        -100,
        0.05,
      );
    expect(nivelEn(p, mundo.islas())).toBe(2);
    expect(nivelEn(MAR.p(-50, 0), mundo.islas())).toBe(3);
    ver(p, 15);
    const { x, y, k } = P;
    for (let dy = 4; dy < 40; dy += 3)
      expect(esPasto(x - 34 * k, y - dy * k), `${dy} units over its foot`).toBe(false);
  });

  it('still paints the light of a lighthouse when its tower is out of the screen', async () => {
    const p = MAR.p(0, 0),
      casa = { id: ++id, c: id, p, estilo: 'gema', ancho: 112, pisos: 1 } as const,
      { mundo, cam, P, ver } = await open({ tierra: [empuje(0, 300)], casas: [casa] }, -150),
      [faro] = mundo.faros(),
      luz = vi.spyOn(vista.lienzo.getContext('2d')!, 'quadraticCurveTo');
    // It goes out by the right side, little by little.
    let x = -275;
    do {
      x -= 15;
      const foco = MAR.p(x, -150);
      Object.assign(vista.mirada, { foco, obra: foco, f: hacia(foco, MAR.p(x, 750)) });
      await frames(1);
      ver(faro.p, faro.alto);
    } while (x > -600 && P.x - 36 * P.k < cam.W + 45);
    expect(P.x - 36 * P.k).toBeGreaterThan(cam.W + 40);
    expect(P.x - 130 * P.k).toBeLessThan(cam.W);
    luz.mockClear();
    await frames(2);
    expect(luz.mock.calls.some(([, y]) => y === -119)).toBe(true);
  });

  it('paints the light and the water where the lighthouse and the fountain are painted', async () => {
    const casa = { id: ++id, c: id, p: MAR.p(0, 0), estilo: 'gema', ancho: 112, pisos: 1 } as const;
    await open({ tierra: [empuje(0, 300)], casas: [casa] }, -150, 0.3);
    const faro = vista.cosas().find((s) => s.mueve === 'faro')!,
      c = vista.lienzo.getContext('2d')!,
      pone = vi.spyOn(c, 'setTransform');
    for (const nace of [false, true]) {
      pone.mockClear();
      if (nace) vista.tiempos.nace(faro.clave);
      vista.enPie.pintar(c, faro);
      expect(pone.mock.calls.length).toBe(2);
      const [torre, luz] = pone.mock.calls as unknown as number[][];
      luz.forEach((v, k) => expect(v).toBeCloseTo(torre[k], 6));
    }
  });

  it('paints a path on the beach at the height of the beach, and not of the meadow', async () => {
    const pts = Array.from({ length: 30 }, (_, k) => MAR.p((k - 15) * PASO, 0)),
      // It is so low that all of it is a beach.
      { mundo, P, ver } = await open(
        { tierra: [empuje(0, 500, 0.5)], camino: [{ id: 1, pts }] },
        -200,
      );
    expect(new Set(mundo.tramos().suelo.map((b) => b.nivel))).toEqual(new Set([1]));
    const c = vista.lienzo.getContext('2d')!,
      cerca = (h: number) => {
        ver(MAR.p(6, -23), h);
        return P.y;
      },
      piso = parseInt(CAMINO.piso.slice(1), 16);
    ver(MAR.p(6, 0), 5);
    const x = Math.round(P.x);
    let ultimo = 0;
    for (let y = Math.round(P.y) - 20; y < P.y + 40; y++) {
      const [r, g, b] = c.getImageData(x, y, 1, 1).data;
      if (((r << 16) | (g << 8) | b) === piso) ultimo = y;
    }
    expect(Math.abs(ultimo - cerca(5))).toBeLessThan(Math.abs(ultimo - cerca(15)));
  });

  it.each([
    ['a house on a hill, when the whole planet is seen', 1, 0.15],
    ['the mast of the ship', 0.02, 0.05],
  ])('paints %s until the horizon hides it', async (que, z, pasa) => {
    const barco = z < 0.5,
      y = 1200,
      casa = { id: ++id, c: id, p: MAR.p(0, y), estilo: 'gema', ancho: 112, pisos: 3 } as const,
      { cam, P, ver, parado } = await open(
        barco ? {} : { tierra: [empuje(y, 300), empuje(y, 280, 4.05)], casas: [casa] },
        0,
        z,
      ),
      c = vista.lienzo.getContext('2d')!,
      u = ir(casa.p, hacia(casa.p, MAR.p(0, 0)), (cam.caida + pasa) * R),
      { foco } = vista.mirada,
      // The eye goes to where it is that far past the horizon.
      va = giroDe(cam.u, u);
    if (barco) vista.barco.p = casa.p;
    Object.assign(vista.mirada, { foco: va(foco), obra: va(foco), f: va(vista.mirada.f) });
    await frames(1);
    ver(casa.p, barco ? 0 : 158);
    expect(Math.acos(P.c) - cam.caida, que).toBeCloseTo(pasa, 1);
    expect(P.c).toBeLessThan(cam.hor);
    const pinta = vi.spyOn(c, 'drawImage'),
      donde: DOMMatrix[] = [];
    pinta.mockImplementation(() => void donde.push(c.getTransform()));
    await frames(2);
    parado(casa.p, barco ? 0 : 158);
    expect(donde.some(({ e, f }) => Math.hypot(e - P.x, f - P.y) < 3)).toBe(true);
  });

  it('paints the stairs of a hill that comes out over the horizon', async () => {
    const pts = Array.from({ length: 30 }, (_, k) => MAR.p(0, 60 + k * PASO)),
      { mundo, cam, P, ver } = await open(
        { tierra: [empuje(300, 330), empuje(300, 260, 4.05)], camino: [{ id: ++id, pts }] },
        -1500,
      ),
      altas = mundo.escaleras().filter((e) => e.h1 > 100);
    expect(altas.length).toBeGreaterThan(0);
    for (const e of altas) {
      ver(e.p, e.h0);
      expect(P.c).toBeLessThan(cam.hor);
    }
    expect(cuantos(['#b8987a'])).toBeGreaterThan(20);
  });

  it('paints the slopes of an island that is so long that a part of it is behind the eye', async () => {
    // To the right of the eye: from right over it, no slope is seen.
    const tierra = Array.from({ length: 20 }, (_, k) => {
      const y = -1200 + k * 90;
      return { ...empuje(y, 150, 3.1), p: MAR.p(330, y) };
    });
    await open({ tierra }, 0);
    expect(cuantos(PARED.flat())).toBeGreaterThan(2000);
  });

  it('takes a long bridge away by any of its boards', async () => {
    const pts = Array.from({ length: 41 }, (_, k) => MAR.p(-260 + k * PASO, 0)),
      colina = (x: number) => ({ ...empuje(0, 170, 2.05), p: MAR.p(x, 0) }),
      { mundo, P, ver } = await open(
        { tierra: [colina(-250), colina(250)], camino: [{ id: ++id, pts }] },
        -260,
        0.1,
      ),
      [puente] = mundo.puentes(),
      { camino } = mundo.foto(),
      borrar = crearBorrar({ mundo, vista, numero: () => ++id } as Taller),
      c = vista.lienzo.getContext('2d')!;
    expect(puente.largo).toBeGreaterThan(180);
    let lejosDelSuelo = 0;
    puente.pasos.forEach(({ p }, k) => {
      ver(p, puente.h[k]);
      const { x, y } = P,
        q: Punta = { x, y, dedo: false, p: vista.apuntar.suelo(x, y) };
      if (!q.p || lejos(q.p.p, p) > 60) lejosDelSuelo++;
      expect(borrar.muestra(c, q, false)).toEqual([TEXTS.erase.camino]);
      expect(borrar.pasa(q)).toBe(true);
      expect(mundo.pisadas().hay(p, 20)).toBeUndefined();
      borrar.olvida();
      mundo.camino.set(camino);
    });
    // What is under the hand there is the sea, much farther.
    expect(lejosDelSuelo).toBeGreaterThan(5);
  });

  it('shows the water in the middle of a hill that was sunk there', async () => {
    const hoyo = { ...empuje(0, 200, 0.02), baja: true },
      { mundo, P, ver } = await open({ tierra: [empuje(0, 420, 2.05), hoyo] }, 0, 0.3),
      [colina] = mundo.islas()[0].lomas[0],
      c = vista.lienzo.getContext('2d')!;
    expect(colina.length).toBe(2);
    let agua = 0;
    for (const [x, y] of [
      [0, 0],
      [-50, 0],
      [50, 0],
      [0, 50],
      [30, -30],
    ]) {
      ver(MAR.p(x, y), 0);
      expect(vista.apuntar.suelo(P.x, P.y)!.nivel).toBe(0);
      const [r, , b] = c.getImageData(Math.round(P.x), Math.round(P.y), 1, 1).data;
      if (b > r) agua++;
    }
    expect(agua).toBe(5);
  });

  it('takes something as seen while some of it is on the screen, however long it is', async () => {
    const { P, enPantalla } = await open({}, 0);
    Object.assign(P, { x: -700, y: 300, k: 2, z: 500 });
    expect(enPantalla([-400, -20, 10, 10])).toBe(true);
    expect(enPantalla([-400, -20, 10, 10], 0.5)).toBe(false);
    Object.assign(P, { x: 450, y: -150 });
    expect(enPantalla([-20, -20, 20, 10])).toBe(false);
    expect(enPantalla([-20, -20, 20, 90])).toBe(true);
    expect(enPantalla([-20, -20, 20, 10], 1, 90)).toBe(true);
  });

  it('paints a bridge that crosses the horizon, the part of here and what comes out from there', async () => {
    const fin = MAR.p(0, 1300),
      pts: V3[] = [MAR.p(0, -1300)];
    for (let p = pts[0]; lejos(p, fin) > PASO; pts.push(p)) p = ir(p, hacia(p, fin), PASO);
    const tierra = [empuje(-1250, 170), empuje(1250, 170)],
      camino: Trazo[] = [{ id: ++id, pts }],
      { mundo, cam, P, ver, tocar } = await open({ tierra, camino }, -1700, 0.12),
      [puente] = mundo.puentes(),
      c = vista.lienzo.getContext('2d')!;
    // Its middle is past the horizon.
    expect(punto(puente.pasos[puente.pasos.length >> 1].p, cam.u)).toBeLessThan(cam.hor);
    const deAca = { son: 0, estan: 0 },
      deAlla = { son: 0, estan: 0 };
    puente.pasos.forEach(({ p }, k) => {
      ver(p, puente.h[k]);
      const cerca = P.c > cam.hor,
        parte = cerca ? deAca : deAlla;
      // Of the near part, what has the sea behind; of the far one, what comes out over the horizon.
      if (cerca !== !!tocar(P.x, P.y)) return;
      const [r, , b] = c.getImageData(Math.round(P.x), Math.round(P.y), 1, 1).data;
      parte.son++;
      // The boards are brown and the sea is blue.
      if (r > b + 20) parte.estan++;
    });
    expect(deAca.son).toBeGreaterThan(15);
    expect(deAca.estan / deAca.son).toBeGreaterThan(0.85);
    expect(deAlla.son).toBeGreaterThan(15);
    expect(deAlla.estan / deAlla.son).toBeGreaterThan(0.85);
  });
});
