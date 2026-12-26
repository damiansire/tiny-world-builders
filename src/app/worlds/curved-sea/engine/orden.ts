/*
 * From far to near: that is the order of everything that stands. A terrace goes by its farthest place, so that what
 * is on it comes later. But it is wide: it may have a part that is nearer than a house and hides its foot, and that
 * part is painted already. So the house is painted only over the skyline of that part.
 */
import { limitar } from '../../../drawings/azar';
import { CERCA, type Camara } from './camara';
import { R, mas, por, punto, vuelta, type V3 } from './esfera';
import type { Hojas } from './hojas';
import { FILO_ARRIBA } from './isla';
import type { Lienzo, Pieza } from './tipos';

/** Something that stands: where, how high its foot is, how far it goes to each side and how tall it is. */
export interface Pie {
  readonly p: V3;
  readonly alto: number;
  readonly ancho: number;
  readonly sube: number;
}
/** Something to be painted, and how near it is: `punto(p, u)`. A hill may hide the foot of what has a `pie`. */
export interface Turno {
  readonly clave: number;
  readonly pie?: Pie;
  pintar(c: Lienzo): void;
}
/** A terrace on this side: its farthest place, its nearest one, and how high its top is. */
export interface Terraza {
  readonly pieza: Pieza;
  readonly lejos: number;
  readonly cerca: number;
  readonly h1: number;
}
/** Some places of a line, one after the other, the one before them, and which way they are: most are never looked at. */
interface Tira {
  readonly de: number;
  readonly a: number;
  readonly antes: number;
  readonly az: number;
  readonly abre: number;
}
/** The same as the eye has it: which way it is, how wide, and where its lines are kept once somebody asks. */
interface Vista extends Terraza {
  readonly az: number;
  readonly abre: number;
  tiras: Tira[] | null;
}
/** Of what is this small, in pixels, all of it is painted or nothing. */
const CHICO = 30;
/** Of what hides less than this part of something, nobody would know. */
const SE_NOTA = 0.07;
/** The pictures go down a bit under their foot, and lean. */
const BAJO = 48,
  SE_INCLINA = 1.3;
/** How many times its size goes what comes out of it: smoke, light. */
const LO_SUYO = 4;
/** In how many columns something is looked at, at most, and how wide each one is, in pixels. */
const COLUMNAS = 33,
  ANCHA = 5;
/** This far toward the eye, in units, is where the ground in front of something is looked for. */
const UN_PASO = 40;
/** The places of each piece of a line. */
const TRAMO = 16;
/** The eye that moves less than this, in thousands of a pixel or of a unit, is still. */
const NADA = 1e-6;
/** Who moves on the same place is as near as before: up to some units, over the ball. */
const CASI = 9 / R;

/** From where to where something is looked at: which way it is and how far, half of it as an angle and in units. */
interface Donde {
  readonly az: number;
  readonly ro: number;
  readonly abre: number;
  readonly w: number;
  /** Its columns. */
  readonly n: number;
}
/** What the terraces hide of something: how much, from 0 to 1, and how high over its foot in each of `n` columns. */
interface Corte {
  readonly clave: number;
  readonly pie: Pie;
  readonly n: number;
  readonly cuanto: number;
  readonly sube: readonly number[];
}
/** Where a column is, from -1 to 1. */
const columna = (i: number, n: number): number => (n > 1 ? (2 * i) / (n - 1) - 1 : 0);

export function crearOrden({ cam, P, ver, parado }: Camara, { pararse }: Hojas) {
  // Which way each place of a line is from the eye, and how far: the sine of the angle over the ball.
  const AZ: number[] = [],
    RO: number[] = [];
  let usados = 0;
  /** Where the lines of a terrace go across the columns of what is being painted. */
  const cruces: number[] = [];
  /** The highest that the terraces get on each column, in pixels. */
  const Y = new Float32Array(COLUMNAS),
    dentro = new Uint8Array(COLUMNAS),
    borde = new Float64Array(COLUMNAS);

  /** The place that is that way from the eye, and that far. */
  const lugar = (d: number, az: number): V3 =>
    mas(mas(por(cam.u, Math.sqrt(1 - d * d)), cam.f, d * Math.cos(az)), cam.r, d * Math.sin(az));
  const mirar = (t: Terraza): Vista => {
    const [{ c, radio }] = t.pieza,
      a = punto(c, cam.f),
      b = punto(c, cam.r),
      ro = Math.hypot(a, b),
      s = Math.sin(radio / R);
    return { ...t, az: Math.atan2(b, a), abre: ro > s ? Math.asin(s / ro) : Math.PI, tiras: null };
  };
  function tira(de: number, a: number, antes: number): Tira {
    let menor = 0,
      mayor = 0;
    for (let j = de; j < a; j++) {
      const d = vuelta(AZ[j] - AZ[antes]);
      menor = Math.min(menor, d);
      mayor = Math.max(mayor, d);
    }
    // It goes around the eye.
    const abre = mayor - menor > 2 ? Math.PI : (mayor - menor) / 2;
    return { de, a, antes, az: AZ[antes] + (menor + mayor) / 2, abre };
  }
  /** Its lines, as the eye has them: once for each look, for all that stands behind. */
  function tender(pieza: Pieza): Tira[] {
    const { f, r } = cam;
    return pieza.flatMap(({ P: L, n }) => {
      const de = usados;
      for (let j = 0; j < n * 3; j += 3) {
        const a = L[j] * f[0] + L[j + 1] * f[1] + L[j + 2] * f[2],
          b = L[j] * r[0] + L[j + 1] * r[1] + L[j + 2] * r[2];
        AZ[usados] = Math.atan2(b, a);
        RO[usados++] = Math.sqrt(a * a + b * b);
      }
      return Array.from({ length: Math.ceil(n / TRAMO) }, (_, i) =>
        tira(
          de + i * TRAMO,
          Math.min(usados, de + (i + 1) * TRAMO),
          i ? de + i * TRAMO - 1 : usados - 1,
        ),
      );
    });
  }
  /** Leaves in `cruces` each column that a line goes across, and how far it does. */
  function cruzar({ de, a, antes: previo, ...t }: Tira, { az, abre, n }: Donde): void {
    if (Math.abs(vuelta(t.az - az)) > t.abre + abre) return;
    const paso = n > 1 ? (2 * abre) / (n - 1) : 1,
      desde = n > 1 ? -abre : 0,
      mira = (j: number): number => {
        const d = AZ[j] - az;
        return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d;
      };
    let d0 = mira(previo);
    for (let j = de, i = previo; j < a; i = j++) {
      const d1 = mira(j),
        menor = Math.min(d0, d1),
        mayor = Math.max(d0, d1),
        antes = d0;
      d0 = d1;
      if (mayor < -abre || menor > abre || mayor - menor > 1) continue;
      for (let k = Math.max(0, Math.floor((menor - desde) / paso)); k < n; k++) {
        const c = desde + k * paso;
        if (c >= mayor) break;
        if (c >= menor) cruces.push(k, RO[i] + ((RO[j] - RO[i]) * (c - antes)) / (d1 - antes));
      }
    }
  }

  /** Where the top of a terrace begins on each column, in front of what stands `ro` away, `w` units to each side. */
  function subir(h: number, { az, ro, abre, w, n }: Donde): void {
    const giro = (i: number) => (n > 1 ? (i * 2 * abre) / (n - 1) - abre : 0),
      plano = (i: number) => ro / Math.cos(giro(i)),
      // How much of that sine one unit is.
      uno = Math.sqrt(1 - ro * ro) / R;
    dentro.fill(0);
    borde.fill(0);
    let junto = 0;
    for (let q = 0; q < cruces.length; q += 2)
      if (cruces[q + 1] > plano(cruces[q])) dentro[cruces[q]] ^= 1;
    for (let i = 0; i < n; i++) junto += (dentro[i] * 2 * w) / n;
    // What has a slope at its side is built against it, and the slope would come out of the middle of its wall:
    // the wider it is there, the farther in front it has to be to hide something.
    const hasta = (i: number) => plano(i) - 2 * junto * uno;
    dentro.fill(0);
    for (let q = 0; q < cruces.length; q += 2) {
      const [i, d] = [cruces[q], cruces[q + 1]];
      if (d > hasta(i)) dentro[i] ^= 1;
      else borde[i] = Math.max(borde[i], d + FILO_ARRIBA * uno);
    }
    for (let i = 0; i < n; i++) {
      const d = dentro[i] ? hasta(i) : borde[i];
      if (d <= 0) continue;
      ver(lugar(d, az + giro(i)), h);
      if (P.z > CERCA) Y[i] = Math.min(Y[i], P.y);
    }
  }
  /**
   * Whether what is between something and the eye is under it on the screen. From high above, what stands next to the
   * place under the eye has it at a side, or over its roof: its picture stands up all the same, and nothing hides it.
   */
  function deFrente({ p, alto }: Pie, az: number, ro: number, ang: number): boolean {
    const d = ro - UN_PASO / R;
    if (d <= 0) return false;
    ver(p, alto);
    const { x, y } = P;
    ver(lugar(d, az), alto);
    const s = Math.sin(ang),
      k = Math.cos(ang);
    return (P.y - y) * k - (P.x - x) * s > Math.abs((P.x - x) * k + (P.y - y) * s);
  }
  function tapan(pie: Pie, clave: number): Corte {
    const { p, alto } = pie,
      a = punto(p, cam.f),
      b = punto(p, cam.r),
      ro = Math.hypot(a, b),
      az = Math.atan2(b, a),
      w = pie.ancho * SE_INCLINA,
      abre = Math.atan(w / (R * ro)),
      nada: Corte = { clave, pie, n: 0, cuanto: 0, sube: [] };
    let donde: Donde | null = null,
      ang = 0;
    for (const t of vistas) {
      if (t.lejos >= clave || t.cerca <= clave || t.h1 <= alto + 1) continue;
      if (Math.abs(vuelta(t.az - az)) > t.abre + abre) continue;
      if (!donde) {
        ang = parado(p, alto);
        if (!deFrente(pie, az, ro, ang)) return nada;
        ver(p, alto);
        const n = Math.ceil((2 * w * P.k) / ANCHA) + 1;
        donde = { az, ro, abre, w, n: pie.sube * P.k < CHICO ? 1 : limitar(n, 5, COLUMNAS) };
        Y.fill(Infinity);
      }
      t.tiras ??= tender(t.pieza);
      cruces.length = 0;
      for (const q of t.tiras) cruzar(q, donde);
      if (cruces.length) subir(t.h1, donde);
    }
    if (!donde) return nada;
    const { n } = donde;
    ver(p, alto);
    // Its columns lean with its picture: a straight one would leave a piece of it under what is hidden.
    const sube = Array.from(
        { length: n },
        (_, i) => (P.y - Y[i]) / (P.k * Math.cos(ang)) + columna(i, n) * w * Math.tan(ang),
      ),
      cuanto = sube.reduce((son, y) => son + limitar(y / pie.sube, 0, 1) / n, 0);
    return { clave, pie, n, cuanto, sube };
  }

  let vistas: readonly Vista[] = [],
    ojo: readonly number[] = [],
    /** What is known of what stands on each place. A house and who lives there are on the same one. */
    hechos = new WeakMap<V3, Corte[]>();
  /** Neither the eye nor the hills have to change for what is known to be true. */
  function mirarDeNuevo(terrazas: readonly Terraza[]): void {
    const { u, f, alto, cab, vuelca, foco, cx, cy } = cam,
      ahora = [...u, ...f, cab, vuelca, ...[alto, foco, cx, cy].map((v) => v / 1000)];
    if (
      ojo.length &&
      ahora.every((v, i) => Math.abs(v - ojo[i]) < NADA) &&
      terrazas.length === vistas.length &&
      terrazas.every(({ pieza }, i) => pieza === vistas[i].pieza)
    )
      return;
    ojo = ahora;
    vistas = terrazas.map(mirar);
    usados = 0;
    hechos = new WeakMap();
  }
  function corteDe(pie: Pie, clave: number): Corte {
    const { p, alto, ancho, sube } = pie,
      suyos = hechos.get(p) ?? [],
      ya = suyos.find(
        ({ clave: k, pie: o }) =>
          Math.abs(k - clave) < CASI && o.alto === alto && o.ancho === ancho && o.sube === sube,
      );
    if (ya) return ya;
    const corte = tapan(pie, clave);
    // Who jumps on the same place is another one each time.
    hechos.set(p, [corte, ...suyos.slice(0, 2)]);
    return corte;
  }

  /** For the terraces of a frame, how to paint each thing. */
  return (terrazas: readonly Terraza[]) => {
    mirarDeNuevo(terrazas);
    return (c: Lienzo, { clave, pie, pintar }: Turno): void => {
      if (!pie) return pintar(c);
      const { n, cuanto, sube } = corteDe(pie, clave);
      if (cuanto < SE_NOTA) return pintar(c);
      if (n === 1) {
        if (cuanto < 0.5) pintar(c);
        return;
      }
      const ang = parado(pie.p, pie.alto),
        w = pie.ancho * SE_INCLINA;
      c.save();
      pararse(c, { x: P.x, y: P.y, ang, ex: P.k, ey: P.k });
      c.beginPath();
      c.moveTo(-w * LO_SUYO, -pie.sube * LO_SUYO);
      c.lineTo(-w * LO_SUYO, BAJO);
      c.lineTo(-w, BAJO);
      for (let i = 0; i < n; i++) c.lineTo(columna(i, n) * w, Math.min(BAJO, -sube[i]));
      c.lineTo(w, BAJO);
      c.lineTo(w * LO_SUYO, BAJO);
      c.lineTo(w * LO_SUYO, -pie.sube * LO_SUYO);
      c.clip();
      pintar(c);
      c.restore();
    };
  };
}
