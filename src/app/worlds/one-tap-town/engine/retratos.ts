/*
 * The picture of each piece. A house has hundreds of strokes: it is painted once, and stamped until its `dibujo`
 * changes or the camera stops at another distance.
 */
import { fotografiar } from '../../../drawings/foto';
import { TINTA } from '../../../drawings/pincel';
import { armar, partesDeCasa } from './casa';
import {
  conFarolitos,
  dibujarEscaleras,
  dibujarFarolitos,
  dibujarFuente,
  dibujarHuerto,
} from './cosas';
import { LUGAR_EN } from './inicio';
import type { Lugares } from './lugares';
import { altura, tope, ver } from './mapa';
import type { Oleada, PiezaVista } from './oleada';
import { conBaranda, dibujarBaranda, dibujarPuente } from './puente';
import { trazar } from './relieve';
import type { Caja } from './suelo';
import { V, celdas, type Celda } from './tablero';
import type { Suelo } from './terreno';
import type { Dibujo, Lienzo, Punto } from './tipos';

/** Pictures never have more pixels than this for each unit. */
export const NITIDEZ = 3.2;
interface Foto extends Caja {
  readonly img: ImageBitmap;
}
interface Retrato {
  /** What stands on the ground, and what goes in front of whoever is there. */
  atras: Foto | null;
  frente: Foto | null;
  /** High ground hides what is behind it: a copy of the piece, to put it over what was already drawn. */
  tapa: Foto | null;
  sucio: boolean;
  tapaSucia: boolean;
}
export type Retratos = ReturnType<typeof crearRetratos>;

export function crearRetratos({ vistas, terreno }: Oleada, suelo: Suelo, lugares: Lugares) {
  const todos = celdas.map((): Retrato => ({
    atras: null,
    frente: null,
    tapa: null,
    sucio: true,
    tapaSucia: true,
  }));
  let E = 1;

  /** Its corner is on a whole pixel, so that two pieces that share a side touch each other. */
  function sacar(caja: Caja, dibujar: (g: Lienzo) => void): Foto {
    const X = Math.floor(caja.x * E),
      Y = Math.floor(caja.y * E),
      img = fotografiar(Math.ceil(caja.w * E) + 1, Math.ceil(caja.h * E) + 1, (g) => {
        g.setTransform(E, 0, 0, E, -X, -Y);
        dibujar(g);
      });
    return { img, x: X / E, y: Y / E, w: img.width / E, h: img.height / E };
  }

  function retratar({ c, d }: PiezaVista, r: Retrato): void {
    r.atras?.img.close();
    r.frente?.img.close();
    r.sucio = false;
    const lugar = LUGAR_EN.get(c.id),
      arco = !!d.volumen?.base;
    if (lugar)
      r.atras = sacar(lugares.caja(lugar, d.nivel), (g) => lugares.dibujar(g, lugar, d.nivel));
    else r.atras = hayAtras(d) ? sacar(loQueOcupa(c, d), (g) => dibujarAtras(g, c, d)) : null;
    r.frente =
      arco || conBaranda(d) || conFarolitos(c, d)
        ? sacar(loQueOcupa(c, d), (g) => dibujarFrente(g, c, d))
        : null;
  }

  function tapar({ c, d }: PiezaVista, r: Retrato): void {
    const n = d.nivel,
      nivelDe = (j: number) => (j < 0 ? 1 : Math.max(1, vistas[j].d.nivel));
    r.tapa?.img.close();
    r.tapa = null;
    r.tapaSucia = false;
    if (n < 2 || !c.fondos.some((k) => nivelDe(c.lados[k]) < n)) return;
    const abajo = altura(Math.min(n, ...c.lados.map(nivelDe))),
      h = altura(n),
      ys = c.q.map((p) => ver(...p, h)[1]),
      [x, w] = aLoAncho(c, 4),
      y = Math.min(...ys) - 5;
    r.tapa = sacar({ x, y, w, h: Math.max(...ys) + h - abajo + 4 - y }, (g) => {
      // Of the land of this level, only this piece. And from the ground, only that.
      g.save();
      g.beginPath();
      columna(g, c, h, abajo);
      g.clip();
      g.beginPath();
      trazar(g, terreno.lazos[n], h);
      for (const l of terreno.lazos[n])
        l.forEach((p, k) => {
          const o = l[(k + 1) % l.length];
          // Only the ones that can be in the picture.
          if (p.x - o.x > 0.02 && p.x > x - 8 && o.x < x + w + 8)
            pared(g, [p.x, p.y], [o.x, o.y], h, Math.min(altura(n - 1) - 20, abajo));
        });
      g.lineWidth = 5;
      g.strokeStyle = TINTA;
      g.stroke();
      g.fill();
      g.restore();
      g.globalCompositeOperation = 'source-in';
      suelo.estampar(g);
    });
  }

  return {
    /** As it is now. */
    de: (i: number): Readonly<Retrato> => todos[i],
    /** The camera stopped: from now on, this many pixels for each unit. True: all of them have to be painted. */
    afinar(nitidez: number): boolean {
      const e = Math.min(nitidez, NITIDEZ);
      if (e === E) return false;
      E = e;
      for (const r of todos) r.sucio = r.tapaSucia = true;
      return true;
    },
    nitidez: () => E,
    ensuciar(i: number): void {
      todos[i].sucio = true;
    },
    /** That part of the ground is new. */
    ensuciarTapas({ x, y, w, h }: Caja): void {
      for (const c of celdas) {
        const [cx, cy] = ver(c.x, c.y);
        if (cx > x - 90 && cx < x + w + 90 && cy > y - 60 && cy < y + h + 200)
          todos[c.id].tapaSucia = true;
      }
    },
    /** Paints the ones of `cuales` that are not as they should, for some milliseconds. If all are, it says so. */
    avanzar(cuales: readonly number[], ms: number): boolean {
      const hasta = performance.now() + ms;
      for (const i of cuales) {
        const r = todos[i];
        if (!r.sucio && !r.tapaSucia) continue;
        if (r.sucio) retratar(vistas[i], r);
        if (r.tapaSucia) tapar(vistas[i], r);
        if (performance.now() > hasta) return false;
      }
      return true;
    },
    /** The ones that are not in sight let go of their pictures: from very near they are large. */
    olvidar(si: (i: number) => boolean): void {
      todos.forEach((r, i) => {
        if (!si(i)) return;
        for (const k of ['atras', 'frente', 'tapa'] as const) {
          r[k]?.img.close();
          r[k] = null;
        }
        r.sucio = r.tapaSucia = true;
      });
    },
  };
}

// --- What there is on a piece -----------------------------------------------------------------------
const hayAtras = (d: Dibujo): boolean =>
  (!!d.volumen && !d.volumen.base) ||
  d.puente ||
  d.escaleras.length > 0 ||
  d.fuentes.length > 0 ||
  d.brota === 'huerto';
export function dibujarAtras(g: Lienzo, c: Celda, d: Dibujo): void {
  const h = altura(d.nivel);
  if (d.puente) dibujarPuente(g, c, d);
  if (d.escaleras.length) dibujarEscaleras(g, c, d);
  for (const k of d.fuentes) dibujarFuente(g, V[c.v[k]], h);
  if (d.brota === 'huerto') dibujarHuerto(g, c, h);
  if (d.volumen && !d.volumen.base) armar(g, partesDeCasa(c, d));
}
export function dibujarFrente(g: Lienzo, c: Celda, d: Dibujo): void {
  if (conBaranda(d)) dibujarBaranda(g, c, d);
  if (d.volumen?.base) armar(g, partesDeCasa(c, d));
  if (conFarolitos(c, d)) dibujarFarolitos(g, c, d);
}

function aLoAncho(c: Celda, margen: number): [x: number, w: number] {
  const xs = c.q.map((p) => p[0]),
    x = Math.min(...xs) - margen;
  return [x, Math.max(...xs) + margen - x];
}
/** The box where all of a piece fits, from its feet to its chimney. */
export function loQueOcupa(c: Celda, d: Dibujo): Caja {
  const ys = c.q.map((p) => ver(...p)[1]),
    sube = Math.max(0, ...d.escaleras.map(([, s]) => s)),
    alto = Math.max(altura(d.nivel) + sube + 60, d.volumen ? tope(d.volumen) + 92 : 0),
    // A fountain is in the corner of its piece.
    [x, w] = aLoAncho(c, d.fuentes.length ? 62 : 26),
    y = Math.min(...ys) - alto,
    pie = d.puente || d.palafito ? 34 : 14 - Math.min(altura(d.nivel), 0);
  return { x, y, w, h: Math.max(...ys) + pie + (d.fuentes.length ? 26 : 0) - y };
}

function pared(g: Lienzo, p: Punto, q: Punto, h: number, abajo: number): void {
  g.moveTo(...ver(...p, h));
  g.lineTo(...ver(...p, abajo));
  g.lineTo(...ver(...q, abajo));
  g.lineTo(...ver(...q, h));
  g.closePath();
}
/** The piece, from its top to the ground of the lowest one beside it. A hair larger: no gap is seen. */
function columna(g: Lienzo, c: Celda, h: number, abajo: number): void {
  c.q.forEach(([x, y], k) => {
    const p = ver(c.x + (x - c.x) * 1.02, c.y + (y - c.y) * 1.02, h + 2);
    if (k) g.lineTo(...p);
    else g.moveTo(...p);
  });
  g.closePath();
  for (const k of c.frentes) pared(g, c.q[k], c.q[(k + 1) % 4], h + 1, abajo - 1);
}
