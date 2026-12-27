import { LO_MAS_ALTO, crearCamara } from './camara';
import type { Lazo } from './contornos';
import { ALZA, MU, MV, TOPE } from './mapa';

describe('camara', () => {
  const TAMANOS = [
    [1663, 751],
    [3396, 1231],
    [390, 720],
  ];
  it('leaves nothing over the horizon where the world is seen from its other end', () => {
    const { cam, P, en, encuadrar } = crearCamara();
    for (const [W, H] of TAMANOS)
      for (const zoom of [0.72, 1, 1.9])
        for (const lado of [-0.9, 0, 0.9]) {
          encuadrar(1480, 690, zoom, W, H);
          const u = cam.u + lado * cam.uMedio,
            // The window of cells can be three of them late.
            v = cam.vFin;
          en(u, v, 0, true);
          const linea = P.y;
          en(u, v, 3 * ALZA);
          expect(P.f).toBeCloseTo(1, 9);
          expect(P.y).toBeGreaterThan(linea);
        }
  });
  it('takes the height away little by little', () => {
    const { cam, P, en, encuadrar, bordeEn } = crearCamara();
    encuadrar(1480, 690, 0.72, 1663, 751);
    const borde = bordeEn(cam.u);
    let antes = 0;
    for (let v = borde - 50; v < cam.vFin + 100; v += 5) {
      en(cam.u, v, 0);
      expect(P.f - antes).toBeGreaterThanOrEqual(0);
      expect(P.f - antes).toBeLessThan(0.05);
      antes = P.f;
    }
    expect(antes).toBeCloseTo(1, 9);
  });
  it('leaves room past the horizon for what is tall to go down', () => {
    const { cam, encuadrar, bordeEn } = crearCamara();
    for (const [W, H] of TAMANOS) {
      encuadrar(1480, 690, 1, W, H);
      // The wheel moves the world some 100 at a time.
      expect(cam.vFin - bordeEn(cam.u)).toBeGreaterThan(500);
    }
  });
  it('keeps in one piece what stands where the world closes', () => {
    const { anclar, sitios, encuadrar } = crearCamara();
    for (const [W, H] of TAMANOS) {
      encuadrar(1480, 690, 0.72, W, H);
      for (let k = 0; k < MU / 10; k++) {
        anclar(k * 10 + 50, 700);
        const [a, b] = sitios([
          [k * 10, 700, 0],
          [k * 10 + 100, 700, 0],
        ]);
        expect(Math.abs(b[0] - a[0] - 100)).toBeLessThan(20);
      }
    }
  });
  it('looks for what is tall until all of it is below the screen', () => {
    const { cam, P, en, encuadrar } = crearCamara();
    for (const [W, H] of TAMANOS)
      for (const zoom of [0.72, 1, 1.4, 1.9])
        for (const lado of [-0.9, 0, 0.9]) {
          encuadrar(1480, 690, zoom, W, H);
          // The tallest house, on the highest hill.
          en(cam.u + lado * cam.uMedio, cam.v + cam.bAbajo - LO_MAS_ALTO, TOPE * ALZA);
          expect(P.y - 299 * P.c * P.s).toBeGreaterThan(H);
        }
  });
  it('leaves out below the end of a pier that is still in sight, however long it is', () => {
    const { cam, P, en, anclar, sitios, encuadrar } = crearCamara();
    for (const [W, H] of TAMANOS)
      for (const zoom of [0.72, 1, 1.9]) {
        encuadrar(1480, 690, zoom, W, H);
        const fin = cam.v + cam.bAbajo + 60;
        for (let largo = 0; largo < 0.9 * MV; largo += 50) {
          anclar(cam.u, fin);
          // Each plank by itself: none of them knows where the others are.
          for (const [u, v, h] of sitios([
            [cam.u - 20, fin - largo, 5],
            [cam.u + 20, fin - largo - 15, 5],
          ])) {
            en(u, v, h);
            expect(v).toBeLessThan(fin - Math.min(largo, 200) + 20);
            expect(P.y).toBeGreaterThan(H - 120 * P.s);
          }
        }
      }
  });
  it('cuts at the horizon what comes this side of it', () => {
    const { cam, bordeEn, anclar, sitios, encuadrar } = crearCamara();
    encuadrar(1480, 690, 1, 1663, 751);
    const borde = bordeEn(cam.u);
    anclar(cam.u, borde + 60, true);
    expect(
      sitios([
        [cam.u, borde + 60, 0],
        [cam.u, borde + 45, 0],
      ]),
    ).toEqual([]);
    const [lejos, cerca] = sitios([
      [cam.u, borde + 60, 0],
      [cam.u, borde - 90, 0],
    ]);
    expect(lejos[1]).toBeCloseTo(bordeEn(lejos[0]), 6);
    expect(Math.abs(cerca[1] - borde + 90)).toBeLessThan(20);
  });
  it('ends a rail at the horizon, instead of going up on it', () => {
    const { cam, bordeEn, anclar, sitios, encuadrar } = crearCamara();
    encuadrar(1480, 690, 1, 1663, 751);
    const borde = bordeEn(cam.u);
    anclar(cam.u, borde + 200, true);
    const baranda = Array.from({ length: 20 }, (_, k): [number, number, number] => [
      cam.u,
      borde + 200 - 25 * k,
      10 + k,
    ]);
    for (const lista of [baranda, baranda.toReversed()]) {
      const corta = sitios(lista, true),
        enLaLinea = corta.filter(([u, v]) => Math.abs(v - bordeEn(u)) < 1e-6);
      expect(enLaLinea.length).toBe(1);
      expect(corta.length).toBeGreaterThan(9);
      expect(sitios(lista).length).toBe(20);
    }
  });
  it('sees a tall terrace until its top goes out below', () => {
    const { cam, P, en, seVe, encuadrar } = crearCamara();
    for (const [W, H] of TAMANOS)
      for (const zoom of [0.72, 1, 1.9]) {
        encuadrar(1480, 690, zoom, W, H);
        let v = cam.v;
        for (; P.y < H; v -= 5) en(cam.u, v, TOPE * ALZA);
        const lazo = { u0: cam.u - 50, u1: cam.u + 50, v0: v - 100, v1: v + 5 } as Lazo;
        expect(seVe(lazo)).toBe(true);
        P.y = 0;
      }
  });
});
