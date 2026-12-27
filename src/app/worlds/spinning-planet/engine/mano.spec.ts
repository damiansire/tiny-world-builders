import { Frame } from '../../../kit/frame';
import type { MountedWorld } from '../../../kit/world';
import { TEXTS } from '../texts';
import { spinningPlanet } from '../world';
import { DE_OBRA, enCelda } from './lugares';
import { CELDAS, celda, celdaDe, distancia, vecinas, cercaDe } from './malla';
import { crearMano } from './mano';
import { crearMundo, type Mundo } from './mundo';
import type { Casa, Escrito } from './tipos';
import {
  angulo,
  cruz,
  dot,
  ejeAngulo,
  girarQ,
  norma,
  por,
  resta,
  suma,
  tangente,
  type V3,
} from './vector';
import { crearVista, type Vista } from './vista';

const cuadros = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
/** Flat, dry and empty. */
const LLANO: Escrito = {
  tierra: new Int8Array(CELDAS),
  camino: new Set(),
  casas: [],
  semillas: new Set(),
};
type Punto = readonly [x: number, y: number];

describe('the hand on the planet', () => {
  let escena: HTMLElement, mundo: Mundo, vista: Vista, frame: Frame, mano: MountedWorld;
  beforeEach(() => {
    // The entrance is a turn: nobody can point at anything until it is over.
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (q) => ({ matches: q.includes('reduced-motion') }) as MediaQueryList,
    );
    escena = document.createElement('div');
    escena.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(escena);
  });
  async function montar(inicio?: Escrito) {
    mundo = crearMundo(inicio);
    vista = crearVista(escena, mundo);
    frame = new Frame(spinningPlanet);
    mano = crearMano(mundo, vista, frame);
    vista.lienzo.setPointerCapture = () => undefined;
    while (!vista.empezo()) await cuadros(1);
    await cuadros(4);
  }
  afterEach(() => {
    mano.destroy();
    frame.destroy();
    escena.remove();
    vi.restoreAllMocks();
  });

  const suceso = (tipo: string, [x, y]: Punto, mas: PointerEventInit = {}) => {
    const { left, top } = vista.lienzo.getBoundingClientRect();
    vista.lienzo.dispatchEvent(
      new PointerEvent(tipo, {
        clientX: left + x,
        clientY: top + y,
        pointerId: 1,
        pointerType: 'mouse',
        buttons: tipo === 'pointerup' ? 0 : 1,
        ...mas,
      }),
    );
  };
  async function elegir(cual: string) {
    frame.choose(cual);
    await cuadros(2);
  }
  async function trazo(...puntos: Punto[]) {
    suceso('pointermove', puntos[0], { buttons: 0 });
    await cuadros(2);
    suceso('pointerdown', puntos[0]);
    for (const p of puntos.slice(1)) {
      suceso('pointermove', p);
      await cuadros(2);
    }
    suceso('pointerup', puntos[puntos.length - 1]);
    await cuadros(2);
  }
  /** The pixel of a cell. */
  function de(c: number): Punto {
    const { cam } = vista.camara,
      [x, y] = vista.camara.en(celda[c], 0);
    return [x / cam.dpr, y / cam.dpr];
  }
  /** The same place in pixels of the canvas, for `apuntar`. */
  const fino = (p: Punto): Punto => [p[0] * vista.camara.cam.dpr, p[1] * vista.camara.cam.dpr];
  /** The free cells that are well in sight, the most central first. */
  const libres = (sirve: (c: number) => boolean = () => true): number[] =>
    Array.from({ length: CELDAS }, (_, c) => c)
      .filter((c) => {
        const [x, y] = de(c),
          suelo = [c, ...vecinas[c]];
        return (
          vista.camara.cerca(celda[c]) > 0.4 &&
          x > 150 &&
          x < 850 &&
          y > 120 &&
          y < 560 &&
          suelo.every(
            (v) =>
              mundo.tierra()[v] === 0 &&
              !DE_OBRA.has(v) &&
              !mundo.solares().has(v) &&
              !mundo.agua().has(v) &&
              !mundo.camino().has(v),
          ) &&
          sirve(c)
        );
      })
      .sort((a, b) => vista.camara.cerca(celda[b]) - vista.camara.cerca(celda[a]));

  it('builds with each tool, says it before, and undoes it all', async () => {
    await montar(LLANO);
    const antes = mundo.foto(),
      { tierra, camino, casas, semillas } = mundo;
    let [c] = libres();
    await elegir('tierra');
    await trazo(de(c));
    expect(tierra()[c]).toBe(1);
    frame.chooseVariant('tierra', 'bajar');
    await trazo(de(c));
    expect(tierra()[c]).toBe(0);
    await trazo(de(c));
    expect(mundo.agua().has(c)).toBe(true);

    await elegir('casa');
    [c] = libres();
    suceso('pointermove', de(c), { buttons: 0 });
    await cuadros(2);
    expect(frame.label()?.text).toBe(TEXTS.house.nueva);
    await trazo(de(c));
    const nueva = casas()[casas().length - 1];
    expect(casas().length).toBe(antes.casas.length + 1);
    const [x, y] = de(nueva.c);
    await trazo([x, y - 12]);
    expect(casas()[casas().length - 1].pisos).toBe(2);

    await elegir('camino');
    [c] = libres();
    const otra = libres((q) => Math.hypot(de(q)[0] - de(c)[0], de(q)[1] - de(c)[1]) > 90)[0];
    await trazo(de(c), de(otra));
    expect(camino().has(c) && camino().has(otra)).toBe(true);
    // A fast hand sends two points, and the path has no gaps.
    const nuevas = [...camino()].filter((q) => !antes.camino.has(q)),
      juntas = [c];
    for (const q of juntas)
      juntas.push(...vecinas[q].filter((v) => nuevas.includes(v) && !juntas.includes(v)));
    expect(juntas).toContain(otra);

    await elegir('plantar');
    [c] = libres((q) => !semillas().has(q));
    await trazo(de(c));
    expect(semillas().has(c)).toBe(true);
    await elegir('borrar');
    await trazo(de(c));
    expect(semillas().has(c)).toBe(false);

    let veces = 0;
    while (mano.canUndo()) {
      mano.undo();
      veces++;
    }
    expect(veces).toBe(8);
    expect(mundo.foto()).toEqual(antes);
  });

  it('erases only one kind of thing in a stroke', async () => {
    await montar();
    await elegir('borrar');
    const { casas, camino } = mundo,
      c = [...camino()].find((q) => {
        const [x, y] = de(q);
        return (
          vista.camara.cerca(celda[q]) > 0.7 &&
          !mundo.agua().has(q) &&
          !vista.apuntar.cosa(...fino([x, y]))
        );
      })!,
      antes = casas();
    await trazo(de(c), ...antes.map((h) => de(h.c)));
    expect(camino().has(c)).toBe(false);
    expect(casas()).toBe(antes);
  });

  it('goes on erasing plants when the planet turns under a hand that is still', async () => {
    await montar({ ...LLANO, semillas: new Set([...celda.keys()].filter((c) => c % 3 === 0)) });
    const { semillas } = mundo,
      [c] = libres((q) => semillas().has(q)),
      [x, y] = de(c),
      borde: Punto = [990, y];
    await elegir('borrar');
    suceso('pointerdown', [x, y]);
    suceso('pointermove', borde);
    await cuadros(10);
    const antes = semillas().size,
      quieta = vista.camara.cam.q;
    expect(antes).toBeLessThan(CELDAS);
    for (let i = 0; i < 20 && semillas().size > antes - 4; i++) await cuadros(5);
    expect(vista.camara.cam.q).not.toEqual(quieta);
    expect(semillas().size).toBeLessThan(antes - 3);
    suceso('pointerup', borde);
    // But a hand that shakes over ground that is still takes only one.
    await cuadros(2);
    vista.giro.parar();
    const [otra] = libres((q) => semillas().has(q)),
      [a, b] = de(otra),
      quedan = semillas().size;
    await trazo([a, b], [a + 7, b], [a - 2, b]);
    expect(semillas().size).toBe(quedan - 1);
  });

  it('erases a water lily wherever it is seen', async () => {
    const lago = cercaDe(enCelda(0, 0), 420).filter((c) => !DE_OBRA.has(c));
    await montar({
      ...LLANO,
      tierra: new Int8Array(CELDAS).map((_, c) => (lago.includes(c) ? -1 : 0)),
      semillas: new Set(lago.filter((_, i) => i % 9 === 0)),
    });
    await elegir('borrar');
    const { cam, cerca, ver } = vista.camara,
      flotan = vista.cosas().filter((x) => {
        const [a, b] = de(x.c);
        return x.planta === 'nenufar' && cerca(x.n) > 0.3 && a > 60 && a < 940 && b > 60 && b < 600;
      });
    expect(flotan.length).toBeGreaterThan(3);
    for (const { c, n, escala } of flotan) {
      // On its three leaves: 11 units under the shore, more or less, and some way to each side.
      const [x, y] = vista.camara.en(n, -9),
        [, , z] = ver(n);
      for (const [dx, dy] of [
        [0, 0],
        [12, 0],
        [-12, 0],
        [0, 10 * z],
      ]) {
        const k = cam.E * escala,
          p: Punto = [(x + dx * k) / cam.dpr, (y + dy * k) / cam.dpr];
        suceso('pointermove', p, { buttons: 0 });
        await cuadros(2);
        expect(frame.label()?.text).toBe(TEXTS.erase(TEXTS.plants.nenufar));
      }
      await trazo([x / cam.dpr, y / cam.dpr]);
      expect(mundo.semillas().has(c)).toBe(false);
    }
  });

  it('plants next to a path in a stroke that begins on it', async () => {
    await montar(LLANO);
    const [c] = libres(),
      [v] = vecinas[c];
    mundo.camino.set(new Set([c]));
    await elegir('plantar');
    await trazo(de(c), de(v));
    expect([...mundo.semillas()]).toEqual([v]);
  });

  it('does not touch what is behind a hill', async () => {
    await montar(LLANO);
    const [c] = libres((q) => vista.camara.cerca(celda[q]) < 0.62),
      hacia = vista.camara.desver([0, 0, 1]),
      casa: Casa = {
        id: 77,
        c,
        estilo: 'gema',
        ancho: 104,
        pisos: 1,
        giro: tangente(celda[c], hacia),
      };
    mundo.casas.set([casa]);
    await cuadros(2);
    const [x, y] = de(c),
      toca = () => vista.apuntar.cosa(...fino([x, y - 8]))?.casa === casa;
    expect(toca()).toBe(true);
    // A wall of land between the house and who looks.
    mundo.tierra.update((t) =>
      t.map((_, k) => {
        const lejos = distancia(celda[k], celda[c]);
        return lejos > 65 && lejos < 150 && dot(resta(celda[k], celda[c]), hacia) > 0.03 ? 3 : 0;
      }),
    );
    await cuadros(2);
    expect(toca()).toBe(false);
  });

  it('a bridge behind a hill is neither seen nor touched through it', async () => {
    await montar(LLANO);
    const { cam, en, desver, cerca } = vista.camara,
      // Towards the top, where a hill hides more.
      c = celda.findIndex((q, k) => {
        const [x, y] = de(k);
        return cerca(q) > 0.25 && cerca(q) < 0.4 && y < 320 && Math.abs(x - 500) < 200;
      }),
      n = celda[c],
      hacia = tangente(n, desver([0, 0, 1])),
      lado = cruz(n, hacia),
      deLado = (k: number): number => celdaDe(norma(suma(n, por(lado, k / 640)))),
      via = new Set(Array.from({ length: 31 }, (_, k) => deLado(k * 10 - 150)));
    mundo.tierra.update((t) =>
      t.map((_, k) => {
        const lejos = distancia(celda[k], n);
        if (lejos < 70) return -1;
        // Only in front of one half of it.
        return lejos < 170 && dot(celda[k], hacia) > 0.1 && dot(celda[k], lado) > 0 ? 2 : 0;
      }),
    );
    const ctx = vista.lienzo.getContext('2d')!,
      foto = async (): Promise<Uint8ClampedArray> => {
        await cuadros(4);
        return ctx.getImageData(0, 0, cam.W, cam.H).data;
      },
      sin = await foto();
    // Nobody comes to walk on it.
    vi.spyOn(vista.angie, 'mover').mockImplementation(() => undefined);
    mundo.camino.set(via);
    const con = await foto();
    let detras = 0,
      delante = 0;
    for (const { filas } of vista.paisaje.puentes())
      for (const { p, h } of filas) {
        const [x, y] = en(p, h).map(Math.round),
          i = 4 * (cam.W * y + x),
          toca = !!vista.apuntar.cosa(x, y)?.puente;
        if (vista.apuntar.suelo(x, y)?.h) {
          detras++;
          expect(toca).toBe(false);
          expect(con.slice(i, i + 3)).toEqual(sin.slice(i, i + 3));
        } else if (toca) delante++;
      }
    expect(detras).toBeGreaterThan(0);
    expect(delante).toBeGreaterThan(0);
  });

  it('a button that goes up in another window ends the stroke and the turn', async () => {
    await montar(LLANO);
    const [c] = libres();
    suceso('pointerdown', de(c));
    expect(vista.giro.agarrado()).toBe(true);
    dispatchEvent(new Event('blur'));
    expect(vista.giro.agarrado()).toBe(false);
    await elegir('camino');
    suceso('pointerdown', de(c));
    await cuadros(2);
    expect(mano.canUndo()).toBe(false);
    dispatchEvent(new Event('blur'));
    expect(mano.canUndo()).toBe(true);
  });

  it('does what it says on a roof that has only the sky behind', async () => {
    await montar(LLANO);
    const { casas } = mundo,
      { cam, en, cerca } = vista.camara,
      /** The pixel of the roof of the only house. */
      techo = (): Punto => {
        const { n, h, alto } = vista.cosas().find((x) => x.casa)!,
          [x, y] = en(n, h + alto * 0.8);
        return [x / cam.dpr, y / cam.dpr];
      },
      alCielo = ([x, y]: Punto) =>
        x > 60 && x < 940 && y > 10 && y < 600 && !vista.apuntar.suelo(x * cam.dpr, y * cam.dpr),
      casa = (c: number): Casa => ({
        id: 5,
        c,
        estilo: 'gema',
        ancho: 104,
        pisos: 2,
        giro: tangente(celda[c], [0.1, -1, 0.05]),
      }),
      c = Array.from({ length: CELDAS }, (_, q) => q).find((q) => {
        if (cerca(celda[q]) < 0.05 || cerca(celda[q]) > 0.4 || DE_OBRA.has(q)) return false;
        casas.set([casa(q)]);
        return alCielo(techo()) && !!vista.apuntar.cosa(...fino(techo()))?.casa;
      })!;
    casas.set([casa(c)]);
    const antes = mundo.foto();
    for (const mas of [{}, { pointerId: 4, pointerType: 'touch' }]) {
      const toca = async () => {
        const p = techo();
        suceso('pointerdown', p, mas);
        await cuadros(1);
        suceso('pointerup', p, mas);
        await cuadros(2);
      };
      for (const [cual, dice, quedan] of [
        ['casa', TEXTS.house.piso, [3]],
        ['borrar', TEXTS.erase(TEXTS.erased.casa), []],
      ] as const) {
        await elegir(cual);
        suceso('pointermove', techo(), { buttons: 0 });
        await cuadros(2);
        expect(frame.label()?.text).toBe(dice);
        await toca();
        expect(casas().map(({ pisos }) => pisos)).toEqual(quedan);
        mano.undo();
        expect(mundo.foto()).toEqual(antes);
        await cuadros(2);
      }
    }
    // Nothing can be planted there: it is the sky, and the sky turns the planet.
    await elegir('plantar');
    suceso('pointerdown', techo());
    expect(vista.giro.agarrado()).toBe(true);
    suceso('pointerup', techo());
  });

  it('takes one thing with a click, though the hand shakes', async () => {
    await montar(LLANO);
    await elegir('borrar');
    const { camino, semillas } = mundo,
      [c] = libres(),
      [x, y] = de(c),
      // The next one starts some pixels from here.
      [v] = vecinas[c],
      [vx, vy] = de(v),
      borde: Punto = [x * 0.48 + vx * 0.52, y * 0.48 + vy * 0.52];
    for (const [tiembla, mas] of [
      [4, {}],
      [12, { pointerType: 'touch' }],
    ] as const) {
      camino.set(new Set([c, ...vecinas[c]]));
      semillas.set(new Set());
      await cuadros(2);
      suceso('pointerdown', borde, mas);
      for (const [dx, dy] of [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1],
      ]) {
        suceso('pointermove', [borde[0] + dx * tiembla, borde[1] + dy * tiembla], mas);
        await cuadros(2);
      }
      suceso('pointerup', borde, mas);
      await cuadros(2);
      expect(camino().size).toBe(vecinas[c].length);
      camino.set(new Set());
      semillas.set(new Set([c, ...vecinas[c]]));
      await cuadros(2);
      suceso('pointerdown', [x, y - 6], mas);
      suceso('pointermove', [x, y - 6 - tiembla], mas);
      await cuadros(2);
      suceso('pointerup', [x, y - 6 - tiembla], mas);
      await cuadros(2);
      expect(semillas().size).toBe(vecinas[c].length);
    }
  });

  it('takes what is seen in front, and not what that hides', async () => {
    await montar(LLANO);
    const { casas, semillas } = mundo,
      { dpr } = vista.camara.cam,
      [c] = libres((q) => vista.camara.cerca(celda[q]) < 0.75),
      hacia = vista.camara.desver([0, 0, 1]),
      casa: Casa = {
        id: 5,
        c,
        estilo: 'gema',
        ancho: 104,
        pisos: 3,
        giro: tangente(celda[c], hacia),
      },
      patio = [c, ...vecinas[c]],
      bosque = new Set(cercaDe(c, 260).filter((k) => !patio.includes(k))),
      [x, y] = de(c),
      puntos = Array.from({ length: 41 * 41 }, (_, k): Punto => [
        x + ((k % 41) - 20) * 6,
        y + (Math.floor(k / 41) - 20) * 6,
      ]),
      ve = (p: Punto) => vista.apuntar.cosa(p[0] * dpr, p[1] * dpr);
    casas.set([casa]);
    await cuadros(2);
    const deCasa = puntos.filter((p) => ve(p)?.casa);
    semillas.set(bosque);
    await cuadros(2);
    // Where a tree hides the house, and where the house hides a tree.
    const arbol = deCasa.find((p) => ve(p)?.planta)!,
      seVe = deCasa.filter((p) => ve(p)?.casa);
    casas.set([]);
    await cuadros(2);
    const pared = seVe.find((p) => ve(p)?.planta)!,
      detras = ve(pared)!.c;
    casas.set([casa]);
    await cuadros(2);

    await elegir('casa');
    await trazo(arbol);
    expect(casas().find(({ id }) => id === casa.id)).toEqual(casa);
    if (mano.canUndo()) mano.undo();
    await elegir('borrar');
    await trazo(arbol);
    expect(semillas().size).toBe(bosque.size - 1);
    expect(casas()).toEqual([casa]);
    mano.undo();
    await cuadros(2);
    // A stroke of trees goes over the house: neither the house nor the tree behind it.
    const { q } = vista.camara.cam;
    await trazo(arbol, pared);
    expect(vista.camara.cam.q).toEqual(q);
    expect(casas()).toEqual([casa]);
    expect(semillas().size).toBeLessThan(bosque.size);
    expect(semillas().has(detras)).toBe(true);
    await trazo(pared);
    expect(casas()).toEqual([]);
    expect(semillas().has(detras)).toBe(true);
    mano.undo();
    await elegir('casa');
    await trazo(pared);
    expect(casas()).toEqual([{ ...casa, pisos: 4 }]);
  });

  it('holds the same ground with any fingers and with the wheel', async () => {
    await montar(LLANO);
    const { camara } = vista,
      { cam } = camara,
      dedo = (tipo: string, pointerId: number, p: Punto) =>
        suceso(tipo, p, { pointerId, pointerType: 'touch' }),
      suelo = ([x, y]: Punto) => camara.desver(camara.bola(x * cam.dpr, y * cam.dpr)),
      igual = (a: V3, b: V3) => expect(angulo(a, b)).toBeLessThan(1e-3);
    dedo('pointerdown', 5, [420, 330]);
    dedo('pointerdown', 6, [560, 330]);
    dedo('pointerdown', 7, [500, 420]);
    const antes = [cam.q, camara.zoom()];
    dedo('pointerup', 5, [420, 330]);
    dedo('pointermove', 6, [560, 330]);
    dedo('pointermove', 7, [500, 420]);
    expect([cam.q, camara.zoom()]).toEqual(antes);
    // Both fingers move twice before the next frame, and their middle stays.
    const medio: Punto = [530, 375],
      n = suelo(medio);
    for (const k of [6, 14, 25]) {
      dedo('pointermove', 6, [560 + k, 330 - k]);
      dedo('pointermove', 7, [500 - k, 420 + k]);
    }
    await cuadros(2);
    igual(suelo(medio), n);
    dedo('pointerup', 6, [585, 305]);
    dedo('pointerup', 7, [475, 445]);
    await cuadros(3);

    const p: Punto = [470, 350],
      rueda = (deltaY: number, [x, y]: Punto) => {
        const { left, top } = vista.lienzo.getBoundingClientRect();
        vista.lienzo.dispatchEvent(
          new WheelEvent('wheel', { deltaY, clientX: left + x, clientY: top + y }),
        );
      };
    vista.giro.parar();
    camara.acercar(0.3);
    vista.giro.agarrar(0, 0);
    vista.giro.soltar(true);
    // The view keeps the first answer that it got. From here on, the zoom takes its time.
    Object.assign(vi.mocked(window.matchMedia).mock.results[0].value, { matches: false });
    // The wheel is still turning when the hand takes the ground, and turns again while it holds it.
    rueda(-300, [700, 250]);
    await cuadros(2);
    suceso('pointerdown', p);
    const m = suelo(p);
    rueda(-300, p);
    await cuadros(3);
    const zoom = camara.zoom();
    suceso('pointermove', [p[0] + 30, p[1] + 12]);
    await cuadros(6);
    expect(camara.zoom()).toBeGreaterThan(zoom);
    igual(suelo([p[0] + 30, p[1] + 12]), m);
    suceso('pointerup', [p[0] + 30, p[1] + 12]);
  });

  it('turns the planet under a stroke that gets to the edge, and with two fingers', async () => {
    await montar();
    const { cam } = vista.camara;
    await elegir('camino');
    const [c] = libres(),
      q = cam.q;
    suceso('pointerdown', de(c));
    suceso('pointermove', [990, de(c)[1]]);
    await cuadros(30);
    expect(cam.q).not.toEqual(q);
    const lejos = mundo.camino().size;
    await cuadros(30);
    // The hand is still, and the path goes on.
    expect(mundo.camino().size).toBeGreaterThan(lejos);
    suceso('pointerup', [990, de(c)[1]]);

    const antes = mundo.foto(),
      dedo = (tipo: string, pointerId: number, p: Punto) =>
        suceso(tipo, p, { pointerId, pointerType: 'touch' }),
      zoom = vista.camara.zoom();
    dedo('pointerdown', 5, [450, 330]);
    dedo('pointerdown', 6, [550, 330]);
    dedo('pointermove', 5, [430, 330]);
    dedo('pointermove', 6, [570, 330]);
    expect(vista.camara.zoom()).toBeGreaterThan(zoom);
    // The finger that stays does not make it jump.
    dedo('pointerup', 6, [570, 330]);
    const quieto = cam.q;
    dedo('pointermove', 5, [430, 330]);
    cam.q.forEach((v, i) => expect(v).toBeCloseTo(quieto[i], 6));
    dedo('pointerup', 5, [430, 330]);
    await cuadros(2);
    expect(mundo.foto()).toEqual(antes);
  });

  it('goes on with the path when the hand is out in the sky', async () => {
    await montar(LLANO);
    vista.camara.acercar(0);
    await elegir('camino');
    const { camino } = mundo,
      [c] = libres(),
      [x, y] = de(c),
      cielo: Punto = [x + (vista.camara.radio() / vista.camara.cam.dpr) * 1.12, y];
    expect(
      vista.apuntar.suelo(cielo[0] * vista.camara.cam.dpr, y * vista.camara.cam.dpr),
    ).toBeNull();
    suceso('pointerdown', [x, y]);
    suceso('pointermove', cielo);
    await cuadros(20);
    const antes = camino().size;
    await cuadros(60);
    expect(camino().size).toBeGreaterThan(antes + 2);
    suceso('pointerup', cielo);
    // All in one piece.
    const junto = new Set([c]);
    for (const q of junto) for (const v of vecinas[q]) if (camino().has(v)) junto.add(v);
    expect(junto.size).toBe(camino().size);
  });

  it('offers the way back from the other side', async () => {
    await montar();
    expect(mano.back?.()).toBeNull();
    vista.camara.poner([0, 1, 0, 0]);
    await cuadros(3);
    expect(mano.back?.()?.name).toBe(TEXTS.back);
    mano.back?.()?.go();
    await cuadros(4);
    expect(mano.back?.()).toBeNull();
  });

  it('makes a bigger hill while the hand stays, though the ground moves under it', async () => {
    await montar(LLANO);
    await elegir('tierra');
    const { tierra } = mundo,
      [c] = libres((q) => vista.camara.cerca(celda[q]) < 0.7),
      [x, y] = de(c);
    // By the edge of the cell, where the first step already leaves another one under the pointer.
    const borde = [0, 6, 12, 18, 24]
      .map((k): Punto => [x, y + k])
      .filter((p) => vista.apuntar.suelo(...fino(p))?.c === c)
      .at(-1)!;
    suceso('pointerdown', borde);
    await cuadros(1);
    expect(vista.apuntar.suelo(...fino(borde))?.c).not.toBe(c);
    for (let k = 0; k < 200 && tierra()[c] < 3; k++) await cuadros(1);
    suceso('pointerup', borde);
    expect(tierra()[c]).toBe(3);
  });

  it('does not build with the finger of another tool, nor after Escape', async () => {
    await montar(LLANO);
    const [c] = libres(),
      dedo = (tipo: string) => suceso(tipo, de(c), { pointerId: 4, pointerType: 'touch' }),
      espera = () => new Promise((ok) => setTimeout(ok, 130)),
      antes = mundo.foto();
    // The eraser has nothing to do there, so what is made can only come from the land.
    await elegir('borrar');
    dedo('pointerdown');
    await elegir('tierra');
    await espera();
    dedo('pointerup');
    await cuadros(2);
    expect(mundo.foto()).toEqual(antes);
    dedo('pointerdown');
    mano.cancel();
    await espera();
    dedo('pointerup');
    await cuadros(2);
    expect(mundo.foto()).toEqual(antes);
    expect(mano.canUndo()).toBe(false);
  });

  it('a press that is taken away neither taps nor throws the planet', async () => {
    await montar();
    const soltar = vi.spyOn(vista.giro, 'soltar'),
      golpear = vi.spyOn(vista.tiempos, 'golpear'),
      casa = de(mundo.casas()[0].c);
    for (const hasta of [casa, [casa[0] + 60, casa[1]]] as const) {
      suceso('pointerdown', casa);
      suceso('pointermove', hasta);
      suceso('pointercancel', hasta);
      expect(soltar).toHaveBeenLastCalledWith(true);
    }
    expect(golpear).not.toHaveBeenCalled();
  });

  it('ends a stroke whose button went up where nobody saw it', async () => {
    await montar(LLANO);
    await elegir('camino');
    const [c] = libres(),
      [x, y] = de(c),
      { cam } = vista.camara;
    suceso('pointerdown', [x, y]);
    suceso('pointermove', [x + 60, y]);
    await cuadros(2);
    const { camino } = mundo,
      hechas = camino().size;
    expect(hechas).toBeGreaterThan(1);
    suceso('pointermove', [x - 200, y + 60], { buttons: 0 });
    await cuadros(2);
    suceso('pointermove', [x - 260, y + 60], { buttons: 0 });
    await cuadros(2);
    expect(camino().size).toBe(hechas);
    expect(mano.canUndo()).toBe(true);

    await elegir('');
    suceso('pointerdown', [x, y]);
    suceso('pointermove', [x + 40, y]);
    const q = cam.q;
    suceso('pointermove', [x + 200, y], { buttons: 0 });
    suceso('pointermove', [x + 260, y], { buttons: 0 });
    await cuadros(2);
    expect(vista.giro.agarrado()).toBe(false);
    expect(cam.q).toEqual(q);
  });

  it('takes away the mark of the tool, also for who asked for less motion', async () => {
    await montar(LLANO);
    await elegir('casa');
    const ctx = vista.lienzo.getContext('2d')!,
      borra = vi.spyOn(ctx, 'clearRect'),
      raya = vi.spyOn(ctx, 'setLineDash'),
      [c] = libres();
    suceso('pointermove', de(c), { buttons: 0 });
    await cuadros(3);
    expect(raya).toHaveBeenCalled();
    suceso('pointerleave', de(c), { buttons: 0 });
    borra.mockClear();
    raya.mockClear();
    await cuadros(3);
    expect(borra).toHaveBeenCalled();
    expect(raya).not.toHaveBeenCalled();
    // And then it is still.
    borra.mockClear();
    await cuadros(3);
    expect(borra).not.toHaveBeenCalled();
  });

  it('does not tell what was erased before it could be told', async () => {
    await montar(LLANO);
    const dice = vi.spyOn(frame, 'tell'),
      [c] = libres(),
      cerca = libres((q) => distancia(celda[q], celda[c]) > 100)[0];
    await elegir('casa');
    await trazo(de(c));
    await elegir('camino');
    await trazo(de(cerca), de(c));
    expect(dice).toHaveBeenCalledTimes(1);
    await elegir('borrar');
    await trazo(de(c));
    const [x, y] = de(c);
    await trazo([x, y - 10]);
    vista.tiempos.avanzar(5);
    await cuadros(3);
    expect(dice).toHaveBeenCalledTimes(1);
  });

  it('does not give the number of an erased house to the next one', async () => {
    await montar(LLANO);
    const { casas } = mundo,
      [c] = libres(),
      [x, y] = de(c);
    await elegir('casa');
    await trazo([x, y]);
    const [vieja] = casas();
    await elegir('borrar');
    await trazo([x, y - 10]);
    expect(casas()).toEqual([]);
    await elegir('casa');
    await trazo([x, y]);
    expect(casas().length).toBe(1);
    expect(casas()[0].id).not.toBe(vieja.id);
  });

  it('erases a bridge by any of its planks', async () => {
    const lago = new Int8Array(CELDAS);
    for (const q of cercaDe(enCelda(0, 0), 330)) lago[q] = -1;
    const via = new Set<number>();
    for (let k = -420; k <= 420; k += 10) via.add(enCelda(k, k * 0.2));
    await montar({ ...LLANO, tierra: lago, camino: via });
    await elegir('borrar');
    const { cam, en, cerca, poner } = vista.camara;
    const derecho = cam.q;
    let tocadas = 0;
    for (const inclina of [0, 0.5, 0.9]) {
      poner(girarQ(ejeAngulo([1, 0, 0], inclina), derecho));
      await cuadros(2);
      for (const { filas } of vista.paisaje.puentes())
        for (let i = 2; i < filas.length - 2; i += 3) {
          const { p, h } = filas[i],
            [x, y] = en(p, h),
            punto: Punto = [x / cam.dpr, y / cam.dpr];
          if (cerca(p) < 0.2 || punto[0] < 60 || punto[0] > 940 || punto[1] < 20 || punto[1] > 620)
            continue;
          tocadas++;
          suceso('pointerdown', punto);
          suceso('pointerup', punto);
          expect(mundo.camino().size).toBe(via.size - 1);
          mano.undo();
          expect(mundo.camino().size).toBe(via.size);
        }
    }
    expect(tocadas).toBeGreaterThan(30);
  });
});
