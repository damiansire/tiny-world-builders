/* The garden that is already there: the first pull, path or house has something to join. */
import type { Casa, Escrito, Especie, Semilla, Trazo } from './tipos';

// prettier-ignore
const camino: readonly Trazo[] = [
  {
    id: 1,
    puntos: [
      [0, -455], [-22, -392], [-46, -320], [-52, -245], [-58, -160], [-30, -80], [34, 0], [70, 90],
      [40, 200], [-30, 300],
    ],
  },
  {
    id: 2,
    puntos: [
      [0, -455], [-90, -440], [-190, -462], [-300, -486], [-410, -502], [-520, -512], [-620, -490],
      [-712, -440], [-764, -340], [-716, -226], [-590, -140], [-450, -66], [-290, -22], [-150, -34],
      [-30, -80],
    ],
  },
  {
    id: 3,
    puntos: [
      [0, -455], [96, -446], [205, -462], [330, -480], [450, -440], [560, -372], [700, -350],
      [800, -290], [838, -190], [806, -80], [730, -24], [664, -4], [560, 20], [420, 62], [240, 70],
      [70, 90],
    ],
  },
  {
    id: 4,
    puntos: [
      [0, -455], [14, -530], [6, -620], [28, -690], [100, -748], [200, -766], [310, -766],
      [400, -728], [462, -672], [540, -640],
    ],
  },
  { id: 5, puntos: [[205, -462], [214, -520]] },
  { id: 6, puntos: [[-190, -462], [-198, -520]] },
];

const casas: readonly Casa[] = [
  { id: 1, x: -78, y: -790, estilo: 'gema', ancho: 138, pisos: 2, giro: 14 },
  { id: 2, x: -622, y: -600, estilo: 'hongo', ancho: 134, pisos: 1, giro: -8 },
  { id: 3, x: -884, y: -372, estilo: 'taller', ancho: 128, pisos: 1, giro: -16 },
  { id: 4, x: 178, y: -38, estilo: 'hongo', ancho: 146, pisos: 2, giro: 12 },
  { id: 5, x: 682, y: -468, estilo: 'gema', ancho: 116, pisos: 1, giro: -15 },
  { id: 6, x: 946, y: -268, estilo: 'taller', ancho: 122, pisos: 2, giro: 16 },
  { id: 7, x: -372, y: -146, estilo: 'gema', ancho: 112, pisos: 1, giro: 12 },
];

/** What each one would rather be, and where it fell. */
// prettier-ignore
const SEMBRADO: readonly (readonly [que: Especie, x: number, y: number])[] = [
  ['pino', -830, -810], ['pino', -752, -868], ['pino', -700, -790], ['pino', -790, -720],
  ['pino', -880, -700], ['pino', -722, -690], ['pino', -930, -600], ['pino', -648, -738],
  ['roble', -850, -590], ['pino', 420, -880], ['pino', 690, -840], ['pino', 630, -900],
  ['pino', 734, -760], ['pino', 520, -850], ['arbusto', 330, -850], ['piedra', 700, -668],
  ['arbusto', 452, -610], ['cerezo', -62, -604], ['cerezo', 72, -586], ['cerezo', -142, -352],
  ['cerezo', -332, -632], ['cerezo', -560, -404], ['cerezo', 498, -520], ['cerezo', -640, -322],
  ['cerezo', 38, -872], ['cerezo', 168, -338], ['manzano', 836, -590], ['manzano', 908, -520],
  ['manzano', 806, -680], ['manzano', 890, -660], ['manzano', 968, -440], ['arbusto', 776, -560],
  ['roble', -214, -860], ['roble', -330, -800], ['roble', -420, -900], ['roble', 186, -858],
  ['roble', 78, -960], ['dorado', -306, -742], ['roble', -520, -290], ['roble', -1000, -500],
  ['arbusto', -640, -210], ['dorado', -990, -262], ['roble', -880, -120], ['arbusto', -800, -160],
  ['arbusto', -250, -420], ['dorado', -262, -210], ['cerezo', -500, 20], ['roble', -660, -30],
  ['arbusto', -400, 70], ['manzano', -150, 60], ['cerezo', -256, 72], ['arbusto', 330, -30],
  ['sauce', 420, -40], ['arbusto', 788, -150], ['sauce', 560, -286], ['roble', 330, 150],
  ['dorado', 560, 100], ['manzano', 900, -90], ['roble', 1000, -120], ['cerezo', 930, 30],
  ['roble', 180, 190], ['junco', -480, -610], ['junco', -352, -480], ['junco', -338, -300],
  ['junco', -120, -200], ['junco', 40, -190], ['junco', 288, -200], ['junco', 420, -186],
  ['junco', 742, -210], ['junco', 690, -96], ['nenufar', 560, -130], ['nenufar', 640, -190],
  ['nenufar', 520, -190], ['nenufar', 610, -120], ['nenufar', -660, -945], ['nenufar', 340, 500],
  ['nenufar', 280, 470], ['cantero', -170, -728], ['cantero', 24, -752], ['cantero', -700, -560],
  ['cantero', -545, -560], ['cantero', 600, -412], ['cantero', 96, 22], ['cantero', -300, -95],
  ['cantero', -440, -110], ['cantero', 880, -210], ['piedra', -468, -690], ['piedra', -560, -905],
  ['piedra', -354, -560], ['piedra', 440, -96], ['arbusto', 150, -270], ['arbusto', -452, -330],
  ['arbusto', 330, -660], ['arbusto', -60, -640], ['arbusto', 620, -560], ['arbusto', -140, -290],
  ['roble', -300, 330], ['roble', -380, 260], ['cerezo', -210, 270], ['pino', -820, 160],
  ['pino', -900, 90], ['pino', -740, 100], ['pino', -880, 260], ['pino', -780, 270],
  ['pino', -960, 190], ['pino', 760, 380], ['pino', 840, 330], ['pino', 880, 440],
  ['pino', 790, 480], ['arbusto', 700, 300], ['sauce', 140, 560], ['roble', 470, 590],
  ['manzano', 40, 760], ['manzano', -60, 700], ['manzano', -140, 780], ['manzano', 0, 860],
  ['dorado', -420, 620], ['roble', -360, 700], ['roble', -640, 620], ['cerezo', -560, 720],
  ['roble', 360, 840], ['dorado', 460, 780], ['pino', 600, 700], ['pino', 660, 640],
  ['roble', 180, 1000], ['pino', -300, 960], ['pino', -220, 1000],
];
const semillas = SEMBRADO.map(([que, x, y], k): Semilla => ({ id: k + 1, x, y, que }));

export const INICIO: Escrito = { tierra: [], camino, casas, semillas };
