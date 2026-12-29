/*
 * The sea. Its blue is six circles; what moves over it are the points of the net, that stay in their place of
 * the ball and only go in and out. Nothing is worked out for the water that is not in sight.
 */
import { azar } from '../../../drawings/azar';
import { TAU, escalon } from '../../../drawings/pincel';
import { CERCA, type Camara } from './camara';
import { ASTROS, type Astro } from './cielo';
import { MAR } from './colores';
import { lazoDe } from './contornos';
import { R, cruz, espiral, ir, mapa, mas, por, punto, unidad, vuelta } from './esfera';
import type { V3 } from './esfera';
import { CUANTOS, RED, deLaRed } from './red';
import type { Isla, Lazo, Lienzo, Mojon } from './tipos';
import type { Trazos } from './trazos';

/** The wind of the whole planet goes around this. */
export const EJE_DEL_VIENTO = unidad([0.3, 0.9, -0.25]);
const ANILLOS = [1, 0.992, 0.955, 0.89, 0.79, 0.62];
/** Wide stains of a lighter or a darker blue. */
const CORRIENTES: readonly { readonly lazo: Lazo; readonly oscura: boolean }[] = Array.from(
  { length: 110 },
  (_, k) => {
    const c = espiral(k, 110, 0.4),
      m = mapa(c, cruz(c, EJE_DEL_VIENTO)),
      l = 110 + azar(k * 3) * 210;
    const lazo = lazoDe(c, 26, (i) => {
      const w = (i / 26) * TAU,
        r = l * (1 + 0.2 * Math.sin(w * 3 + k) + 0.12 * Math.sin(w * 5 + k * 2));
      return m.p(Math.cos(w) * 0.36 * r, Math.sin(w) * r);
    });
    return { lazo, oscura: k % 5 < 3 };
  },
);
/** How far the eye can go before the points in sight are looked for again, in radians. */
const HOLGURA = 0.07;
const COLOR_DE_ONDA = ['#1d4a70', '#7fc0cc'],
  GRUESO = [0.0012, 0.0019, 0.0027];
export type Agua = ReturnType<typeof crearAgua>;

export function crearAgua({ cam, P, ver }: Camara, { aro, lazo }: Trazos) {
  // --- A stroke at one of every two points of the net. Next to each other they look combed -----------
  const puntas = new Float32Array(CUANTOS * 3);
  for (let k = 0; k < CUANTOS; k += 2) {
    const p = deLaRed(k),
      tuerce: V3 = [Math.sin(p[1] * 3), Math.sin(p[2] * 4), Math.sin(p[0] * 3)],
      t = unidad(cruz(p, unidad(mas(EJE_DEL_VIENTO, tuerce, 0.35)))),
      largo = 16 + azar(k * 0.9) * 46;
    puntas.set(ir(p, por(t, -1), largo), k * 3);
    puntas.set(ir(p, t, largo), k * 3 + 3);
  }
  const suerte = Float32Array.from({ length: CUANTOS }, (_, k) => azar(k * 0.37)),
    ritmo = Float32Array.from({ length: CUANTOS }, (_, k) => azar(k * 4.3)),
    tamano = Float32Array.from({ length: CUANTOS }, (_, k) => azar(k * 1.9));

  // --- The points that may be in sight, without the ones on land --------------------------------------
  let cerca = new Int32Array(0),
    desde: V3 = [0, 0, 0],
    hasta = 0,
    tierra: unknown = null;
  function buscar(mojones: ReadonlyMap<Isla, readonly Mojon[]>): void {
    const { u, caida } = cam;
    if (tierra === mojones && caida <= hasta && punto(u, desde) > Math.cos(HOLGURA)) return;
    tierra = mojones;
    desde = u;
    hasta = caida * 1.05;
    const secos = new Uint8Array(CUANTOS),
      cos = Math.cos(Math.min(Math.PI, hasta + HOLGURA)),
      q: number[] = [];
    for (const lista of mojones.values()) for (const { k } of lista) secos[k] = 1;
    for (let k = 0, j = 0; k < CUANTOS; k++, j += 3)
      if (!secos[k] && RED[j] * u[0] + RED[j + 1] * u[1] + RED[j + 2] * u[2] > cos) q.push(k);
    cerca = Int32Array.from(q);
  }

  // --- The light of each moon, that comes to us from the horizon --------------------------------------
  interface Reflejo {
    readonly astro: Astro;
    readonly dir: V3;
    readonly lado: V3;
    readonly q: number[];
  }
  function reflejos(rumbo: number): Reflejo[] {
    const { f, r } = cam;
    return ASTROS.flatMap((astro) => {
      const az = vuelta(astro.az + rumbo);
      if (!astro.brilla || Math.abs(az) > 1.25) return [];
      const co = Math.cos(az),
        si = Math.sin(az);
      return [{ astro, dir: mas(por(f, co), r, si), lado: mas(por(r, co), f, -si), q: [] }];
    });
  }
  function camino(c: Lienzo, { astro, dir, lado }: Reflejo, t: number): void {
    for (const [ancho, alfa] of [
      [0.95, 0.1],
      [0.42, 0.13],
    ]) {
      const izq: number[] = [],
        der: number[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = cam.caida * (1 - (i / 64) * 0.86),
          tiembla =
            1 +
            0.1 * Math.sin(i * 0.8 + t * 1.1) +
            0.06 * Math.sin(i * 1.3 - t * 1.6) +
            0.08 * Math.sin(i * 0.31),
          w = (130 - (96 * i) / 84) * escalon(64, 44, i) * ancho * astro.r * 6.4 * tiembla,
          medio = mas(por(cam.u, Math.cos(a)), dir, Math.sin(a));
        ver(mas(medio, lado, -w / R), 0);
        if (P.z > CERCA) izq.push(P.x, P.y);
        ver(mas(medio, lado, w / R), 0);
        if (P.z > CERCA) der.push(P.x, P.y);
      }
      if (izq.length < 8) continue;
      for (let i = der.length - 2; i >= 0; i -= 2) izq.push(der[i], der[i + 1]);
      c.beginPath();
      c.moveTo(izq[0], izq[1]);
      for (let i = 2; i < izq.length - 2; i += 2) {
        const [x, y, z, w] = [izq[i], izq[i + 1], izq[i + 2], izq[i + 3]];
        c.quadraticCurveTo(x, y, (x + z) / 2, (y + w) / 2);
      }
      c.closePath();
      c.fillStyle = astro.tono;
      c.globalAlpha = alfa * astro.brilla;
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** Strokes that grow and go out: thinner far away, and none of them at the horizon. */
  function ondas(c: Lienzo, t: number): void {
    const { u, W, H, foco, alto } = cam,
      hor = Math.cos(cam.caida * 0.975),
      lejano = alto > 1400,
      grupos: number[][] = [[], [], [], [], [], []];
    for (const k of cerca) {
      const fina = k % 4 === 2;
      if (k % 2 || (lejano && k % 8)) continue;
      const j = k * 3,
        x = RED[j],
        y = RED[j + 1],
        z = RED[j + 2];
      if (x * u[0] + y * u[1] + z * u[2] < hor) continue;
      const f = ritmo[k],
        fase = Math.sin(t * (0.5 + f * 0.5) + f * 40),
        vive = 0.5 + 0.5 * fase;
      if (vive < 0.12) continue;
      ver([x, y, z], 0);
      if (P.z < CERCA || (fina && P.z > 1050)) continue;
      if (P.x < -80 || P.x > W + 80 || P.y < -40 || P.y > H + 60) continue;
      const e = P.k,
        mx = P.x,
        my = P.y + fase * 2.4 * e;
      ver([puntas[j], puntas[j + 1], puntas[j + 2]], 0);
      const ax = P.x,
        ay = P.y;
      ver([puntas[j + 3], puntas[j + 4], puntas[j + 5]], 0);
      const grueso = fina || e < foco * 0.0009 ? 0 : e < foco * 0.0014 ? 1 : 2;
      grupos[(f > 0.6 ? 3 : 0) + grueso].push(
        mx + (ax - mx) * vive,
        my + (ay - my) * vive,
        mx * 2 - (ax + P.x) / 2,
        my * 2 - 4 * e - (ay + P.y) / 2,
        mx + (P.x - mx) * vive,
        my + (P.y - my) * vive,
      );
    }
    c.lineCap = 'round';
    grupos.forEach((g, k) => {
      c.beginPath();
      for (let i = 0; i < g.length; i += 6) {
        c.moveTo(g[i], g[i + 1]);
        c.quadraticCurveTo(g[i + 2], g[i + 3], g[i + 4], g[i + 5]);
      }
      const clara = k > 2 ? 1 : 0;
      c.strokeStyle = COLOR_DE_ONDA[clara];
      c.globalAlpha = clara ? 0.5 : 0.55;
      c.lineWidth = foco * GRUESO[k % 3];
      c.stroke();
    });
    c.globalAlpha = 1;
  }

  /** Bits of light: many on the road of a moon, and a few everywhere. */
  function chispas(c: Lienzo, t: number, lunas: readonly Reflejo[]): void {
    const { u, W, H } = cam,
      hor = Math.cos(cam.caida * 0.975),
      sueltas: number[] = [];
    for (const k of cerca) {
      const s = suerte[k],
        x = RED[k * 3],
        y = RED[k * 3 + 1],
        z = RED[k * 3 + 2];
      if (x * u[0] + y * u[1] + z * u[2] < hor) continue;
      let de: Reflejo | null = null,
        w = 0;
      for (const v of lunas) {
        const { dir, lado, astro } = v;
        if ((x * dir[0] + y * dir[1] + z * dir[2]) * R < 40) continue;
        const l = ((x * lado[0] + y * lado[1] + z * lado[2]) * R) / (900 * astro.r),
          // From here on it is less than what any of them asks for.
          q = l > 1.6 || l < -1.6 ? 0 : Math.exp(-l * l) * astro.brilla;
        if (q > s * 0.9 + 0.08) {
          de = v;
          w = q;
          break;
        }
      }
      if (!de && s <= 0.985) continue;
      const late = Math.sin(t * (1.3 + s * 2.2) + k);
      if (late < (de ? -0.35 : 0.4)) continue;
      ver([x, y, z], 0);
      if (P.z < CERCA || P.x < -20 || P.x > W + 20 || P.y > H + 20) continue;
      const largo =
          (3 + 6.5 * tamano[k]) *
          P.k *
          (0.55 + 0.45 * late) *
          (de ? 0.7 + w * 0.6 : 0.8) *
          (de && s < 0.3 ? 3.2 : 1),
        alto = Math.min(largo * 0.26, 2.6 * P.k),
        q = de?.q ?? sueltas;
      q.push(P.x, P.y, largo, alto);
      if (de)
        for (const j of [1, 2])
          q.push(
            P.x + (azar(k * 2.7 + j) - 0.5) * 74 * P.k,
            P.y + (azar(k * 3.3 + j) - 0.5) * 30 * P.k,
            largo * (0.75 - j * 0.2),
            alto * 0.7,
          );
    }
    for (const { q, astro } of lunas) rombos(c, q, astro.tono, 0.95);
    rombos(c, sueltas, MAR.espuma, 0.8);
  }

  return {
    /** The water, without what floats or moves on it. */
    fondo(c: Lienzo): void {
      const { caida, u } = cam;
      c.setTransform(1, 0, 0, 1, 0, 0);
      ANILLOS.forEach((k, i) => {
        c.beginPath();
        aro(c, caida * k);
        c.fillStyle = MAR.hondo[i];
        c.fill();
      });
      c.globalAlpha = 0.5;
      for (const oscura of [true, false]) {
        c.beginPath();
        for (const q of CORRIENTES)
          if (q.oscura === oscura && punto(q.lazo.c, u) > Math.cos(caida + q.lazo.radio / R))
            lazo(c, q.lazo);
        c.fillStyle = oscura ? MAR.oscuro : MAR.claro;
        c.fill();
      }
      c.globalAlpha = 1;
    },
    /** What moves on it. */
    luces(c: Lienzo, t: number, rumbo: number, mojones: ReadonlyMap<Isla, readonly Mojon[]>): void {
      const lunas = reflejos(rumbo);
      c.setTransform(1, 0, 0, 1, 0, 0);
      buscar(mojones);
      for (const l of lunas) camino(c, l, t);
      ondas(c, t);
      chispas(c, t, lunas);
    },
  };
}

function rombos(c: Lienzo, q: readonly number[], color: string, alfa: number): void {
  c.beginPath();
  for (let i = 0; i < q.length; i += 4) {
    const [x, y, l, a] = [q[i], q[i + 1], q[i + 2], q[i + 3]];
    c.moveTo(x - l, y);
    c.lineTo(x, y - a);
    c.lineTo(x + l, y);
    c.lineTo(x, y + a);
    c.closePath();
  }
  c.fillStyle = color;
  c.globalAlpha = alfa;
  c.fill();
  c.globalAlpha = 1;
}
