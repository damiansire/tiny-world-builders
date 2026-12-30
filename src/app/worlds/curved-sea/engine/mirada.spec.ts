import { crearCamara } from './camara';
import { alRas, ir, unidad } from './esfera';
import { crearMirada } from './mirada';
import type { Barco } from './nave';

describe('the view that goes from the ship to the ground', () => {
  const DT = 1 / 60,
    p = unidad([0.2, 0.96, 0.2]),
    d = alRas([1, 0, 0], p);
  /** Behind a ship that has been still for a while, on a wide canvas: the ship is at one side. */
  function abrir(W = 3396, H = 1355) {
    const camara = crearCamara(),
      nave = { p, d, v: 0, quieta: 9 };
    Object.assign(camara.cam, { W, H });
    const mirada = crearMirada(camara, nave as unknown as Barco, () => false);
    for (let k = 0; k < 900; k++) mirada.mirar(DT, false);
    return { camara, nave, mirada };
  }
  const ojo = ({ cam }: ReturnType<typeof crearCamara>): string =>
    [cam.u, cam.f, cam.alto, cam.cab, cam.foco, cam.cx, cam.cy].join();
  /** From here until it is still: how long it takes, and how many pixels the edges of the canvas move at the end. */
  function llegar({ camara, mirada }: ReturnType<typeof abrir>): {
    segundos: number;
    ultimo: number;
  } {
    const { cam, P, ver, tocar } = camara,
      esquinas = [0.02, 0.5, 0.98].flatMap((x) =>
        [0.5, 0.98].map((y) => [x * cam.W, y * cam.H] as const),
      );
    let antes = '',
      cuadros = 0;
    const pasos: number[] = [];
    for (; cuadros < 900 && antes !== ojo(camara); cuadros++) {
      antes = ojo(camara);
      const lugares = esquinas.map(([x, y]) => tocar(x, y));
      mirada.mirar(DT, true);
      if (antes === ojo(camara)) break;
      pasos.push(
        Math.max(
          ...lugares.map((q, k) => {
            // The sky is far away.
            if (!q) return 0;
            ver(q, 0);
            return Math.hypot(P.x - esquinas[k][0], P.y - esquinas[k][1]);
          }),
        ),
      );
    }
    // The very last one is only what was left over.
    return { segundos: cuadros * DT, ultimo: Math.max(...pasos.slice(-3)) };
  }

  const LIENZOS = [
    ['a computer', 3396, 1355],
    ['a phone', 720, 1400],
  ] as const;
  it.each(LIENZOS)(
    'is still in less than two seconds, and nobody sees it stop, on %s',
    (_, W, H) => {
      const todo = abrir(W, H),
        lugar = ir(p, d, 900);
      todo.mirada.obra = lugar;
      const { segundos, ultimo } = llegar(todo);
      expect(segundos).toBeLessThan(2);
      expect(ultimo).toBeLessThan(1.5);
      expect(todo.mirada.foco).toBe(lugar);
    },
  );
  it.each(LIENZOS)('stops as softly after a zoom, on %s', (_, W, H) => {
    const todo = abrir(W, H);
    llegar(todo);
    for (const z of [0.42, 0.1]) {
      todo.mirada.zConstruye = z;
      const { segundos, ultimo } = llegar(todo);
      expect(segundos).toBeLessThan(2);
      expect(ultimo).toBeLessThan(1.5);
    }
  });

  it('does not move at all while the hand holds the ground, also if the ship is still stopping', () => {
    const { camara, nave, mirada } = abrir();
    nave.v = 300;
    for (let k = 0; k < 12; k++) mirada.mirar(DT, true);
    const antes = ojo(camara);
    for (let k = 0; k < 30; k++) {
      nave.v *= 0.97;
      mirada.mirar(DT, true, true);
      expect(ojo(camara)).toBe(antes);
    }
    mirada.mirar(DT, true);
    expect(ojo(camara)).not.toBe(antes);
  });

  it('does not jump when the hand lets go of the ground and the ship has stopped meanwhile', () => {
    /** How many pixels a side of the canvas moves in the first frame without the hand. */
    function alSoltar(v: number): number {
      const { camara, nave, mirada } = abrir(),
        { cam, P, ver, tocar } = camara,
        [x, y] = [cam.W * 0.98, cam.H * 0.98];
      nave.v = v;
      for (let k = 0; k < 6; k++) mirada.mirar(DT, true);
      nave.v = 0;
      mirada.mirar(DT, true, true);
      const lugar = tocar(x, y)!;
      mirada.mirar(DT, true);
      ver(lugar, 0);
      return Math.hypot(P.x - x, P.y - y);
    }
    expect(Math.abs(alSoltar(330) - alSoltar(0))).toBeLessThan(20);
  });

  it('ends as high as if the ship had never sailed', () => {
    const [quieto, veloz] = [0, 330].map((v) => {
      const todo = abrir();
      todo.nave.v = v;
      for (let k = 0; k < 6; k++) todo.mirada.mirar(DT, true);
      todo.nave.v = 0;
      todo.mirada.mirar(DT, true, true);
      llegar(todo);
      return todo.camara.cam.alto;
    });
    expect(veloz).toBeCloseTo(quieto, 6);
  });
});
