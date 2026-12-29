/* Everything that is stamped: the trees, what grows under them, flowerpots and lamps. */
import { azar } from '../../../drawings/azar';
import { fotografiar } from '../../../drawings/foto';
import { TAU, bola, figura } from '../../../drawings/pincel';
import { dibujarPlanta } from '../../../drawings/plantas';
import { ARBOLES, ROSA, VERDES, copa, type Planta } from './arboles';
import type { Lienzo, Punto } from './tipos';
import { cinta } from './trazos';

const PETALOS = [
  ['#ffffff', '#ffb52e'],
  ['#ffcf5a', '#e07a2f'],
  ['#ff8fbc', '#fff1c9'],
  ['#b9a2ec', '#fff1c9'],
] as const;
/** Three greens, one over the other: how many blades each one has. */
const PASTO = [
  ['#4f9271', 7, 0],
  ['#6fb087', 6, 3],
  ['#a6d08f', 4, 7],
] as const;

function hoja(ctx: Lienzo, x: number, dx: number, h: number, w: number): void {
  ctx.beginPath();
  ctx.moveTo(x - w, 2);
  ctx.quadraticCurveTo(x + dx * 0.2 - w * 0.4, -h * 0.6, x + dx, -h);
  ctx.quadraticCurveTo(x + dx * 0.4 + w, -h * 0.5, x + w, 2);
  ctx.fill();
}
const DIBUJOS = {
  ...ARBOLES,
  arbusto(ctx, v) {
    const tonos = [VERDES[0], VERDES[2], VERDES[1], ROSA][v % 4];
    copa(ctx, [[-14, -9, 11], [13, -8, 10], [0, -16, 13]], tonos, 2.2); // prettier-ignore
    if (v % 4 !== 1) return;
    for (const [x, y] of [
      [-14, -11],
      [-3, -20],
      [9, -10],
      [2, -7],
    ]) {
      bola(ctx, x, y, 2.9, '#fff1dc');
      bola(ctx, x, y, 1.2, '#ffb52e');
    }
  },
  pasto(ctx, v) {
    for (const [color, cuantas, s] of PASTO) {
      ctx.fillStyle = color;
      for (let k = 0; k < cuantas; k++) {
        const x = (azar(v * 31 + k * 7 + s) - 0.5) * 30,
          h = 11 + azar(v * 13 + k * 3 + s) * 15;
        hoja(ctx, x, x * 0.35 + (azar(k + s + v) - 0.5) * 7, h - s * 0.8, 2.1);
      }
    }
  },
  flores(ctx, v) {
    const [petalo, centro] = PETALOS[v % 4];
    for (let k = 0; k < 6; k++) {
      const x = (azar(v * 11 + k * 5) - 0.5) * 36,
        h = 10 + azar(v * 7 + k * 9) * 14;
      ctx.strokeStyle = '#4f9271';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x, 2);
      ctx.quadraticCurveTo(x, -h * 0.5, x * 1.15, -h);
      ctx.stroke();
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * TAU + k;
        bola(ctx, x * 1.15 + Math.cos(a) * 2.9, -h + Math.sin(a) * 2.5, 2.4, petalo);
      }
      bola(ctx, x * 1.15, -h, 1.9, centro);
    }
  },
  junco(ctx, v) {
    ctx.scale(0.8, 0.8);
    dibujarPlanta(ctx, 'junco', v);
  },
  nenufar(ctx, v) {
    for (const [x, y, k] of [
      [-22, 3, 1],
      [4, -5, 2],
      [20, 6, 9],
      [-4, 10, 6],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.15, 1.25);
      dibujarPlanta(ctx, 'nenufar', k + v * 4);
      ctx.restore();
    }
  },
  piedra(ctx, v) {
    const e = 0.6 + azar(v) * 0.5;
    ctx.scale(v % 2 ? e : -e, e);
    dibujarPlanta(ctx, 'piedra', v);
  },
  maceta(ctx, v) {
    ctx.beginPath();
    for (const [x, y] of [[-7, -12], [7, -12], [5, 1], [-5, 1]]) ctx.lineTo(x, y); // prettier-ignore
    ctx.closePath();
    figura(ctx, '#e0803c', 2);
    copa(ctx, [[-6, -16, 6], [6, -16, 6], [0, -21, 7]], v % 2 ? ROSA : VERDES[2], 1.9); // prettier-ignore
  },
  farol(ctx) {
    const hierro = '#6a5a86';
    cinta(ctx, [[0, 1], [0, -44]], 6); // prettier-ignore
    cinta(ctx, [[0, 0], [0, -43]], 2.6, hierro); // prettier-ignore
    ctx.beginPath();
    ctx.roundRect(-6, -3, 12, 5, 2);
    figura(ctx, hierro, 2);
    ctx.beginPath();
    for (const [x, y] of [[-7, -45], [7, -45], [9, -60], [-9, -60]]) ctx.lineTo(x, y); // prettier-ignore
    ctx.closePath();
    figura(ctx, '#ffd96a', 2.2);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(-5, -58, 4, 11);
    ctx.beginPath();
    for (const [x, y] of [[-12, -60], [12, -60], [0, -70]]) ctx.lineTo(x, y); // prettier-ignore
    ctx.closePath();
    figura(ctx, hierro, 2.2);
  },
} satisfies Readonly<Record<string, Planta>>;
export type NombreDePlanta = keyof typeof DIBUJOS;

interface Porte {
  /** What it takes to each side, up and down. */
  readonly caja: readonly [lados: number, arriba: number, abajo: number];
  /** How much the wind moves it. */
  readonly viento: number;
  /** How wide its shadow is. */
  readonly sombra: number;
}
const REDONDO: Porte = { caja: [58, 122, 14], viento: 0.7, sombra: 29 };
export const PORTES: Readonly<Record<NombreDePlanta, Porte>> = {
  manzano: REDONDO,
  redondo: REDONDO,
  cerezo: { ...REDONDO, viento: 0.8 },
  ambar: REDONDO,
  alamo: { caja: [30, 118, 12], viento: 1.1, sombra: 17 },
  grande: { caja: [70, 178, 14], viento: 0.5, sombra: 40 },
  pino: { caja: [44, 134, 14], viento: 0.6, sombra: 24 },
  nevado: { caja: [44, 134, 14], viento: 0.5, sombra: 24 },
  sauce: { caja: [52, 112, 12], viento: 1.1, sombra: 38 },
  arbusto: { caja: [34, 38, 10], viento: 0.35, sombra: 23 },
  pasto: { caja: [30, 34, 8], viento: 3.2, sombra: 9 },
  flores: { caja: [28, 34, 8], viento: 2.4, sombra: 8 },
  junco: { caja: [24, 48, 12], viento: 2, sombra: 6 },
  nenufar: { caja: [46, 26, 24], viento: 0, sombra: 0 },
  piedra: { caja: [22, 24, 10], viento: 0, sombra: 13 },
  maceta: { caja: [18, 36, 8], viento: 0, sombra: 8 },
  farol: { caja: [18, 78, 8], viento: 0, sombra: 6 },
};

/** From here up, it is a tree: its crown covers what is behind it. */
const UN_ARBOL = 100;
/** The crown of a tree, around its foot. A smaller plant has none. */
export function follaje(planta: NombreDePlanta): readonly Punto[] | null {
  const [a, alto] = PORTES[planta].caja,
    [w, arriba, medio, abajo] = [a * 0.78, -alto * 0.93, -alto * 0.6, -alto * 0.28];
  if (alto < UN_ARBOL) return null;
  if (planta === 'pino' || planta === 'nevado') return [[0, arriba], [w, abajo], [-w, abajo]]; // prettier-ignore
  return [[-w * 0.5, arriba], [w * 0.5, arriba], [w, medio], [w * 0.8, abajo], [-w * 0.8, abajo], [-w, medio]]; // prettier-ignore
}

export interface Estampa {
  readonly img: ImageBitmap;
  /** Its place and its size around the foot of the plant. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** How many are painted again in a frame for another size: all of them would stop a phone. */
const POR_CUADRO = 3;
/** Each plant is painted once for each size of the camera, and stamped as many times as there are. */
export function crearEstampas() {
  const hechas = new Map<string, Estampa & { readonly E: number }>();
  let quedan = POR_CUADRO,
    faltan = false;
  return {
    /** Once in each frame. */
    empezar(): void {
      quedan = POR_CUADRO;
      faltan = false;
    },
    /** Some were stamped stretched: the next frame goes on. */
    faltan: () => faltan,
    /** `yaMismo` when it goes into another picture, where a stretched one would stay. */
    de(planta: NombreDePlanta, v: number, E: number, yaMismo = false): Estampa {
      const llave = `${planta}${v}`,
        ya = hechas.get(llave);
      if (ya) {
        if (ya.E === E) return ya;
        if (!yaMismo && quedan-- <= 0) {
          faltan = true;
          return ya;
        }
        ya.img.close();
      }
      const [a, arriba, abajo] = PORTES[planta].caja;
      const img = fotografiar(a * 2 * E, (arriba + abajo) * E, (ctx) => {
        ctx.setTransform(E, 0, 0, E, a * E, arriba * E);
        const dibujar: Planta = DIBUJOS[planta];
        dibujar(ctx, v);
      });
      const nueva = { img, E, x: -a, y: -arriba, w: img.width / E, h: img.height / E };
      hechas.set(llave, nueva);
      return nueva;
    },
    olvidar(): void {
      for (const { img } of hechas.values()) img.close();
      hechas.clear();
    },
  };
}
export type Estampas = ReturnType<typeof crearEstampas>;
