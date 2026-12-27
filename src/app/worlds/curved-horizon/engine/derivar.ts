/* What comes by itself. Each function only reads what it is given: the same world always gives the same. */
import { azar, limitar } from '../../../drawings/azar';
import type { NombreDeObra } from '../../../drawings/obras';
import { C, DI, DJ, N, NU, NV, celda, celdaDe, columna, fila, mod, vecina } from './mapa';
import type {
  Alturas,
  Casa,
  Desnivel,
  Entorno,
  Farol,
  Grupo,
  Mascara,
  NombreDePlanta,
  Planta,
  Plaza,
  Puente,
  Punto,
  Semilla,
  Sendero,
} from './tipos';

interface Fija {
  readonly id: NombreDeObra;
  readonly i: number;
  readonly j: number;
  /** How many cells it takes, from side to side and from front to back. */
  readonly an: number;
  readonly pr: number;
  /** Its picture is this much to the right of the middle of them. */
  readonly du: number;
}
/** The buildings that were there, and Remache. */
export const FIJAS: readonly Fija[] = [
  { id: 'mercado', i: 17, j: 13, an: 6, pr: 2, du: -14 },
  { id: 'tesoreria', i: 10, j: 13, an: 5, pr: 2, du: 22 },
  { id: 'baliza', i: 43, j: 16, an: 3, pr: 2, du: 0 },
  { id: 'remache', i: 27, j: 7, an: 6, pr: 1, du: 0 },
];
/** The cells under them. Nobody builds there. */
export const DE_OBRA: Mascara = (() => {
  const m = new Uint8Array(N);
  for (const { i, j, an, pr } of FIJAS)
    for (let b = 0; b < pr; b++) for (let a = 0; a < an; a++) m[celda(i + a, j + b)] = 1;
  return m;
})();
/** How many cells a house takes from front to back. */
export const PROFUNDA = 2;

const mascara = (si: (c: number) => unknown): Mascara =>
  Uint8Array.from({ length: N }, (_, c) => (si(c) ? 1 : 0));

/** The number of the house over each cell, or 0. */
export function bajoCasas(casas: readonly Casa[]): Int32Array {
  const m = new Int32Array(N);
  for (const h of casas)
    for (let j = 0; j < PROFUNDA; j++)
      for (let i = 0; i < h.an; i++) m[celda(h.i + i, h.j + j)] = h.id;
  return m;
}

/**
 * Water does not stay on a ledge: it looks for the way down, and makes a pool where it lands. It goes around
 * what is built.
 */
export function fluir(fuentes: Mascara, tierra: Alturas, ocupadas: Int32Array): Mascara {
  const m = fuentes.slice(),
    cola: number[] = [];
  for (let c = 0; c < N; c++) if (m[c]) cola.push(c);
  for (let c = cola.pop(); c !== undefined; c = cola.pop()) {
    let baja = -1,
      sale = false;
    for (const d of [3, 0, 2, 1]) {
      const o = vecina(c, d);
      if (tierra[o] >= tierra[c]) continue;
      if (m[o]) {
        sale = true;
        break;
      }
      if (baja < 0 && !DE_OBRA[o] && !ocupadas[o]) baja = o;
    }
    if (!sale && baja >= 0) {
      m[baja] = 1;
      cola.push(baja);
    }
  }
  return m;
}

/** Where each cell was when its group came to it, and in which group. */
const I = new Int32Array(N),
  J = new Int32Array(N),
  DE_CUAL = new Int32Array(N);
/**
 * The cells of a mask in groups that touch. One that goes all around the world comes back to a cell from the other
 * side: then there is no unrolled place that is right for all of them, and it is cut where it is farthest from its
 * first cell, the same for every row.
 */
function grupos(m: Mascara, igual: (a: number, b: number) => boolean = () => true): Grupo[] {
  const visto = new Uint8Array(N),
    out: Grupo[] = [];
  for (let c = 0; c < N; c++) {
    if (!m[c] || visto[c]) continue;
    const g: Grupo = { celdas: [], i0: 1e9, i1: -1e9, j0: 1e9, j1: -1e9 },
      cola = [c],
      suyas: number[] = [],
      yo = out.length;
    let aLoAncho = false,
      aLoLargo = false;
    const llega = (o: number, i: number, j: number) => {
      visto[o] = 1;
      DE_CUAL[o] = yo;
      I[o] = i;
      J[o] = j;
    };
    llega(c, columna(c), fila(c));
    for (let q = cola.pop(); q !== undefined; q = cola.pop()) {
      suyas.push(q);
      for (let d = 0; d < 4; d++) {
        const o = vecina(q, d),
          i = I[q] + DI[d],
          j = J[q] + DJ[d];
        if (!m[o] || !igual(q, o)) continue;
        if (!visto[o]) {
          llega(o, i, j);
          cola.push(o);
        } else if (DE_CUAL[o] === yo) {
          aLoAncho ||= I[o] !== i;
          aLoLargo ||= J[o] !== j;
        }
      }
    }
    const i0 = columna(c) - NU / 2,
      j0 = fila(c) - NV / 2;
    for (const q of suyas) {
      const i = aLoAncho ? i0 + mod(I[q] - i0, NU) : I[q],
        j = aLoLargo ? j0 + mod(J[q] - j0, NV) : J[q];
      g.celdas.push({ i, j, c: q });
      g.i0 = Math.min(g.i0, i);
      g.i1 = Math.max(g.i1, i);
      g.j0 = Math.min(g.j0, j);
      g.j1 = Math.max(g.j1, j);
    }
    out.push(g);
  }
  return out;
}

/** The steps between neighbours at different heights. The ones side by side are one, wider. */
export function desniveles(m: Mascara, t: Alturas): Desnivel[] {
  const out: Desnivel[] = [];
  for (let d = 0; d < 4; d++) {
    const visto = new Uint8Array(N),
      lado = d & 1 ? 0 : 1;
    const es = (c: number) => m[c] && m[vecina(c, d)] && t[c] > t[vecina(c, d)];
    for (let c = 0; c < N; c++) {
      if (visto[c] || !es(c)) continue;
      const mismo = (q: number) =>
        es(q) && !visto[q] && t[q] === t[c] && t[vecina(q, d)] === t[vecina(c, d)];
      // Back to where it begins, and from there to its end.
      let a = c;
      for (let k = 0; k < NU; k++) {
        const antes = vecina(a, lado + 2);
        if (!mismo(antes)) break;
        a = antes;
      }
      let n = 0;
      for (let q = a; n < NU && mismo(q); q = vecina(q, lado)) {
        visto[q] = 1;
        n++;
      }
      out.push({ i: columna(a), j: fila(a), c: a, n, d, de: t[c], a: t[vecina(c, d)] });
    }
  }
  return out;
}

export const secas = (camino: Mascara, agua: Mascara): Mascara =>
  mascara((c) => camino[c] && !agua[c]);

/** Where a path goes over the water. */
export function cruces(camino: Mascara, agua: Mascara, t: Alturas): Puente[] {
  const sobre = mascara((c) => camino[c] && agua[c]);
  return grupos(sobre, (a, b) => t[a] === t[b]).map((g): Puente => {
    const toca = [false, false, false, false];
    for (const { c } of g.celdas)
      for (let d = 0; d < 4; d++) {
        const o = vecina(c, d);
        if (camino[o] && !agua[o]) toca[d] = true;
      }
    const lleno = g.celdas.length === (g.i1 - g.i0 + 1) * (g.j1 - g.j0 + 1);
    const tipo = lleno && toca[0] && toca[2] ? 'h' : lleno && toca[1] && toca[3] ? 'v' : 'muelle';
    const { c } = g.celdas[0];
    return { ...g, tipo, nivel: t[c], clave: `puente${tipo}${c}:${g.celdas.length}` };
  });
}

/** The widest box that a group fills, and the longest of those: an L or a ring has corners that are not its own. */
function cajaLlena({ celdas, i0, i1, j0, j1 }: Grupo): Pick<Grupo, 'i0' | 'i1' | 'j0' | 'j1'> {
  const ancho = i1 - i0 + 1,
    suyas = new Set(celdas.map(({ i, j }) => (j - j0) * ancho + i - i0)),
    /** How many cells of the group there are in a row, from this one towards us. */
    seguidas = new Uint16Array(ancho);
  let caja = { i0, i1, j0, j1 },
    mejor = 0;
  for (let j = 0; j <= j1 - j0; j++) {
    for (let i = 0; i < ancho; i++) seguidas[i] = suyas.has(j * ancho + i) ? seguidas[i] + 1 : 0;
    for (let i = 0; i < ancho; i++)
      for (let q = i, alto = seguidas[i]; q < ancho && alto; q++) {
        alto = Math.min(alto, seguidas[q]);
        const vale = Math.min(alto, q - i + 1) * N + alto * (q - i + 1);
        if (!alto || vale <= mejor) continue;
        mejor = vale;
        caja = { i0: i0 + i, i1: i0 + q, j0: j0 + j - alto + 1, j1: j0 + j };
      }
  }
  return caja;
}
/** Where nine cells of path make a square, there is a square to meet in. */
export function claros(camino: Mascara, agua: Mascara, t: Alturas): Plaza[] {
  const llena = new Uint8Array(N);
  for (let c = 0; c < N; c++) {
    const nueve = alrededorDe(c, 1);
    if (nueve.every((q) => camino[q] && !agua[q] && t[q] === t[c]))
      for (const q of nueve) llena[q] = 1;
  }
  return grupos(llena, (a, b) => t[a] === t[b]).map((g) => {
    const caja = cajaLlena(g),
      u = ((caja.i0 + caja.i1 + 1) / 2) * C,
      v = ((caja.j0 + caja.j1 + 1) / 2) * C;
    return {
      celdas: g.celdas,
      ...caja,
      u,
      v,
      lado: Math.min(caja.i1 - caja.i0, caja.j1 - caja.j0) + 1,
      radio: g.celdas.reduce(
        (r, { i, j }) => Math.max(r, Math.hypot((i + 0.5) * C - u, (j + 0.5) * C - v)),
        0,
      ),
      nivel: t[g.celdas[0].c],
    };
  });
}
export function deLasPlazas(plazas: readonly Plaza[]): Mascara {
  const m = new Uint8Array(N);
  for (const p of plazas) for (const { c } of p.celdas) m[c] = 1;
  return m;
}

/** Nothing on it: a lamp or a tuft of grass fits. */
export const vacias = ({ agua, camino, ocupadas }: Entorno): Mascara =>
  mascara((c) => !agua[c] && !camino[c] && !ocupadas[c] && !DE_OBRA[c]);

/** From each door to the nearest path, if there is one within reach. */
export function aLaPuerta(casas: readonly Casa[], camino: Mascara, t: Alturas): Sendero[] {
  const out: Sendero[] = [];
  for (const h of casas) {
    const u = (h.i + h.an / 2) * C,
      v = h.j * C,
      nivel = t[celda(h.i, h.j)];
    let mejor = 4.4 * C,
      a: Punto | null = null;
    for (let j = h.j - 4; j <= h.j + 1; j++)
      for (let i = h.i - 3; i <= h.i + h.an + 2; i++) {
        const c = celda(i, j);
        if (!camino[c] || t[c] !== nivel) continue;
        const pu = limitar(u, i * C + 12, (i + 1) * C - 12),
          pv = (j + 0.6) * C,
          // The one that is not in front of the door is a detour.
          d = Math.hypot(pu - u, pv - v) + (pv > v - 10 ? 60 : 0);
        if (d < mejor) {
          mejor = d;
          a = [pu, pv];
        }
      }
    if (a) out.push({ id: h.id, de: [u, v], a, nivel });
  }
  return out;
}

const unFarol = (u: number, v: number, nivel: number): Farol => ({
  u,
  v,
  nivel,
  clave: `farol${Math.round(u)},${Math.round(v)}`,
});
/**
 * A lamp where no other path cell close by has a better number: moving one path does not move the lamps of
 * another. A square has one in each corner, and no more around.
 */
export function luces(plazas: readonly Plaza[], entorno: Entorno): Farol[] {
  const { tierra: t, camino, ocupadas } = entorno,
    libre = vacias(entorno),
    out: Farol[] = [],
    cerca = new Uint8Array(N);
  for (const p of plazas) {
    for (const i of [p.i0, p.i1 + 1])
      for (const j of [p.j0, p.j1 + 1])
        out.push(unFarol(i * C + (i === p.i0 ? 4 : -4), j * C + (j === p.j0 ? 4 : -4), p.nivel));
    for (let j = p.j0 - 3; j <= p.j1 + 3; j++)
      for (let i = p.i0 - 3; i <= p.i1 + 3; i++) cerca[celda(i, j)] = 1;
  }
  const numero = (c: number) => azar(c * 1.37 + 5);
  // Not in front of a door: something stands a little further back, in the same column.
  const deUnaPuerta = (c: number): boolean =>
    [1, 2, 3].some((k) => {
      const q = celda(columna(c), fila(c) + k);
      return ocupadas[q] || DE_OBRA[q];
    });
  const puede = mascara((c) => camino[c] && !cerca[c] && !deUnaPuerta(c));
  for (let c = 0; c < N; c++) {
    if (!puede[c]) continue;
    const mio = numero(c);
    if (alrededorDe(c, 3).some((q) => puede[q] && numero(q) > mio)) continue;
    const d = [3, 0, 2, 1].find((x) => libre[vecina(c, x)] && t[vecina(c, x)] === t[c]);
    if (d !== undefined)
      out.push(
        unFarol((columna(c) + 0.5 + DI[d] * 0.62) * C, (fila(c) + 0.5 + DJ[d] * 0.62) * C, t[c]),
      );
  }
  return out;
}

/** The cells of a square around one, itself included. */
function alrededorDe(c: number, r: number): number[] {
  const out: number[] = [],
    i = columna(c),
    j = fila(c);
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) out.push(celda(i + a, j + b));
  return out;
}

/** The seed only knows where it fell. The place decides what grows, and it is another when the place changes. */
export function brotes(semillas: readonly Semilla[], entorno: Entorno): Planta[] {
  const { tierra, agua, camino, ocupadas } = entorno,
    out: Planta[] = [];
  for (const s of semillas) {
    const c = celdaDe(s.u, s.v);
    if (ocupadas[c] || DE_OBRA[c] || camino[c]) continue;
    const e = 0.84 + azar(s.id * 5.3) * 0.42;
    out.push({ ...s, tipo: queCrece(c, azar(s.id * 3.1 + 0.7), entorno), nivel: tierra[c], e });
  }
  return out;

  function queCrece(c: number, suya: number, { enPlaza }: Entorno): NombreDePlanta {
    const cerca = alrededorDe(c, 1),
      n = tierra[c];
    if (agua[c]) return 'nenufar';
    if (n >= 3) return 'pinoNevado';
    if (cerca.some((q) => agua[q])) return suya < 0.45 ? 'sauce' : 'junco';
    if (n >= 1) return 'pino';
    if (cerca.some((q) => camino[q]) && !cerca.some((q) => enPlaza[q])) return 'flor';
    if (alrededorDe(c, 2).some((q) => enPlaza[q])) return 'cerezo';
    if (cerca.some((q) => ocupadas[q])) return 'rosal';
    return suya < 0.42 ? 'manzano' : suya < 0.82 ? 'roble' : 'arbusto';
  }
}
