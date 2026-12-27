import { azar } from '../../../drawings/azar';
import type { Lienzo } from '../../../drawings/pincel';
import { crearCamara } from './camara';
import { ruido } from './lugares';
import { CELDAS, R, celda, celdaDe, vecinas } from './malla';
import { campoDe, region } from './region';
import { crearTrazo, redondel } from './trazo';
import { cruz, dot, ejeAngulo, girarQ, norma, type V3 } from './vector';

/** A canvas that only counts how many times its path goes round some points. */
function contar(puntos: readonly V3[]) {
  const n = puntos.map(() => 0);
  let x0 = 0,
    y0 = 0,
    ix = 0,
    iy = 0;
  const lineTo = (x: number, y: number): void => {
    puntos.forEach(([px, py], i) => {
      if (y0 <= py !== y <= py && x0 + ((x - x0) * (py - y0)) / (y - y0) > px)
        n[i] += y > y0 ? 1 : -1;
    });
    [x0, y0] = [x, y];
  };
  const papel = {
    moveTo: (x: number, y: number) => void ([x0, y0] = [ix, iy] = [x, y]),
    lineTo,
    closePath: () => lineTo(ix, iy),
    arc(x: number, y: number, r: number, de: number, a: number, alReves = false) {
      // As the standard says: a whole turn backwards goes from TAU to 0, and from 0 to TAU it is nothing.
      const cuanto = Math.max(0, alReves ? de - a : a - de);
      for (let k = 1; k <= 60; k++) {
        const g = de + (cuanto * k * (alReves ? -1 : 1)) / 60;
        lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r);
      }
    },
  };
  return { n, papel: papel as unknown as Lienzo };
}

it('no sea ever covers the land, not even for one frame of a turn', () => {
  const camara = crearCamara(),
    trazo = crearTrazo(camara),
    { cam } = camara;
  camara.medir(900, 900, 1);
  const vistas = [
    [0.013, 0.021],
    [0.51, 0.33],
    [-0.47, 0.39],
    [-0.4, -0.52],
    [0.44, -0.5],
  ].map(([x, y]): V3 => [x, y, Math.sqrt(1 - x * x - y * y)]);
  const mal: string[] = [];
  for (const umbral of [-0.35, -0.1, 0.1, 0.3]) {
    const moja = Uint8Array.from(celda, (p) => +(ruido(p, 5) > umbral)),
      mar = region(
        campoDe((c) => moja[c]),
        0.42,
      ),
      claros = moja.map((v, c) => +vecinas[c].every((q) => moja[q] === v));
    for (let v = 0; v < 8; v++) {
      const eje = norma([Math.sin(v * 1.3), Math.cos(v * 2.1), Math.sin(v * 0.7 + 1)]),
        paso = ejeAngulo(eje, Math.PI / 180);
      for (let k = 0; k < 360; k++) {
        camara.poner(girarQ(paso, cam.q));
        const puntos = vistas.map(([x, y]): V3 => [
            cam.cx + x * camara.radio(),
            cam.cy - y * camara.radio(),
            0,
          ]),
          { n, papel } = contar(puntos);
        trazo.region(papel, mar, R);
        const cs = vistas.map((p) => celdaDe(camara.desver(p), cam.centro)),
          vale = cs.map((c, i) => (claros[c] ? +((n[i] !== 0) === !!moja[c]) : -1));
        if (vale.includes(0) && !vale.includes(1)) mal.push(`${umbral}, ${v}, ${k}`);
      }
    }
  }
  expect(mal).toEqual([]);
});

it('a pond that touches the rim does not fill the planet', () => {
  const camara = crearCamara(),
    trazo = crearTrazo(camara);
  camara.medir(900, 900, 1);
  camara.poner(ejeAngulo([0, 1, 0], 0.4));
  const { cam } = camara,
    radio = camara.radio();
  for (let k = 0; k < 4000; k++) {
    // Small crooked triangles in all the places next to the right end of the rim, most of them half behind.
    const [y0, z0] = [azar(k) - 0.5, azar(k + 0.5) - 0.5],
      an = new Float32Array(
        [0, 1, 2].flatMap((i) => {
          const a = k + ((i + azar(k + i * 7) * 0.4) * Math.PI * 2) / 3,
            l = 0.2 + azar(k * 3 + i) * 0.5;
          return camara.desver(
            norma([1, (y0 + Math.cos(a) * l) * 0.03, (z0 + Math.sin(a) * l) * 0.03]),
          );
        }),
      ),
      charco = { finos: [an], gruesos: [an], campo: new Float32Array(CELDAS), umbral: 0.5 },
      { n, papel } = contar([
        [cam.cx + radio * 0.013, cam.cy - radio * 0.021, 0],
        [cam.cx - radio * 0.5, cam.cy, 0],
      ]);
    trazo.region(papel, charco, R);
    expect([k, ...n]).toEqual([k, 0, 0]);
  }
});

it('a wide circle of ground goes away along the rim, and not all at once', () => {
  const camara = crearCamara(),
    trazo = crearTrazo(camara),
    { cam } = camara,
    n = norma([0.3, 0.2, 0.9]);
  camara.medir(900, 900, 1);
  const radio = camara.radio(),
    mal: string[] = [];
  // To the rim from the middle, in all directions.
  for (let grados = 0; grados < 360; grados += 15)
    for (const z of [0.3, 0.14, 0.08, 0.03, -0.1]) {
      const a = (grados * Math.PI) / 180,
        s = Math.sqrt(1 - z * z),
        aca: V3 = [Math.cos(a) * s, Math.sin(a) * s, z],
        lugar = (r: number): V3 => [cam.cx + aca[0] * r * radio, cam.cy - aca[1] * r * radio, 0];
      camara.poner(ejeAngulo(norma(cruz(n, aca)), Math.acos(dot(n, aca))));
      // Its middle, or the rim in front of it, and a place on this side of all of it.
      const { n: veces, papel } = contar([lugar(z > 0 ? 1 : 0.9995 / s), lugar(0.8)]);
      trazo.pedazos(papel, [redondel(n, 104, 40)], R);
      if (Math.abs(veces[0]) !== 1 || veces[1]) mal.push(`${grados}° ${z}`);
    }
  expect(mal).toEqual([]);
  // When only its tip is in sight there is no line along the rim as wide as all of it, and then nothing.
  const ancho = (z: number): number => {
    const aca = norma([0, Math.sqrt(1 - z * z), z]),
      xs: number[] = [],
      anota = (x: number) => void xs.push(Math.abs(x - cam.cx));
    camara.poner(ejeAngulo(norma(cruz(n, aca)), Math.acos(dot(n, aca))));
    trazo.pedazos(
      { moveTo: anota, lineTo: anota, closePath: () => undefined } as unknown as Lienzo,
      [redondel(n, 104, 40)],
      R,
    );
    return Math.max(0, ...xs) / cam.E;
  };
  expect(ancho(-0.05)).toBeGreaterThan(90);
  expect(ancho(-0.155)).toBeGreaterThan(10);
  expect(ancho(-0.155)).toBeLessThan(40);
  expect(ancho(-0.17)).toBe(0);
});
