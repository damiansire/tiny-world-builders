/* What stands on the ground, or moves over it, for who draws it. */
import { P, type Punto } from './iso';
import type { Sombra } from './sombras';
import type { Recuadro } from './suelo';
import type { Casa, Lienzo } from './tipos';
import type { NombreDePlanta } from './dibujo/plantas';

/** A drawing that is made once. The same `id` is always the same picture. */
export interface Dibujo {
  readonly id: string;
  /** Of several drawings that cover the same: they only change in what is inside. */
  readonly silueta?: string;
  /** How far it goes from its foot: to each side, up and down. */
  readonly caja: readonly [lado: number, arriba: number, abajo: number];
  dibujar(c: Lienzo): void;
}
export interface Cosa {
  /** Only this one has it, for as long as it is the same thing. */
  readonly clave: string;
  readonly que:
    'obra' | 'casa' | 'planta' | 'cerca' | 'farola' | 'fuente' | 'banco' | 'pico' | 'puente';
  /** Where its foot is, in units. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The place in the order: how near it is, in squares. */
  readonly orden: number;
  readonly dibujo: Dibujo;
  readonly sombras: readonly Sombra[];
  /** How much it leans with the wind, and when. */
  readonly viento?: number;
  readonly fase?: number;
  readonly casa?: Casa;
  /** Where its smoke comes out, from its foot, on the drawing. */
  readonly chimenea?: Punto;
  /** The square of its seed, and what grew there. */
  readonly planta?: { readonly celda: number; readonly tipo: NombreDePlanta };
}
const SOLIDAS: ReadonlySet<Cosa['que']> = new Set(['casa', 'obra', 'pico', 'fuente', 'puente']);
/** What hides the ground behind it. A wood does not: the hand goes on through it. */
export const esSolida = (o: Cosa): boolean => SOLIDAS.has(o.que);

/** How far from its picture goes what comes out of a thing, as the smoke of a house. */
const AIRE = 80;
/** Whether some of it is seen. A thing goes out of the view when its last end does, and not its foot. */
export function seVe({ x, y, z, dibujo }: Cosa, { x0, y0, x1, y1 }: Recuadro): boolean {
  const [sx, sy] = P(x, y, z),
    [lado, arriba, abajo] = dibujo.caja;
  return (
    sx + lado + AIRE > x0 &&
    sx - lado - AIRE < x1 &&
    sy + abajo + AIRE > y0 &&
    sy - arriba - AIRE < y1
  );
}

/** Something that is drawn live. It goes in the order with the things that stand still. */
export interface Ser {
  /** Its foot on the drawing: that is its (0, 0). */
  readonly en: Punto;
  readonly orden: number;
  dibujar(c: Lienzo): void;
}
/** A square of raised ground: it is painted again over what is behind it. */
export interface Tapa {
  readonly celda: number;
  readonly nivel: number;
  readonly orden: number;
}

/** The same drawing in red: what is about to go. */
export const enRojo = ({ id, caja, dibujar }: Dibujo): Dibujo => ({
  id: `rojo${id}`,
  caja,
  dibujar(c) {
    dibujar(c);
    c.resetTransform();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(214, 40, 70, 0.62)';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  },
});
/** Whether a point of the drawing is over a thing, as if it was a box that goes `a` to each side. */
export function enCaja(sx: number, sy: number, o: Cosa, a: number, altura: number): boolean {
  const [x, y] = P(o.x, o.y, o.z),
    dx = Math.abs(sx - x),
    dy = sy - y;
  return dx <= a * 2 && dy <= a - dx / 2 && dy >= dx / 2 - altura;
}
