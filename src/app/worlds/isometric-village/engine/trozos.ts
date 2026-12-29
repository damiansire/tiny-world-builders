/*
 * The raised ground, cut in squares from the picture of the ground. Each one is stamped over what is behind it:
 * that is how a hill hides the feet of a tree without painting the hill again.
 */
import { fotografiar } from '../../../drawings/foto';
import type { Tapa } from './cosa';
import { ESCALON, P, U } from './iso';
import { CAJA } from './losa';
import { xDe, yDe } from './mapa';
import type { Relieve } from './relieve';
import type { Recuadro, Suelo } from './suelo';

interface Trozo {
  readonly img: ImageBitmap;
  /** How many pixels it has for each unit. */
  readonly e: number;
  readonly nivel: number;
  /** Its corner, in units of the drawing. */
  readonly x: number;
  readonly y: number;
}
/** How many are cut again in a frame because of their scale. Meanwhile, the one that there is is stretched. */
const POR_CUADRO = 3;
/** Half of a square on the screen, and a bit more: the pieces overlap, so that no line is seen between them. */
const LADO = U + 0.8,
  PUNTA = U / 2 + 0.6;
export type Trozos = ReturnType<typeof crearTrozos>;

export function crearTrozos(suelo: Suelo, relieve: Relieve) {
  const hechos = new Map<number, Trozo>();
  const soltar = (c: number): void => {
    hechos.get(c)?.img.close();
    hechos.delete(c);
  };
  /** The square and its column down to the ground, but only where its rounded steps are. */
  function cortar({ celda, nivel }: Tapa): Trozo {
    const e = suelo.escala(),
      h = nivel * ESCALON,
      [cx, cy] = P((xDe(celda) + 0.5) * U, (yDe(celda) + 0.5) * U),
      // On a whole pixel of the ground, so that it falls right on what it covers.
      x = CAJA.x0 + Math.floor((cx - LADO - 1 - CAJA.x0) * e) / e,
      y = CAJA.y0 + Math.floor((cy - h - PUNTA - 1 - CAJA.y0) * e) / e;
    const img = fotografiar((LADO + 2) * 2 * e, (h + (PUNTA + 2) * 2) * e, (c) => {
      c.save();
      c.setTransform(e, 0, 0, e, -x * e, -y * e);
      c.beginPath();
      c.moveTo(cx, cy - h - PUNTA);
      c.lineTo(cx + LADO, cy - h);
      c.lineTo(cx + LADO, cy);
      c.lineTo(cx, cy + PUNTA);
      c.lineTo(cx - LADO, cy);
      c.lineTo(cx - LADO, cy - h);
      c.closePath();
      c.clip();
      for (const n of relieve.niveles()) if (n.nivel && n.nivel <= nivel) c.fill(n.macizo);
      // Without the clip: it would keep some of that ink in its soft edge, as a dark line around each square.
      c.restore();
      c.globalCompositeOperation = 'source-in';
      c.drawImage(suelo.dibujo, Math.round((CAJA.x0 - x) * e), Math.round((CAJA.y0 - y) * e));
    });
    return { img, e, nivel, x, y };
  }
  let quedan = POR_CUADRO,
    faltan = false;
  return {
    /** Once in each frame. */
    empezar(): void {
      quedan = POR_CUADRO;
      faltan = false;
    },
    /** Some are still from another scale. */
    faltan: () => faltan,
    trozo(tapa: Tapa): Trozo {
      let t = hechos.get(tapa.celda);
      const deOtra = t?.nivel === tapa.nivel && t.e !== suelo.escala();
      if (deOtra && quedan <= 0) faltan = true;
      if (t && (t.nivel !== tapa.nivel || (deOtra && quedan-- > 0))) {
        soltar(tapa.celda);
        t = undefined;
      }
      if (!t) hechos.set(tapa.celda, (t = cortar(tapa)));
      return t;
    },
    /** The ground was painted again there. */
    olvidar({ x0, y0, x1, y1 }: Recuadro = CAJA): void {
      for (const [c, { x, y, nivel }] of [...hechos]) {
        const alto = nivel * ESCALON + PUNTA * 2 + 4;
        if (x < x1 && x + LADO * 2 + 4 > x0 && y < y1 && y + alto > y0) soltar(c);
      }
    },
    vaciar(): void {
      for (const c of [...hechos.keys()]) soltar(c);
    },
  };
}
