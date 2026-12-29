/* One thing of the world, on its place. What repeats is a picture; what moves is drawn each time. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura, salePasado } from '../../../drawings/pincel';
import { altoDeCasa, chimenea, dibujarCasa, loQueTarda, type Modelo } from './casas';
import type { Cosa } from './cosas';
import { poner, type Estampas } from './estampas';
import { OBRAS } from './obras';
import { PLANTAS } from './plantas';
import { alturaDelPuente } from './puentes';
import { K, hash } from './suelo';
import { tablero } from './tablero';
import type { CasaDePie, Lienzo, Punto, Rect } from './tipos';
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

/** The part of a thing that never changes. The same name is always the same picture. */
export interface Retrato {
  readonly clave: string;
  readonly caja: Rect;
  dibujar(g: Lienzo): void;
}
/** What picture each thing has. Remache is a file: until it arrives there is none. */
export function crearRetratos() {
  const remache = new Image();
  remache.src = new URL('drawings/remache.svg', document.baseURI).href;
  return {
    completos: () => remache.naturalWidth > 0,
    de(o: Cosa): Retrato | null {
      switch (o.tipo) {
        case 'obra':
        case 'fuente': {
          const id = o.tipo === 'obra' ? o.id : o.tipo;
          return { clave: id, caja: OBRAS[id].caja, dibujar: OBRAS[id].d };
        }
        case 'remache':
          if (!remache.naturalWidth) return null;
          return {
            clave: o.tipo,
            caja: [-140, -100, 146, 64],
            dibujar: (g) => g.drawImage(remache, REMACHE.x, REMACHE.y, REMACHE.w, REMACHE.h),
          };
        case 'planta': {
          const p = PLANTAS[o.planta],
            s = o.k % 4;
          return { clave: o.planta + s, caja: p.caja, dibujar: (g) => p.d(g, s + 2) };
        }
        case 'casa': {
          const c = o.casa;
          return {
            clave: [c.estilo, c.ancho, c.pisos, c.lado, c.c % 4].join(),
            caja: cajaDeCasa(c),
            dibujar: (g) => dibujarCasa(g, c),
          };
        }
        default:
          return null;
      }
    },
  };
}
export type Retratos = ReturnType<typeof crearRetratos>;

export function dibujarPoste(g: Lienzo): void {
  g.beginPath();
  g.rect(-2.6, -88, 5.2, 90);
  figura(g, '#a8704a', 2.2);
  bola(g, 0, -90, 5, TINTA);
  bola(g, 0, -90, 3.4, '#ffd37a');
}

/** A string of lights between two posts: how it hangs, and where each bulb is. */
export function colgarLuces(
  { a, b, k }: Pick<Extract<Cosa, { tipo: 'luces' }>, 'a' | 'b' | 'k'>,
  t: number,
) {
  const ax = a.x,
    ay = a.y * K - 88,
    bx = b.x,
    by = b.y * K - 88,
    l = Math.hypot(bx - ax, by - ay),
    cx = (ax + bx) / 2,
    cy = (ay + by) / 2 + 20 + l * 0.12 + Math.sin(t * 0.9 + k) * 1.5;
  const n = Math.max(3, Math.round(l / 17)),
    focos: { readonly x: number; readonly y: number; readonly color: string }[] = [];
  for (let q = 1; q < n; q++) {
    const u = q / n;
    focos.push({
      x: (1 - u) ** 2 * ax + 2 * u * (1 - u) * cx + u * u * bx,
      y: (1 - u) ** 2 * ay + 2 * u * (1 - u) * cy + u * u * by + 5,
      color: FOCOS[(q + k) % 4],
    });
  }
  return { desde: [ax, ay], medio: [cx, cy], hasta: [bx, by], focos };
}

/** `edad` is how long ago it appeared, in seconds. Says whether it is still arriving. */
export type Dibujante = (o: Cosa, edad: number, tocada: boolean, m: Momento) => boolean;

/** Whether a house is still going up: then it is not a picture, but all its pieces. */
const enObra = (casa: Modelo, edad: number): boolean => edad < 9 && edad < loQueTarda(casa);
/** Whether something is drawn with lines, and not with a picture. */
export const conLineas = (o: Cosa, edad: number): boolean =>
  o.tipo === 'puente' || o.tipo === 'luces' || (o.tipo === 'casa' && enObra(o.casa, edad));

export function crearDibujante(ctx: Lienzo, estampas: Estampas, retratos: Retratos): Dibujante {
  return function dibujar(o, edad, tocada, { t, quieto }) {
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
      luces(o);
      ctx.restore();
      return llega;
    }
    ctx.translate(o.x, o.y * K - o.z);
    if (llega) ctx.scale(crece, crece);
    if (tocada) ctx.globalAlpha = 0.55;
    if (o.tipo === 'casa' && enObra(o.casa, edad)) {
      dibujarCasa(ctx, o.casa, edad);
      llega = true;
    } else {
      mecer();
      const r = retratos.de(o);
      if (r) poner(ctx, estampas.de(r.clave, r.caja, r.dibujar, o.x));
      if (o.tipo === 'poste') dibujarPoste(ctx);
      else if (o.tipo === 'fuente') chorros();
      else if (o.tipo === 'casa' && o.humo) sahumar(chimenea(o.casa), o.casa.c);
    }
    ctx.restore();
    return llega;

    /** What is alive never stays still: Remache breathes, a lily goes up and down, and the rest sways. */
    function mecer(): void {
      if (o.tipo === 'remache') ctx.translate(0, Math.sin(t * 1.1) * 1.2);
      if (o.tipo !== 'planta' || quieto) return;
      const v =
        Math.sin(t * 1.25 + o.x * 0.012 + o.y * 0.006) * 0.55 + Math.sin(t * 2.3 + o.k) * 0.25;
      if (o.planta === 'nenufar') ctx.translate(0, v * 1.4);
      else ctx.transform(1, 0, v * (PLANTAS[o.planta].caja[1] < -100 ? 0.016 : 0.045), 1, 0, 0);
    }
    function sahumar([x, y]: Punto, s: number): void {
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.17 + k / 5 + hash(s, 1, 214)) % 1;
        ctx.globalAlpha = 0.62 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - u);
        bola(ctx, x + Math.sin(u * 4 + k) * 5 + u * 26, y - u * 74, 4 + u * 11, '#fff6ee');
      }
    }
    function chorros(): void {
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
    function luces(cuelga: Extract<Cosa, { tipo: 'luces' }>): void {
      const { desde, medio, hasta, focos } = colgarLuces(cuelga, t);
      trazo(ctx, TINTA, 2, () => {
        ctx.moveTo(desde[0], desde[1]);
        ctx.quadraticCurveTo(medio[0], medio[1], hasta[0], hasta[1]);
      });
      for (const { x, y, color } of focos) {
        bola(ctx, x, y, 5, TINTA);
        bola(ctx, x, y, 3.7, color);
        bola(ctx, x - 1, y - 1.2, 1.2, '#fff');
      }
    }
  };
}
