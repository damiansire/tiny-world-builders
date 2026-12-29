/* Canvases to work on. They grow to the biggest thing that was made in them, and are used again and again. */
import type { Lienzo } from '../../floating-islands/engine/tipos';

export type Talleres = ReturnType<typeof crearTalleres>;
/**
 * The ones of small and of big things are apart: some layers take all of their canvas, used or not. And there are
 * only two for an island, `luz` and `sombras`, because at its size each one is a lot of memory.
 */
type Taller = 'filo' | 'luz' | 'sombras' | 'rayos' | 'copia' | 'colores' | 'ancho' | 'fino';

export function nuevoLienzo(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** How the next thing is put over what there is, and how strong. */
export function modo(g: Lienzo, como: GlobalCompositeOperation, a = 1): void {
  g.globalCompositeOperation = como;
  g.globalAlpha = a;
}

export function crearTalleres() {
  const hechos = new Map<Taller, HTMLCanvasElement>();
  return {
    /** Clean, and at least this big. */
    de(cual: Taller, w: number, h: number): Lienzo {
      const c = hechos.get(cual) ?? nuevoLienzo(w, h);
      hechos.set(cual, c);
      // The same one, bigger: another one would leave this memory waiting for somebody to clean it.
      if (c.width < w) c.width = Math.ceil(w);
      if (c.height < h) c.height = Math.ceil(h);
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      modo(g, 'source-over');
      // The color stays in a canvas, and a shape that says none would take the one of the work before.
      g.fillStyle = g.strokeStyle = '#000';
      g.clearRect(0, 0, c.width, c.height);
      return g;
    },
    /** For now nobody needs these. */
    soltar(...cuales: readonly Taller[]): void {
      for (const cual of cuales) {
        const c = hechos.get(cual);
        if (c) c.width = c.height = 0;
        hechos.delete(cual);
      }
    },
    vaciar(): void {
      this.soltar(...hechos.keys());
    },
  };
}

/**
 * Paints with one color all that there is in `g`, `w` by `h`. With a color that lets nothing through, it is the same
 * as `source-in`, but for that one the browser goes to another canvas and comes back.
 */
export function deUnColor(g: Lienzo, color: string, w: number, h: number): void {
  modo(g, 'source-atop');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
}

/** A box of a canvas, in whole pixels. */
export interface Corte {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** What `f` does only changes that box, or all of the canvas. */
export function dentroDe(g: Lienzo, corte: Corte | null, f: () => void): void {
  g.save();
  if (corte) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.rect(corte.x, corte.y, corte.w, corte.h);
    g.clip();
  }
  f();
  g.restore();
}

/** A picture, and how much of its canvas it takes. */
export interface Cuadro {
  readonly c: HTMLCanvasElement;
  readonly cw: number;
  readonly ch: number;
}
/**
 * The edge that looks at the light: the shape, without the same shape a little further from the light. In the
 * corner of its workshop, `w` by `h`.
 */
export function filo(
  talleres: Talleres,
  cual: 'filo' | 'luz',
  { c, cw, ch }: Cuadro,
  w: number,
  h: number,
  [hx, hy]: readonly [number, number],
  grueso: number,
  color: string,
  corte: Corte | null = null,
): HTMLCanvasElement {
  const g = talleres.de(cual, w, h);
  dentroDe(g, corte, () => {
    g.drawImage(c, 0, 0, cw, ch, 0, 0, w, h);
    modo(g, 'destination-out');
    g.drawImage(c, 0, 0, cw, ch, -hx * grueso, -hy * grueso, w, h);
    deUnColor(g, color, w, h);
  });
  return g.canvas;
}

/** A place of a sheet, and how far its shape goes from the light to leave its edge. */
export interface ConFilo extends Corte {
  readonly dx: number;
  readonly dy: number;
}
/** The same for all the shapes of a sheet at once, each one with its own light. */
export function filos(
  g: Lienzo,
  hoja: HTMLCanvasElement,
  suyos: readonly ConFilo[],
  w: number,
  h: number,
  color: string,
): HTMLCanvasElement {
  dentroDe(g, { x: 0, y: 0, w, h }, () => {
    for (const { x, y, w: cw, h: ch } of suyos) g.drawImage(hoja, x, y, cw, ch, x, y, cw, ch);
    modo(g, 'destination-out');
    for (const { x, y, w: cw, h: ch, dx, dy } of suyos) {
      // Only what stays in its own place: beside it there is another one.
      const px = x + Math.max(0, dx),
        py = y + Math.max(0, dy),
        pw = cw - Math.abs(dx),
        ph = ch - Math.abs(dy);
      if (pw > 0 && ph > 0) g.drawImage(hoja, px - dx, py - dy, pw, ph, px, py, pw, ph);
    }
    deUnColor(g, color, w, h);
  });
  return g.canvas;
}
