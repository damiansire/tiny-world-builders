/* Which piece is under the hand: the one that is seen there, house and cut included, not the ground behind. */
import { LUGAR_EN } from './inicio';
import type { Lugares } from './lugares';
import { altura, tope, ver } from './mapa';
import type { PiezaVista } from './oleada';
import { follaje } from './plantas';
import { celdas, dentro, orden, punto } from './tablero';
import type { Dibujo, Punto } from './tipos';
import { giro } from './trazos';

/** What a piece covers on the screen: its ground, its house or its building, and its trees. */
interface Silueta {
  /** The first one is its ground. */
  readonly formas: readonly (readonly Punto[])[];
  /** From where to where all of them go: most of the pieces are not under the hand, and that is enough to know. */
  readonly desde: Punto;
  readonly hasta: Punto;
}
function silueta(formas: readonly (readonly Punto[])[]): Silueta {
  const todos = formas.flat(),
    en = (cual: (...n: number[]) => number): Punto => [
      cual(...todos.map((p) => p[0])),
      cual(...todos.map((p) => p[1])),
    ];
  return { formas, desde: en(Math.min), hasta: en(Math.max) };
}
const tiene = ({ formas, desde: [x0, y0], hasta: [x1, y1] }: Silueta, x: number, y: number) =>
  x >= x0 && x <= x1 && y >= y0 && y <= y1 && formas.some((s) => dentro(s, x, y));

/** Points of a piece, all over it: how many are seen is how much of it is. */
const MUESTRAS: readonly Punto[] = Array.from({ length: 36 }, (_, k) => [
  ((k % 6) + 0.5) / 6,
  (Math.floor(k / 6) + 0.5) / 6,
]);

/** The smallest shape without hollows that has all those points inside. */
function envolver(puntos: readonly Punto[]): Punto[] {
  const enFila = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mitad = (l: readonly Punto[]): Punto[] => {
    const out: Punto[] = [];
    for (const p of l) {
      while (out.length > 1 && giro(out.at(-2)!, out.at(-1)!, p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...mitad(enFila), ...mitad(enFila.reverse())];
}

export function crearApuntar(vistas: readonly PiezaVista[], lugares: Lugares) {
  /** A building is touched where it is seen, but not by the air at its sides. */
  function edificio(i: number): Punto[] | null {
    const l = LUGAR_EN.get(i);
    if (!l) return null;
    const { x, y, w, h } = lugares.caja(l, vistas[i].d.nivel),
      [x0, x1, y0, y1] = [x + w * 0.14, x + w * 0.86, y + h * 0.12, y + h];
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
  }

  /** They are good while neither the piece nor the ones in front of it change. */
  const guardadas = new Map<number, { de: readonly (Dibujo | undefined)[]; suya: Silueta }>();

  function mirar(i: number): Silueta {
    const c = celdas[i],
      { d, adornos } = vistas[i],
      delante = c.frentes.map((k): Dibujo | undefined => vistas[c.lados[k]]?.d),
      de = [d, ...delante],
      ya = guardadas.get(i);
    if (ya?.de.every((o, k) => o === de[k])) return ya.suya;
    const h = altura(d.nivel),
      abajo = Math.min(h, ...delante.map((o) => altura(o?.nivel ?? 0))),
      formas = [envolver(c.q.flatMap((p) => [ver(...p, h), ver(...p, abajo)]))];
    if (d.volumen && !d.volumen.base) {
      const arriba = tope(d.volumen),
        muros = c.q.flatMap(([x, y]) => {
          const p: Punto = [c.x + (x - c.x) * 0.88, c.y + (y - c.y) * 0.88];
          return [ver(...p, h), ver(...p, arriba)];
        });
      formas.push(envolver([...muros, ver(c.x, c.y, arriba + 36)]));
    }
    for (const { planta, x, y, h: pie, e } of adornos) {
      const [px, py] = ver(x, y, pie),
        hojas = follaje(planta);
      if (hojas) formas.push(hojas.map(([a, b]): Punto => [px + a * e, py + b * e]));
    }
    const obra = edificio(i);
    if (obra) formas.push(obra);
    const suya = silueta(formas);
    guardadas.set(i, { de, suya });
    return suya;
  }

  let fijas: readonly Silueta[] | null = null;
  /** As it is now, or as it was when all were held still. */
  const deAhora = (i: number): Silueta => fijas?.[i] ?? mirar(i);
  return {
    /** (x, y) as it is seen, in the units of the planet. -1: nothing is there. */
    piezaEn(x: number, y: number): number {
      for (let k = orden.length - 1; k >= 0; k--)
        if (tiene(deAhora(orden[k]), x, y)) return orden[k];
      return -1;
    },
    /**
     * How much of the ground of a piece is in sight, from 0 to 1, if there was nothing in front but the land, and what
     * is on those ones.
     */
    aLaVista(i: number, conTodo: ReadonlySet<number>): number {
      const delante = orden.slice(celdas[i].turno + 1).map((j): Silueta => {
          const suya = deAhora(j);
          return conTodo.has(j) ? suya : { ...suya, formas: suya.formas.slice(0, 1) };
        }),
        libres = MUESTRAS.filter(([u, v]) => {
          const [x, y] = ver(...punto(celdas[i], u, v), altura(vistas[i].d.nivel));
          return !delante.some((s) => tiene(s, x, y));
        });
      return libres.length / MUESTRAS.length;
    },
    /**
     * From now on each piece is where it is seen now. A stroke that builds towards the back would cover the next
     * piece with each house, and only a fast hand would find it.
     */
    fijar(): void {
      fijas ??= celdas.map((c) => mirar(c.id));
    },
    soltar(): void {
      fijas = null;
    },
  };
}
export type Apuntar = ReturnType<typeof crearApuntar>;
