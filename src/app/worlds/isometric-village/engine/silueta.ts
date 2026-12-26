/* What a drawing covers. The hand touches all of a roof, with its ridge and its eaves, and not a box around it. */
import type { Cosa, Dibujo } from './cosa';

/** One point for each of these units: a hand is not finer than that. */
const CADA = 4;
export type Siluetas = ReturnType<typeof crearSiluetas>;

export function crearSiluetas() {
  const hechas = new Map<string, ImageData>();
  /** The things that have all of theirs. */
  let completas: readonly Cosa[] | null = null;
  /** The same drawing, small and only once. */
  function hacer({ caja: [lado, arriba, abajo], dibujar }: Dibujo): ImageData {
    const l = document.createElement('canvas'),
      c = l.getContext('2d', { willReadFrequently: true })!;
    l.width = Math.ceil((lado * 2) / CADA);
    l.height = Math.ceil((arriba + abajo) / CADA);
    c.setTransform(1 / CADA, 0, 0, 1 / CADA, lado / CADA, arriba / CADA);
    dibujar(c);
    return c.getImageData(0, 0, l.width, l.height);
  }
  const clave = (d: Dibujo): string => d.silueta ?? d.id;
  function silueta(d: Dibujo): ImageData {
    const s = hechas.get(clave(d)) ?? hacer(d);
    hechas.set(clave(d), s);
    return s;
  }
  return {
    /** Whether there is something at (dx, dy) from its foot. */
    cubre(d: Dibujo, dx: number, dy: number): boolean {
      const [lado, arriba, abajo] = d.caja;
      if (Math.abs(dx) >= lado || dy < -arriba || dy >= abajo) return false;
      const s = silueta(d),
        k = Math.floor((dy + arriba) / CADA) * s.width + Math.floor((dx + lado) / CADA);
      return s.data[k * 4 + 3] > 100;
    },
    /**
     * Makes one of the ones that are missing, for the moments when nothing happens: a fast stroke over many
     * houses would ask for all of them at once.
     */
    adelantar(cosas: readonly Cosa[]): void {
      if (cosas === completas) return;
      const falta = cosas.find(({ dibujo }) => !hechas.has(clave(dibujo)));
      if (falta) silueta(falta.dibujo);
      else completas = cosas;
    },
    /** A drawing that was waiting for something to load. */
    olvidar(id: string): void {
      hechas.delete(id);
      completas = null;
    },
  };
}
