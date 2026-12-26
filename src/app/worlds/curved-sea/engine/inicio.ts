/* The planet that is given: a village on its island, some neighbours in sight, and islands all around the ball. */
import { azar } from '../../../drawings/azar';
import { espiral, lejos, mapa, unidad, type V3 } from './esfera';
import type { Casa, Empuje, Escrito, Estilo, Semilla, Trazo } from './tipos';

type Par = readonly [x: number, y: number];

/** Where everything is said from: a flat map around the village, with the ship coming from the south. */
export const ALDEA = mapa(unidad([0.12, 0.35, 1]), [0, 1, 0]);
export const en = (x: number, y: number): V3 => ALDEA.p(x, y);

/** The three buildings of the village, each on its ground. Nobody moves them. */
export const OBRAS = [
  { id: 'tesoreria', p: en(-262, -62), radio: 120, e: 0.92, sombra: 84 },
  { id: 'mercado', p: en(176, 66), radio: 118, e: 0.92, sombra: 84 },
  { id: 'baliza', p: en(512, 226), radio: 84, e: 1, sombra: 46 },
] as const;

/** Whether a place is on their ground, or less than `r` units from it. */
export const esDeObra = (p: V3, r = 0): boolean => OBRAS.some((o) => lejos(o.p, p) < o.radio + r);

/** How far one place of a path is from the next. */
export const PASO = 13;

// --- The islands far away, each one with a character of its own --------------------------------------
const LEJANAS = 42,
  /** Nearer than this to the village there are only the ones that are drawn by hand. */
  SOLA = 2150;
const TIPOS = ['pinar', 'cala', 'nevada', 'aldea', 'jardin', 'anillo'] as const;
/** Pushes from the middle of an island: x, y, how wide, how high, and whether it goes down. */
type Golpe = readonly [x: number, y: number, r: number, alto: number, baja?: boolean];
// prettier-ignore
const FORMAS: Readonly<Record<(typeof TIPOS)[number], (r: number, conLoma: boolean) => readonly Golpe[]>> = {
  nevada: (r) => [[0, 0, r + 40, 1], [10, 20, r * 0.8, 2.05], [18, 34, r * 0.62, 3.1], [22, 42, r * 0.45, 4.3]],
  anillo: (r) => [[0, 0, r + 60, 1], [0, 10, r * 0.72, 0.12, true], [r * 0.5, -r * 0.8, 74, 0.12, true]],
  pinar: (r) => [[0, 0, r, 1], [20, 26, r * 0.62, 2.05], [r * 0.8, -20, r * 0.6, 1]],
  cala: (r) => [[0, 0, r, 1], [-r * 0.62, -r * 0.42, r * 0.78, 1], [r * 0.78, -r * 0.2, r * 0.6, 1], [r * 0.12, -r * 1.02, r * 0.52, 0.15, true]],
  aldea: (r, conLoma) => conLoma ? [[0, 0, r, 1], [-r * 0.6, 60, r * 0.7, 1], [-30, 70, r * 0.55, 2.05]] : [[0, 0, r, 1], [-r * 0.6, 60, r * 0.7, 1]],
  jardin: (r, conLoma) => FORMAS.aldea(r, conLoma),
};

// --- The islands near the village -------------------------------------------------------------------
// prettier-ignore
const CERCANAS: readonly Golpe[] = [
  // The one of the village, with the river that cuts it in two.
  [-215, 10, 330, 1], [180, -5, 350, 1], [10, 130, 330, 1], [-420, 60, 190, 1], [420, 70, 230, 1],
  [-20, -350, 175, 0.1, true], [250, -345, 120, 0.2, true],
  [520, 150, 215, 1], [400, 195, 225, 2], [498, 218, 142, 3.02], [-330, 200, 200, 2], [-20, 300, 200, 2], [40, 345, 110, 3],
  [-105, 118, 98, 0.05, true], [-95, 50, 72, 0.05, true], [-85, -8, 72, 0.05, true], [-92, -66, 74, 0.05, true],
  [-106, -125, 80, 0.05, true], [-100, -190, 88, 0.05, true], [-80, -260, 100, 0.05, true],
  // The ones that are seen from the start.
  [-690, -130, 125, 1], [-740, -70, 90, 2],
  [612, -62, 52, 0.95], [800, -110, 160, 1], [850, -50, 100, 1],
  [560, 930, 190, 1], [600, 1010, 130, 2], [620, 1030, 90, 3],
  [-560, 860, 170, 1], [-470, 940, 150, 1], [-570, 900, 110, 2],
  [1500, 420, 230, 1], [1510, 450, 170, 2.05], [1520, 470, 130, 3.1], [1530, 480, 95, 4.3],
  [-1600, 260, 260, 1], [-1600, 270, 175, 0.12, true], [-1550, 90, 80, 0.12, true],
  [200, -1500, 180, 1], [330, -1440, 130, 1], [180, -1560, 110, 2],
  [-1150, -1200, 210, 1], [-1130, -1160, 130, 2],
  [1500, -1150, 150, 1], [1700, -1080, 120, 1], [1610, -1320, 100, 1],
];
// prettier-ignore
const CASAS: readonly (readonly [x: number, y: number, estilo: Estilo, ancho: number, pisos: number])[] = [
  [-268, 176, 'gema', 128, 2], [-405, 62, 'taller', 116, 1], [20, 268, 'hongo', 130, 2], [104, 222, 'gema', 112, 1],
  [545, 34, 'hongo', 112, 1], [-395, 232, 'hongo', 100, 1], [815, -40, 'taller', 110, 1],
  [-1162, -1162, 'gema', 112, 2], [240, -1540, 'hongo', 116, 1],
];
// prettier-ignore
const SENDAS: readonly (readonly Par[])[] = [
  [[112, -345], [98, -270], [92, -190], [88, -105]],
  [[88, -105], [-10, -112], [-100, -118], [-200, -100], [-300, -40], [-390, 10]],
  [[88, -105], [190, -72], [300, -30], [372, 50], [402, 130], [455, 185]],
  [[88, -105], [40, 0], [18, 110], [6, 205]],
  [[-205, -100], [-235, -10], [-262, 70], [-268, 140]],
  [[300, -30], [375, -42], [450, -46], [530, -52], [612, -62], [690, -84], [770, -96]],
  [[-470, -40], [-555, -84], [-640, -112], [-700, -122]],
  [[-390, 10], [-430, -20], [-470, -40]],
  [[-1162, -1200], [-1162, -1300], [-1140, -1400]],
];
// Behind and at the sides, tall; toward the sea, low, so that the village is seen from the ship.
// prettier-ignore
const SEMILLAS: readonly Par[] = [
  [-180, 100], [-190, 235], [-480, 140], [-455, 190], [-300, 292], [-345, 270], [-240, 262], [-60, 352], [-95, 312],
  [95, 338], [128, 300], [-20, 372], [215, 262], [262, 292], [300, 318], [596, 200], [560, 275], [440, 285], [610, 96],
  [640, 40], [300, 96], [-34, 62], [-46, 160], [330, 196],
  [-498, 20], [-350, -120], [-255, -178], [-178, -222], [262, 170], [330, -112], [446, -100], [455, 20], [-440, -92],
  [196, -205], [250, -190], [10, -205], [-10, 10],
  // Along the river.
  [-128, 128], [-88, 92], [-112, 40], [-84, 150], [-130, 158], [-75, -20], [-112, -240],
  // The other islands in sight.
  [-668, -172], [-728, -140], [-764, -62], [-640, -140], [770, -165], [862, -118], [885, 0], [752, -60], [880, -60],
  [842, 26],
  [520, 880], [600, 860], [640, 960], [560, 990], [500, 950], [660, 1040], [600, 1060], [-600, 830], [-520, 820],
  [-450, 900], [-590, 920], [-540, 930], [-400, 960], [-630, 880],
  [1400, 370], [1450, 290], [1600, 350], [1630, 470], [1390, 490], [1470, 410], [-1730, 400], [-1450, 420],
  [-1780, 200], [-1440, 200], [-1600, 270], [-1630, 230], [-1570, 300],
  [150, -1480], [260, -1450], [330, -1420], [380, -1470], [130, -1590], [200, -1610], [-1200, -1140], [-1080, -1150],
  [-1230, -1240], [-1060, -1240], [-1110, -1100],
  [1490, -1160], [1540, -1110], [1700, -1080], [1610, -1310],
];

/** A line through some points, rounded, with a place every `PASO` units. */
function curva(puntos: readonly Par[]): V3[] {
  const q: Par[] = [];
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = puntos[Math.max(0, i - 1)],
      b = puntos[i],
      c = puntos[i + 1],
      d = puntos[Math.min(puntos.length - 1, i + 2)],
      n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / PASO)),
      eje = (j: 0 | 1, t: number) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    for (let k = 0; k < n; k++) q.push([eje(0, k / n), eje(1, k / n)]);
  }
  q.push(puntos[puntos.length - 1]);
  return q.map(([x, y]) => en(x, y));
}

/** Everything has a number, and the look of each thing comes out of it: the order matters. */
function armar(): Escrito & { readonly ultimo: number } {
  let numero = 0,
    cual = 0;
  const empuje = (p: V3, [, , r, alto, baja = false]: Golpe): Empuje => ({
      id: ++numero,
      p,
      r,
      alto,
      baja,
    }),
    casa = (p: V3, estilo: Estilo, ancho: number, pisos: number): Casa => ({
      id: ++numero,
      c: ++cual,
      p,
      estilo,
      ancho,
      pisos,
    }),
    semilla = (p: V3): Semilla => ({ id: ++numero, p });

  const lejanas = Array.from({ length: LEJANAS }, (_, k) => {
    const c = espiral(k, LEJANAS, 1.1, 2.39996),
      m = mapa(c, [0.31, 0.9, 0.2]),
      r = 150 + azar(k * 2.9) * 90,
      tipo = TIPOS[k % TIPOS.length],
      tierra = FORMAS[tipo](r, azar(k * 4.7) > 0.5).map((g) => empuje(m.p(g[0], g[1]), g));
    return { k, m, r, tipo, tierra };
  }).filter(({ m }) => lejos(m.c, ALDEA.c) > SOLA);

  const tierra = [
    ...CERCANAS.map((g) => empuje(en(g[0], g[1]), g)),
    ...lejanas.flatMap((l) => l.tierra),
  ];
  const casas = [
    ...CASAS.map(([x, y, estilo, ancho, pisos]) => casa(en(x, y), estilo, ancho, pisos)),
    ...lejanas
      .filter((l) => l.tipo === 'aldea')
      .map(({ k, m }) =>
        casa(m.p(10, 20), (['gema', 'hongo', 'taller'] as const)[k % 3], 112, 1 + (k % 2)),
      ),
  ];
  const camino = SENDAS.map((puntos): Trazo => ({ id: ++numero, pts: curva(puntos) }));
  const semillas = [
    ...SEMILLAS.map(([x, y]) => semilla(en(x, y))),
    ...lejanas.flatMap(({ k, m, r, tipo }) =>
      Array.from({ length: tipo === 'jardin' ? 11 : 7 }, (_, j) => {
        const a = j * 2.4 + k,
          d = r * (0.16 + 0.52 * Math.sqrt((j + 0.5) / 8));
        return semilla(m.p(Math.cos(a) * d, Math.sin(a) * d));
        // Not on the house.
      }).filter((s) => tipo !== 'aldea' || lejos(s.p, m.p(10, 20)) > 78),
    ),
  ];
  return { tierra, casas, camino, semillas, ultimo: numero };
}

const { ultimo, ...escrito } = armar();
export const INICIO: Escrito = escrito;
/** The number of the last thing that is given: the ones that the hand makes go on from here. */
export const ULTIMO = ultimo;
