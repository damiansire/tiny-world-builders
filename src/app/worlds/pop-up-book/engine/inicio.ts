/* The page as it is when the book is opened for the first time. */
import { cada } from './lineas';
import type { Casa, Escrito, Estilo, Linea, Punto, Trazo } from './tipos';

const sube = (r: number, ...puntos: Punto[]): Trazo => ({ sube: 1, r, puntos });
const baja = (r: number, ...puntos: Punto[]): Trazo => ({ sube: -1, r, puntos });

const TERRENO: readonly Trazo[] = [
  // The mountain, one sheet over the other.
  sube(275, [-850, 990], [-640, 1000]),
  sube(196, [-850, 1010], [-690, 1020]),
  sube(130, [-820, 1030], [-745, 1035]),
  sube(74, [-800, 1045], [-770, 1045]),
  // The hill on the right, and a low one on the left.
  sube(205, [730, 1020], [900, 950]),
  sube(112, [745, 1045], [850, 1010]),
  sube(98, [-1090, 470], [-1050, 560]),
  // The river and its lake.
  baja(
    56,
    [-330, 1170],
    [-300, 1040],
    [-290, 900],
    [-330, 780],
    [-400, 660],
    [-380, 540],
    [-250, 450],
    [-40, 390],
    [160, 350],
    [340, 320],
  ),
  baja(128, [470, 330], [640, 300], [700, 315]),
  baja(70, [330, 290], [500, 250]),
];

const casa = (id: number, [x, z]: Punto, ancho: number, pisos: number, estilo: Estilo): Casa => ({
  id,
  x,
  z,
  ancho,
  pisos,
  estilo,
});
const CASAS: readonly Casa[] = [
  casa(1, [-660, 640], 156, 2, 'gema'),
  casa(2, [-915, 600], 118, 1, 'taller'),
  casa(3, [-500, 385], 128, 1, 'hongo'),
  casa(4, [790, 985], 138, 2, 'hongo'),
  casa(5, [960, 650], 140, 1, 'taller'),
  casa(6, [-850, 300], 140, 1, 'gema'),
  casa(7, [215, 1010], 112, 2, 'gema'),
];

/** Where most of them leave from. */
const CENTRO: Punto = [130, 575];
const CAMINOS: readonly Linea[] = [
  [CENTRO, [50, 640], [-30, 700], [-60, 760]],
  [
    CENTRO,
    [-40, 590],
    [-200, 610],
    [-370, 600],
    [-500, 560],
    [-640, 545],
    [-760, 500],
    [-900, 480],
  ],
  [CENTRO, [280, 580], [430, 600], [590, 580], [730, 530], [850, 440], [890, 400]],
  [CENTRO, [115, 490], [80, 390], [40, 300], [-60, 220], [-190, 190], [-320, 190]],
  [
    [590, 580],
    [660, 680],
    [690, 790],
    [690, 890],
  ],
  [
    [280, 580],
    [260, 680],
    [215, 790],
    [200, 920],
  ],
  [
    [-760, 500],
    [-740, 420],
    [-760, 330],
    [-790, 260],
  ],
];

/** Around the mountain, the wood on the left, the banks, the hill, the back, and in front of everything. */
const SEMILLAS: Linea = (
  '-960,1000 -920,900 -1000,920 -560,960 -610,1080 -540,860 -880,1100 -490,1010 -840,830 -690,1130 ' +
  '-1070,760 -1110,680 -1010,800 -1090,830 -960,730 -1140,560 -1130,430 ' +
  '-410,820 -470,660 -240,530 -130,480 250,450 780,190 240,230 500,330 620,270 690,350 430,270 560,220 ' +
  '700,1060 960,960 990,860 890,1090 ' +
  '-190,1090 -90,1130 30,1080 110,1140 360,1090 470,1040 540,1120 ' +
  '1090,580 1060,760 1110,690 830,610 1100,450 580,700 ' +
  '-1010,280 -960,215 -150,290 130,150 210,125 830,215 -690,230 -170,130 -620,140 ' +
  '300,490 -540,740 -800,720 -780,590 -80,660'
)
  .split(' ')
  .map((s): Punto => {
    const [x, z] = s.split(',').map(Number);
    return [x, z];
  });

export const INICIO: Escrito = {
  terreno: TERRENO,
  casas: CASAS,
  camino: CAMINOS.map((p) => ({ puntos: cada(p, 40) })),
  semillas: SEMILLAS.map(([x, z], k) => ({ id: k + 1, x, z })),
};
