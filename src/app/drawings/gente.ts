import { proyectar } from './angie-3d';
import { azar } from './azar';
import { TAU, TINTA, bola, escalon, figura, type Lienzo } from './pincel';

/** Angie seen from an angle, once: drawn as a picture, her facets cost nothing on each frame. */
const retratos = new Map<number, HTMLCanvasElement | null>();
const LADO_DEL_RETRATO = 360;
function retratoDeAngie(yaw: number): HTMLCanvasElement | null {
  const ya = retratos.get(yaw);
  if (ya !== undefined) return ya;
  retratos.set(yaw, null);
  const img = new Image();
  img.onload = () => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = LADO_DEL_RETRATO;
    lienzo.getContext('2d')?.drawImage(img, 0, 0, LADO_DEL_RETRATO, LADO_DEL_RETRATO);
    retratos.set(yaw, lienzo);
  };
  const lado = LADO_DEL_RETRATO;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -95 170 170" width="${lado}" height="${lado}">${proyectar({ yaw, pitch: 4 }, 'a')}</svg>`;
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  return null;
}
/** The nearest angle that is ready: a new one takes some frames, and she is never seen without her body. */
function retratoListo(yaw: number): HTMLCanvasElement | null {
  let listo = retratoDeAngie(yaw),
    lejos = 360;
  if (listo) return listo;
  for (const [otro, retrato] of retratos) {
    const d = Math.abs(((((otro - yaw) % 360) + 540) % 360) - 180);
    if (retrato && d < lejos) [listo, lejos] = [retrato, d];
  }
  return listo;
}

export interface PoseDeAngie {
  /** In degrees: where she looks. */
  readonly yaw: number;
  /** In radians: it comes from the ground she covers. */
  readonly paso: number;
}

/** Every pose is one of these many degrees apart. */
const CADA_YAW = 5;
const poseDe = (yaw: number): number => Math.round(yaw / CADA_YAW) * CADA_YAW;
/** Asks for the picture of that pose, and says whether it is here: until then she is drawn with the nearest one. */
export const angieLista = (yaw: number): boolean => retratoDeAngie(poseDe(yaw)) !== null;

/** On her feet at (0, 0), about 62 units tall. */
export function dibujarAngie(ctx: Lienzo, { yaw, paso }: PoseDeAngie): void {
  const retrato = retratoListo(poseDe(yaw));
  if (!retrato) return;
  const bote = Math.abs(Math.sin(paso)) * 2.4;
  const lado = Math.sign(yaw) || 1;
  ctx.lineCap = 'round';
  for (const p of [0, 1]) {
    const a = paso + p * Math.PI;
    const x = (p ? 5 : -5) + Math.sin(a) * 5 * lado;
    const y = -Math.max(0, Math.cos(a)) * 4;
    linea(ctx, 4.2, [p ? 4 : -4, -14 - bote], [x, y - 3]);
    ctx.fillStyle = '#d4026a';
    ctx.beginPath();
    ctx.ellipse(x + 1.5 * lado, y - 2, 4.6, 2.8, 0, 0, TAU);
    ctx.fill();
  }
  ctx.drawImage(retrato, -30, -67 - bote, 60, 60);
  for (const p of [-1, 1]) {
    const hombro = p * (p === lado ? 27 : 23) * (1 - 0.1 * Math.abs(yaw / 60));
    const manoX = hombro + p * 6;
    const manoY = -24 - bote + Math.sin(paso + (p > 0 ? 0 : Math.PI)) * 2.5;
    linea(ctx, 3.6, [hombro, -31 - bote], [manoX, manoY]);
    bola(ctx, manoX, manoY, 3.4, '#e90464');
  }
}
function linea(
  ctx: Lienzo,
  ancho: number,
  de: readonly [number, number],
  a: readonly [number, number],
): void {
  ctx.strokeStyle = '#f7d9ea';
  ctx.lineWidth = ancho;
  ctx.beginPath();
  ctx.moveTo(...de);
  ctx.lineTo(...a);
  ctx.stroke();
}

const CASCOS = ['#c9b6ea', '#f2a58e', '#8fd0c0', '#f2c27a', '#a9c4f0'] as const;

/** The color of the ship of a house: the same one always comes back. */
export const cascoDe = (cual: number): number => Math.floor(azar(cual) * CASCOS.length);
/** The ship without its face and its fire: this part never changes. */
export function dibujarCasco(ctx: Lienzo, casco: number): void {
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(lado * 14, 8);
    ctx.lineTo(lado * 23, 17);
    ctx.lineTo(lado * 11, 14);
    ctx.closePath();
    figura(ctx, '#7f6aa8');
  }
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.bezierCurveTo(20, -16, 19, 6, 11, 15);
  ctx.lineTo(-11, 15);
  ctx.bezierCurveTo(-19, 6, -20, -16, 0, -27);
  figura(ctx, CASCOS[casco]);
  ctx.beginPath();
  ctx.arc(0, -4, 9.5, 0, TAU);
  figura(ctx, '#e8f7fb');
}

/** A small stranded ship that found a house. Who has many of them gives `casco`, that stamps a picture. */
export function dibujarVarado(
  ctx: Lienzo,
  cual: number,
  t: number,
  { mira, fuego }: { readonly mira: number; readonly fuego: number },
  casco: (ctx: Lienzo, casco: number) => void = dibujarCasco,
): void {
  ctx.translate(0, -24 + Math.sin(t * 2 + cual) * 2.2);
  if (fuego > 0) {
    ctx.fillStyle = '#ffb45e';
    ctx.beginPath();
    ctx.moveTo(-7, 13);
    ctx.quadraticCurveTo(0, 20 + 26 * fuego * (0.8 + 0.2 * Math.sin(t * 40)), 7, 13);
    ctx.fill();
  }
  casco(ctx, cascoDe(cual));
  ctx.fillStyle = TINTA;
  const parpadea = (t + azar(cual + 7) * 4) % 4 < 0.12 ? 0.15 : 1;
  for (const x of [-3.4, 3.4]) {
    ctx.beginPath();
    ctx.ellipse(x + mira * 2, -4, 1.8, 3 * parpadea, 0, 0, TAU);
    ctx.fill();
  }
}

/** How far it still is, from 1 to 0, and what is left of its fire. */
export function llegadaDelVarado(llega: number): {
  readonly lejos: number;
  readonly fuego: number;
} {
  return { lejos: (1 - llega) ** 3, fuego: 1 - escalon(0.8, 1, llega) };
}
