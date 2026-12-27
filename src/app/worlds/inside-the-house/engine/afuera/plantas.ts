/* The plants around the houses. The far ones are behind them, and the near ones in front. */
import { azar } from '../../../../drawings/azar';
import { fotografiar } from '../../../../drawings/foto';
import { type NombreDePlanta, dibujarPlanta } from '../../../../drawings/plantas';
import type { Lienzo } from '../tipos';
import { elipse } from '../trazos';
import { SOMBRA, type Sitio, pararse } from './planeta';

export interface Planta extends Sitio {
  readonly tipo: NombreDePlanta;
  readonly escala: number;
  /** Which one of its kind. */
  readonly k: number;
}
type Puesta = readonly [tipo: NombreDePlanta, giro: number, baja: number, escala: number];
/** The far ones first: that is also the order they are painted in. */
// prettier-ignore
const PUESTAS_LEJOS: readonly Puesta[] = [
  ['pino', -0.6, 24, 2.5], ['manzano', -0.545, 40, 2.3], ['pino', -0.49, 20, 3],
  ['sauce', -0.452, 60, 2.2], ['pino', -0.425, 26, 2.3], ['pino', -0.196, 22, 3.1],
  ['pino', -0.168, 40, 2.3], ['manzano', -0.214, 74, 2.1], ['sauce', 0.174, 44, 2.5],
  ['pino', 0.206, 20, 2.7], ['manzano', 0.196, 84, 1.9], ['pino', 0.462, 18, 3.1],
  ['manzano', 0.436, 60, 2.5], ['pino', 0.5, 40, 2.4], ['sauce', 0.55, 46, 2.3],
  ['pino', 0.6, 20, 2.9], ['manzano', 0.66, 40, 2.2], ['pino', -0.66, 30, 2.6],
  ['pino', 0.72, 26, 2.6], ['pino', -0.73, 26, 2.9], ['manzano', 0.79, 40, 2.4],
  ['manzano', -0.8, 44, 2.4], ['arbusto', -0.152, 122, 2.1], ['arbusto', 0.153, 128, 2.2],
  ['arbusto', -0.402, 112, 2.2], ['arbusto', 0.424, 118, 2.3], ['piedra', -0.246, 118, 1.8],
];
// prettier-ignore
const PUESTAS_CERCA: readonly Puesta[] = [
  ['arbusto', -0.139, 176, 1.8], ['flor', -0.116, 192, 1.4], ['flor', -0.107, 182, 1.2],
  ['flor', -0.124, 200, 1.5], ['flor', 0.112, 186, 1.4], ['flor', 0.104, 196, 1.2],
  ['arbusto', 0.141, 178, 2], ['pasto', 0.09, 204, 1.6], ['piedra', -0.07, 232, 1.3],
  ['pasto', -0.05, 222, 1.5], ['flor', -0.012, 206, 1.1], ['flor', 0.058, 214, 1.3],
  ['junco', 0.105, 336, 1.7], ['junco', 0.112, 350, 1.9], ['junco', 0.236, 348, 1.8],
  ['pasto', 0.16, 276, 1.7], ['arbusto', -0.236, 318, 2], ['flor', -0.21, 312, 1.6],
  ['flor', -0.2, 322, 1.4], ['flor', -0.166, 330, 1.7], ['flor', -0.156, 344, 1.5],
  ['arbusto', -0.128, 352, 1.9], ['pasto', -0.1, 330, 1.8], ['flor', 0.262, 306, 1.6],
  ['flor', 0.272, 318, 1.4], ['arbusto', 0.3, 340, 2.1], ['pasto', 0.36, 250, 1.8],
  ['arbusto', -0.418, 208, 2.2], ['pino', -0.446, 236, 2.7], ['pino', -0.405, 300, 2.9],
  ['manzano', -0.372, 372, 2.7], ['flor', -0.33, 300, 1.6], ['flor', -0.34, 286, 1.4],
  ['arbusto', -0.32, 420, 2.4], ['manzano', 0.505, 250, 2.6], ['arbusto', 0.36, 300, 2],
  ['pino', 0.47, 300, 2.8], ['manzano', 0.4, 470, 2.9], ['pino', 0.62, 200, 3],
  ['pino', -0.6, 210, 3.1], ['manzano', 0.68, 250, 2.7], ['manzano', -0.68, 240, 2.8],
  ['flor', 0.03, 402, 1.8], ['flor', 0.04, 416, 1.5], ['pasto', 0.05, 430, 2],
  ['flor', -0.09, 430, 1.9], ['arbusto', -0.116, 560, 2.5], ['piedra', 0.07, 560, 2],
  ['flor', 0.12, 470, 1.9], ['pasto', 0, 520, 2.2], ['arbusto', 0.11, 700, 2.8],
  ['flor', -0.02, 690, 2.2], ['pasto', -0.17, 480, 2], ['flor', 0.2, 480, 2],
  ['pasto', 0.235, 440, 2], ['arbusto', 0.21, 580, 2.6], ['arbusto', -0.21, 640, 2.8],
  ['pino', -0.2, 1000, 3.6], ['manzano', 0.15, 1040, 3.6],
];
/** Grass and small flowers all over the front, so it is never an empty green. */
const SUELTAS: readonly Puesta[] = Array.from({ length: 150 }, (_, k): Puesta => {
  const baja = 160 + azar(k * 3.1) * 620;
  return [
    azar(k * 7.7) > 0.7 ? 'flor' : 'pasto',
    (azar(k * 1.9) - 0.5) * 1.5,
    baja,
    0.8 + baja / 900,
  ];
}).filter(([, giro, baja]) => !enLaSenda(giro, baja) && !enLaLaguna(giro, baja));
function enLaSenda(giro: number, baja: number): boolean {
  return Math.abs(baja - 252) <= 26 || (baja < 330 && Math.abs(giro) < 0.1);
}
function enLaLaguna(giro: number, baja: number): boolean {
  return giro > 0.1 && giro < 0.24 && baja > 280 && baja < 450;
}
const armar = (puestas: readonly Puesta[], n: number): readonly Planta[] =>
  puestas.map(([tipo, giro, baja, escala], k) => ({ tipo, giro, baja, escala, k: k * 3 + n }));

export const LEJOS = armar(PUESTAS_LEJOS, 1);
export const CERCA = [...armar(PUESTAS_CERCA, 200), ...armar(SUELTAS, 500)].sort(
  (a, b) => a.baja - b.baja,
);

/** Down to here, plants are behind the houses. */
const DETRAS = 150;
/** How much the wind moves each one. */
const VIENTO: Partial<Record<NombreDePlanta, number>> = {
  pasto: 1.6,
  flor: 1.4,
  junco: 1.4,
  pino: 0.4,
  manzano: 0.45,
  sauce: 0.8,
  arbusto: 0.25,
};
/** The box of a picture: its size, and how high its foot is. */
const W = 110,
  H = 124,
  PIE = 12;
/** So many different ones of each kind. */
const DISTINTAS = 7;

export function crearPlantas() {
  const fotos = new Map<string, ImageBitmap>();
  let nitidez = 0;
  function soltar(): void {
    for (const f of fotos.values()) f.close();
    fotos.clear();
  }
  function fotoDe({ tipo, k }: Planta): ImageBitmap {
    const cual = k % DISTINTAS,
      clave = tipo + cual;
    let foto = fotos.get(clave);
    if (!foto)
      fotos.set(
        clave,
        (foto = fotografiar(W * nitidez, H * nitidez, (ctx) => {
          ctx.setTransform(nitidez, 0, 0, nitidez, (W / 2) * nitidez, (H - PIE) * nitidez);
          dibujarPlanta(ctx, tipo, cual + 2);
          aContraluz(ctx);
        })),
      );
    return foto;
  }
  return {
    soltar,
    /** `q` is how many pixels of the screen there are for each unit. */
    dibujar(ctx: Lienzo, p: Planta, t: number, q: number): void {
      if (Math.abs(nitidez / (q * 3) - 1) > 0.05) {
        soltar();
        nitidez = q * 3;
      }
      const viento = Math.sin(t * 1.3 + p.k * 1.7) * 0.022 * (VIENTO[p.tipo] ?? 0);
      ctx.save();
      pararse(ctx, p, p.escala);
      // The far ones are behind the houses: nobody sees where they stand.
      if (p.baja > DETRAS) sombra(ctx, p.tipo);
      ctx.transform(1, 0, viento, 1, 0, 0);
      ctx.drawImage(fotoDe(p), -W / 2, PIE - H, W, H);
      ctx.restore();
    },
  };
}
/** The star is behind, on the left: that edge is lit, and the front of the crown is in the shade. */
function aContraluz(ctx: Lienzo): void {
  const g = ctx.createLinearGradient(-34, -90, 26, 6);
  g.addColorStop(0, 'rgba(255,232,160,.34)');
  g.addColorStop(0.35, 'rgba(255,220,170,0)');
  g.addColorStop(0.55, 'rgba(52,34,104,.06)');
  g.addColorStop(1, 'rgba(52,34,104,.42)');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(-W / 2, -H, W, H + PIE);
}
function sombra(ctx: Lienzo, tipo: NombreDePlanta): void {
  const chica = tipo === 'pasto' || tipo === 'flor';
  elipse(ctx, 5, 1, chica || tipo === 'junco' ? 9 : 26, chica ? 2.5 : 6, SOMBRA(0.26));
}
