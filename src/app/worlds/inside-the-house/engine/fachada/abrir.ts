/*
 * The front of a house, opened: the wall turns on its left edge, like a door, and the front of the roof goes up on
 * its ridge, like a lid. A 2D canvas has no perspective: each picture is cut in strips, and each strip is drawn
 * with the size that it has at its distance.
 */
import { limitar } from '../../../../drawings/azar';
import { G, H, PLINTO, altoDe, altoTecho, mitadDe, siluetaTecho } from '../casa';
import type { Hogar } from '../mundo';
import type { Lienzo, Punto } from '../tipos';
import { forma, lienzo, pintar, soltar, traza } from '../trazos';
import { pintarMuro } from './muro';
import { pintarMuroPorDentro } from './por-dentro';
import { pintarTapa, pintarTapaPorDentro } from './tapa';

/** How far each one goes when it is open, in radians. */
const GIRO_MURO = 1.86,
  GIRO_TAPA = 1.6;
/** From the eye to the house, for each one of them. */
const LEJOS_DEL_MURO = 2500,
  LEJOS_DE_LA_TAPA = 9000;
/** How high the eye is, on the picture. */
const OJO = -PLINTO - H * 0.95;
const CANTO = 13;
const CERRADA = 0.004;

interface Hoja {
  readonly img: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface Fachada {
  readonly q: number;
  readonly muro: Hoja;
  readonly muroPorDentro: Hoja;
  readonly tapa: Hoja;
  readonly tapaPorDentro: Hoja;
  /** In which floors there is a light on. */
  prendidos: string;
}
const prendidosEn = (hogar: Hogar): string =>
  hogar
    .encendidos()
    .map((n) => +(n > 0))
    .join('');
export const hojasDe = (f: Fachada): readonly HTMLCanvasElement[] =>
  [f.muro, f.muroPorDentro, f.tapa, f.tapaPorDentro].map((h) => h.img);
export const soltarFachada = (f: Fachada | null): void => soltar(...(f ? hojasDe(f) : []));

/** Its two halves, each one from both sides, at `q` pixels for each unit. */
export function pintarFachada(hogar: Hogar, q: number): Fachada {
  const casa = hogar.casa(),
    m = mitadDe(casa) + G + 4,
    alto = altoDe(casa) - PLINTO + 8,
    T = altoTecho(casa),
    alero = 8 - siluetaTecho(casa)[0][0];
  const hoja = (x: number, y: number, h: number, dibujar: (ctx: Lienzo) => void): Hoja => {
    const w = -2 * x,
      img = lienzo(w * q, h * q),
      ctx = img.getContext('2d')!;
    ctx.setTransform(q, 0, 0, q, -x * q, -y * q);
    dibujar(ctx);
    return { img, x, y, w, h };
  };
  const delMuro = [-m, -PLINTO - alto, alto + 2] as const,
    deLaTapa = [-alero, -altoDe(casa) - T - 14, T + 62] as const;
  return {
    q,
    prendidos: prendidosEn(hogar),
    muro: hoja(...delMuro, (c) => pintarMuro(c, casa, hogar.encendidos())),
    // Seen from the other side, so it is painted the other way around.
    muroPorDentro: hoja(...delMuro, (c) => {
      c.scale(-1, 1);
      pintarMuroPorDentro(c, casa);
    }),
    tapa: hoja(...deLaTapa, (c) => pintarTapa(c, casa)),
    tapaPorDentro: hoja(...deLaTapa, (c) => pintarTapaPorDentro(c, casa)),
  };
}

/** When a floor is lit, or goes dark, its windows change and nothing else does. It says if that was it. */
export function cambiarLasLuces(f: Fachada, hogar: Hogar): boolean {
  const { q, muro } = f,
    prendidos = prendidosEn(hogar);
  if (f.prendidos === prendidos) return false;
  f.prendidos = prendidos;
  const ctx = muro.img.getContext('2d')!;
  ctx.setTransform(q, 0, 0, q, -muro.x * q, -muro.y * q);
  ctx.clearRect(muro.x, muro.y, muro.w, muro.h);
  pintarMuro(ctx, hogar.casa(), hogar.encendidos());
  return true;
}

/** `abierto` goes from 0 to 1, and can go a bit further. */
export function dibujarMuro(ctx: Lienzo, f: Fachada, abierto: number): void {
  const { muro, muroPorDentro } = f,
    giro = abierto * GIRO_MURO,
    { w, h, x: izq } = muro;
  if (giro < CERRADA) return ctx.drawImage(muro.img, muro.x, muro.y, w, h);
  const c = Math.cos(giro),
    s = Math.sin(giro),
    abajo = muro.y + h,
    arriba = muro.y;
  /** A point of the wall, `u` from its hinge and `n` into its thickness, on the picture. */
  const en = (u: number, y: number, n = 0): Punto => {
    const e = LEJOS_DEL_MURO / (LEJOS_DEL_MURO - u * s + n * c);
    return [(izq + u * c + n * s) * e, OJO + (y - OJO) * e];
  };
  const ancho = en(w, 0)[0] - en(0, 0)[0],
    deFrente = ancho > 0,
    hoja = deFrente ? muro : muroPorDentro,
    n = deFrente ? 0 : CANTO;
  const canto = (): void =>
    forma(
      ctx,
      '#c98d5f',
      2.6,
      en(w, arriba),
      en(w, arriba, CANTO),
      en(w, abajo, CANTO),
      en(w, abajo),
    );
  if (!deFrente) canto();
  // One strip every two pixels of the screen: with fewer, the slanted edges look like steps.
  const { a, b } = ctx.getTransform(),
    tiras = Math.round(limitar(Math.abs(ancho) * Math.hypot(a, b) * 0.5, 72, 300)),
    trozo = hoja.img.width / tiras;
  for (let k = 0; k < tiras; k++) {
    const u0 = (k / tiras) * w,
      u1 = u0 + w / tiras,
      [x0] = en(u0, 0, n),
      [x1] = en(u1, 0, n),
      [, y0] = en((u0 + u1) / 2, arriba, n),
      [, y1] = en((u0 + u1) / 2, abajo, n);
    ctx.drawImage(
      hoja.img,
      (deFrente ? k : tiras - 1 - k) * trozo,
      0,
      trozo,
      hoja.img.height,
      Math.min(x0, x1) - 0.25,
      y0,
      Math.abs(x1 - x0) + 0.5,
      y1 - y0,
    );
  }
  traza(ctx, [en(0, arriba, n), en(w, arriba, n), en(w, abajo, n), en(0, abajo, n)]);
  if (deFrente) ctx.fillStyle = `rgba(48,20,72,${0.5 * limitar(giro / 1.3, 0, 1)})`;
  else {
    // From inside, the light of the room reaches what is close to the hinge.
    const g = ctx.createLinearGradient(en(0, 0)[0], 0, en(w, 0)[0], 0);
    g.addColorStop(0, 'rgba(120,56,60,.3)');
    g.addColorStop(0.5, 'rgba(66,32,82,.56)');
    g.addColorStop(1, 'rgba(34,20,66,.74)');
    ctx.fillStyle = g;
  }
  ctx.fill();
  pintar(ctx, null, 2.6);
  if (deFrente) canto();
}
/** Where the wall is over the ground. */
export function dibujarSombraDelMuro(ctx: Lienzo, { muro }: Fachada, abierto: number): void {
  const giro = abierto * GIRO_MURO,
    { x: izq, w } = muro,
    s = Math.sin(giro),
    e = LEJOS_DEL_MURO / (LEJOS_DEL_MURO - w * s),
    x = (izq + w * Math.cos(giro)) * e,
    y = s * w * 0.11;
  forma(
    ctx,
    'rgba(38,22,66,.34)',
    0,
    [izq, 2],
    [x, y + 4],
    [x + 60 * s, y + 24 * s + 8],
    [izq + 74 * s, 16],
  );
}
export function dibujarTapa(ctx: Lienzo, f: Fachada, abierta: number): void {
  const giro = abierta * GIRO_TAPA,
    { tapa } = f;
  if (giro < CERRADA) return ctx.drawImage(tapa.img, tapa.x, tapa.y, tapa.w, tapa.h);
  const c = Math.cos(giro),
    s = Math.sin(giro),
    { img } = c > 0.03 ? tapa : f.tapaPorDentro,
    lomo = 14;
  /** How big things are `r` under the top of the picture, and where that is. */
  const escala = (r: number): number => LEJOS_DE_LA_TAPA / (LEJOS_DE_LA_TAPA - (r - lomo) * s);
  const alto = (r: number): number => OJO + (tapa.y + lomo + (r - lomo) * c - OJO) * escala(r);
  // Two rows for each pixel: open, it is seen almost from its edge, and its slopes are very long.
  const { a: ex, b: ey } = ctx.getTransform(),
    altura = Math.abs(alto(tapa.h) - alto(0)) * Math.hypot(ex, ey),
    filas = Math.round(limitar(altura * 2, 26, 140)),
    trozo = tapa.h / filas;
  for (let k = 0; k < filas; k++) {
    const r = k * trozo,
      a = alto(r),
      b = alto(r + trozo),
      e = escala(r);
    ctx.drawImage(
      img,
      0,
      (k / filas) * img.height,
      img.width,
      img.height / filas,
      tapa.x * e,
      Math.min(a, b) - 0.2,
      tapa.w * e,
      Math.abs(b - a) + 0.5,
    );
  }
}
