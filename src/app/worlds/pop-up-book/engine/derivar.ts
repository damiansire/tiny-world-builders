/* What appears by itself. Each function only reads what it is given: the same world always gives the same. */
import { azar, limitar } from '../../../drawings/azar';
import { en, moja, nivel } from './campo';
import { alCamino, cerca, fino, hayCerca, huellasDe, visitar, type Huella } from './lineas';
import { CELDA, NX, NZ, TOPE, enFija, recorrer } from './pagina';
import type {
  Banderin,
  Campo,
  Casa,
  Cima,
  Escalera,
  Fachada,
  Farol,
  Linea,
  Plaza,
  Puente,
  Punto,
  Tramo,
  Vecino,
} from './tipos';

type Puesto = Readonly<Record<'x' | 'z', number>>;
export const lejosDeTodos = (lista: readonly Puesto[], x: number, z: number, d: number): boolean =>
  lista.every((o) => Math.hypot(o.x - x, o.z - z) > d);

/** Names made from the place: what is still there keeps its name. Two things never share one. */
export function nombrar(que: string): (x: number, z: number) => string {
  const dichos = new Set<string>();
  return (x, z) => {
    let id = `${que}:${Math.round(x / 50)},${Math.round(z / 50)}`;
    while (dichos.has(id)) id += '+';
    dichos.add(id);
    return id;
  };
}

// --- Paths --------------------------------------------------------------------------------------------
/** Where a path goes over the water there is a bridge, and where it ends in it, a pier. */
export function cruces(tramos: readonly Tramo[], f: Campo): Puente[] {
  const r: Puente[] = [],
    nombre = nombrar('puente');
  for (const { puntos } of tramos) {
    const p = fino(puntos),
      mojados = p.map(([x, z]) => moja(f, x, z)),
      ultimo = p.length - 1;
    for (let i = 0; i < p.length; i++) {
      if (!mojados[i]) continue;
      let j = i;
      while (mojados[j + 1]) j++;
      const a = Math.max(0, i - 2),
        b = Math.min(ultimo, j + 2),
        [x, z] = p[(a + b) >> 1];
      // Two paths side by side share one bridge.
      if (b - a > 4 && !r.some((q) => cubre(q.puntos, p.slice(i, j + 1))))
        r.push({
          id: nombre(x, z),
          x,
          z,
          puntos: p.slice(a, b + 1),
          muelle: i === 0 || j === ultimo,
          delReves: i === 0,
        });
      i = j;
    }
  }
  return r;
}
const cubre = (puente: Linea, puntos: Linea): boolean =>
  puntos.every(([x, z]) => puente.some((q) => Math.hypot(q[0] - x, q[1] - z) < 34));

/** Where a path changes of sheet there is a stair. */
export function subidas(tramos: readonly Tramo[], f: Campo): Escalera[] {
  const r: Escalera[] = [],
    nombre = nombrar('escalera');
  for (const { puntos } of tramos) {
    const p = fino(puntos),
      paso = (i: number): Punto => p[limitar(i, 0, p.length - 1)];
    for (let i = 1; i < p.length; i++) {
      const a = nivel(f, ...p[i - 1]),
        b = nivel(f, ...p[i]);
      if (a === b || a < 0 || b < 0) continue;
      const [x, z] = p[i],
        arriba = paso(b > a ? i + 3 : i - 4),
        abajo = paso(b > a ? i - 4 : i + 3),
        l = Math.hypot(arriba[0] - abajo[0], arriba[1] - abajo[1]) || 1;
      if (!lejosDeTodos(r, x, z, 34)) continue;
      r.push({
        id: nombre(x, z),
        x,
        z,
        dx: (arriba[0] - abajo[0]) / l,
        dz: (arriba[1] - abajo[1]) / l,
        bajo: Math.min(a, b),
        alto: Math.max(a, b),
      });
    }
  }
  return r;
}

/** How far from its middle an arm of a square is counted. */
const BRAZO = 78;
const radioCon = (salidas: number): number => 58 + 14 * Math.min(4, salidas);
/** Where three ways or more leave, on even ground, there is a square. The biggest one has the fountain. */
export function encuentros(tramos: readonly Tramo[], f: Campo): Plaza[] {
  const r: (Omit<Plaza, 'fuente'> & { readonly salidas: number })[] = [],
    nombre = nombrar('plaza');
  /** Even ground, and nothing built there. */
  const cabe = (x: number, z: number, n: number, radio: number): boolean =>
    !enFija(x, z, radio * 0.6) &&
    [0, 1, 2, 3, 4, 5, 6, 7].every(
      (k) => nivel(f, x + Math.cos(k * 0.785) * radio, z + Math.sin(k * 0.785) * radio) === n,
    );
  for (const [x, z] of juntas(tramos)) {
    if (!lejosDeTodos(r, x, z, 230)) continue;
    const n = nivel(f, x, z);
    // To count the ways is dear: only where the smallest square fits.
    if (n < 0 || !cabe(x, z, n, radioCon(3))) continue;
    const cuantas = salidas(tramos, x, z),
      radio = radioCon(cuantas);
    if (cuantas >= 3 && cabe(x, z, n, radio))
      r.push({ id: nombre(x, z), x, z, radio, salidas: cuantas });
  }
  const mayor = Math.max(...r.map((p) => p.salidas)),
    suya = r.find((p) => p.salidas === mayor);
  return r.map(({ id, x, z, radio }) => ({ id, x, z, radio, fuente: id === suya?.id }));
}
/** The ends of every path, and where two of them touch. */
function juntas(tramos: readonly Tramo[]): Punto[] {
  const puntas = tramos.flatMap(({ puntos }): Punto[] => {
    const p = fino(puntos);
    return [p[0], p[p.length - 1]];
  });
  const todas = huellasDe(tramos),
    // Counted from the last point that the hand left: far from where a path is erased nothing changes.
    una = ({ j }: Huella): boolean => j % 2 === 0,
    toques: { readonly p: Huella; readonly q: Huella }[] = [];
  for (const p of todas)
    if (una(p))
      visitar(todas, p.x, p.z, 14, (q) => {
        if (q.l > p.l && una(q)) toques.push({ p, q });
      });
  toques.sort((a, b) => a.p.l - b.p.l || a.q.l - b.q.l || a.p.i - b.p.i || a.q.i - b.q.i);
  return [...puntas, ...toques.map(({ p }): Punto => [p.x, p.z])];
}
/** How many ways leave from a place. */
function salidas(tramos: readonly Tramo[], x: number, z: number): number {
  const rumbos: number[] = [];
  for (const { l, i } of cerca(huellasDe(tramos), x, z, BRAZO + 12)) {
    if (!i) continue;
    const p = fino(tramos[l].puntos),
      [ax, az] = p[i - 1],
      [bx, bz] = p[i];
    if (Math.hypot(ax - x, az - z) < BRAZO === Math.hypot(bx - x, bz - z) < BRAZO) continue;
    const g = Math.atan2(bz - z, bx - x),
      gira = (s: number): number => Math.abs(Math.atan2(Math.sin(s - g), Math.cos(s - g)));
    if (rumbos.every((s) => gira(s) > 0.55)) rumbos.push(g);
  }
  return rumbos.length;
}

/** How far a lamp of a path looks around: there, only the luckiest place has one. */
const ENTRE_FAROLES = 170,
  /** A square has its own, and the ones of a path are this far from its middle. */
  DE_LA_PLAZA = 270;
/**
 * Lamps around the squares and along the paths. Beside every point that the hand left there is room for one, and
 * its luck comes from the place. Nobody counts from where the path begins, so to erase that end moves no other lamp.
 */
export function alumbrar(
  tramos: readonly Tramo[],
  f: Campo,
  plazas: readonly Plaza[],
  casas: readonly Casa[],
): Farol[] {
  const r: Puesto[] = [],
    cabe = (x: number, z: number): boolean =>
      en(f, x, z) > -0.4 && alCamino(tramos, x, z, 31).d > 30;
  for (const p of plazas)
    for (const g of [0.7, 2.44, 3.84, 5.58]) {
      const x = p.x + Math.cos(g) * (p.radio + 12),
        z = p.z + Math.sin(g) * (p.radio + 6);
      if (cabe(x, z) && lejosDeTodos(r, x, z, 60)) r.push({ x, z });
    }
  const lugares = tramos.flatMap(({ puntos }) =>
    puntos.slice(2, -2).flatMap(([px, pz], k) => {
      const [ax, az] = puntos[k + 1],
        [bx, bz] = puntos[k + 3],
        l = Math.hypot(bx - ax, bz - az) || 1,
        suerte = azar(px * 0.37 + pz * 1.93),
        lado = azar(px * 1.31 + pz * 0.71) < 0.5 ? 40 : -40,
        x = px + ((az - bz) / l) * lado,
        z = pz + ((bx - ax) / l) * lado;
      return cabe(x, z) &&
        lejosDeTodos(plazas, x, z, DE_LA_PLAZA) &&
        !hayCasa(casas, x, z, 14) &&
        !enFija(x, z, -30)
        ? [{ x, z, suerte }]
        : [];
    }),
  );
  for (const p of lugares) {
    const vecinos = cerca(lugares, p.x, p.z, ENTRE_FAROLES);
    if (vecinos.reduce((a, b) => (b.suerte > a.suerte ? b : a)) === p) r.push(p);
  }
  const nombre = nombrar('farol');
  return r.map(({ x, z }) => ({ id: nombre(x, z), x, z, nivel: nivel(f, x, z) }));
}

// --- Houses -------------------------------------------------------------------------------------------
/** The ground that a house takes, `m` units wider to each side. */
export function enCasa(c: Casa, x: number, z: number, m = 0): boolean {
  return (
    Math.abs(x - c.x) < c.ancho * 0.5 + 24 + m &&
    z > c.z - c.ancho * 0.2 - 8 - m &&
    z < c.z + 82 + m
  );
}
export const hayCasa = (casas: readonly Casa[], x: number, z: number, m: number): boolean =>
  hayCerca(casas, x, z, 220, (c) => enCasa(c, x, z, m));

/**
 * Each house looks at its nearest path, stands on the highest sheet it touches, and puts legs where the
 * ground is lower.
 */
export function plantar(casas: readonly Casa[], tramos: readonly Tramo[], f: Campo): Fachada[] {
  return casas.map((c) => {
    const p = alCamino(tramos, c.x, c.z, 420),
      lado = (p.d < 420 ? p.x < c.x : c.x > 0) ? 1 : -1,
      a = c.ancho / 2;
    const esquinas: readonly Punto[] = [
      [-a * 0.93, a * 0.37],
      [a * 0.93, -a * 0.37],
      [a * 0.93 + 28, 50 - a * 0.37],
      [-a * 0.93 + 28, 50 + a * 0.37],
    ];
    const alturas = esquinas.map(([u, v]) => nivel(f, c.x + lado * u, c.z + v)),
      base = Math.max(0, ...alturas),
      patas = alturas.slice(0, 3).map((n) => base - n);
    return {
      ...c,
      lado,
      base,
      patas: patas.some((n) => n > 0) ? patas : null,
      umbral: p.d < 230 && p.d > 30 ? [p.x, p.z] : null,
    };
  });
}

/** Between two neighbour houses hangs a string of little flags. Each side of a house holds one. */
export function vecinas(casas: readonly Fachada[]): Banderin[] {
  const pares = casas.flatMap((i) =>
    cerca(casas, i.x, i.z, 560).flatMap((d) => {
      const hueco = d.x - i.x - (i.ancho + d.ancho) / 2;
      return hueco > 10 && hueco < 330 && Math.abs(i.z - d.z) < 190 ? [{ i, d, hueco }] : [];
    }),
  );
  const derecha = new Set<number>(),
    izquierda = new Set<number>(),
    r: Banderin[] = [];
  for (const { i, d } of pares.sort((a, b) => a.hueco - b.hueco)) {
    if (derecha.has(i.id) || izquierda.has(d.id)) continue;
    derecha.add(i.id);
    izquierda.add(d.id);
    r.push({ id: `banderines:${i.id}-${d.id}`, de: i, a: d });
  }
  return r;
}

/** One of every two houses has a neighbour. It is known by the house, so that nobody moves when another goes. */
export function mudarse(casas: readonly Fachada[]): Vecino[] {
  return casas
    .filter((c) => c.id % 2)
    .map((c) => ({
      id: `vecino:${c.id}`,
      cual: c.id * 3 + 1,
      x: c.x - c.lado * (c.ancho * 0.5 + 42),
      z: c.z - 26,
      nivel: c.base,
    }));
}

// --- The mountain -------------------------------------------------------------------------------------
/** Where three sheets are piled over the first one, a peak comes out. */
export function asomar(f: Campo): Cima[] {
  const altos: { x: number; z: number; suma: number }[] = [],
    r: Cima[] = [],
    nombre = nombrar('cima');
  recorrer((n, x, z, i, j) => {
    if (f[n] < 2.6 || i < 2 || j < 2 || i > NX - 3 || j > NZ - 3) return;
    let suma = 0;
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) suma += Math.max(0, f[n + b * NX + a] - 1.5);
    altos.push({ x, z, suma });
  });
  for (const { x, z, suma } of altos.sort((a, b) => b.suma - a.suma || a.x - b.x))
    if (lejosDeTodos(r, x, z, 210))
      r.push({
        id: nombre(x, z),
        x,
        z,
        ancho: Math.round(limitar(suma * 5.2, 90, 240) / 10) * 10,
        nivel: nivel(f, x, z),
      });
  return r;
}

/** For the grass: between two sheets, and on the snow, nothing grows. */
export const enLoParejo = (h: number): boolean =>
  h > -0.3 && Math.abs(h - Math.round(h)) < 0.34 && Math.round(h) < TOPE;
/** The place inside of its cell where a wave goes. */
export const corrida = (n: number): number => (azar(n) - 0.5) * CELDA * 0.8;
