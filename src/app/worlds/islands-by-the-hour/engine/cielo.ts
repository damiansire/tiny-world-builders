/*
 * What is behind the islands. Its pictures are painted again when the hour changes; on each frame they are only
 * stamped, each one moving with the view as much as it is near.
 */
import { limitar } from '../../../drawings/azar';
import type { Camara } from '../../floating-islands/engine/camara';
import { pintarLejana } from '../../floating-islands/engine/cielo';
import type { Lienzo, Punto, Toque } from '../../floating-islands/engine/tipos';
import { LADO, pintarLuna, pintarPlaneta, pintarSol } from './astros';
import { css, mezclar } from './color';
import type { Mundo } from './mundo';
import { crearBancos, pintarBanco, pintarEstrellas } from './nubes';
import { repartir } from './pliegos';
import { filos, modo, nuevoLienzo, type Corte, type Talleres } from './talleres';

/** Islands that nobody can reach: their shape, their scale and where they are, from the middle of the window. */
const LEJANAS: readonly (readonly [Toque[], e: number, x: number, y: number])[] = [
  [
    [
      [0, 0, 150],
      [180, 20, 120],
    ],
    0.4,
    -0.86,
    -0.18,
  ],
  [[[0, 0, 110]], 0.3, -0.13, -0.41],
  [
    [
      [0, 0, 170],
      [-150, 40, 110],
    ],
    0.42,
    0.56,
    -0.36,
  ],
  [
    [
      [0, 0, 120],
      [110, -20, 80],
    ],
    0.36,
    0.93,
    -0.12,
  ],
  [[[0, 0, 90]], 0.26, 0.27, -0.4],
  [
    [
      [0, 0, 140],
      [120, 0, 90],
    ],
    0.46,
    -0.62,
    0.36,
  ],
  [[[0, 0, 100]], 0.4, 0.72, 0.4],
];
/** Where the sun goes down: the planet is beside it. */
export const OCASO: Punto = [50, -292];

/** A far island, and its place in the sheet. */
interface Lejana extends Corte {
  /** Where it is seen. */
  readonly sx: number;
  readonly sy: number;
  readonly e: number;
  readonly fase: number;
  readonly cerca: number;
  /** From the back to the front. */
  readonly orden: number;
  /** The sheet where it has the light of now. */
  readonly g: Lienzo;
}
/** The far islands that share a canvas: to go to one for each of them costs as much as all their drawings. */
interface HojaDeLejanas {
  readonly alb: HTMLCanvasElement;
  readonly g: Lienzo;
  readonly suyas: readonly Lejana[];
}

export function crearCielo(
  lienzo: HTMLCanvasElement,
  camara: Camara,
  mundo: Mundo,
  talleres: Talleres,
) {
  const cc = lienzo.getContext('2d', { alpha: false })!,
    astro = nuevoLienzo(LADO, LADO),
    resplandor = nuevoLienzo(256, 256);
  let fondo: ReturnType<typeof medir> | null = null,
    toca = false,
    pintado = '';

  /** `cam0` and `e0` are from where the first world is seen whole. */
  function medir(dpr: number) {
    const { w, h } = camara.tamano(),
      q = Math.min(dpr, 1.5),
      W = Math.ceil(w * 1.12),
      H = Math.ceil(h * 1.12),
      angosto = w < 700,
      nuevo = () => {
        const c = nuevoLienzo(W * q, H * q),
          g = c.getContext('2d')!;
        g.scale(q, q);
        return g;
      };
    const estrellas = nuevo();
    pintarEstrellas(estrellas, W, H);
    const lejanas = LEJANAS.map(([puntos, e, sx, sy], k) => ({
        c: pintarLejana(puntos, k, e * (angosto ? 0.62 : 1) * q * Math.max(0.8, h / 900)),
        orden: k,
        sx,
        sy,
        e,
        fase: k * 1.7,
        cerca: 0.16 + e * 0.35,
      })),
      hojas = repartir(lejanas, (s) => s.c).map((r): HojaDeLejanas => {
        const alb = nuevoLienzo(r.w, r.h),
          g = nuevoLienzo(r.w, r.h).getContext('2d')!,
          a = alb.getContext('2d')!;
        return {
          alb,
          g,
          suyas: r.sitios.map(({ que: { c, ...s }, x, y }) => {
            a.drawImage(c, x, y);
            return { ...s, x, y, w: c.width, h: c.height, g };
          }),
        };
      });
    return {
      w,
      h,
      W,
      H,
      q,
      cam0: angosto ? { x: -130, y: 40 } : { x: 62, y: 6 },
      e0: camara.lejos(),
      estrellas,
      delante: nuevo(),
      bancos: crearBancos(W, H, angosto),
      hojas,
      lejanas: hojas.flatMap((r) => r.suyas).sort((a, b) => a.orden - b.orden),
    };
  }

  function pintar(f: NonNullable<typeof fondo>): void {
    const { w, h, W, H, cam0, e0, delante: g } = f,
      l = mundo.luz();
    const enElCielo = ([x, y]: readonly [number, number]): Punto => [
        (x - cam0.x) * e0 + W / 2,
        (y - cam0.y) * e0 + H / 2,
      ],
      sol = enElCielo(mundo.foco());
    modo(g, 'source-over');
    g.clearRect(0, 0, W, H);
    const R = Math.max(110, Math.min(h * 0.3, w * 0.36)),
      [gx, gy] = enElCielo(OCASO);
    pintarPlaneta(g, l, [gx - R * 1.38, Math.max(R * 0.8, gy + R * 0.02)], R, sol);
    for (const b of f.bancos) pintarBanco(g, l, b, sol, H);
    for (const r of f.hojas) empanar(r, sol[0] / W - 0.5, f.q);

    // Apart from the rest, because it goes with the sun when the view moves.
    const b = resplandor.getContext('2d')!,
      brillo = b.createRadialGradient(128, 128, 0, 128, 128, 128);
    brillo.addColorStop(0, css(l.halo, 0.75 * l.haloA + 0.1));
    brillo.addColorStop(0.35, css(mezclar(l.halo, l.cielo[2], 0.5), 0.42 * l.haloA));
    brillo.addColorStop(1, css(l.cielo[2], 0));
    b.clearRect(0, 0, 256, 256);
    b.fillStyle = brillo;
    b.fillRect(0, 0, 256, 256);
    const a = astro.getContext('2d')!;
    a.setTransform(1, 0, 0, 1, LADO / 2, LADO / 2);
    a.clearRect(-LADO / 2, -LADO / 2, LADO, LADO);
    if (mundo.esDeNoche()) pintarLuna(a, l);
    else pintarSol(a, l);
  }
  /** A far island has the color of the air between us, and an edge towards the light. */
  function empanar({ alb, g, suyas }: HojaDeLejanas, solX: number, q: number): void {
    const l = mundo.luz(),
      { width: W, height: H } = alb;
    modo(g, 'copy');
    g.drawImage(alb, 0, 0);
    modo(g, 'source-atop');
    for (const { e, sy, x, y, w, h } of suyas) {
      const lejos = 0.9 - e * 0.5,
        v = g.createLinearGradient(0, y, 0, y + h);
      v.addColorStop(0, css(l.lejos, lejos));
      v.addColorStop(
        1,
        css(mezclar(l.lejos, l.cielo[sy < 0 ? 1 : 2], 0.5), Math.min(1, lejos + 0.16)),
      );
      g.fillStyle = v;
      g.fillRect(x, y, w, h);
    }
    const bordes = filos(
      talleres.de('filo', W, H),
      alb,
      suyas.map(({ sx, x, y, w, h }) => {
        const haciaX = solX - sx / 2,
          grueso = (2.4 * q) / Math.hypot(haciaX, 0.4);
        return { x, y, w, h, dx: -haciaX * grueso, dy: 0.4 * grueso };
      }),
      W,
      H,
      css(l.filo),
    );
    modo(g, 'source-over', l.filoA * 0.7);
    g.drawImage(bordes, 0, 0, W, H, 0, 0, W, H);
  }

  return {
    /** The window changed: all of it is made again the next time. */
    olvidar(): void {
      fondo = null;
    },
    /** The hour changed. */
    repintar(): void {
      toca = true;
    },
    dibujar(t: number, dpr: number): void {
      const { cam, LIMITE } = camara,
        { w, h } = camara.tamano();
      if (!fondo) {
        fondo = medir(dpr);
        toca = true;
      }
      if (toca) {
        pintar(fondo);
        toca = false;
        pintado = '';
      }
      const k = [
        dpr,
        cam.x.toFixed(1),
        cam.y.toFixed(1),
        cam.e.toFixed(3),
        Math.round(t * 8),
      ].join();
      if (k === pintado) return;
      pintado = k;
      const { W, H, q, cam0, e0, estrellas, delante, lejanas } = fondo,
        l = mundo.luz(),
        dx = cam.x - cam0.x,
        dy = cam.y - cam0.y,
        fx = (-(W - w) / 2) * (1 + limitar(dx / LIMITE.x, -1, 1)),
        fy = (-(H - h) / 2) * (1 + limitar(dy / LIMITE.y, -1, 1));
      const [ax, ay] = mundo.astro(),
        x = (ax - cam.x) * cam.e + w / 2,
        y = (ay - cam.y) * cam.e + h / 2;
      const centrar = (c: HTMLCanvasElement, r: number) => {
        cc.globalAlpha = mundo.asoma();
        cc.drawImage(c, x - r, y - r, 2 * r, 2 * r);
        cc.globalAlpha = 1;
      };
      cc.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cielo = cc.createLinearGradient(0, fy, 0, fy + H);
      [0, 0.34, 0.66, 1].forEach((u, i) => cielo.addColorStop(u, css(l.cielo[i])));
      cc.fillStyle = cielo;
      cc.fillRect(0, 0, w, h);
      if (l.estrellas > 0.01) {
        cc.globalAlpha = l.estrellas;
        cc.drawImage(estrellas.canvas, fx, fy, W, H);
        cc.globalAlpha = 1;
      }
      centrar(resplandor, H * 0.95);
      cc.drawImage(delante.canvas, fx, fy, W, H);
      centrar(astro, 310 * (0.55 + 0.45 * cam.e) * (mundo.esDeNoche() ? 0.9 : 1));
      const z = 0.75 + 0.25 * (cam.e / e0);
      for (const s of lejanas) {
        const sube = t ? Math.sin(t * 0.35 + s.fase) * 4 : 0;
        cc.drawImage(
          s.g.canvas,
          s.x,
          s.y,
          s.w,
          s.h,
          w / 2 + ((s.sx * w) / 2) * z - dx * s.cerca - (s.w * z) / q / 2,
          h / 2 + s.sy * h * z - dy * s.cerca - (s.h * z) / q / 2 + sube,
          (s.w * z) / q,
          (s.h * z) / q,
        );
      }
    },
    destruir(): void {
      fondo = null;
      astro.width = resplandor.width = 0;
    },
  };
}
