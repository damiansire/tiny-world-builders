import { loQueHayEn, lugarDe } from './alcance';
import { type Hace, crearGestos } from './gestos';
import { crearMirada } from './mirada';
import { type Hogar, crearMundo } from './mundo';
import { proyectar } from './proyeccion';
import type { Cosa, Punto } from './tipos';
import type { Vista } from './vista';

type Quien = 'mouse' | 'touch';
/** What a pointer does. The points are of the canvas, wherever it is on the page. */
function conPuntero(lienzo: HTMLCanvasElement) {
  // A pointer that no hand moves cannot be captured.
  lienzo.setPointerCapture = () => undefined;
  return (
    type: string,
    [x, y]: Punto,
    pointerId = 1,
    pointerType: Quien = 'mouse',
    buttons = 1,
  ) => {
    const { left, top } = lienzo.getBoundingClientRect();
    lienzo.dispatchEvent(new PointerEvent(type, { clientX: left + x, clientY: top + y, pointerId, pointerType, buttons })); // prettier-ignore
  };
}

describe('the hand on an open house', () => {
  const W = 900,
    ALTO = 600;
  let lienzo: HTMLCanvasElement, oido: AbortController;
  beforeEach(() => {
    lienzo = document.createElement('canvas');
    lienzo.style.cssText = 'position: fixed; left: 0; top: 0';
    document.body.append(lienzo);
    oido = new AbortController();
  });
  afterEach(() => {
    oido.abort();
    lienzo.remove();
  });

  /** A house that is open and close, with nothing that can be taken. */
  function abierta(mas: Partial<Hace> = {}) {
    const mundo = crearMundo(),
      mirada = crearMirada(mundo, { golpe: () => undefined, cerro: () => undefined }),
      hogar = mundo.hogar('gema'),
      nada = () => undefined;
    mirada.medir(W, ALTO);
    mirada.abrir('gema');
    mirada.avanzar(0, true);
    mirada.acercar(2, [W / 2, ALTO / 2]);
    mirada.avanzar(0, true);
    const hace: Hace = {
      hogar: () => hogar,
      agarrable: () => null,
      sacar: () => false,
      tomar: nada,
      llevar: nada,
      dejar: nada,
      tocar: nada,
      abandonar: nada,
      mirar: nada,
      esconder: nada,
      ...mas,
    };
    crearGestos({ lienzo, mirada, casaEn: () => null, caer: nada } as unknown as Vista, hace, oido.signal); // prettier-ignore
    /** How many pixels away is now what was at a point. */
    const corrido = (antes: readonly [number, number], q: Punto): number => {
      const [x, y] = mirada.enElPlano(...q);
      return Math.hypot(x - antes[0], y - antes[1]) * mirada.cam().z;
    };
    return { mirada, hogar, corrido, puntero: conPuntero(lienzo), cuadro: () => mirada.avanzar(1 / 60, false) }; // prettier-ignore
  }

  it('takes the pair again when one of three fingers goes up', () => {
    const { mirada, puntero, cuadro, corrido } = abierta();
    puntero('pointerdown', [300, 300], 1, 'touch');
    puntero('pointerdown', [400, 300], 2, 'touch');
    puntero('pointerdown', [700, 300], 3, 'touch');
    const antes = mirada.enElPlano(400, 300),
      zoom = mirada.zoom();
    puntero('pointerup', [300, 300], 1, 'touch');
    puntero('pointermove', [401, 300], 2, 'touch');
    cuadro();
    expect(mirada.zoom() / zoom).toBeCloseTo(1, 1);
    expect(corrido(antes, [400, 300])).toBeLessThan(3);
  });

  it('keeps what is under the fingers, with one or two events in each frame', () => {
    for (const juntos of [false, true]) {
      const { mirada, puntero, cuadro, corrido } = abierta(),
        medio: Punto = [420, 310];
      puntero('pointerdown', [370, 310], 1, 'touch');
      puntero('pointerdown', [470, 310], 2, 'touch');
      const antes = mirada.enElPlano(...medio),
        zoom = mirada.zoom();
      for (let k = 1; k <= 8; k++) {
        puntero('pointermove', [370 - k * 2, 310], 1, 'touch');
        if (!juntos) cuadro();
        puntero('pointermove', [470 + k * 2, 310], 2, 'touch');
        cuadro();
      }
      expect(mirada.zoom() / zoom).toBeCloseTo(1.32, 2);
      expect(corrido(antes, medio)).toBeLessThan(1);
      oido.abort();
      oido = new AbortController();
    }
  });

  it('holds what it sees, although the wheel had not finished', () => {
    const { mirada, puntero, cuadro, corrido } = abierta(),
      q: Punto = [300, 250];
    lienzo.dispatchEvent(new WheelEvent('wheel', { clientX: q[0], clientY: q[1], deltaY: -200 }));
    cuadro();
    puntero('pointerdown', q);
    const antes = mirada.enElPlano(...q);
    for (let k = 0; k < 30; k++) cuadro();
    expect(corrido(antes, q)).toBeLessThan(0.5);
    puntero('pointermove', [340, 270]);
    cuadro();
    expect(corrido(antes, [340, 270])).toBeLessThan(0.5);
  });

  it('does nothing with a tap that began before the house was open', () => {
    const tocados: Punto[] = [];
    let cual: Hogar | null = null;
    const { hogar, puntero } = abierta({ hogar: () => cual, tocar: (q) => tocados.push(q) });
    puntero('pointerdown', [300, 300]);
    cual = hogar;
    puntero('pointerup', [300, 300]);
    expect(tocados).toEqual([]);
    puntero('pointerdown', [300, 300]);
    puntero('pointerup', [300, 300]);
    expect(tocados.length).toBe(1);
  });

  it('is of the finger that carries something, although the mouse goes by', () => {
    const llevada: Punto[] = [],
      { puntero } = abierta({ sacar: () => true, llevar: (_, q) => llevada.push(q) });
    puntero('pointerdown', [200, 300], 7, 'touch');
    puntero('pointermove', [210, 300], 7, 'touch');
    puntero('pointermove', [350, 300], 1, 'mouse', 0);
    expect(llevada).toEqual([[210, 300]]);
  });

  it('ends what it was doing where the button was let go, although nobody saw it', () => {
    const llevada: Punto[] = [],
      dejar = vi.fn(),
      { puntero } = abierta({ sacar: () => true, llevar: (_, q) => llevada.push(q), dejar });
    puntero('pointerdown', [200, 300]);
    puntero('pointermove', [250, 300]);
    puntero('pointermove', [600, 300], 1, 'mouse', 0);
    expect([llevada, dejar.mock.calls.length]).toEqual([[[250, 300]], 1]);
    // It can also come back with the button down again.
    puntero('pointerdown', [200, 300]);
    puntero('pointerdown', [400, 300]);
    expect(dejar).toHaveBeenCalledTimes(2);
    puntero('pointerup', [400, 300]);
    expect(dejar).toHaveBeenCalledTimes(3);
  });

  it('lets the view go with the button, and does not take it for a tap', () => {
    const tocar = vi.fn(),
      { mirada, puntero, cuadro } = abierta({ tocar });
    puntero('pointerdown', [300, 300]);
    puntero('pointermove', [340, 300]);
    cuadro();
    const { x } = mirada.cam();
    puntero('pointermove', [600, 300], 1, 'mouse', 0);
    cuadro();
    expect(mirada.cam().x).toBeCloseTo(x);
    puntero('pointerdown', [300, 300]);
    puntero('pointermove', [600, 300], 1, 'mouse', 0);
    expect(tocar).not.toHaveBeenCalled();
  });

  it('gets as close with a wheel that counts lines as with one that counts pixels', () => {
    const [lineas, pixeles] = [{ deltaMode: 1, deltaY: -3 }, { deltaY: -90 }].map((e) => {
      const { mirada } = abierta();
      lienzo.dispatchEvent(new WheelEvent('wheel', { clientX: 300, clientY: 250, ...e }));
      mirada.avanzar(0, true);
      oido.abort();
      oido = new AbortController();
      return mirada.zoom();
    });
    expect(lineas).toBeCloseTo(pixeles);
    expect(lineas).toBeGreaterThan(2.1);
  });

  it('never leaves the house smaller than it fits', () => {
    for (const fin of ['pointerup', 'pointercancel']) {
      const { mirada, puntero } = abierta();
      mirada.acercar(1 / mirada.zoom(), [0, 0]);
      mirada.yaEsta();
      puntero('pointerdown', [300, 300], 1, 'touch');
      puntero('pointerdown', [500, 300], 2, 'touch');
      puntero('pointermove', [330, 300], 1, 'touch');
      expect(mirada.zoom()).toBeLessThan(1);
      puntero(fin, [330, 300], 1, 'touch');
      puntero(fin, [500, 300], 2, 'touch');
      expect(mirada.zoom()).toBe(1);
      oido.abort();
      oido = new AbortController();
    }
  });

  it('touches once, and where it went down, although it trembles', () => {
    const tocados: Punto[] = [],
      { puntero } = abierta({ tocar: (q) => tocados.push(q) });
    for (const [quien, tiembla] of [
      ['mouse', 4],
      ['touch', 11],
    ] as const) {
      // prettier-ignore
      puntero('pointerdown', [300, 300], 1, quien);
      puntero('pointermove', [300 + tiembla, 300], 1, quien);
      puntero('pointerup', [300 + tiembla, 300], 1, quien);
    }
    expect(tocados).toEqual([[300, 300], [300, 300]]); // prettier-ignore
    puntero('pointerdown', [300, 300]);
    puntero('pointermove', [330, 300]);
    puntero('pointerup', [330, 300]);
    expect(tocados.length).toBe(2);
  });
});

describe('what is under the hand', () => {
  const cosa = (id: number, tipo: Cosa['tipo'], mas: Partial<Cosa> = {}): Cosa => ({ id, tipo, casa: 'gema', piso: 0, x: 0, y: 0, z: 40, ...mas }); // prettier-ignore
  const con = (muebles: readonly Cosa[], ventanas: readonly Cosa[] = []) =>
    crearMundo({
      casas: [{ id: 'gema', estilo: 'gema', cols: 6, pisos: 1, vive: 1 }],
      muebles,
      luces: [],
      ventanas,
    } as never).hogar('gema');
  const medio = (m: Cosa): Punto => {
    const r = lugarDe(m);
    return [r.x + r.w / 2, r.y + r.h / 2];
  };

  it('is what is seen in front, whatever it is', () => {
    const cuadro = cosa(1, 'cuadro', { y: 60 }),
      estante = cosa(2, 'estante', { z: 90 }),
      cofre = cosa(3, 'cofre', { z: 10 }),
      arco = cosa(4, 'arco', { y: 90 });
    const h = con([cofre, cuadro, estante], [arco]);
    expect(loQueHayEn(h, ...medio(cofre), 0)?.id).toBe(cofre.id);
    expect(loQueHayEn(h, ...medio(cuadro), 0)?.id).toBe(estante.id);
    expect(loQueHayEn(con([cuadro], [arco]), ...medio(cuadro), 0)?.id).toBe(cuadro.id);
  });

  it('is a rug wherever it is seen, at each side of the house', () => {
    for (const x of [-280, 280]) {
      const alfombra = cosa(1, 'alfombra', { x, z: 0 }),
        h = con([alfombra]);
      for (const [a, z] of [
        [-78, 4],
        [78, 4],
        [-78, 74],
        [78, 74],
      ])
        expect(loQueHayEn(h, ...proyectar(0, x + a, 0, z), 0)?.id, `${x} ${a} ${z}`).toBe(1);
    }
  });

  it('is not what is only near, when there is something right there', () => {
    const estante = cosa(1, 'estante', { z: 90 }),
      silla = cosa(2, 'silla', { z: 10 }),
      { x, y, w } = lugarDe(silla),
      alLado: Punto = [x + w + 2, y + 4];
    expect(loQueHayEn(con([estante, silla]), ...alLado, 6)?.id).toBe(estante.id);
    // Where there is nothing else, near is enough.
    expect(loQueHayEn(con([silla]), ...alLado, 6)?.id).toBe(silla.id);
  });
});
