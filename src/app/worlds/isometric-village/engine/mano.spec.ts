import { Frame } from '../../../kit/frame';
import type { MountedWorld } from '../../../kit/world';
import { isometricVillage } from '../world';
import type { Cosa } from './cosa';
import { crearTierra } from './herramientas/tierra';
import { P, U } from './iso';
import { crearMano } from './mano';
import { INICIO } from './inicio';
import { CELDAS, EN_OBRA, OBRAS, alto, bloque, celda, vecinas, xDe, yDe } from './mapa';
import { crearMundo, type Mundo } from './mundo';
import { crearVista, type Vista } from './vista';
import type { Pixel } from './gestos';

const cuadros = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the hand', () => {
  let escena: HTMLElement, frame: Frame, mundo: Mundo, vista: Vista, mano: MountedWorld;
  beforeEach(async () => {
    escena = document.createElement('div');
    escena.style.cssText = 'position: fixed; inset: 0; width: 1200px; height: 700px';
    document.body.append(escena);
    frame = new Frame(isometricVillage);
    // Flat and with nothing on it, but for a long path.
    mundo = crearMundo({
      terreno: new Map(),
      caminos: new Set(bloque({ x: -2, y: 5 }, 6, 1)),
      casas: [],
      semillas: new Set(),
    });
    vista = crearVista(escena, mundo);
    mano = crearMano(mundo, vista, frame);
    vista.lienzo.setPointerCapture = () => undefined;
    await cuadros(3);
  });
  afterEach(() => {
    mano.destroy();
    frame.destroy();
    escena.remove();
  });

  /** A place of the ground, in squares, or `z` over it. */
  type Sitio = readonly [x: number, y: number, z?: number];
  const puntero = (tipo: string, [x, y, z = 0]: Sitio): void =>
    enPantalla(tipo, vista.camara.aPantalla(P(x * U, y * U, z)));
  /** With a number, it is a finger. */
  function enPantalla(tipo: string, [x, y]: Pixel, dedo = 0, botones = 1): void {
    const { left, top } = vista.lienzo.getBoundingClientRect();
    vista.lienzo.dispatchEvent(
      new PointerEvent(tipo, {
        clientX: left + x,
        clientY: top + y,
        pointerId: dedo + 1,
        pointerType: dedo ? 'touch' : 'mouse',
        buttons: tipo === 'pointerup' ? 0 : botones,
      }),
    );
  }
  /** Down, one single jump to the other end, and up. */
  async function trazo(herramienta: string, de: Sitio, a: Sitio = de): Promise<void> {
    frame.choose(herramienta);
    await cuadros(2);
    puntero('pointerdown', de);
    puntero('pointermove', a);
    await cuadros(2);
    puntero('pointerup', a);
  }

  /** Down and up at each point, and what is different after it. The world goes back every time. */
  async function clics(herramienta: string, puntos: readonly Pixel[], mira: () => void) {
    frame.choose(herramienta);
    await cuadros(2);
    const antes = mundo.foto();
    for (const q of puntos) {
      enPantalla('pointerdown', q);
      enPantalla('pointerup', q);
      mira();
      mundo.volver(antes);
    }
  }
  /** Points of the stage, some pixels apart, where what is drawn in front is one of these. */
  function puntosDe(que: Cosa['que'], cada = 14): Pixel[] {
    const puntos: Pixel[] = [];
    for (let x = 0; x < 1200; x += cada)
      for (let y = 0; y < 700; y += cada)
        if (vista.tocar(...vista.camara.aDibujo(x, y), () => true, 'justo')?.que === que)
          puntos.push([x, y]);
    return puntos;
  }

  it('leaves a path that can be walked, however fast it goes', async () => {
    const antes = mundo.caminos();
    await trazo('camino', [-8.5, 1.5], [-3.5, 3.5]);
    const nuevas = [...mundo.caminos()].filter((c) => !antes.has(c));
    expect(nuevas).toHaveLength(8);
    expect(nuevas.every((c, k) => !k || vecinas(c).includes(nuevas[k - 1]))).toBe(true);
  });
  it('goes around a corner of the edge by the side that has ground', async () => {
    const enMedio = (c: number): Sitio => [xDe(c) + 0.5, yDe(c) + 0.5],
      // The lighthouse hides some of them.
      seVe = (c: number): boolean => {
        const [x, y] = enMedio(c),
          p = vista.apuntar(...P(x * U, y * U))!;
        return !EN_OBRA.has(c) && celda(p.x, p.y) === c;
      };
    const esquinas = [...CELDAS].filter(seVe).flatMap((c) =>
      [65, -65, 63, -63]
        .map((paso) => c + paso)
        .filter((q) => CELDAS.has(q) && seVe(q))
        // Of the two squares that touch both, only one is on the planet.
        .filter((q) => vecinas(c).filter((v) => vecinas(q).includes(v) && CELDAS.has(v)).length < 2)
        .map((q) => [c, q] as const),
    );
    expect(esquinas.length).toBeGreaterThan(20);
    mundo.caminos.set(new Set());
    for (const [de, a] of esquinas) {
      await trazo('camino', enMedio(de), enMedio(a));
      const calle = [...mundo.caminos()];
      expect(calle).toHaveLength(3);
      expect(calle.every((c) => CELDAS.has(c))).toBe(true);
      mano.undo();
    }
  });
  it('sows in every square that it goes over', async () => {
    await trazo('plantar', [-8.5, 1.5], [-3.5, 1.5]);
    expect([...mundo.semillas()]).toEqual(bloque({ x: -9, y: 1 }, 6, 1));
  });
  it('says that the ground cannot change only where nothing changes', () => {
    const cima = bloque({ x: -10, y: 1 }, 3),
      hondo = bloque({ x: -4, y: 7 }, 3);
    mundo.volver({
      ...INICIO,
      // Two houses with one corner as far as the ground goes, and stilts on the others.
      terreno: new Map([
        ...INICIO.terreno,
        ...cima.map((c) => [c, 4] as const),
        ...hondo.map((c) => [c, -1] as const),
        [celda(-6, 3), 4],
        [celda(0, 4), -1],
      ]),
      casas: [
        { id: 1, x: -7, y: 2, estilo: 'gema', pisos: 1 },
        { id: 2, x: -1, y: 3, estilo: 'hongo', pisos: 1 },
      ],
    });
    const tierra = crearTierra({ mundo, vista, frame }),
      antes = mundo.foto();
    for (const cual of ['subir', 'bajar']) {
      frame.chooseVariant('tierra', cual);
      const veces = { no: 0, si: 0, enCasa: 0 };
      for (let x = 5; x < 1200; x += 11)
        for (let y = 5; y < 700; y += 11) {
          const en = vista.camara.aDibujo(x, y),
            p = vista.apuntar(...en),
            punta = { en, p, dedo: false };
          if (!p) continue;
          const [, no = false] = tierra.muestra(punta, 0, false).dicho!,
            cambia = tierra.pasa(punta);
          tierra.olvida();
          mundo.volver(antes);
          expect(no, `${cual} ${p.x},${p.y}`).toBe(!cambia);
          veces[no ? 'no' : 'si']++;
          if (mundo.ocupadas().has(celda(p.x, p.y))) veces.enCasa++;
        }
      expect(Math.min(veces.no, veces.si, veces.enCasa)).toBeGreaterThan(20);
    }
  });
  it('makes a terrace with one stroke, and not a peak', async () => {
    frame.choose('tierra');
    await cuadros(2);
    puntero('pointerdown', [-6.5, 1.5]);
    for (let k = 0; k < 4; k++) {
      puntero('pointermove', [-4.5, 1.5, 20]);
      puntero('pointermove', [-6.5, 1.5, 20]);
      await cuadros(1);
    }
    puntero('pointerup', [-6.5, 1.5, 20]);
    expect(alto(mundo.terreno(), celda(-6, 1))).toBe(1);
    expect(Math.max(...mundo.terreno().values())).toBe(1);
  });
  it('puts a house, adds floors on its roof, takes it away, and goes back on all of it', async () => {
    const alInicio = mundo.foto(),
      techo: Sitio = [-7, 2, 70],
      pisos = () => mundo.casas().map((h) => h.pisos);
    await trazo('casa', [-7, 2]);
    expect(mundo.casas()).toMatchObject([{ x: -8, y: 1, pisos: 1 }]);
    for (const quedan of [2, 3, 3]) {
      await trazo('casa', techo);
      expect(pisos()).toEqual([quedan]);
    }
    await trazo('borrar', techo);
    expect(pisos()).toEqual([]);
    for (const quedan of [[3], [2], [1], []]) {
      mano.undo();
      expect(pisos()).toEqual(quedan);
    }
    expect(mano.canUndo()).toBe(false);
    expect(mundo.foto()).toEqual(alInicio);
  });
  it('touches what is seen, and not what is behind it', async () => {
    const arbol = celda(-7, 1),
      otro = celda(-5, -1),
      casa = { id: 1, x: -4, y: 0, estilo: 'gema', pisos: 3 } as const;
    mundo.terreno.set(new Map(bloque({ x: -7, y: 2 }, 2).map((c) => [c, 2])));
    mundo.casas.set([casa]);
    mundo.semillas.set(new Set([arbol, otro]));
    await cuadros(2);
    // Where the foot of the tree would be, there is a hill in front.
    const { x, y } = vista.cosas.todas().find((o) => o.planta?.celda === arbol)!,
      pie: Sitio = [x / U, y / U, 4],
      copa: Sitio = [x / U, y / U, 60];
    await trazo('borrar', pie);
    expect(mundo.semillas().size).toBe(2);
    // From its crown to the house: the house stays, and so does the tree that it hides.
    await trazo('borrar', copa, [-3, 1, 60]);
    expect([...mundo.semillas()]).toEqual([otro]);
    expect(mundo.casas()).toHaveLength(1);
    // The tip of its eaves, and its nearest corner.
    const [sx, sy] = P(-3 * U, U);
    for (const [a, b] of [
      [-93, -161],
      [93, -161],
      [0, 30],
    ])
      // prettier-ignore
      expect(vista.tocar(sx + a, sy + b, () => true)?.casa).toEqual(casa);
    expect(vista.tocar(sx + 93, sy - 200, (o) => !!o.casa)).toBeNull();
  });
  it('changes nothing of the ground that a house hides', async () => {
    const casa = { id: 1, x: -4, y: 1, estilo: 'gema', pisos: 3 } as const,
      suelo = bloque(casa, 2);
    mundo.casas.set([casa]);
    await cuadros(2);
    const antes = mundo.foto(),
      puntos = puntosDe('casa');
    expect(puntos.length).toBeGreaterThan(100);
    for (const cual of ['camino', 'plantar'])
      await clics(cual, puntos, () => expect(mundo.foto()).toEqual(antes));
    // The land goes up with the house, and only there.
    await clics('tierra', puntos, () =>
      expect([...mundo.terreno()]).toEqual(suelo.map((c) => [c, 1])),
    );
  });
  it('goes on with a path at the other side of a house', async () => {
    mundo.casas.set([{ id: 1, x: -4, y: 1, estilo: 'gema', pisos: 1 }]);
    await cuadros(2);
    await trazo('camino', [-7.5, 0.5], [0.5, 0.5]);
    for (const c of bloque({ x: -8, y: 0 }, 9, 1)) expect(mundo.caminos()).toContain(c);
  });
  it('takes the boards of a bridge, and not what is behind them', async () => {
    const agua = bloque({ x: 0, y: 5 }, 3, 1);
    mundo.terreno.set(new Map(agua.map((c) => [c, -1])));
    mundo.semillas.set(new Set(bloque({ x: -3, y: 3 }, 8, 2).filter((c) => (xDe(c) + yDe(c)) % 2)));
    await cuadros(2);
    const antes = mundo.foto(),
      puntos = puntosDe('puente', 8);
    expect(puntos.length).toBeGreaterThan(50);
    await clics('borrar', puntos, () => {
      expect(mundo.semillas()).toBe(antes.semillas);
      expect(agua.filter((c) => !mundo.caminos().has(c))).toHaveLength(1);
    });
    mundo.volver(INICIO);
    expect(vista.apuntar(336, 173.4)).toMatchObject({ x: 7, y: 0 });
  });
  it.each(OBRAS.slice(0, 2))(
    'erases with the same stroke the path that goes behind: $id',
    async (o) => {
      const detras = [...CELDAS].filter((c) => !EN_OBRA.has(c) && !vista.alcanza(c)),
        cerca = bloque({ x: o.x - 3, y: o.y - 3 }, o.w + 5, o.h + 5).filter(
          (c) => CELDAS.has(c) && !EN_OBRA.has(c) && vista.alcanza(c),
        ),
        // Where the hand sees each square: the point that is farthest from the others.
        punto = (c: number): Sitio =>
          [0.5, 0.2, 0.8, 0.05, 0.95]
            .flatMap((a) => [0.5, 0.2, 0.8, 0.05, 0.95].map((b): Sitio => [xDe(c) + a, yDe(c) + b]))
            .find(([x, y]) => {
              const p = vista.apuntar(...P(x * U, y * U));
              return p && celda(p.x, p.y) === c;
            }) ?? [xDe(c) + 0.5, yDe(c) + 0.5];
      expect(detras).toHaveLength(9);
      mundo.caminos.set(new Set());
      const escritos = new Set<number>();
      for (let k = 0; k < 60; k++) {
        const [de, a] = [cerca[(k * 7) % cerca.length], cerca[(k * 31 + 11) % cerca.length]].map(
          punto,
        );
        await trazo('camino', de, a);
        const suyos = detras.filter((c) => mundo.caminos().has(c));
        if (suyos.length) {
          for (const c of suyos) escritos.add(c);
          await trazo('borrar', de, a);
          expect(
            detras.filter((c) => mundo.caminos().has(c)),
            `${de} ${a}`,
          ).toEqual([]);
        }
        mundo.caminos.set(new Set());
      }
      // Between the two of them, all.
      expect(escritos.size).toBeGreaterThan(3);
    },
  );
  it('can erase all that there is at the beginning', async () => {
    mundo.volver(INICIO);
    await cuadros(2);
    const quedan = () => mundo.casas().length + mundo.semillas().size + mundo.caminos().size,
      cam = vista.camara;
    for (let vuelta = 0, antes = Infinity; quedan() && quedan() < antes; vuelta++) {
      antes = quedan();
      frame.choose('borrar');
      for (const que of [...vista.cosas.todas()].reverse())
        if (que.casa || que.planta) {
          const [x, y] = P(que.x, que.y, que.z + (que.casa ? 60 : 12));
          enPantalla('pointerdown', cam.aPantalla([x, y]));
          enPantalla('pointerup', cam.aPantalla([x, y]));
        }
      for (let n = -14; n < 15; n++) {
        await trazo('borrar', [n + 0.5, -16], [n + 0.5, 16]);
        await trazo('borrar', [-16, n + 0.5], [16, n + 0.5]);
      }
      expect(vuelta).toBeLessThan(6);
    }
    expect(mundo.foto()).toMatchObject({ casas: [], semillas: new Set(), caminos: new Set() });
  });
  it('erases what was sown from the same place, also in a square that is hardly seen', async () => {
    mundo.volver({ ...INICIO, semillas: new Set() });
    await cuadros(2);
    // One point of the stage for each square, wherever some of it is seen.
    const puntos = new Map<number, Pixel>();
    for (let x = 0; x < 1200; x += 6)
      for (let y = 0; y < 700; y += 6) {
        const p = vista.apuntar(...vista.camara.aDibujo(x, y));
        if (p) puntos.set(celda(p.x, p.y), [x, y]);
      }
    const sembrados: number[] = [],
      quedan: string[] = [];
    await clics('plantar', [...puntos.values()], () => sembrados.push(...mundo.semillas()));
    expect(sembrados.length).toBeGreaterThan(150);
    frame.choose('borrar');
    await cuadros(2);
    for (const c of sembrados) {
      mundo.semillas.set(new Set([c]));
      enPantalla('pointerdown', puntos.get(c)!);
      enPantalla('pointerup', puntos.get(c)!);
      if (mundo.semillas().size) quedan.push(`${xDe(c)},${yDe(c)}`);
    }
    expect(quedan).toEqual([]);
  });
  it('erases nothing that is hidden behind what came with the planet', async () => {
    // Seeds that are not a garden, and paths, all around the treasury and the market.
    const lejos = bloque({ x: -8, y: -8 }, 16).filter((c) => !bloque({ x: -4, y: -4 }, 10).includes(c)),
      cerca = bloque({ x: -5, y: -5 }, 12, 4).filter((c) => CELDAS.has(c)); // prettier-ignore
    mundo.semillas.set(new Set([...lejos, ...cerca].filter((c) => (xDe(c) + yDe(c)) % 2)));
    mundo.caminos.set(new Set(bloque({ x: 1, y: -6 }, 1, 5)));
    await cuadros(2);
    const antes = mundo.foto(),
      puntos = puntosDe('obra');
    expect(puntos.length).toBeGreaterThan(100);
    // Beside something thin the hand is also over it, so here only what is well inside of them counts.
    const dentro = puntos.filter(([x, y]) =>
      vista.tocar(...vista.camara.aDibujo(x, y), () => true)?.que === 'obra'); // prettier-ignore
    await clics('borrar', dentro, () => expect(mundo.foto()).toEqual(antes));
  });
  it('does not add a floor from a tree that is in front of the house', async () => {
    mundo.casas.set([{ id: 1, x: -8, y: 0, estilo: 'gema', pisos: 1 }]);
    mundo.semillas.set(new Set([celda(-6, 2)]));
    await cuadros(2);
    const antes = mundo.foto();
    await clics('casa', puntosDe('planta', 8), () => expect(mundo.casas()).toBe(antes.casas));
    await clics('casa', puntosDe('casa'), () => expect(mundo.casas()[0].pisos).toBe(2));
  });
  it.each([
    [
      'a mouse',
      0,
      [
        [1, 0],
        [-1, -2],
        [3, 3],
      ],
    ],
    [
      'a finger',
      1,
      [
        [2, -2],
        [-5, 4],
        [7, 7],
      ],
    ],
  ] as const)('takes one thing when %s trembles over it', async (_, dedo, temblor) => {
    // prettier-ignore
    // Every other square: two by two would be a garden.
    const monte = bloque({ x: -10, y: 0 }, 6).filter((c) => (xDe(c) + yDe(c)) % 2);
    mundo.semillas.set(new Set(monte));
    frame.choose('borrar');
    await cuadros(2);
    for (const { x, y } of vista.cosas.todas().filter((o) => o.planta)) {
      const [px, py] = vista.camara.aPantalla(P(x, y, 30));
      enPantalla('pointerdown', [px, py], dedo);
      // A finger waits a bit before it writes: maybe there is another one.
      if (dedo) await new Promise((ok) => setTimeout(ok, 110));
      for (const [a, b] of temblor) {
        enPantalla('pointermove', [px + a, py + b], dedo);
        await cuadros(1);
      }
      enPantalla('pointerup', [px, py], dedo);
      expect(monte.length - mundo.semillas().size).toBe(1);
      mano.undo();
    }
  });
  it('erases every plant that a fast stroke goes over', async () => {
    mundo.semillas.set(new Set(bloque({ x: -9, y: 1 }, 7, 1)));
    await cuadros(2);
    await trazo('borrar', [-8.5, 1.5, 8], [-2.5, 1.5, 8]);
    expect(mundo.semillas().size).toBe(0);
  });
  it('leaves the plants that a stroke only goes by', async () => {
    // One to begin with, and a row that is behind where the hand goes.
    const primera = celda(-10, 2),
      fila = [-8, -6, -4, -2].map((x) => celda(x, 2));
    mundo.semillas.set(new Set([primera, ...fila]));
    await cuadros(2);
    const o = vista.cosas.todas().find((q) => q.planta?.celda === primera)!,
      // By the near side of their squares, where only grass is seen.
      camino = Array.from({ length: 40 }, (_, k): Sitio => [-8.4 + k * 0.18, 2.97]),
      sobre = (s: Sitio) => vista.tocar(...P(s[0] * U, s[1] * U), (q) => !!q.planta, 'en el medio');
    expect(camino.filter((s) => !sobre(s)).length).toBeGreaterThan(20);
    const tocadas = new Set(camino.map((s) => sobre(s)?.planta?.celda));
    frame.choose('borrar');
    await cuadros(2);
    puntero('pointerdown', [o.x / U, o.y / U, 12]);
    // Over the sky first: between the first one and the row there is nothing to take.
    enPantalla('pointermove', [2, 2]);
    for (const s of camino) puntero('pointermove', s);
    await cuadros(2);
    puntero('pointerup', camino.at(-1)!);
    for (const c of fila) expect(mundo.semillas().has(c)).toBe(!tocadas.has(c));
    expect(mundo.semillas().has(primera)).toBe(false);
    expect(mundo.semillas().size).toBeGreaterThan(2);
  });
  it('does not jump when one finger of three goes up', async () => {
    frame.choose('mover');
    await cuadros(2);
    const cam = () => ({ ...vista.camara.cam }),
      dedos = [[300, 300], [500, 300], [900, 600]] as const; // prettier-ignore
    dedos.forEach((q, k) => enPantalla('pointerdown', q, k + 1));
    enPantalla('pointermove', [310, 300], 1);
    const antes = cam();
    for (const k of [0, 1, 2]) {
      enPantalla('pointerup', dedos[k], k + 1);
      expect(cam()).toEqual(antes);
    }
  });
  it.each([
    ['Escape', () => mano.cancel()],
    ['another tool', () => frame.choose('tierra')],
  ])('begins nothing with the finger that was waiting when there is %s', async (_, cancelar) => {
    frame.choose('plantar');
    await cuadros(2);
    const antes = mundo.foto();
    enPantalla('pointerdown', [300, 300], 1);
    cancelar();
    await new Promise((ok) => setTimeout(ok, 150));
    enPantalla('pointermove', [340, 320], 1);
    await cuadros(2);
    enPantalla('pointerup', [340, 320], 1);
    expect(mundo.foto()).toEqual(antes);
    expect(mano.canUndo()).toBe(false);
  });
  it('ends a stroke where the button was last seen, when it went up in another window', async () => {
    const aqui: Pixel = [300, 300],
      lejos: Pixel = [700, 420];
    frame.choose('plantar');
    await cuadros(2);
    enPantalla('pointerdown', aqui);
    enPantalla('pointermove', [310, 300]);
    await cuadros(2);
    const antes = mundo.foto();
    expect(antes.semillas.size).toBeGreaterThan(0);
    enPantalla('pointermove', lejos, 0, 0);
    expect(mano.canUndo()).toBe(true);
    enPantalla('pointermove', [720, 420], 0, 0);
    await cuadros(2);
    expect(mundo.foto()).toEqual(antes);
    // Also when the first thing that is seen of the mouse is the next click: nothing grows on the way.
    mano.undo();
    enPantalla('pointerdown', aqui);
    enPantalla('pointerdown', lejos);
    await cuadros(2);
    enPantalla('pointerup', lejos);
    expect(mundo.semillas().size).toBe(2);
  });
  it('moves the sky with the hand that moves the view', async () => {
    const { style } = escena.querySelector('canvas')!,
      sitio = () => Number.parseFloat(style.transform.slice('translate('.length));
    vista.camara.paso(4, 600, 350);
    await cuadros(40);
    const antes = sitio();
    enPantalla('pointerdown', [600, 350]);
    enPantalla('pointermove', [400, 350]);
    await cuadros(2);
    expect(sitio()).toBeLessThan(antes - 5);
    enPantalla('pointerup', [400, 350]);
  });
  it('lets the view go when the button went up in another window', async () => {
    const { cam } = vista.camara;
    vista.camara.paso(4, 600, 350);
    await cuadros(40);
    enPantalla('pointerdown', [600, 350]);
    enPantalla('pointermove', [640, 370]);
    const { x, y } = cam;
    enPantalla('pointermove', [300, 200], 0, 0);
    enPantalla('pointermove', [320, 210], 0, 0);
    expect([cam.x, cam.y]).toEqual([x, y]);
    expect(vista.lienzo.style.cursor).toBe('grab');
  });
  it('does not give a new house the number of the one that went', async () => {
    const techo: Sitio = [-7, 2, 70],
      id = () => mundo.casas()[0].id;
    await trazo('casa', [-7, 2]);
    const primera = id();
    await trazo('borrar', techo);
    await trazo('casa', [-7, 2]);
    expect(id()).toBeGreaterThan(primera);
  });
  it('erases one kind of thing in each stroke', async () => {
    mundo.semillas.set(new Set([celda(0, 6)]));
    await cuadros(2);
    await trazo('borrar', [-1.5, 5.5], [0.5, 6.5]);
    expect(mundo.semillas().size).toBe(1);
    expect(mundo.caminos().has(celda(-2, 5))).toBe(false);
  });
  it('does not tell what was taken away while its notice waited', () => {
    const otro = new Frame(isometricVillage),
      cuenta = vi.spyOn(otro, 'tell'),
      cuadro = vi.spyOn(vista, 'enCadaCuadro'),
      otra = crearMano(mundo, vista, otro);
    const pasan = (segundos: number): void => {
      vista.tiempos.avanzar(segundos);
      cuadro.mock.calls[0][0].avanza();
    };
    // The square is told first, and the plant waits for its turn.
    const planta = new Set([celda(-2, 2)]);
    mundo.caminos.update((c) => new Set([...c, ...bloque({ x: 1, y: 6 }, 3, 3)]));
    mundo.semillas.set(planta);
    pasan(0.1);
    expect(cuenta).toHaveBeenCalledTimes(1);
    mundo.semillas.set(new Set());
    pasan(4.5);
    expect(cuenta).toHaveBeenCalledTimes(1);
    // Nobody was told about it: it is news again.
    mundo.semillas.set(planta);
    pasan(0.1);
    expect(cuenta).toHaveBeenCalledTimes(2);
    otra.destroy();
    otro.destroy();
  });
});
