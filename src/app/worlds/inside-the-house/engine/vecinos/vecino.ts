/*
 * Who lives in each house, and how it moves. It never walks in a straight line: it goes along the front of the
 * room, where nothing is in its way, and leaves that line only to reach its task or the stairs.
 */
import { azar, limitar } from '../../../../drawings/azar';
import { D, ESCALERA, mitadDe } from '../casa';
import type { Hogar } from '../mundo';
import type { Escalera, Oficio, Tarea } from '../tipos';

/** In units of the house for each second. */
const RAPIDEZ = 96,
  /** So many times faster, to what somebody just put for it. */
  CORRE = 2.2;
/** The line at the front, and the one in front of the stairs. */
const PASILLO = 18,
  AL_PIE = D - ESCALERA.fondo - 3,
  /** Half of it, against a wall. */
  ORILLA = 23;

interface Paso {
  readonly x: number;
  readonly z: number;
  /** This one goes along the stairs. */
  readonly por?: { readonly escalera: Escalera; readonly sube: 1 | -1 };
}
export interface Vecino {
  readonly cual: number;
  piso: number;
  x: number;
  z: number;
  /** Where it looks: -1 left, 1 right. */
  mira: number;
  /** How fast it goes to a side: with its sign, and 0 when it is still. */
  rapidez: number;
  /** While it is on the stairs: how high, from 0 to 1, over the floor `piso` where they begin. */
  altura: number | null;
  tarea: Tarea | null;
  ruta: readonly Paso[];
  corre: boolean;
}
type Reglas = Pick<Hogar, 'casa' | 'tareas' | 'escaleras'>;

export function crearVecino(hogar: Reglas) {
  const v: Vecino = {
    cual: hogar.casa().vive,
    piso: 0,
    x: 0,
    z: PASILLO,
    mira: 0,
    rapidez: 0,
    altura: null,
    tarea: null,
    ruta: [],
    corre: false,
  };
  let casa = hogar.casa(),
    vuelta = 0,
    quiere: number | null = null,
    /** Until when it does what it is doing. It is not known until it arrives. */
    hasta: number | null = 0;

  function ir(tarea: Tarea | null, x = 0): void {
    v.tarea = tarea;
    v.ruta = tarea ? rutaHasta(v, tarea, hogar.escaleras()) : [{ x, z: PASILLO }];
    hasta = null;
  }
  /** What was new goes first. Then, the kitchen; and after that, anything but the same again. */
  function elegir(tareas: readonly Tarea[]): void {
    const nueva = tareas.find((q) => q.de === quiere),
      otras = tareas.filter((q) => !esLaMisma(q, v.tarea)),
      primera = vuelta === 0 && tareas.find((q) => q.que === 'cocina');
    quiere = null;
    v.corre = !!nueva;
    vuelta++;
    const cual = Math.floor(azar(v.cual + vuelta * 5.3) * otras.length);
    ir(nueva ?? (primera || otras[cual]) ?? null, (azar(vuelta) - 0.5) * 300);
  }
  /** Narrower, the walls come in, and the stairs with them: it goes on from where it can be. */
  function entrar(): void {
    if (casa === hogar.casa() || v.altura !== null) return;
    casa = hogar.casa();
    // What it is using is in its place.
    if (v.tarea && !v.ruta.length) return;
    const borde = mitadDe(casa) - ORILLA;
    v.x = limitar(v.x, -borde, borde);
    if (v.tarea) ir(v.tarea);
  }
  /** Its furniture was moved, or taken away, or the whole floor went away under it. */
  function ponerseAlDia(tareas: readonly Tarea[]): void {
    if (v.piso >= hogar.casa().pisos || (v.altura !== null && !sigue(v.ruta[0]))) {
      Object.assign(v, { piso: Math.min(v.piso, hogar.casa().pisos - 1), z: PASILLO, altura: null, tarea: null, ruta: [] }); // prettier-ignore
      hasta = 0;
    }
    if (!v.tarea) return;
    const hoy = tareas.find((q) => esLaMisma(q, v.tarea));
    if (!hoy) {
      v.tarea = null;
      // On the stairs, only what is left of them.
      v.ruta = v.altura === null ? [] : v.ruta.slice(0, 1);
      hasta = 0;
    } else if (
      hoy.x !== v.tarea.x ||
      hoy.z !== v.tarea.z ||
      hoy.piso !== v.tarea.piso ||
      !v.ruta.every(sigue)
    ) {
      // On the stairs, it first gets to the end of them.
      if (v.altura === null) ir(hoy);
    } else v.tarea = hoy;
  }
  /** The stairs of a step are still there: they go away from the furniture. */
  const sigue = ({ por }: Paso): boolean =>
    !por ||
    hogar.escaleras().some(({ piso, x0, sube }) => piso === por.escalera.piso && x0 === por.escalera.x0 && sube === por.escalera.sube); // prettier-ignore

  /** What there is to do, without the piece that is in the hand. */
  const loQueHay = (enLaMano: number | null): readonly Tarea[] =>
    hogar.tareas().filter((q) => q.de !== enLaMano);

  return {
    v,
    /** Somebody put this for it. */
    querer(id: number): void {
      quiere = id;
    },
    mover(t: number, dt: number, enLaMano: number | null = null): void {
      const tareas = loQueHay(enLaMano);
      ponerseAlDia(tareas);
      entrar();
      const seCanso = !v.ruta.length && hasta !== null && t > hasta;
      if (v.altura === null && (seCanso || tareas.some((q) => q.de === quiere))) elegir(tareas);
      v.rapidez = 0;
      const [meta] = v.ruta;
      if (!meta) {
        hasta ??= t + 8 + azar(vuelta) * 5;
        v.mira += ((v.tarea?.mira ?? 0) - v.mira) * Math.min(1, dt * 6);
        return;
      }
      caminar(v, meta, dt);
    },
    /** With no time for it to walk: it is already there. */
    llegar(enLaMano: number | null = null): void {
      const tareas = loQueHay(enLaMano);
      ponerseAlDia(tareas);
      if (!v.tarea || tareas.some((q) => q.de === quiere)) elegir(tareas);
      if (!v.tarea) return;
      const { piso, x, z, mira } = v.tarea;
      Object.assign(v, { piso, x, z, mira, altura: null, ruta: [] });
    },
  };
}
const esLaMisma = (a: Tarea, b: Tarea | null): boolean => a.de === b?.de && a.que === b.que;

/** To the front, from stairs to stairs until the floor of the task, and there. */
function rutaHasta(v: Vecino, tarea: Tarea, escaleras: readonly Escalera[]): readonly Paso[] {
  const ruta: Paso[] = [{ x: v.x, z: PASILLO }];
  let piso = v.piso;
  while (piso !== tarea.piso) {
    const sube = tarea.piso > piso ? 1 : -1,
      escalera = escaleras.find((e) => e.piso === (sube > 0 ? piso : piso - 1));
    if (!escalera) break;
    const { x0, x1, sube: lado } = escalera,
      puntas = lado > 0 ? [x0 - 14, x1 - 12] : [x1 + 14, x0 + 12],
      [a, b] = sube > 0 ? puntas : [...puntas].reverse();
    ruta.push({ x: a, z: PASILLO }, { x: a, z: AL_PIE }, { x: b, z: AL_PIE, por: { escalera, sube } }, { x: b, z: PASILLO }); // prettier-ignore
    piso += sube;
  }
  ruta.push({ x: tarea.x, z: PASILLO }, { x: tarea.x, z: tarea.z });
  return ruta;
}
function caminar(v: Vecino, meta: Paso, dt: number): void {
  const dx = meta.x - v.x,
    dz = meta.z - v.z,
    falta = Math.hypot(dx, dz),
    da = RAPIDEZ * (v.corre ? CORRE : 1) * dt,
    { por } = meta;
  // Going down, the floor where the stairs begin is the one of below.
  if (por && v.altura === null) {
    v.piso = por.escalera.piso;
    v.altura = por.sube > 0 ? 0 : 1;
  }
  if (falta <= da) {
    v.x = meta.x;
    v.z = meta.z;
    v.ruta = v.ruta.slice(1);
    if (!por) return;
    if (por.sube > 0) v.piso++;
    v.altura = null;
    return;
  }
  v.x += (dx / falta) * da;
  v.z += (dz / falta) * da;
  v.rapidez = dx / falta;
  v.mira += (Math.sign(Math.round(dx)) - v.mira) * Math.min(1, dt * 8);
  if (!por) return;
  const { x0, x1, sube: lado } = por.escalera,
    [abajo, arriba] = lado > 0 ? [x0 - 14, x1 - 12] : [x1 + 14, x0 + 12];
  v.altura = (v.x - abajo) / (arriba - abajo);
}
export const haciendo = (v: Vecino): Oficio | null => (v.ruta.length ? null : (v.tarea?.que ?? null)); // prettier-ignore
