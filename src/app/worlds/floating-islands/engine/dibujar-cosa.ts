/* One thing of the world, on its place. What repeats is a picture; what moves is drawn each time. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura, salePasado } from '../../../drawings/pincel';
import { altoDeCasa, chimenea, dibujarCasa, loQueTarda } from './casas';
import type { Cosa } from './cosas';
import { poner, type Estampas } from './estampas';
import { OBRAS } from './obras';
import { PLANTAS } from './plantas';
import { alturaDelPuente } from './puentes';
import { K, hash } from './suelo';
import { tablero } from './tablero';
import type { CasaDePie, Lienzo, Punto } from './tipos';
import { trazo } from './volumen';

const FOCOS = ['#ffd25e', '#ff8fbd', '#8fe0d0', '#ffb07a'];
const REMACHE = { x: -132, y: -92, w: 270, h: 150 };

export interface Momento {
  /** The clock of what moves by itself: it stays at 0 for who asked for no movement. */
  readonly t: number;
  readonly quieto: boolean;
}
/** The picture of a house with room for its roof and its sides. */
export const cajaDeCasa = (c: {
  readonly ancho: number;
  readonly pisos: number;
  readonly estilo: CasaDePie['estilo'];
}) => {
  const m = c.ancho / 2 + 60;
  return [-m, -altoDeCasa(c) - 30, m, 44] as const;
};

export function crearDibujante(ctx: Lienzo, estampas: Estampas) {
  const remache = new Image();
  remache.src = new URL('floating-islands/remache.svg', document.baseURI).href;

  /** `edad` is how long ago it appeared, in seconds. Says whether it is still arriving. */
  return function dibujar(o: Cosa, edad: number, tocada: boolean, { t, quieto }: Momento): boolean {
    const crece =
      o.tipo === 'casa' || edad > 0.45 ? 1 : Math.max(0.01, salePasado(limitar(edad / 0.45, 0, 1)));
    let llega = crece !== 1;
    if (o.tipo === 'puente') {
      const { a, b } = o.p;
      tablero(ctx, {
        x0: a.x,
        y0: a.y,
        x1: b.x,
        y1: b.y,
        z: (s) => alturaDelPuente(o.p, s, crece),
        w: 46,
        alto: 20,
        cuerda: false,
        canto: 7,
      });
      return llega;
    }
    ctx.save();
    if (o.tipo === 'luces') {
      ctx.translate(0, -o.z);
      luces(o.a, o.b, o.k);
      ctx.restore();
      return llega;
    }
    ctx.translate(o.x, o.y * K - o.z);
    if (llega) ctx.scale(crece, crece);
    if (tocada) ctx.globalAlpha = 0.55;
    switch (o.tipo) {
      case 'obra':
        poner(ctx, estampas.de(o.id, OBRAS[o.id].caja, OBRAS[o.id].d));
        break;
      case 'remache':
        if (!remache.naturalWidth) break;
        ctx.translate(0, Math.sin(t * 1.1) * 1.2);
        poner(
          ctx,
          estampas.de('remache', [-140, -100, 146, 64], (g) =>
            g.drawImage(remache, REMACHE.x, REMACHE.y, REMACHE.w, REMACHE.h),
          ),
        );
        break;
      case 'planta':
        planta(o);
        break;
      case 'casa':
        llega = casa(o);
        break;
      case 'fuente':
        fuente();
        break;
      case 'poste':
        ctx.beginPath();
        ctx.rect(-2.6, -88, 5.2, 90);
        figura(ctx, '#a8704a', 2.2);
        bola(ctx, 0, -90, 5, TINTA);
        bola(ctx, 0, -90, 3.4, '#ffd37a');
    }
    ctx.restore();
    return llega;

    function planta({ planta: tipo, x, y, k }: Extract<Cosa, { tipo: 'planta' }>): void {
      const p = PLANTAS[tipo],
        s = k % 4;
      if (!quieto) {
        const v = Math.sin(t * 1.25 + x * 0.012 + y * 0.006) * 0.55 + Math.sin(t * 2.3 + k) * 0.25;
        if (tipo === 'nenufar') ctx.translate(0, v * 1.4);
        else ctx.transform(1, 0, v * (p.caja[1] < -100 ? 0.016 : 0.045), 1, 0, 0);
      }
      poner(
        ctx,
        estampas.de(tipo + s, p.caja, (g) => p.d(g, s + 2)),
      );
    }
    function casa({ casa: c, humo }: Extract<Cosa, { tipo: 'casa' }>): boolean {
      if (edad < 9 && edad < loQueTarda(c)) {
        dibujarCasa(ctx, c, edad);
        return true;
      }
      poner(
        ctx,
        estampas.de([c.estilo, c.ancho, c.pisos, c.lado, c.c % 4].join(), cajaDeCasa(c), (g) =>
          dibujarCasa(g, c),
        ),
      );
      if (humo) sahumar(chimenea(c), c.c);
      return false;
    }
    function sahumar([x, y]: Punto, s: number): void {
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.17 + k / 5 + hash(s, 1, 214)) % 1;
        ctx.globalAlpha = 0.62 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - u);
        bola(ctx, x + Math.sin(u * 4 + k) * 5 + u * 26, y - u * 74, 4 + u * 11, '#fff6ee');
      }
    }
    function fuente(): void {
      poner(ctx, estampas.de('fuente', OBRAS.fuente.caja, OBRAS.fuente.d));
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      for (let k = 0; k < 7; k++) {
        const g = (k / 7) * TAU + 0.3,
          x = Math.cos(g) * 25,
          y = Math.sin(g) * 9;
        ctx.strokeStyle = k % 2 ? '#e9fbf8' : '#a9e6e2';
        ctx.lineDashOffset = -t * 46 + k * 5;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.quadraticCurveTo(x * 0.7, -70 + y * 0.3, x * 1.25, -14 + y);
        ctx.stroke();
      }
    }
    function luces(a: { x: number; y: number }, b: { x: number; y: number }, k: number): void {
      const ax = a.x,
        ay = a.y * K - 88,
        bx = b.x,
        by = b.y * K - 88,
        l = Math.hypot(bx - ax, by - ay),
        cx = (ax + bx) / 2,
        cy = (ay + by) / 2 + 20 + l * 0.12 + Math.sin(t * 0.9 + k) * 1.5;
      trazo(ctx, TINTA, 2, () => {
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, bx, by);
      });
      const n = Math.max(3, Math.round(l / 17));
      for (let q = 1; q < n; q++) {
        const u = q / n,
          x = (1 - u) ** 2 * ax + 2 * u * (1 - u) * cx + u * u * bx,
          y = (1 - u) ** 2 * ay + 2 * u * (1 - u) * cy + u * u * by + 5;
        bola(ctx, x, y, 5, TINTA);
        bola(ctx, x, y, 3.7, FOCOS[(q + k) % 4]);
        bola(ctx, x - 1, y - 1.2, 1.2, '#fff');
      }
    }
  };
}
