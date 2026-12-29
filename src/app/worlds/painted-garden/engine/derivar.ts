/* Everything that nobody puts: each function looks at what the hand wrote and says what comes out of it. */
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { contornos, masCerca, pasaCerca } from './contornos';
import { azar, mez } from './numeros';
import { DE_FABRICA, MANCHAS, OBRAS, ORILLAS, SUELTO, TEMBLOR } from './planeta';
import { puertaDe } from './porte';
import { CP, FONDO, G, N, NIVEL, O, TECHO, aplanar, en, lejos, porCerca } from './suelo';
import type {
  Agua,
  Campo,
  Casa,
  Farol,
  Guirnalda,
  Linea,
  Losas,
  Lugar,
  Medidas,
  Peldano,
  Plaza,
  Puente,
  Punto,
  Tiron,
} from './tipos';

/** How far a pull reaches. */
export const ALCANCE = 138;

const medioDe = (p: Puente): Punto => [(p.ax + p.bx) / 2, (p.ay + p.by) / 2];

// --- The ground and its water -----------------------------------------------------------------------
/** Each pull adds to the ones before, and each house levels its own ground unless there is water under it. */
export function relieve(tierra: readonly Tiron[], casas: readonly Casa[]): Campo {
  const z = DE_FABRICA.slice();
  for (const { x, y, alto } of tierra)
    porCerca(x, y, ALCANCE, (k, d) => {
      // The border can only come closer: further than the reach, the ground would end in a step.
      const queda = escalon(ALCANCE * 0.36, ALCANCE, Math.max(d, d + TEMBLOR[k]));
      z[k] = limitar(z[k] + alto * (1 - queda) * SUELTO[k], FONDO, TECHO);
    });
  for (const c of casas) if (!enElAgua(c, z)) aplanar(z, c.x, c.y, c.ancho * 0.66, 46);
  return z;
}
export const enElAgua = ({ x, y }: Lugar, terreno: Campo): boolean => en(terreno, x, y) < NIVEL + 3;

function lagosDe(terreno: Campo): Agua {
  const [orilla, media, honda] = contornos(terreno, [NIVEL, NIVEL - 9, NIVEL - 20]);
  return { orilla, media, honda };
}
/** The lakes. They are the same object while the ground only changes where it is dry, as with most of the hills. */
export function crearLagos(): (terreno: Campo) => Agua {
  let antes: Campo | null = null,
    ultimos: Agua | null = null;
  return (terreno) => {
    if (!ultimos || !antes || cambiaElAgua(terreno, antes)) ultimos = lagosDe(terreno);
    antes = terreno;
    return ultimos;
  };
}
/**
 * Whether a sample that changed is under the water, or was, or is next to one that is. A shore goes between a wet sample
 * and a dry one of the same row or column, and the two deeper lines are always inside of it.
 */
function cambiaElAgua(z: Campo, antes: Campo): boolean {
  const moja = (k: number): boolean => z[k] < NIVEL || antes[k] < NIVEL;
  for (let k = 0; k < z.length; k++)
    if (z[k] !== antes[k] && (moja(k) || moja(k - 1) || moja(k + 1) || moja(k - N) || moja(k + N)))
      return true;
  return false;
}

// --- Paths ------------------------------------------------------------------------------------------
/** Under this length, a path steps over the water. */
const DE_UN_PASO = 22,
  /** Two bridges whose ends are this close are the same one. */
  JUNTOS = 34;
export const sonElMismo = (p: Puente, q: Puente): boolean => {
  const entre = (ax: number, ay: number, bx: number, by: number) => lejos(ax, ay, bx, by) < JUNTOS;
  return (
    (entre(p.ax, p.ay, q.ax, q.ay) && entre(p.bx, p.by, q.bx, q.by)) ||
    (entre(p.ax, p.ay, q.bx, q.by) && entre(p.bx, p.by, q.ax, q.ay))
  );
};
/** A bridge wherever a path is over the water. If the path ends or begins there, a pier. */
export function cruces(lineas: readonly Linea[], terreno: Campo): readonly Puente[] {
  const puentes: Puente[] = [];
  for (const { id, puntos } of lineas) {
    const ultimo = puntos.length - 1;
    let desde = -1,
      cual = 0;
    for (let k = 0; k <= puntos.length; k++) {
      const moja = k <= ultimo && en(terreno, ...puntos[k]) < NIVEL + 1;
      if (moja && desde < 0) desde = k;
      if (moja || desde < 0) continue;
      const termina = k > ultimo,
        nace = desde === 0,
        a = puntos[Math.max(0, desde - 3)],
        b = puntos[Math.min(ultimo, k + 2)];
      // A pier goes from the ground to the water, whichever way the hand went.
      const [p, q] = nace && !termina ? [b, a] : [a, b];
      desde = -1;
      if (lejos(...p, ...q) <= DE_UN_PASO) continue;
      const puente: Puente = {
        clave: `p${id}:${cual++}`,
        ax: p[0],
        ay: p[1],
        bx: q[0],
        by: q[1],
        muelle: termina || nace,
      };
      if (!puentes.some((o) => sonElMismo(o, puente))) puentes.push(puente);
    }
  }
  return puentes;
}

/** A square wherever three paths or more leave from the same place. */
export function dondeSeJuntan(lineas: readonly Linea[]): readonly Plaza[] {
  const grupos: { readonly x: number; readonly y: number }[] = [];
  const junta = ([x, y]: Punto): void => {
    if (!grupos.some((g) => lejos(g.x, g.y, x, y) < 78)) grupos.push({ x, y });
  };
  // Where one ends on another.
  for (const a of lineas)
    for (const punta of [a.puntos[0], a.puntos[a.puntos.length - 1]])
      for (const b of lineas) {
        const cerca = a === b ? null : masCerca(b, ...punta, 32);
        if (cerca) junta(b.puntos[cerca.k]);
      }
  // Where one goes across another.
  lineas.forEach((a, i) => {
    for (const b of lineas.slice(i + 1)) {
      const [x0, y0, x1, y1] = b.caja;
      a.puntos.forEach((p, k) => {
        // The same points, also when a piece of it is gone.
        if (
          (a.desde + k) % 2 ||
          p[0] < x0 - 11 ||
          p[0] > x1 + 11 ||
          p[1] < y0 - 11 ||
          p[1] > y1 + 11
        )
          return;
        // All the points of the other one: with half of them, some that cross are too far from each other.
        if (b.puntos.some((q) => Math.abs(p[0] - q[0]) < 11 && lejos(...p, ...q) < 11)) junta(p);
      });
    }
  });
  return grupos.flatMap(({ x, y }) => {
    let brazos = 0;
    for (const l of lineas) {
      const cerca = masCerca(l, x, y, 34);
      if (cerca) brazos += (cerca.k > 4 ? 1 : 0) + (cerca.k < l.puntos.length - 5 ? 1 : 0);
    }
    if (brazos < 3) return [];
    const r = brazos === 3 ? 38 : Math.min(92, 74 + (brazos - 4) * 8);
    return [{ clave: `z${Math.round(x / 40)},${Math.round(y / 40)}`, x, y, brazos, r }];
  });
}
/** The ones that have dry ground. */
export const enSeco = (plazas: readonly Plaza[], terreno: Campo): readonly Plaza[] =>
  plazas.filter((p) => !enElAgua(p, terreno));

/** Steps wherever a path climbs. */
export function cuestas(
  lineas: readonly Linea[],
  terreno: Campo,
  plazas: readonly Plaza[],
): readonly Peldano[] {
  const peldanos: Peldano[] = [];
  for (const { puntos } of lineas) {
    let falta = 0;
    for (let k = 2; k < puntos.length - 2; k++) {
      const [x, y] = puntos[k],
        a = puntos[k - 2],
        b = puntos[k + 2],
        z = en(terreno, x, y);
      if (--falta > 0 || z < NIVEL + 4) continue;
      const sube = Math.abs(en(terreno, ...b) - en(terreno, ...a)) / lejos(...a, ...b);
      if (sube < 0.3 || plazas.some((p) => lejos(p.x, p.y, x, y) < p.r + 8)) continue;
      peldanos.push({ x, y, z, ang: Math.atan2((b[1] - a[1]) / CP, b[0] - a[0]) });
      falta = 2;
    }
  }
  return peldanos;
}

/** Stones from each door to the nearest path, when there is one at hand. */
export function deLaPuertaAlCamino(
  casas: readonly Casa[],
  lineas: readonly Linea[],
): readonly Losas[] {
  return casas.flatMap((c) => {
    const [x, y] = puertaDe(c);
    let d = 230,
      fin: Punto | null = null;
    for (const l of lineas) {
      const cerca = masCerca(l, x, y, d);
      if (!cerca) continue;
      d = cerca.d;
      fin = l.puntos[cerca.k];
    }
    if (!fin) return [];
    const [fx, fy] = fin,
      cuantas = Math.max(0, Math.floor((d - 20) / 19));
    const puntos = Array.from({ length: cuantas }, (_, k): Punto => {
      const u = (k + 0.4) / (cuantas + 0.6),
        ondula = Math.sin(u * Math.PI) * 9 + (azar(k, c.id, 5) - 0.5) * 5;
      return [mez(x, fx, u) + ondula, mez(y, fy, u)];
    });
    return [{ id: c.id, puntos }];
  });
}
/** Nobody walks to a door through the water. When it is all of them it is the same list. */
export const sinMojar = (entradas: readonly Losas[], terreno: Campo): readonly Losas[] =>
  entradas.filter((l) => l.puntos.every((p) => en(terreno, ...p) >= NIVEL + 2));
export const tieneCamino = ({ id }: Casa, losas: readonly Losas[]): boolean =>
  losas.some((l) => l.id === id);

/** The point of a path that has its first lamp, how many there are to the next one, and to the end. */
const PRIMER_FAROL = 17,
  ENTRE_FAROLES = 34,
  HASTA_EL_FIN = 6;
/** A lamp every so often, on one side and on the other. What is left of a path that was cut keeps its own. */
export function cadaTanto(
  lineas: readonly Linea[],
  terreno: Campo,
  plazas: readonly Plaza[],
  casas: readonly Casa[],
  puentes: readonly Puente[],
): readonly Farol[] {
  const faroles: Farol[] = [];
  const estorba = (de: Linea, x: number, y: number): boolean =>
    en(terreno, x, y) < NIVEL + 4 ||
    plazas.some((p) => lejos(p.x, p.y, x, y) < p.r + 12) ||
    casas.some((c) => lejos(c.x, c.y, x, y) < c.ancho * 0.7 + 12) ||
    OBRAS.some((o) => lejos(o.x, o.y, x, y) < o.r) ||
    puentes.some((p) => lejos(...medioDe(p), x, y) < 70) ||
    faroles.some((f) => lejos(f.x, f.y, x, y) < 190) ||
    lineas.some((l) => l.de !== de.de && pasaCerca(l, x, y, 28));
  for (const l of lineas) {
    let lado = -1;
    for (let k = PRIMER_FAROL - l.desde; k < l.puntos.length - HASTA_EL_FIN; k += ENTRE_FAROLES) {
      lado = -lado;
      if (k < HASTA_EL_FIN) continue;
      const [ax, ay] = l.puntos[k - 2],
        [bx, by] = l.puntos[k + 2],
        [px, py] = l.puntos[k],
        dx = bx - ax,
        dy = (by - ay) / CP,
        largo = Math.hypot(dx, dy) || 1,
        x = px - (dy / largo) * 33 * lado,
        y = py + (dx / largo) * 33 * lado * CP;
      if (!estorba(l, x, y)) faroles.push({ clave: `f${l.de}:${l.desde + k}`, x, y });
    }
  }
  return faroles;
}

// --- Houses -----------------------------------------------------------------------------------------
/** Little flags between two houses that are close. Each house holds two strings. */
export function casasCerca(casas: readonly Casa[]): readonly Guirnalda[] {
  const cuelgan = new Map<number, number>(),
    de = (c: Casa): number => cuelgan.get(c.id) ?? 0;
  return casas.flatMap((a, i) =>
    casas.slice(i + 1).flatMap((b) => {
      if (de(a) >= 2 || de(b) >= 2 || lejos(a.x, a.y, b.x, b.y) >= 290) return [];
      cuelgan.set(a.id, de(a) + 1);
      cuelgan.set(b.id, de(b) + 1);
      return [{ clave: `g${a.id}:${b.id}`, a, b }];
    }),
  );
}

// --- Grass ------------------------------------------------------------------------------------------
/** How far from the middle of a path its grass is still shorter, and how wide its sand is. */
const JUNTO_AL_CAMINO = 118,
  ARENA = 21;
/** How far the samples around a path are from it, row by row. */
interface Cercania {
  readonly i0: number;
  readonly j0: number;
  readonly ancho: number;
  readonly d: Float32Array;
}
/** A path that did not change is measured once: while one is drawn, the others are as they were. */
const medidas = new WeakMap<Linea, Cercania>();
function cercaDe(linea: Linea): Cercania {
  let suya = medidas.get(linea);
  if (suya) return suya;
  const [x0, y0, x1, y1] = linea.caja,
    muestra = (v: number): number => limitar(Math.floor((v - O) / G), 0, N - 1),
    i0 = muestra(x0 - JUNTO_AL_CAMINO),
    j0 = muestra(y0 - JUNTO_AL_CAMINO),
    ancho = muestra(x1 + JUNTO_AL_CAMINO) + 1 - i0,
    alto = muestra(y1 + JUNTO_AL_CAMINO) + 1 - j0,
    d = new Float32Array(ancho * alto).fill(Infinity);
  for (const p of linea.puntos)
    porCerca(...p, JUNTO_AL_CAMINO, (k, s) => {
      const suyo = (Math.floor(k / N) - j0) * ancho + (k % N) - i0;
      if (s < d[suyo]) d[suyo] = s;
    });
  medidas.set(linea, (suya = { i0, j0, ancho, d }));
  return suya;
}

/** The grass gets short by itself next to paths, squares, houses and buildings. */
export function loQueMide(
  lineas: readonly Linea[],
  plazas: readonly Plaza[],
  casas: readonly Casa[],
  losas: readonly Losas[],
): Medidas {
  const d = new Float32Array(N * N).fill(240);
  const acerca = (k: number, cuanto: number): void => {
    if (cuanto < d[k]) d[k] = cuanto;
  };
  for (const linea of lineas) {
    const { i0, j0, ancho, d: suya } = cercaDe(linea);
    for (let k = 0; k < suya.length; k++)
      acerca((j0 + Math.floor(k / ancho)) * N + i0 + (k % ancho), suya[k] - ARENA);
  }
  for (const p of plazas) porCerca(p.x, p.y, p.r + 100, (k, s) => acerca(k, s - p.r - 2));

  // Far from every path, where most of the ground is, it is as long as it gets.
  const l = d.map((lejania, k) => {
    const s = lejania + ORILLAS[k];
    return Math.min(MANCHAS[k], s < 74 ? escalon(6, 74, s) : 1);
  });
  const corta = (k: number, largo: number): void => {
    if (largo < l[k]) l[k] = largo;
  };
  const alrededor = (x: number, y: number, r: number, borde: number): void =>
    porCerca(x, y, r + borde, (k, s) =>
      corta(k, s < r * 0.72 ? 0 : 0.12 + escalon(r, r + borde, s)),
    );
  for (const c of casas) alrededor(c.x, c.y, c.ancho * 0.62, 70);
  for (const o of OBRAS) alrededor(o.x, o.y, o.r * 0.86, 60);
  for (const { puntos } of losas)
    for (const p of puntos) porCerca(...p, 46, (k, s) => corta(k, 0.1 + escalon(16, 46, s)));
  return { d, l };
}
