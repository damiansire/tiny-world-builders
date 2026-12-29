/* What the world works out from what the hand wrote. Pure functions: no signals and no drawing here. */
import { frentes, normales, pantalla } from './pintar';
import { ALTO, K, LARGO, contornos, enCampo, hash, parejo, recorrer, ruido, ultimo } from './suelo';
import type {
  Camino,
  Campo,
  Casa,
  Cascada,
  Colgante,
  Entorno,
  Escalera,
  Farol,
  Fija,
  Guirnalda,
  Isla,
  Linea,
  NombreDePlanta,
  Paso,
  Planta,
  Plaza,
  Puente,
  Semilla,
  Silvestre,
  Suelo,
} from './tipos';

/** Where the buildings and Remache are. Nobody builds there. */
export const FIJAS: readonly Fija[] = [
  { id: 'tesoreria', x: -905, y: -385, rx: 150, ry: 128 },
  { id: 'mercado', x: 1010, y: 140, rx: 180, ry: 116 },
  { id: 'baliza', x: -800, y: 520, rx: 100, ry: 84 },
  { id: 'remache', x: 20, y: 372, rx: 134, ry: 50 },
];

export const nivelEn = ({ loma }: Suelo, x: number, y: number): number =>
  enCampo(loma, x, y) > 0 ? ALTO : 0;
/**
 * Whether a terrace hides the ground of a place: one that is before it, and nearer than what it is high. What is
 * painted lower than the ground, as the water, says how much.
 */
export function tapado({ loma }: Suelo, x: number, y: number, hunde = 0): boolean {
  if (enCampo(loma, x, y) > 0) return false;
  const lejos = (ALTO + hunde) / K;
  for (let u = 0.125; u <= 1; u += 0.125) if (enCampo(loma, x, y + u * lejos) > 0) return true;
  return false;
}

export function bordesDelAgua(campo: Campo): { agua: Linea[]; honda: Linea[] } {
  return {
    agua: contornos(campo, 0).map((l) => parejo(l, 14)),
    honda: contornos(campo, 17).map((l) => parejo(l, 14)),
  };
}

// --- Places near a point, without going through all of them ----------------------------------------
const CUADRA = 160;
type Barrio = Map<number, Casa[]>;
const barrios = new WeakMap<readonly Casa[], Barrio>();
const cuadra = (i: number, j: number): number => i * 4096 + j;
function barrioDe(casas: readonly Casa[]): Barrio {
  let b = barrios.get(casas);
  if (b) return b;
  barrios.set(casas, (b = new Map()));
  for (const c of casas) {
    const k = cuadra(Math.floor(c.x / CUADRA), Math.floor(c.y / CUADRA));
    const g = b.get(k);
    if (g) g.push(c);
    else b.set(k, [c]);
  }
  return b;
}
/** Whether some house passes the test, among those less than a block away. */
export function algunaCasaCerca(
  casas: readonly Casa[],
  x: number,
  y: number,
  es: (c: Casa) => boolean,
): boolean {
  const b = barrioDe(casas),
    i = Math.floor(x / CUADRA),
    j = Math.floor(y / CUADRA);
  for (let a = -1; a <= 1; a++)
    for (let e = -1; e <= 1; e++) if (b.get(cuadra(i + a, j + e))?.some(es)) return true;
  return false;
}

export function libreDeCasas(casas: readonly Casa[], x: number, y: number, m: number): boolean {
  return (
    !FIJAS.some((f) => ((x - f.x) / (f.rx + m)) ** 2 + ((y - f.y) / (f.ry + m)) ** 2 < 1) &&
    !algunaCasaCerca(
      casas,
      x,
      y,
      (c) => ((x - c.x) / (c.ancho / 2 + 10 + m)) ** 2 + ((y - c.y) / (50 + m)) ** 2 < 1,
    )
  );
}

// --- Bridges and stairs ----------------------------------------------------------------------------
interface Sitio {
  readonly x: number;
  readonly y: number;
}
const cerca = (a: Sitio, b: Sitio, d: number): boolean => Math.hypot(a.x - b.x, a.y - b.y) < d;
/** Two paths side by side share the bridge of the first one: a pile of bridges is never what the hand wanted. */
const compartido = (
  hechos: readonly { readonly a: Sitio; readonly b: Sitio }[],
  a: Sitio,
  b: Sitio,
  d: number,
): boolean =>
  hechos.some(
    (o) => (cerca(o.a, a, d) && cerca(o.b, b, d)) || (cerca(o.b, a, d) && cerca(o.a, b, d)),
  );
const clave = (t: string, a: Sitio, b: Sitio): string =>
  t + [a.x + b.x, a.y + b.y].map((v) => Math.round(v / 40)).join('_');

/** The pieces of each path that have nothing under them. If the other side has ground it is a bridge; if not, a pier. */
export function cruces(caminos: readonly Camino[], suelo: Suelo): Colgante[] {
  const r: Colgante[] = [],
    puentes: Colgante[] = [];
  const pie = (p: Sitio) => ({ x: p.x, y: p.y, z: nivelEn(suelo, p.x, p.y) });
  for (const c of caminos) {
    const p = recorrer(c.puntos, 8),
      aire = p.map((q) => enCampo(suelo.tierra, q.x, q.y) < 2);
    for (let k = 0; k < p.length; k++) {
      if (!aire[k]) continue;
      const i = k;
      while (k < p.length && aire[k]) k++;
      const a = p[Math.max(0, i - 2)],
        b = p[Math.min(p.length - 1, k + 1)],
        conA = i > 0,
        conB = k < p.length;
      if (!conA && !conB) continue;
      const largo = Math.hypot(b.x - a.x, b.y - a.y);
      if (conA && conB) {
        if (largo <= 26 || compartido(puentes, a, b, 64)) continue;
        const puente = { clave: clave('v', a, b), muelle: false, a: pie(a), b: pie(b), largo };
        r.push(puente);
        puentes.push(puente);
        continue;
      }
      if (largo <= 40) continue;
      const d = conA ? a : b,
        s = conA ? 1 : -1,
        l = Math.min(largo, 96),
        desde = pie(d);
      r.push({
        clave: clave('m', d, d),
        muelle: true,
        a: desde,
        b: { x: d.x + d.dx * s * l, y: d.y + d.dy * s * l, z: desde.z },
        largo: l,
      });
    }
  }
  return r;
}

/** Where a path goes over the water of its own island. */
export function pasos(caminos: readonly Camino[], agua: Campo, suelo: Suelo): Puente[] {
  const r: Puente[] = [];
  for (const c of caminos) {
    const p = recorrer(c.puntos, 8),
      moja = p.map((q) => enCampo(agua, q.x, q.y) > -3 && enCampo(suelo.tierra, q.x, q.y) > 2);
    for (let k = 0; k < p.length; k++) {
      if (!moja[k]) continue;
      const i = k;
      while (k < p.length && moja[k]) k++;
      const a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, k)],
        largo = Math.hypot(b.x - a.x, b.y - a.y),
        z = nivelEn(suelo, a.x, a.y);
      if (largo > 24 && z === nivelEn(suelo, b.x, b.y) && !compartido(r, a, b, 74))
        r.push({ clave: clave('p', a, b), a, b, z, largo });
    }
  }
  return r;
}

/** Where a path goes up to a terrace, or down. */
export function subidas(caminos: readonly Camino[], { loma, tierra }: Suelo): Escalera[] {
  const r: Escalera[] = [];
  for (const c of caminos) {
    const p = recorrer(c.puntos, 8);
    for (let k = 1; k < p.length; k++) {
      const antes = enCampo(loma, p[k - 1].x, p[k - 1].y) > 0,
        ahora = enCampo(loma, p[k].x, p[k].y) > 0;
      if (antes === ahora) continue;
      const s = antes ? 1 : -1,
        q = p[k],
        fx = q.x + q.dx * s * LARGO,
        fy = q.y + q.dy * s * LARGO;
      if (q.dy * s < -0.25 || enCampo(tierra, fx, fy) < 8 || enCampo(loma, fx, fy) > 0) continue;
      r.push({ clave: clave('e', q, q), x: q.x, y: q.y, dx: q.dx * s, dy: q.dy * s, w: 50 });
    }
  }
  return r;
}

/** The edges the water goes over: of an island to the void, and of a terrace to its island or to its own pit. */
export function caidas(agua: Campo, islas: readonly Isla[]): Cascada[] {
  const r: Cascada[] = [];
  const mirar = (puntos: Linea, isla: number, z: number, fondo: number): void => {
    const l = pantalla(puntos),
      n = normales(l),
      moja = puntos.map(([x, y]) => enCampo(agua, x, y) > 1);
    for (const t of frentes(n, 0.12))
      for (let k = 0; k < t.length; k++) {
        if (!moja[t[k]]) continue;
        const i = k;
        while (k < t.length && moja[t[k]]) k++;
        const borde = t.slice(i, k).map((q) => puntos[q]);
        if (borde.length < 2) continue;
        const m = borde[borde.length >> 1];
        r.push({
          clave: 'c' + z + '_' + Math.round(m[0] / 60) + '_' + Math.round(m[1] / 60),
          isla,
          borde,
          z,
          fondo,
        });
      }
  };
  islas.forEach((s, k) => {
    mirar(s.puntos, k, 0, Math.min(330, s.fondo * 1.25));
    for (const { puntos, hoyos } of s.lomas)
      for (const l of [puntos, ...hoyos]) mirar(l, k, ALTO, ALTO);
  });
  return r;
}

// --- Squares ---------------------------------------------------------------------------------------
const LADO = 40;
/** The points of all the paths by the place where they are, to find those near one without going through them all. */
function mapaDe(
  largos: readonly Paso[][],
): (x: number, y: number, d: number) => { i: number; q: Paso }[] {
  const casillas = new Map<number, { i: number; q: Paso }[]>();
  largos.forEach((p, i) =>
    p.forEach((q) => {
      const k = cuadra(Math.floor(q.x / LADO), Math.floor(q.y / LADO)),
        g = casillas.get(k);
      if (g) g.push({ i, q });
      else casillas.set(k, [{ i, q }]);
    }),
  );
  return (x, y, d) => {
    const r: { i: number; q: Paso }[] = [],
      u = Math.floor(x / LADO),
      v = Math.floor(y / LADO);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const o of casillas.get(cuadra(u + a, v + b)) ?? [])
          if (Math.hypot(o.q.x - x, o.q.y - y) < d) r.push(o);
    return r.sort((m, n) => m.i - n.i || m.q.s - n.q.s);
  };
}
/** Where paths meet: the more of them arrive, the bigger the square. */
export function encuentros(
  caminos: readonly Camino[],
  suelo: Suelo,
  agua: Campo,
  quienes: readonly (Casa | Fija)[],
): Plaza[] {
  const largos = caminos.map((c) => recorrer(c.puntos, 14)),
    cercanos = mapaDe(largos),
    puntas: Sitio[] = [];
  largos.forEach((p, i) => {
    if (p.length)
      for (const q of [p[0], ultimo(p)]) {
        const o = cercanos(q.x, q.y, 34).find((c) => c.i !== i);
        if (o) puntas.push(o.q);
      }
  });
  largos.forEach((p, i) => {
    const cruzan: { j: number; k: number }[] = [],
      libre = new Map<number, number>();
    p.forEach((q, k) => {
      for (const { i: j } of cercanos(q.x, q.y, 9))
        if (j > i && k >= (libre.get(j) ?? 0)) {
          cruzan.push({ j, k });
          libre.set(j, k + 13);
        }
    });
    for (const { k } of cruzan.sort((a, b) => a.j - b.j || a.k - b.k)) puntas.push(p[k]);
  });
  const juntas: { x: number; y: number; n: number }[] = [];
  for (const q of puntas) {
    const g = juntas.find((o) => cerca(o, q, 130));
    if (g) {
      g.n++;
      g.x += (q.x - g.x) / g.n;
      g.y += (q.y - g.y) / g.n;
    } else juntas.push({ x: q.x, y: q.y, n: 1 });
  }
  const conBrazos = juntas.map(({ x, y }) => {
    let brazos = 0;
    for (const i of new Set(cercanos(x, y, 40).map((o) => o.i))) {
      const c = largos[i].map((q) => Math.hypot(q.x - x, q.y - y)),
        k = c.indexOf(Math.min(...c));
      if (Math.max(...c.slice(0, k + 1)) > 90) brazos++;
      if (Math.max(...c.slice(k)) > 90) brazos++;
    }
    return { x, y, brazos };
  });
  const hechas: Plaza[] = [];
  for (const { x, y, brazos } of conBrazos.sort((a, b) => +(b.brazos > 3) - +(a.brazos > 3))) {
    if (brazos < 3) continue;
    let r = [58, 118, 132][Math.min(2, brazos - 3)];
    for (const o of hechas) r = Math.min(r, Math.hypot(o.x - x, o.y - y) - o.r - 34);
    const t = enCampo(suelo.tierra, x, y);
    if (t < 59) r = Math.min(r, t - 10);
    for (const q of quienes)
      r = Math.min(r, Math.hypot(q.x - x, (q.y - y) * 1.1) - ('rx' in q ? q.rx : q.ancho / 2 + 6));
    for (let g = 0; g < 12; g++)
      while (r > 30 && enCampo(agua, x + Math.cos(g * 0.524) * r, y + Math.sin(g * 0.524) * r) > -8)
        r -= 8;
    if (r > 34)
      hechas.push({
        clave: 'z' + Math.round(x / 60) + '_' + Math.round(y / 60),
        x,
        y,
        r,
        brazos,
        z: nivelEn(suelo, x, y),
      });
  }
  return hechas;
}

// --- What grows ------------------------------------------------------------------------------------
/** What a seed gives depends on where it fell. */
export function brote({ x, y, k }: Semilla, s: Entorno): Planta | null {
  const t = enCampo(s.suelo.tierra, x, y),
    a = enCampo(s.mojado, x, y),
    p = enCampo(s.pisado, x, y),
    z = nivelEn(s.suelo, x, y),
    h = hash(k, 7, 21);
  if (
    t < 8 ||
    (p > -12 && a < 0) ||
    p > 0 ||
    !libreDeCasas(s.casas, x, y, 4) ||
    s.plazas.some((q) => cerca(q, { x, y }, q.r + 12))
  )
    return null;
  if (Math.abs(enCampo(s.suelo.loma, x, y)) < 12) return null;
  const tipo = ((): NombreDePlanta => {
    if (a > 10) return 'nenufar';
    if (a > -8) return 'junco';
    if (a > -46) return h < 0.5 ? 'sauce' : 'junco';
    if (t < 30) return 'helecho';
    if (z) return h < 0.66 ? 'pino' : h < 0.85 ? 'arbusto' : 'flores';
    if (s.plazas.some((q) => q.brazos > 3 && cerca(q, { x, y }, q.r + 110)))
      return h < 0.42 ? 'cerezo' : h < 0.75 ? 'arbusto' : 'flores';
    if (ruido(x / 420, y / 420, 22) > 0.56)
      return h < 0.5 ? 'ambar' : h < 0.78 ? 'arbusto' : 'flores';
    return h < 0.42 ? 'manzano' : h < 0.56 ? 'pino' : h < 0.8 ? 'arbusto' : 'flores';
  })();
  return { clave: 's' + k, x, y, z, k, tipo };
}
export const brotes = (semillas: readonly Semilla[], s: Entorno): Planta[] =>
  semillas.map((q) => brote(q, s)).filter((p) => p !== null);

const CANDIDATOS: { x: number; y: number; s: number }[] = [];
for (let j = 0; j < 60; j++)
  for (let i = 0; i < 88; i++)
    CANDIDATOS.push({
      x: -1980 + i * 45 + (hash(i, j, 23) - 0.5) * 40 + (j % 2) * 22,
      y: -1480 + j * 50 + (hash(i, j, 24) - 0.5) * 44,
      s: j * 88 + i,
    });
/** The meadow by itself: it moves aside where something is built. */
export function prado(s: Entorno): Silvestre[] {
  const r: Silvestre[] = [];
  for (const { x, y, s: k } of CANDIDATOS) {
    const t = enCampo(s.suelo.tierra, x, y);
    if (t < 16) continue;
    const l = enCampo(s.suelo.loma, x, y);
    if (
      enCampo(s.pisado, x, y) > -9 ||
      enCampo(s.mojado, x, y) > -17 ||
      (l > -16 && l < 14) ||
      s.plazas.some((p) => cerca(p, { x, y }, p.r + 14)) ||
      !libreDeCasas(s.casas, x, y, 6)
    )
      continue;
    const h = hash(k, 1, 25),
      zona = ruido(x / 170, y / 170, 26);
    const tipo =
      zona > 0.56 && h < 0.7
        ? 'flores'
        : h < 0.6
          ? 'mata'
          : h < 0.66
            ? 'piedra'
            : h < 0.69
              ? 'hongos'
              : h < 0.78
                ? 'flores'
                : null;
    if (tipo) r.push({ x, y, z: l > 0 ? ALTO : 0, tipo, s: k });
  }
  return r;
}

// --- Who lives there -------------------------------------------------------------------------------
/** Lamps on the side of the paths, near where somebody lives. */
export function luces(caminos: readonly Camino[], s: Entorno): Farol[] {
  const r: Farol[] = [];
  for (const c of caminos)
    recorrer(c.puntos, 118).forEach((q, k) => {
      const l = k % 2 ? 1 : -1,
        x = q.x - q.dy * 42 * l,
        y = q.y + q.dx * 42 * l,
        aqui = { x, y };
      if (
        !k ||
        enCampo(s.suelo.tierra, x, y) <= 22 ||
        enCampo(s.mojado, x, y) >= -26 ||
        enCampo(s.pisado, x, y) >= -8 ||
        Math.abs(enCampo(s.suelo.loma, x, y)) <= 24
      )
        return;
      if (
        !libreDeCasas(s.casas, x, y, 12) ||
        s.plazas.some((p) => cerca(p, aqui, p.r + 60)) ||
        r.some((o) => cerca(o, aqui, 120))
      )
        return;
      if (
        !s.casas.some((h) => cerca(h, aqui, 260)) ||
        s.casas.some((h) => y > h.y && y < h.y + 150 && Math.abs(x - h.x) < h.ancho / 2 + 14)
      )
        return;
      r.push({
        clave: 'f' + Math.round(x / 30) + '_' + Math.round(y / 30),
        x,
        y,
        z: nivelEn(s.suelo, x, y),
      });
    });
  return r;
}

/** A square with a fountain in the middle: four paths or more, and room for it. */
export const conFuente = (p: Plaza): boolean => p.brazos > 3 && p.r > 80;
/** Around a square with four paths or more, poles with small lights from one to the next. */
export function postes(s: Entorno): Guirnalda[] {
  return s.plazas
    .filter(conFuente)
    .map((p) => {
      const palos = Array.from({ length: 8 }, (_, k) => {
        const g = (k / 8) * Math.PI * 2 + 0.39,
          x = p.x + Math.cos(g) * (p.r + 24),
          y = p.y + Math.sin(g) * (p.r + 24);
        const estorba =
          Math.sin(g) > 0.6 ||
          enCampo(s.pisado, x, y) > -6 ||
          enCampo(s.suelo.tierra, x, y) < 14 ||
          enCampo(s.mojado, x, y) > -12 ||
          !libreDeCasas(s.casas, x, y, 2);
        return estorba ? null : { x, y };
      });
      return { clave: 'g' + p.clave, z: p.z, palos };
    })
    .filter((g) => g.palos.filter(Boolean).length > 2);
}

/** A house whose door has a path: somebody moves in and lights the fire. */
export const llegaElCamino = (c: Casa, pisado: Campo): boolean =>
  [
    [0, 62],
    [-60, 50],
    [60, 50],
    [0, 90],
  ].some(([dx, dy]) => enCampo(pisado, c.x + dx, c.y + dy) > -26);

/** Each house shows the side that looks at the nearest path. */
export function haciaDonde(c: Casa, caminos: readonly Camino[]): 1 | -1 {
  let mejor = Infinity,
    lado: 1 | -1 = 1;
  for (const p of caminos)
    for (const [x, y] of p.puntos) {
      const d = (x - c.x) ** 2 + (y - c.y) ** 2;
      if (d < mejor) {
        mejor = d;
        lado = x >= c.x ? 1 : -1;
      }
    }
  return lado;
}
