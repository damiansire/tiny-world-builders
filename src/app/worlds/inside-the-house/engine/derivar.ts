/* What nobody puts in a house: pure rules that turn what the hand wrote into everything else. */
import { limitar } from '../../../drawings/azar';
import { D, ESCALERA, mitadDe } from './casa';
import { TAMANOS, contorno, deSuelo, piesDe, seTocan } from './catalogo';
import type {
  Casa,
  Charco,
  Cosa,
  Cuarto,
  Escalera,
  Giro,
  Luz,
  Mueble,
  Oficio,
  Pies,
  Punto,
  Sombra,
  Tarea,
  Tubo,
  Ventana,
} from './tipos';

type Muebles = readonly Cosa<Mueble>[];
type Luces = readonly Cosa<Luz>[];
type Ventanas = readonly Cosa<Ventana>[];

// --- Stairs -----------------------------------------------------------------------------------------
/** What stands on the floor. A lamp can be one of these too: the stairs do not go through it. */
export const deLosQueApoyan = (puestos: Muebles, lamparas: Luces): readonly Cosa[] =>
  [...puestos, ...lamparas].filter(deSuelo);
/**
 * Each floor has its stairs in the first place that is free. They do not stand on the hole of the ones that come
 * from below, but when there is no other way: then they go one over the other.
 */
export function escalerasDe(casa: Casa, apoyados: readonly Cosa[]): readonly Escalera[] {
  const lugares = Array.from({ length: casa.pisos - 1 }, (_, p) => lugaresDe(casa, apoyados, p));
  const desde = (p: number, deAbajo?: Escalera): readonly Escalera[] | null => {
    if (p === lugares.length) return [];
    for (const e of lugares[p]) {
      if (deAbajo && e.x0 < deAbajo.x1 + 2 && e.x1 > deAbajo.x0 - 2) continue;
      const arriba = desde(p + 1, e);
      if (arriba) return [e, ...arriba];
    }
    return null;
  };
  return desde(0) ?? lugares.flatMap((l) => l.slice(0, 1));
}
/** The free stretches of the back wall, first the ones that are closest to one end of the house. */
function lugaresDe(casa: Casa, apoyados: readonly Cosa[], p: number): readonly Escalera[] {
  const m = mitadDe(casa) - 8,
    { largo, fondo } = ESCALERA,
    lado = p % 2 ? -1 : 1;
  // It takes the same floor below and above, where its hole is.
  const suelos = apoyados.filter((q) => q.piso === p || q.piso === p + 1).map((q) => piesDe(q));
  const libre = (x0: number): boolean =>
    !suelos.some((q) => seTocan(q, { x0, x1: x0 + largo, z0: D - fondo, z1: D }, 2));
  const sitios: number[] = [];
  for (let x = m; x - largo >= -m; x -= 12) sitios.push(x - largo, -x);
  return sitios
    .filter(libre)
    .sort((a, b) => (b - a) * lado)
    .map((x0) => ({ piso: p, x0, x1: x0 + largo, sube: x0 + largo / 2 > 0 ? 1 : -1 }));
}

// --- Light ------------------------------------------------------------------------------------------
/** How far the light of the star goes for each unit that it comes down: to the right, and to the front. */
const SOL = { x: 0.62, z: 0.78 };
/** Where the light that comes in at the height `y` of the back wall falls: X and Z on the floor. */
export const dondeCae = (x: number, y: number): Punto => [x + SOL.x * y, D - SOL.z * y];

/** Everything that lights a room. */
export function charcosDeLuz(
  vanos: Ventanas,
  lamparas: Luces,
  puestos: Muebles,
): readonly Charco[] {
  const alto = { colgante: () => 96, pie: () => 92, farol: (y: number) => y - 4, guirnalda: (y: number) => y }; // prettier-ignore
  return [
    ...vanos.map((v): Charco => ({ ...enEl(v), clase: 'ventana', y: v.y, z: D })),
    ...lamparas.map((l): Charco => ({
      ...enEl(l),
      clase: l.tipo,
      y: alto[l.tipo](l.y),
      z: TAMANOS[l.tipo].va === 'pared' ? D - 14 : l.z + 14,
    })),
    ...puestos
      .filter((m) => m.tipo === 'cocina')
      .map((m): Charco => ({ ...enEl(m), clase: 'fuego', y: 26, z: m.z })),
  ];
}
const enEl = (de: Cosa) => ({ de, piso: de.piso, x: de.x });

/** On the floor, each piece throws its shadow away from the lamp that is closest to it. */
export function sombrasDe(puestos: Muebles, charcos: readonly Charco[]): readonly Sombra[] {
  return puestos.filter(deSuelo).map((m) => {
    const pies = piesDe(m),
      alto = TAMANOS[m.tipo].h,
      medio = (pies.z0 + pies.z1) / 2;
    const [cerca] = charcos
      .filter((c) => c.piso === m.piso && c.clase !== 'ventana' && c.de.id !== m.id)
      .map((c) => ({
        dx: m.x - c.x,
        dz: medio - c.z,
        y: c.y,
        lejos: Math.hypot(m.x - c.x, medio - c.z),
      }))
      .sort((a, b) => a.lejos - b.lejos);
    // With nothing on, what little there is comes from the star.
    if (!cerca) return { de: m.id, piso: m.piso, pies, dx: SOL.x * 12, dz: -SOL.z * 12, alto };
    const largo = limitar((alto * cerca.lejos) / Math.max(30, cerca.y), 8, 58) / (cerca.lejos || 1);
    return { de: m.id, piso: m.piso, pies, dx: cerca.dx * largo, dz: cerca.dz * largo, alto };
  });
}
/** From outside, a floor is lit when somebody left something on: how many things, in each floor. */
export const pisosConLuz = (casa: Casa, charcos: readonly Charco[]): readonly number[] =>
  Array.from(
    { length: casa.pisos },
    (_, p) => charcos.filter((c) => c.piso === p && c.clase !== 'ventana').length,
  );

// --- What the furniture does ------------------------------------------------------------------------
const SOBRE_LA_COCINA = 64;
/** The pipe of a stove goes up through every floor over it, to the roof. */
export const tubosDe = (casa: Casa, puestos: Muebles): readonly Tubo[] =>
  puestos
    .filter((m) => m.tipo === 'cocina')
    .flatMap((m) =>
      Array.from({ length: casa.pisos - m.piso }, (_, k) => ({
        piso: m.piso + k,
        x: m.x + 22,
        z: m.z + 30,
        desde: k ? 0 : SOBRE_LA_COCINA,
      })),
    );

const CON_SILLA: readonly Mueble[] = ['mesa', 'escritorio', 'banco'];
/** A chair turns to the closest table, desk or bench. */
export function giroDe(silla: Cosa, puestos: Muebles): Giro {
  const [mesa] = puestos
    .filter((m) => m.piso === silla.piso && CON_SILLA.includes(m.tipo))
    .map((m) => ({ dx: m.x - silla.x, dz: m.z + 6 - silla.z, w: TAMANOS[m.tipo].w }))
    .sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz));
  if (!mesa || Math.hypot(mesa.dx, mesa.dz) >= 130) return 'frente';
  if (Math.abs(mesa.dx) > mesa.w / 2 - 4) return mesa.dx > 0 ? 'der' : 'izq';
  return mesa.dz > 0 ? 'espalda' : 'frente';
}
export const haciaLaMesa = (puestos: Muebles): ReadonlyMap<number, Giro> =>
  new Map(puestos.filter((m) => m.tipo === 'silla').map((s) => [s.id, giroDe(s, puestos)]));

/** The plants that flower: the ones that have the light of a window. */
export const conSol = (puestos: Muebles, charcos: readonly Charco[]): ReadonlySet<number> =>
  new Set(
    puestos
      .filter((m) => m.tipo === 'planta' && charcos.some((c) => leDaElSol(m, c)))
      .map((m) => m.id),
  );
function leDaElSol(m: Cosa, c: Charco): boolean {
  if (c.clase !== 'ventana' || c.piso !== m.piso) return false;
  if (Math.abs(m.x - c.x) < 54) return true;
  const { x0, x1, z0, z1 } = manchaDeSol(c);
  return m.x > x0 - 16 && m.x < x1 + 16 && m.z + 30 > z0 && m.z < z1;
}
/** What the light of a window covers of the floor. */
function manchaDeSol({ de, x, y }: Charco): Pies {
  const cae = contorno((de as Cosa<Ventana>).tipo).map(([a, b]) => dondeCae(x + a, y + b)),
    xs = cae.map((q) => q[0]),
    zs = cae.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

// --- What a house is for ----------------------------------------------------------------------------
type Hay = (tipo: Mueble) => number;
/** The first one that is true: the ones that say more go first. */
const CUARTOS: readonly (readonly [Cuarto, (hay: Hay) => boolean])[] = [
  ['cocina', (hay) => hay('cocina') > 0],
  ['dormitorio', (hay) => hay('cama') > 0],
  ['taller', (hay) => hay('banco') > 0],
  ['biblioteca', (hay) => hay('estante') > 1],
  ['invernadero', (hay) => hay('planta') > 2],
  ['comedor', (hay) => hay('mesa') > 0 && hay('silla') > 0],
  ['estudio', (hay) => hay('escritorio') > 0],
  ['sala', (hay) => hay('sillon') + hay('mesa') + hay('estante') > 0],
];
/** Nobody writes what a room is: it is told by what is in it. */
export const nombresDe = (casa: Casa, puestos: Muebles): readonly Cuarto[] =>
  Array.from({ length: casa.pisos }, (_, p) => {
    const hay: Hay = (tipo) => puestos.filter((m) => m.piso === p && m.tipo === tipo).length;
    return CUARTOS.find(([, vale]) => vale(hay))?.[0] ?? 'vacio';
  });

/** What who lives there finds to do, and where it stands to do it. */
export function tareasDe(puestos: Muebles, lamparas: Luces, vanos: Ventanas): readonly Tarea[] {
  const tareas = puestos.map((m) => tareaCon(m, lamparas)).filter((t) => t !== null);
  if (tareas.length) return tareas;
  // With nothing else to do, there is always a window.
  return vanos.map((v) => ({ que: 'mira', de: v.id, piso: v.piso, x: v.x, z: 84, mira: 0 }));
}
function tareaCon(m: Cosa<Mueble>, lamparas: Luces): Tarea | null {
  const en = (que: Oficio, x: number, z: number, mira = 0): Tarea => ({
    que,
    de: m.id,
    piso: m.piso,
    x: m.x + x,
    z: Math.max(0, m.z + z),
    mira,
  });
  /** To the middle of the room, where there is more place to stand. */
  const alMedio = m.x > 0 ? -1 : 1;
  switch (m.tipo) {
    case 'cama':
      return en('duerme', -30, 0);
    case 'cocina':
      return en('cocina', alMedio * (TAMANOS.cocina.w / 2 + 20), -8, -alMedio);
    case 'estante':
      return conLuz(m, lamparas) ? en('lee', 8, -34) : null;
    case 'banco':
      return en('arregla', 18, -26);
    case 'escritorio':
      return en('escribe', -26, -26);
    case 'planta':
      return en('riega', alMedio * 42, m.z < 14 ? 8 - m.z : -6, -alMedio);
    case 'sillon':
      return en('descansa', 0, 0);
    default:
      return null;
  }
}
/** To read, there has to be a lamp close to the books. */
const conLuz = (m: Cosa, lamparas: Luces): boolean =>
  lamparas.some((l) => l.piso === m.piso && Math.abs(l.x - m.x) < 200);
