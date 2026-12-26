import { crearMundo, type Mundo } from '../mundo';
import type { Caja, Casa, Escrito, Losas, Punto, Trazo } from '../tipos';
import { CZ, en } from '../suelo';
import { crearAlDia } from './al-dia';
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

describe('the painting of the ground', () => {
  const pinturas: Pintura[] = [];
  const nueva = (): Pintura => {
    const p = crearPintura(1, crearPrado());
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
    alDia.poner(porPintar(m), caja, false, 0);
    m.camino.set(
      [0, 23].map((desde, k) => ({
        id: k + 1,
        puntos: puntos.slice(desde, k ? undefined : 17),
        resto: { de: 1, desde },
      })),
    );
    alDia.poner(porPintar(m), caja, false, 100);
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
    alDia.poner(porPintar(m), caja, false, 0);
    for (const alto of [30, 74, 120]) {
      m.tierra.set([{ x: -100, y: -455, alto }]);
      alDia.poner(porPintar(m), caja, false, alto);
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
    const alDia = crearAlDia({ pintar: (_que, caja) => void cajas.push(caja) });
    alDia.poner(porPintar(m), todo, false, 0);
    const piedras = (l: readonly Losas[]) =>
      l.flatMap(({ puntos }) => puntos.map(([x, y]): Punto => [x, y - en(m.terreno(), x, y) * CZ]));
    let antes = piedras(m.losas());
    for (const camino of [[lejano, recto(2, [-470, 151], [-399, 70], 6)], [lejano]]) {
      cajas = [];
      m.camino.set(camino);
      alDia.poner(porPintar(m), todo, false, 100);
      const ahora = piedras(m.losas()),
        cambian = [...antes, ...ahora];
      antes = ahora;
      expect(cambian.length).toBeGreaterThan(4);
      for (const [x, y] of cambian)
        expect(cajas.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)).toBe(true);
    }
  });
});
