import { crearMundo, type Mundo } from '../mundo';
import type { Caja, Casa, Escrito, Losas, Punto, Trazo } from '../tipos';
import { CZ, en } from '../suelo';
import { crearAlDia, type AlDia } from './al-dia';
import { trazarOrillas } from './capa-agua';
import { LADO, X0 } from './pedazo';
import { crearPintura, type Pintura, type PorPintar } from './pintura';
import { crearPrado } from './prado';

const VACIO: Escrito = { tierra: [], camino: [], casas: [], semillas: [] };
/** The side of the pieces that are painted. */
const Q = 118;
const porPintar = (m: Mundo): PorPintar => ({
  z: m.terreno(),
  ...m.pasto(),
  orillas: trazarOrillas(m.agua()),
  lineas: m.lineas(),
  plazas: m.plazas(),
  peldanos: m.escalones(),
  losas: m.losas(),
});
const recto = (id: number, [ax, ay]: Punto, [bx, by]: Punto, n = 12): Trazo => ({
  id,
  puntos: Array.from({ length: n + 1 }, (_, k): Punto => [
    ax + ((bx - ax) * k) / n,
    ay + ((by - ay) * k) / n,
  ]),
});
/** How many pixels of a box are clearly of another color in one painting and in the other. */
function distintos(a: Pintura, b: Pintura, [x0, y0, x1, y1]: Caja): number {
  const [p, q] = [a, b].map(
    ({ tela }) => tela.getContext('2d')!.getImageData(x0 - X0, y0 - X0, x1 - x0, y1 - y0).data,
  );
  let n = 0;
  for (let k = 0; k < p.length; k++) if (Math.abs(p[k] - q[k]) > 40) n++;
  return n;
}

/** The same, in a computer where each piece takes a whole frame. */
const espera =
  (fn: Pintura['pintarAparte']): Pintura['pintarAparte'] =>
  (...todo) => {
    fn(...todo);
    for (const t = performance.now(); performance.now() - t < 6;);
  };
/** As many frames as it needs. */
function hastaElFin(alDia: AlDia, que: PorPintar, caja: Caja, ms: number): void {
  let k = 0;
  while (alDia.poner(que, caja, false, ms + k)) if (++k > 900) throw new Error('it never ends');
}

describe('the painting of the ground', () => {
  const pinturas: Pintura[] = [];
  const nueva = (prado = crearPrado()): Pintura => {
    const p = crearPintura(1, prado);
    pinturas.push(p);
    return p;
  };
  afterEach(() => pinturas.splice(0).forEach((p) => p.destruir()));

  it('has no line between two pieces, also on the highest hill', () => {
    const m = crearMundo(VACIO),
      alta = { x: -250, y: 130, alto: 100 },
      de = [8, 9].map((k) => X0 + (k - 1) * Q),
      caja: Caja = [de[0], de[1], de[0] + 3 * Q, de[1] + 3 * Q],
      entera = nueva(),
      aPedazos = nueva();
    m.tierra.set([alta, alta]);
    entera.pintar(porPintar(m), caja);
    for (let i = 0; i < 9; i++) {
      const x = caja[0] + (i % 3) * Q,
        y = caja[1] + Math.floor(i / 3) * Q;
      aPedazos.pintar(porPintar(m), [x, y, x + Q, y + Q]);
    }
    expect(distintos(aPedazos, entera, caja)).toBe(0);
  });

  it('paints again what is left of a path as it was', () => {
    const m = crearMundo({ ...VACIO, camino: [recto(1, [-420, 130], [-60, 130], 18)] }),
      caja: Caja = [-460, 60, -20, 200],
      pintura = nueva(),
      alDia = crearAlDia(pintura),
      deNuevo = nueva(),
      [{ puntos }] = m.lineas();
    hastaElFin(alDia, porPintar(m), caja, 0);
    m.camino.set(
      [0, 23].map((desde, k) => ({
        id: k + 1,
        puntos: puntos.slice(desde, k ? undefined : 17),
        resto: { de: 1, desde },
      })),
    );
    hastaElFin(alDia, porPintar(m), caja, 1000);
    deNuevo.pintar(porPintar(m), caja);
    expect(distintos(pintura, deNuevo, caja)).toBe(0);
  });

  it('paints again the whole square of stones when the ground goes up at one side of it', () => {
    const m = crearMundo(),
      [plaza] = m.plazas().filter(({ x, y }) => Math.hypot(x, y + 455) < 30),
      caja: Caja = [-130, -620, 130, -350],
      pintura = nueva(),
      alDia = crearAlDia(pintura),
      deNuevo = nueva();
    expect(plaza.brazos).toBeGreaterThan(3);
    hastaElFin(alDia, porPintar(m), caja, 0);
    for (const alto of [30, 74, 120]) {
      m.tierra.set([{ x: -100, y: -455, alto }]);
      hastaElFin(alDia, porPintar(m), caja, alto * 100);
    }
    deNuevo.pintar(porPintar(m), caja);
    expect(distintos(pintura, deNuevo, caja)).toBe(0);
  });

  it('paints again the stones that go to another path', () => {
    const casa: Casa = {
        id: 9,
        x: -260,
        y: 135,
        estilo: 'taller',
        ancho: 118,
        pisos: 1,
        giro: 15,
      },
      lejano = recto(1, [-376, 57], [-275, 2], 6),
      m = crearMundo({ ...VACIO, casas: [casa], camino: [lejano] }),
      todo: Caja = [X0, X0, X0 + LADO, X0 + LADO];
    let cajas: Caja[] = [];
    const alDia = crearAlDia({
      pintar: (_que, caja) => void cajas.push(caja),
      pintarAparte: (_que, caja) => void cajas.push(caja),
      pasar: () => undefined,
    });
    hastaElFin(alDia, porPintar(m), todo, 0);
    const piedras = (l: readonly Losas[]) =>
      l.flatMap(({ puntos }) => puntos.map(([x, y]): Punto => [x, y - en(m.terreno(), x, y) * CZ]));
    let antes = piedras(m.losas());
    for (const camino of [[lejano, recto(2, [-470, 151], [-399, 70], 6)], [lejano]]) {
      cajas = [];
      m.camino.set(camino);
      hastaElFin(alDia, porPintar(m), todo, 100);
      const ahora = piedras(m.losas()),
        cambian = [...antes, ...ahora];
      antes = ahora;
      expect(cambian.length).toBeGreaterThan(4);
      for (const [x, y] of cambian)
        expect(cajas.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)).toBe(true);
    }
  });

  it('shows what changed all at once, and not piece by piece', () => {
    const m = crearMundo(VACIO),
      caja: Caja = [-500, -200, 500, 400],
      prado = crearPrado(),
      pintura = nueva(prado),
      lenta = { ...pintura, pintarAparte: espera(pintura.pintarAparte) },
      alDia = crearAlDia(lenta),
      antes = nueva(),
      despues = nueva();
    hastaElFin(alDia, porPintar(m), caja, 0);
    antes.pintar(porPintar(m), caja);
    m.camino.set([recto(1, [-420, 130], [420, 130], 36)]);
    despues.pintar(porPintar(m), caja);
    // The blades that the wind moves are the ones that are seen.
    const deAntes = prado.clase.slice(),
      cuantosFaltan: number[] = [];
    for (let k = 0; k < 100; k++) {
      alDia.poner(porPintar(m), caja, false, 1000 + k);
      const igual = distintos(pintura, antes, caja) === 0;
      if (!igual) break;
      expect(prado.clase).toEqual(deAntes);
      cuantosFaltan.push(k);
    }
    expect(prado.clase).not.toEqual(deAntes);
    // It took several frames, and in none of them there was half a path.
    expect(cuantosFaltan.length).toBeGreaterThan(1);
    expect(distintos(pintura, despues, caja)).toBe(0);
  });

  it('ends as it has to when something goes away, or the ground moves, in the middle', () => {
    const m = crearMundo(VACIO),
      caja: Caja = [-500, -200, 500, 400],
      pintura = nueva(),
      alDia = crearAlDia({ ...pintura, pintarAparte: espera(pintura.pintarAparte) }),
      camino = [recto(1, [-420, 130], [420, 130], 36)];
    hastaElFin(alDia, porPintar(m), caja, 0);
    m.camino.set(camino);
    for (const despues of [
      () => m.camino.set([]),
      () => m.tierra.set([{ x: -200, y: 130, alto: 60 }]),
    ]) {
      // Only a part of the path is painted, and nobody has seen it.
      m.camino.set(camino);
      for (let k = 0; k < 2; k++)
        expect(alDia.poner(porPintar(m), caja, false, 2000 + k)).toBe(true);
      despues();
      hastaElFin(alDia, porPintar(m), caja, 3000);
      const deNuevo = nueva();
      deNuevo.pintar(porPintar(m), caja);
      expect(distintos(pintura, deNuevo, caja)).toBe(0);
    }
  });

  it('is a sketch when the ground moves in a slow computer, also right after all of it was painted', () => {
    const m = crearMundo(VACIO),
      caja: Caja = [-500, -200, 500, 400],
      bocetos: boolean[] = [];
    let reloj = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => reloj);
    /** Each square of the planet takes a while, and the corners around it nothing. */
    const tarda = ([x0, y0, x1, y1]: Caja, boceto: boolean): void => {
        bocetos.push(boceto);
        const cerca = Math.hypot(Math.max(x0, -x1, 0), Math.max(y0, -y1, 0));
        if (cerca < 1150) reloj += ((x1 - x0) * (y1 - y0)) / Q ** 2;
      },
      alDia = crearAlDia({
        pintar: (_que, donde, boceto = false) => tarda(donde, boceto),
        pintarAparte: (_que, donde) => tarda(donde, false),
        pasar: () => undefined,
      });
    hastaElFin(alDia, porPintar(m), caja, 0);
    m.tierra.set([{ x: -200, y: 130, alto: 90 }]);
    bocetos.length = 0;
    alDia.poner(porPintar(m), caja, false, 5000);
    expect(bocetos.length).toBeGreaterThan(0);
    expect(bocetos).not.toContain(false);
    vi.restoreAllMocks();
  });

  it('is never blank where the hand has just got to', () => {
    const m = crearMundo(VACIO),
      pintura = nueva(),
      alDia = crearAlDia(pintura),
      deNuevo = nueva(),
      lejos: Caja = [300, 300, 640, 620];
    alDia.poner(porPintar(m), [-400, -400, -100, -100], false, 0);
    alDia.poner(porPintar(m), lejos, false, 16);
    deNuevo.pintar(porPintar(m), lejos);
    expect(distintos(pintura, deNuevo, lejos)).toBe(0);
  });
});
