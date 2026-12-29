/*
 * What is different between two paintings of the same island, as the box where it is seen. The hand changes a corner
 * of an island at a time, and an island is thousands of strokes: only the ones of that corner are painted again.
 */
import type { Capa, Nivel, Sombra } from './pintar';
import { ALTO, K } from './suelo';
import type { Caja, Camino, Escalera, Linea, Plaza, Punto, Silvestre } from './tipos';

/** How far from its line, or from its foot, what is painted reaches. */
const ORILLA = 24,
  SENDERO = 34;

export const seTocan = (a: Caja, b: Caja): boolean =>
  a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
/** The box where something is seen. Its place on the ground is as it is written: here it is flattened. */
const alrededor = (
  x: number,
  sy: number,
  izq: number,
  sube: number,
  der: number,
  baja: number,
) => ({
  x0: x - izq,
  y0: sy - sube,
  x1: x + der,
  y1: sy + baja,
});

export function cajaDeSombra({ x, y, rx = 0, ry = 0, poli }: Sombra, z: number): Caja {
  const sy = y * K - z;
  if (!poli) return alrededor(x + rx * 0.35, sy + ry * 0.35, rx + 6, ry + 6, rx + 6, ry + 6);
  const xs = poli.map((p) => p[0]),
    ys = poli.map((p) => p[1]);
  return {
    x0: x + Math.min(...xs) - 2,
    y0: sy + Math.min(...ys) - 2,
    x1: x + Math.max(...xs) + 2,
    y1: sy + Math.max(...ys) + 2,
  };
}
export const cajaDeSilvestre = ({ x, y, z }: Silvestre): Caja =>
  alrededor(x, y * K - z, 34, 32, 48, 18);
export const cajaDePlaza = ({ x, y, r }: Plaza, z: number): Caja =>
  alrededor(x, y * K - z, r + 14, (r + 14) * K, r + 14, (r + 14) * K + 6);
export const cajaDeEscalera = ({ x, y, w }: Escalera): Caja =>
  alrededor(x, y * K, w + 90, w + 90 + ALTO, w + 90, w + 90);

/** The boxes together, or nothing. */
function crearBulto() {
  let r: Caja | null = null;
  return {
    suma(c: Caja): void {
      r = r
        ? {
            x0: Math.min(r.x0, c.x0),
            y0: Math.min(r.y0, c.y0),
            x1: Math.max(r.x1, c.x1),
            y1: Math.max(r.y1, c.y1),
          }
        : c;
    },
    da: (): Caja | null => r,
  };
}
type Bulto = ReturnType<typeof crearBulto>;

export function juntas(a: Caja, b: Caja): Caja {
  const r = crearBulto();
  r.suma(a);
  r.suma(b);
  return r.da()!;
}

/** Calls `fn` with what is only in one of the two lists. */
function distintas<T>(
  a: readonly T[],
  b: readonly T[],
  clave: (o: T) => string,
  fn: (o: T) => void,
): void {
  const quedan = new Map(a.map((o) => [clave(o), o]));
  for (const o of b) if (!quedan.delete(clave(o))) fn(o);
  quedan.forEach(fn);
}

/**
 * A shore is a closed line of many points. They are always as far one from another, so a river that grows moves nearly
 * all of its own, but not the ones of the other shores.
 */
function orillas(r: Bulto, antes: readonly Linea[], ahora: readonly Linea[], z: number): void {
  const viejas = antes.filter((l) => !ahora.includes(l)),
    nuevas = ahora.filter((l) => !antes.includes(l));
  if (!viejas.length && !nuevas.length) return;
  const clave = ([x, y]: Punto): number => Math.round(x * 8) * 1048576 + Math.round(y * 8);
  const mueve = (lineas: readonly Linea[], otras: readonly Linea[]): void => {
    const estaban = new Set(otras.flatMap((l) => l.map(clave)));
    for (const l of lineas)
      l.forEach((p, k) => {
        if (estaban.has(clave(p))) return;
        // The line is a curve: it also changes on the way to the points beside.
        for (const [x, y] of [l[(k || l.length) - 1], p, l[(k + 1) % l.length]])
          r.suma(alrededor(x, y * K - z, ORILLA, ORILLA, ORILLA, ORILLA + 8));
      });
  };
  mueve(viejas, nuevas);
  mueve(nuevas, viejas);
}
/** A path that grows is another path with the same beginning, and its stones are laid from there. */
function senderos(r: Bulto, antes: readonly Camino[], ahora: readonly Camino[], z: number): void {
  const viejos = antes.filter((c) => !ahora.includes(c)),
    nuevos = ahora.filter((c) => !antes.includes(c));
  const desde = ({ puntos }: Camino, k: number): void => {
    for (const [x, y] of puntos.slice(Math.max(0, k)))
      r.suma(alrededor(x, y * K - z, SENDERO, SENDERO, SENDERO, SENDERO));
  };
  for (const n of nuevos) {
    const v = viejos.findIndex(
      ({ puntos: [p] }) => p[0] === n.puntos[0][0] && p[1] === n.puntos[0][1],
    );
    if (v < 0) {
      desde(n, 0);
      continue;
    }
    const [viejo] = viejos.splice(v, 1);
    let k = 0;
    while (
      k < Math.min(viejo.puntos.length, n.puntos.length) &&
      viejo.puntos[k][0] === n.puntos[k][0] &&
      viejo.puntos[k][1] === n.puntos[k][1]
    )
      k++;
    if (k === viejo.puntos.length && k === n.puntos.length) continue;
    desde(viejo, k - 2);
    desde(n, k - 2);
  }
  for (const v of viejos) desde(v, 0);
}
function niveles(r: Bulto, antes: Nivel, ahora: Nivel, z: number): void {
  orillas(r, antes.agua, ahora.agua, z);
  orillas(r, antes.honda, ahora.honda, z);
  senderos(r, antes.caminos, ahora.caminos, z);
  distintas(
    antes.plazas,
    ahora.plazas,
    (p) => [p.x, p.y, p.r, p.brazos].join(),
    (p) => r.suma(cajaDePlaza(p, z)),
  );
  distintas(
    antes.sombras,
    ahora.sombras,
    ({ x, y, rx, ry, poli }) => [x, y, rx, ry, poli?.join()].join(),
    (s) => r.suma(cajaDeSombra(s, z)),
  );
  distintas(
    antes.silvestre,
    ahora.silvestre,
    (s) => [s.x, s.y, s.s, s.tipo].join(),
    (s) => r.suma(cajaDeSilvestre(s)),
  );
}

/** Where the two paintings are different. Nothing, when they are the same. */
export function loQueCambia(antes: Capa, ahora: Capa, conLomas: boolean): Caja | null {
  const r = crearBulto();
  niveles(r, antes.bajo, ahora.bajo, 0);
  if (conLomas) niveles(r, antes.alto, ahora.alto, ALTO);
  distintas(
    antes.escaleras,
    ahora.escaleras,
    ([e]) => [e.x, e.y, e.dx, e.dy, e.w].join(),
    ([e]) => r.suma(cajaDeEscalera(e)),
  );
  return r.da();
}
