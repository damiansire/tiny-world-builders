/* How the planet is found: a village by a lake, a mountain, and something for who goes around. */
import { azar } from '../../../drawings/azar';
import { PLAZA, enCelda, lugar, ruido } from './lugares';
import { CELDAS, celda, celdaDe, cercaDe, distancia } from './malla';
import type { Casa, Escrito, Estilo } from './tipos';
import { dot, entre, haciaDesde, type V3 } from './vector';

/** East and north of the square, over the ground. */
type Desde = readonly [este: number, norte: number];

/** [where, radius, step, how ragged its edge is]. The later ones go over the others. */
const MANCHAS: readonly (readonly [Desde, number, number, number?])[] = [
  // The mountain, on the left at the back. Its cliffs do not match, so it does not look like a cake.
  [[-425, 245], 205, 1, 0.35],
  [[-460, 285], 122, 2, 0.4],
  [[-475, 300], 62, 3, 0.2],
  // The headland of the beacon, over the lake.
  [[410, 250], 112, 1],
  [[-60, 520], 120, 1],
  [[-40, 545], 60, 2],
  // The lake in front, on the right.
  [[335, -95], 135, -1, 0.5],
  [[470, 20], 95, -1],
  [[355, -120], 70, -2],
];
/** It goes between the lake and the other side: whoever comes later covers it. */
const RIO: readonly Desde[] = [
  [-300, 60],
  [-245, -50],
  [-215, -150],
  [-90, -205],
  [40, -190],
  [150, -165],
  [240, -110],
];
/** The other side: a sea with its island, a second lake, a crater of stones, hills. */
const OTRO_LADO: typeof MANCHAS = [
  [[-150, -1250], 330, -1, 0.5],
  [[-150, -1250], 200, -2, 0.6],
  [[-140, -1240], 130, 0],
  [[-140, -1240], 84, 1, 0],
  [[1150, 200], 130, -1, 0.6],
  [[1000, -520], 120, 1],
  [[985, -540], 66, 2],
  [[-1150, 380], 150, 1],
  [[-1170, 400], 90, 2],
  [[-1000, -350], 90, -1],
  [[560, 1050], 150, 1],
  [[580, 1060], 95, 2],
  [[585, 1065], 58, 3, 0.1],
];
// prettier-ignore
const CAMINOS: readonly (readonly Desde[])[] = [
  [[0, 0], [0, 89]],
  [[0, 0], [90, 20], [160, -10], [250, 15], [309, 27], [354, 53], [351, 106], [345, 170], [392, 200]],
  [[0, 0], [-90, 5], [-180, -15], [-260, -20], [-354, 0], [-470, -70], [-620, -40], [-800, 20]],
  [[0, 0], [5, -100], [0, -190], [-10, -280], [30, -370], [20, -480], [-20, -640], [-60, -860]],
  [[90, 20], [110, 120], [70, 215], [90, 330], [110, 470], [60, 640]],
];
/** [where, style, width, floors, where its door looks]. Nobody lives in the ones with one floor. */
const CASAS: readonly (readonly [Desde, Estilo, number, number, Desde])[] = [
  [[-150, 105], 'gema', 112, 2, [30, -90]],
  [[174, 245], 'hongo', 110, 2, [-90, -10]],
  [[-490, -215], 'taller', 112, 1, [60, -40]],
  [[-350, -100], 'hongo', 104, 1, [40, -90]],
  [[555, -165], 'gema', 104, 1, [-60, -60]],
  [[-142, -296], 'taller', 108, 2, [60, -80]],
  [[0, 354], 'gema', 104, 1, [60, -60]],
  // Two that are alone, for who goes around.
  [[-140, -1240], 'hongo', 104, 2, [0, 60]],
  [[900, 330], 'taller', 112, 1, [-60, -40]],
];
// prettier-ignore
const SEMBRADAS: readonly Desde[] = [
  [-95, -58], [118, -72], [78, 92], [-60, -118], [-140, -110], [-165, -70], [-215, 40], [-235, 150],
  [-85, 235], [225, 215], [255, 290], [170, 285], [200, 370], [300, 330], [-150, 250], [-190, 330],
  [-260, 390], [-420, 60], [-480, 20], [-545, 120], [-580, 200], [-300, 180], [-390, 150], [215, -205],
  [235, -290], [300, -270], [205, -345], [60, -345], [-235, -215], [-262, -290], [-215, -375],
  [-335, -215], [-345, -290], [-330, -340], [-280, -420], [-400, -290], [-60, -400], [-130, -450],
  [90, -420], [160, -470], [470, -130], [500, 100], [560, 30], [520, -240], [440, -330], [40, 420],
  [-120, 420], [-500, -160], [-560, -260], [330, 60], [215, -60], [-330, 40],
];
const EN_EL_AGUA: readonly Desde[] = [
  [300, -60],
  [395, -40],
  [430, 40],
  [290, -160],
  [-150, -1500],
];

function empezar(): Escrito {
  const tierra = new Int8Array(CELDAS),
    camino = new Set<number>(),
    semillas = new Set<number>();
  const manchar = (cuales: typeof MANCHAS): void => {
    for (const [donde, radio, nivel, dientes = 0.25] of cuales) {
      const n = lugar(...donde);
      for (let c = 0; c < CELDAS; c++)
        if (distancia(celda[c], n) < radio * (1 + ruido(celda[c], 3) * dientes)) tierra[c] = nivel;
    }
  };
  manchar(MANCHAS);
  for (const c of linea(RIO)) tierra[c] = -1;
  manchar(OTRO_LADO);
  for (const puntos of CAMINOS) for (const c of linea(puntos)) camino.add(c);
  for (const c of cercaDe(enCelda(0, 0), 62)) camino.add(c);

  const casas = CASAS.map(([[e, n], estilo, ancho, pisos, [de, dn]], id): Casa => {
    const c = enCelda(e, n),
      giro = haciaDesde(celda[c], lugar(e + de, n + dn));
    return { id, c, estilo, ancho, pisos, giro, ...(pisos > 1 ? {} : { vacia: true }) };
  });

  for (const donde of SEMBRADAS) semillas.add(enCelda(...donde));
  for (const c of bosques(tierra)) semillas.add(c);
  for (const c of camino) semillas.delete(c);
  for (let c = 0; c < CELDAS; c++) if (tierra[c] < 0) semillas.delete(c);
  for (const donde of EN_EL_AGUA) semillas.add(enCelda(...donde));
  return { tierra, camino, casas, semillas };
}
/** The cells under a line that goes through some places. */
function* linea(puntos: readonly Desde[]): Generator<number> {
  for (let k = 1; k < puntos.length; k++) {
    const a = lugar(...puntos[k - 1]),
      b = lugar(...puntos[k]),
      n = Math.ceil(distancia(a, b) / 12);
    for (let i = 0; i <= n; i++) yield celdaDe(entre(a, b, i / n));
  }
}
/** Woods, far from the village, where the noise wants them. */
function* bosques(tierra: Int8Array): Generator<number> {
  for (let k = 0; k < 330; k++) {
    const y = 1 - 2 * azar(k * 2.3 + 5),
      a = azar(k * 4.1 + 9) * Math.PI * 2,
      r = Math.sqrt(1 - y * y),
      p: V3 = [r * Math.cos(a), y, r * Math.sin(a)],
      c = celdaDe(p);
    if (dot(p, PLAZA) <= 0.62 && ruido(p, 9) >= 0.03 && tierra[c] >= 0 && tierra[c] <= 2) yield c;
  }
}
export const INICIO: Escrito = empezar();
