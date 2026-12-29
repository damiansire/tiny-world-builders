import { crearCosas, type Cosa } from './cosas';
import { FIJAS, tapado } from './derivar';
import {
  alguienALaVista,
  cascadaALaVista,
  cosaALaVista,
  crearDetras,
  enColumnas,
  planoDe,
  type Columnas,
} from './detras';
import { crearMundo } from './mundo';
import { ALTO, K, dentro, enCampo, hash } from './suelo';
import type { Golpe } from './tipos';

const golpe = (y: number, r: number, nivel: Golpe['nivel'], signo: Golpe['signo'] = 1): Golpe => ({
  puntos: [[0, y, r]],
  nivel,
  signo,
});

describe('what is behind a terrace', () => {
  const mundo = crearMundo({
      ...{ agua: [], camino: [], casas: [], semillas: [] },
      tierra: [golpe(0, 700, 0), golpe(0, 420, 1), golpe(0, 250, 1, -1)],
    }),
    [isla] = mundo.islas(),
    suelo = mundo.suelo(),
    ventanas = (y: number, z = 0) => alguienALaVista(isla, { x: 0, y, z }),
    seVe = (v: Columnas, sy: number, x = 0) =>
      !v.length || v.some((c) => x >= c.x0 && x < c.x1 && sy < c.hasta);
  /** The first place from there, towards us, that is on the terrace. */
  const borde = (y: number): number => {
    while (enCampo(suelo.loma, 0, y) <= 0) y++;
    return y;
  };

  it.each([
    ['one by one', false],
    ['all at once', true],
  ])('has no line between its columns, and nothing under them: %s', (_, deUnaVez) => {
    const c = document.createElement('canvas');
    c.width = c.height = 200;
    const g = c.getContext('2d')!,
      columnas = Array.from({ length: 9 }, (_, k) => ({
        x0: k ? k * 6 : -Infinity,
        x1: k < 8 ? k * 6 + 6 : Infinity,
        hasta: k === 4 ? Infinity : 30 + ((k * 7) % 5) * 4,
      }));
    // Where the edges of the columns are not in whole pixels.
    g.setTransform(1.37, 0, 0, 1.37, 41.3, 17.8);
    let veces = 0;
    const dibujar = () => {
      veces++;
      g.fillRect(-20, 0, 90, 60);
    };
    enColumnas(g, planoDe(g, 1), columnas, dibujar, deUnaVez);
    // To draw all the lines of a house again for each column takes long.
    if (deUnaVez) expect(veces).toBe(1);
    else expect(veces).toBeGreaterThan(1);
    const alfa = (x: number, y: number) =>
      g.getImageData(Math.round(x * 1.37 + 41.3), Math.round(y * 1.37 + 17.8), 1, 1).data[3];
    for (let x = -18; x < 68; x += 0.4) expect(alfa(x, 20)).toBe(255);
    for (const { x0, x1, hasta } of columnas.slice(1, -1)) {
      expect(alfa((x0 + x1) / 2, Math.min(hasta, 60) - 4)).toBe(255);
      if (hasta < 60) expect(alfa((x0 + x1) / 2, hasta + 4)).toBe(0);
    }
  });
  it('is seen whole where there is nothing in front of it', () => {
    expect(ventanas(borde(0) - 230)).toEqual([]);
    expect(ventanas(borde(-690) - 230)).toEqual([]);
    // On the terrace, and before it.
    expect(ventanas(borde(0) + 60, ALTO)).toEqual([]);
    expect(ventanas(520)).toEqual([]);
  });
  it.each([
    ['in a pit', 0],
    ['at its back', -690],
  ])('has its foot hidden, and not its head: %s', (_, desde) => {
    const y = borde(desde) - 30,
      v = ventanas(y);
    expect(seVe(v, y * K)).toBe(false);
    expect(seVe(v, y * K - ALTO - 10)).toBe(true);
    // It is in front of the terrace that is farther than it.
    expect(seVe(v, y * K - 300)).toBe(true);
  });
  it('has no shadow over a terrace that is farther before it', () => {
    // When the sun is low, the shadow of who walks is some 50 long.
    const y = borde(0) - 170,
      v = ventanas(y);
    expect(borde(0) * K - ALTO - y * K).toBeGreaterThan(20);
    expect(seVe(v, borde(0) * K - ALTO + 6)).toBe(false);
    expect(seVe(v, y * K)).toBe(true);
  });
  it('has nothing of a tree over the edge that is before it, however near', () => {
    // An edge as narrow as there can be, and a wide one.
    for (const m of [
      mundo,
      crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [golpe(0, 700, 0), golpe(0, 420, 1), golpe(-41, 440, 1, -1)],
      }),
    ]) {
      const { loma } = m.suelo();
      let y = 100;
      while (enCampo(loma, 0, y) <= 0) y++;
      // Somebody who walks right behind it: neither the top nor the wall under it.
      let fin = y;
      while (enCampo(loma, 0, fin) > 0) fin++;
      const junto = alguienALaVista(m.islas()[0], { x: 0, y: y - 5, z: 0 });
      expect(seVe(junto, y * K - ALTO + 4)).toBe(false);
      if (fin - y < 40) expect(seVe(junto, fin * K - ALTO + 16)).toBe(false);
      for (const lejos of [13, 18, 24, 29, 40]) {
        const v = cosaALaVista(m.islas()[0], {
          ...{ tipo: 'planta', planta: 'pino', clave: 'p', k: 1 },
          ...{ x: 0, y: y - lejos, z: 0 },
        });
        expect(seVe(v, y * K - ALTO + 4)).toBe(false);
        expect(seVe(v, (y - lejos) * K)).toBe(false);
        expect(seVe(v, y * K - ALTO - 30)).toBe(true);
      }
    }
  });
  it('is hidden where the ground says so, and nowhere else', () => {
    let tapados = 0,
      vistos = 0;
    const malos: string[] = [];
    for (let n = 0; n < 40; n++) {
      const al = (k: number, r: number) => (hash(n, k, 77) - 0.5) * 2 * r,
        m = crearMundo({
          ...{ agua: [], camino: [], casas: [], semillas: [] },
          tierra: [
            golpe(0, 700, 0),
            ...Array.from({ length: 7 }, (_, k): Golpe => ({
              puntos: [
                [al(k * 4, 330), al(k * 4 + 1, 330), 74 + (k % 3) * 11],
                [al(k * 4 + 2, 330), al(k * 4 + 3, 330), 74 + (k % 3) * 11],
              ],
              nivel: 1,
              signo: k % 3 === 2 ? -1 : 1,
            })),
          ],
        }),
        [suya] = m.islas(),
        { loma } = m.suelo();
      for (let k = 0; k < 500; k++) {
        const [x, y] = [al(100 + k * 2, 480), al(101 + k * 2, 480)],
          borde = enCampo(loma, x, y);
        // Beside an edge, where it could go wrong. Nothing grows so near as people walk.
        if (borde > -4 || borde < -45) continue;
        const casa = {
            ...{ tipo: 'casa', clave: 'c', casa: { ancho: 130 } },
            ...{ x, y, z: 0 },
          } as unknown as Cosa,
          arbol = { tipo: 'planta', planta: 'pino', clave: 'p', k: 1, x, y, z: 0 } as const,
          formas = [
            ['alguien', alguienALaVista(suya, { x, y, z: 0 })],
            ...(borde < -12
              ? ([
                  ['un pino', cosaALaVista(suya, arbol)],
                  ['un cerezo', cosaALaVista(suya, { ...arbol, planta: 'cerezo' })],
                ] as const)
              : []),
            ...([x - 70, x + 70].every((a) => enCampo(loma, a, y) < -6)
              ? [['una casa', cosaALaVista(suya, casa)] as const]
              : []),
          ] as const;
        // As wide as a trunk.
        // And at the sides of a tree and of a house, where the lowest leaves and the corners are.
        for (const a of [x - 100, x - 48, x - 40, x - 9, x, x + 9, x + 40, x + 48, x + 100])
          for (const sube of [2, 12, 24, 36, 48]) {
            if (a !== x && enCampo(loma, a, y) > -6) continue;
            // Whoever looks at that height finds the terraces that are before it, up to where they are not higher.
            const alturas = Array.from({ length: 40 }, (_, s) =>
                enCampo(loma, a, y + ((ALTO - sube) / K) * ((s + 1) / 40)),
              ),
              mayor = Math.max(...alturas);
            // Near an edge, the line that is drawn is softer than the ground.
            if (Math.abs(mayor) < 12) continue;
            if (mayor > 0) tapados++;
            else vistos++;
            for (const [quien, v] of formas)
              if (
                Math.abs(a - x) >
                { alguien: 9, 'un pino': 40, 'un cerezo': 48, 'una casa': 100 }[quien]
              )
                continue;
              else if (seVe(v, y * K - sube, a) !== mayor < 0)
                malos.push([quien, n, a, y, sube].join(' '));
          }
      }
    }
    expect(malos).toEqual([]);
    expect(tapados).toBeGreaterThan(1000);
    expect(vistos).toBeGreaterThan(1000);
  });
  it('hides all the width of the buildings of the start', () => {
    for (const { id, x, y, rx, ry } of FIJAS) {
      const m = crearMundo({
          ...{ agua: [], camino: [], casas: [], semillas: [] },
          tierra: [
            { puntos: [[x, y, 420]], nivel: 0, signo: 1 },
            { puntos: [[x - 260, y + ry + 90, 80], [x + 260, y + ry + 90, 80]], nivel: 1, signo: 1 }, // prettier-ignore
          ],
        }),
        { loma } = m.suelo(),
        cosa = crearCosas(m)()
          .flat()
          .find((o) => o.clave === id)!,
        isla = m.islas().find((s) => dentro(s.puntos, x, y))!,
        v = cosaALaVista(isla, cosa);
      for (const a of [x - rx - 30, x, x + rx + 30]) {
        let borde = y;
        while (enCampo(loma, a, borde) <= 0 && borde < y + 300) borde++;
        // The terrace is there, and near enough to hide something of it.
        expect(borde).toBeLessThan(y + 0.7 * ry + ALTO / K);
        expect(seVe(v, borde * K - ALTO + 8, a)).toBe(false);
      }
    }
  });
  it('is hidden by a terrace that is only before a part of it', () => {
    const mercado = FIJAS.find((f) => f.id === 'mercado')!,
      { x, y } = mercado,
      m = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [
          { puntos: [[x, y, 420]], nivel: 0, signo: 1 },
          { puntos: [[x - 112, y + 180, 80]], nivel: 1, signo: 1 },
        ],
      }),
      { loma } = m.suelo(),
      isla = m.islas().find((s) => dentro(s.puntos, x, y))!,
      cosa = crearCosas(m)()
        .flat()
        .find((o) => o.clave === 'mercado')!;
    let borde = y;
    while (enCampo(loma, x - 112, borde) <= 0 && borde < y + 300) borde++;
    const v = cosaALaVista(isla, cosa);
    expect(seVe(v, borde * K - ALTO + 8, x - 112)).toBe(false);
    expect(seVe(v, borde * K - ALTO + 8, x + 60)).toBe(true);
    // A bridge that goes towards us: the terrace is before its farther end, and not before the other.
    const puente = {
      ...{ tipo: 'puente', clave: 'q', x: x - 112, y: borde - 60, z: 0 },
      p: { a: { x: x - 112, y: borde - 40 }, b: { x: x + 90, y: borde + 200 }, largo: 300 },
    } as unknown as Cosa;
    expect(seVe(cosaALaVista(isla, puente), borde * K - ALTO + 8, x - 112)).toBe(false);
  });
  it('is hidden by a tongue of a terrace that is narrower than it', () => {
    const bocado = (x: number): Golpe => ({
        puntos: [[x, -200, 80], [x, 40, 80]], // prettier-ignore
        nivel: 1,
        signo: -1,
      }),
      m = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [golpe(0, 700, 0), golpe(200, 300, 1), bocado(-90), bocado(90)],
      }),
      { loma } = m.suelo();
    let y = -200;
    while (enCampo(loma, 0, y) <= 0) y++;
    // So far that only its tip is high enough to hide something.
    y -= 85;
    const v = alguienALaVista(m.islas()[0], { x: 0, y, z: 0 });
    expect(seVe(v, y * K - 4, 0)).toBe(false);
    for (const x of [-17, 17]) expect(seVe(v, y * K - 4, x)).toBe(true);
  });
  it('hides both sides of a bridge that comes towards us', () => {
    const { loma } = suelo,
      delante = (x: number): number => {
        let y = 0;
        while (enCampo(loma, x, y) <= 0) y++;
        return y;
      };
    for (const dx of [0, 6, -6]) {
      const y = borde(0) - 60,
        puente = {
          ...{ tipo: 'puente', clave: 'q', x: 0, y: y - 55, z: 0 },
          p: { a: { x: 0, y: y - 110 }, b: { x: dx, y }, largo: 110 },
        } as unknown as Cosa,
        v = cosaALaVista(isla, puente);
      for (const x of [-20, 0, 20]) {
        expect(seVe(v, delante(x) * K - ALTO + 6, x)).toBe(false);
        expect(seVe(v, delante(x) * K - ALTO - 12, x)).toBe(true);
      }
    }
  });
  it('is not cut by the wall that is at its side', () => {
    // In a long pit with its front edge near, beside the left one.
    const ancho = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [
          golpe(0, 700, 0),
          golpe(0, 420, 1),
          { puntos: [[-120, 0, 74], [120, 0, 74]], nivel: 1, signo: -1 }, // prettier-ignore
        ],
      }),
      { loma } = ancho.suelo(),
      y = -50;
    let x = 0;
    while (enCampo(loma, x, y) <= 0) x--;
    const v = cosaALaVista(ancho.islas()[0], {
      ...{ tipo: 'planta', planta: 'arbusto', clave: 'p', k: 1 },
      ...{ x: x + 24, y, z: 0 },
    });
    let vistos = 0;
    for (let q = 4; q < 34; q += 3)
      for (let sube = 2; sube < 58; sube += 4) {
        // Where the top that is nearer to us does not hide it.
        if (enCampo(loma, x + 24 - q, y + (ALTO - sube) / K) > -8) continue;
        vistos++;
        expect(seVe(v, y * K - sube, x + 24 - q)).toBe(true);
      }
    expect(vistos).toBeGreaterThan(40);
  });
  it('is whole when it is water that falls from a round front', () => {
    for (const r of [78, 100, 150, 200]) {
      const m = crearMundo({
          ...{ agua: [], camino: [], casas: [], semillas: [] },
          tierra: [golpe(0, 700, 0), golpe(0, r, 1)],
        }),
        [isla] = m.islas(),
        { puntos } = isla.lomas[0],
        // From side to side, all that looks at us.
        borde = puntos.filter(([, y]) => y > r * 0.3).sort(([a], [b]) => a - b);
      expect(borde.length).toBeGreaterThan(5);
      expect(cascadaALaVista(isla, { clave: 'c', isla: 0, borde, z: ALTO, fondo: 0 })).toEqual([]);
    }
  });
  it('is looked at again when something else grows in the same place', () => {
    const detras = crearDetras(mundo),
      de = (planta: 'pino' | 'sauce') =>
        ({ tipo: 'planta', planta, clave: 's1', k: 1, x: 0, y: borde(0) - 30, z: 0 }) as const;
    expect(detras(0, de('pino'))).toEqual(cosaALaVista(isla, de('pino')));
    expect(detras(0, de('sauce'))).toEqual(cosaALaVista(isla, de('sauce')));
    expect(detras(0, de('sauce')).length).toBeGreaterThan(detras(0, de('pino')).length);
  });
  it('is looked at again only when the ground is another one', () => {
    const tierra = mundo.tierra(),
      m = crearMundo({
        ...{ tierra, agua: [], camino: [], casas: [] },
        semillas: [{ x: 0, y: borde(0) - 30, k: 1 }],
      }),
      cosas = crearCosas(m),
      detras = crearDetras(m),
      arbol = () => cosas()[0].find((o) => o.clave === 's1')!,
      antes = detras(0, arbol());
    expect(antes.length).toBeGreaterThan(0);
    m.semillas.update((l) => [...l, { x: -300, y: 0, k: 2 }]);
    expect(detras(0, arbol())).toBe(antes);
    // The terrace that was in front is gone.
    m.tierra.set(tierra.slice(0, 1));
    expect(detras(0, arbol())).toEqual([]);
  });
  it('is hidden by the wall of a narrow terrace too', () => {
    const fina = crearMundo({
        ...{ agua: [], camino: [], casas: [], semillas: [] },
        tierra: [golpe(0, 700, 0), golpe(0, 420, 1), golpe(-80, 440, 1, -1)],
      }),
      [otra] = fina.islas(),
      { loma } = fina.suelo();
    let y = 200;
    while (enCampo(loma, 0, y) <= 0) y++;
    let fin = y;
    while (enCampo(loma, 0, fin) > 0) fin++;
    expect(fin - y).toBeLessThan(90);
    const v = alguienALaVista(otra, { x: 0, y: y - 12, z: 0 });
    // Under the top there is its wall.
    expect(seVe(v, fin * K - ALTO + 12)).toBe(false);
    // Nor the ground there, although the place that is as far as the terrace is high is past it.
    expect(tapado(fina.suelo(), 0, y - 12)).toBe(true);
    expect(tapado(fina.suelo(), 0, y - 5 - ALTO / K)).toBe(false);
    // The water, that is lower, can be hidden a bit farther.
    expect(tapado(fina.suelo(), 0, y - 5 - ALTO / K, 8)).toBe(true);
  });
});
