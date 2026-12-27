/* Water and paths: a line that goes from cell to cell. */
import { TEXTS } from '../../texts';
import type { Lugar } from '../apuntar';
import { ALZA, celda } from '../mapa';
import {
  AGUA,
  ARENA,
  GOTAS,
  POLVO,
  bloqueada,
  marcar,
  type Herramienta,
  type Taller,
} from './herramienta';

/** One step at a time and never in diagonal: a fast stroke leaves no holes. */
export function pasos(
  de: Pick<Lugar, 'i' | 'j'>,
  a: Pick<Lugar, 'i' | 'j'>,
): (readonly [i: number, j: number])[] {
  const out: (readonly [i: number, j: number])[] = [];
  let { i, j } = de;
  while (i !== a.i || j !== a.j) {
    if (Math.abs(a.i - i) > Math.abs(a.j - j)) i += Math.sign(a.i - i);
    else j += Math.sign(a.j - j);
    out.push([i, j]);
  }
  return out;
}
/** Further than this it did not walk there: it went through the sky, or to the other end of the world. */
const SALTO = 24;

export function crearLinea({ mundo, vista }: Taller, cual: 'agua' | 'camino'): Herramienta {
  const escrita = cual === 'agua' ? mundo.fuentes : mundo.camino,
    // A river is two cells wide.
    ancho = (i: number, j: number) =>
      cual === 'agua' ? [celda(i, j), celda(i + 1, j)] : [celda(i, j)];
  let ultimo: Lugar | null = null;
  return {
    pasa({ p }) {
      const antes = ultimo;
      ultimo = p;
      if (!p) return false;
      const seguido = antes && Math.abs(p.i - antes.i) + Math.abs(p.j - antes.j) <= SALTO,
        m = escrita().slice();
      let hizo = false;
      for (const [i, j] of seguido ? pasos(antes, p) : [[p.i, p.j] as const])
        for (const c of ancho(i, j))
          if (!m[c] && !bloqueada(mundo, c)) {
            m[c] = 1;
            hizo = true;
          }
      if (!hizo) return false;
      escrita.set(m);
      vista.motas.soltar(p.u, p.v, p.nivel * ALZA, 6, cual === 'agua' ? GOTAS : POLVO, 4.5);
      return true;
    },
    olvida() {
      ultimo = null;
    },
    muestra(ctx, { p }, _t, pulsada) {
      if (!p) return null;
      const cs = ancho(p.i, p.j).filter((c) => !bloqueada(mundo, c));
      if (!cs.length) return [TEXTS.line.built, true];
      if (pulsada || cs.some((c) => !escrita()[c]))
        marcar(ctx, vista, cs, p.nivel, cual === 'agua' ? AGUA : ARENA);
      return null;
    },
  };
}
