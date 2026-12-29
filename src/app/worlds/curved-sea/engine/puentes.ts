/* What a path builds by itself: bridges, piers, stones across narrow water, and stairs. */
import { azar, limitar } from '../../../drawings/azar';
import { TAU, TINTA, figura, poligono, salePasado } from '../../../drawings/pincel';
import { CERCA, type Camara } from './camara';
import { MADERA, MAR } from './colores';
import { R, cruz, ir, mas, mezcla, por, punto, unidad, type V3 } from './esfera';
import { ANCHO } from './partir';
import type { Tiempos } from './tiempos';
import type { Escalera, Lienzo, SobreAgua } from './tipos';
import type { Trazos } from './trazos';

/** A pixel, and how many of them a unit is there. */
type Pixel = readonly [x: number, y: number, k: number];
const xy = ([x, y]: Pixel): [number, number] => [x, y];
/** Half of a bridge and of a pier. */
const DE_PUENTE = 21,
  DE_MUELLE = 19;
export const anchoDe = (o: SobreAgua): number => (o.tipo === 'puente' ? DE_PUENTE : DE_MUELLE);
/** A bridge that is longer than this stands on posts. */
const LARGO = 330;
/** Stairs: how many steps, how deep each one is, and where the first one is. */
const PELDANOS = 6,
  HUELLA = 8.4,
  PRIMERO = -34;
/** Each part of what crosses the horizon goes a bit past it, so that no board is missing between the two. */
const PASADO = 0.004;
export type Puentes = ReturnType<typeof crearPuentes>;

export function crearPuentes(
  { cam, P, ver, achate, deEsteLado }: Camara,
  { franja }: Trazos,
  tiempos: Tiempos,
) {
  /** The side of a walk that is nearer to us. */
  const cercano = (p: V3, l: V3): 1 | -1 =>
    punto(ir(p, l, 20), cam.u) > punto(ir(p, por(l, -1), 20), cam.u) ? 1 : -1;

  function pasarela(c: Lienzo, o: SobreAgua, deAca: boolean): void {
    const { pasos, h, tipo, largo } = o,
      esPuente = tipo === 'puente',
      w = anchoDe(o),
      medio = pasos[pasos.length >> 1],
      cerca = cercano(medio.p, medio.l),
      nace = Math.min(1, tiempos.edad(o.id) * 2.6),
      hasta = Math.max(2, Math.ceil(pasos.length * nace));
    /** A place of the walk, `a` units to its side; null when it is not in the part that is painted. */
    function en(i: number, a: number, alto: number): Pixel | null {
      ver(mas(pasos[i].p, pasos[i].l, a / R), alto);
      const esta = deAca ? P.c > cam.hor - PASADO : P.c < cam.hor + PASADO;
      return P.z > CERCA && esta ? [P.x, P.y, P.k] : null;
    }
    function postes(s: number): void {
      const cada = esPuente ? 9 : 3;
      if (esPuente && largo <= LARGO) return;
      for (let i = esPuente ? 5 : 1; i < hasta - (esPuente ? 3 : 0); i += cada) {
        const a = en(i, s * w * 0.92, h[i] + (esPuente ? 0 : 7)),
          z = en(i, s * w * 0.92, -3);
        if (!a || !z) continue;
        const [, , k] = a;
        c.lineCap = 'round';
        for (const [ancho, color] of [
          [8, TINTA],
          [4.6, MADERA.oscura],
        ] as const) {
          c.strokeStyle = color;
          c.lineWidth = ancho * k;
          c.beginPath();
          c.moveTo(...xy(a));
          c.lineTo(...xy(z));
          c.stroke();
        }
        c.strokeStyle = MAR.espuma;
        c.lineWidth = 1.6 * k;
        c.beginPath();
        c.ellipse(z[0], z[1], 8 * k, 3.4 * k, 0, 0, TAU);
        c.stroke();
      }
    }
    function baranda(s: number): void {
      c.lineCap = 'round';
      for (const [ancho, color] of [
        [6.4, TINTA],
        [3.2, MADERA.baranda],
      ] as const) {
        c.strokeStyle = color;
        c.beginPath();
        let sigue = false;
        for (let i = 0; i < hasta; i++) {
          const a = en(i, s * w, h[i] + 17);
          if (a) {
            c.lineWidth = ancho * a[2];
            if (sigue) c.lineTo(...xy(a));
            else c.moveTo(...xy(a));
          }
          sigue = !!a;
        }
        for (let i = 0; i < hasta; i += 3) {
          const a = en(i, s * w, h[i] + 19),
            z = en(i, s * w, h[i]);
          if (!a || !z) continue;
          c.moveTo(...xy(a));
          c.lineTo(...xy(z));
        }
        c.stroke();
      }
    }
    function tablas(): void {
      const izq: Pixel[] = [],
        der: Pixel[] = [],
        abajo: Pixel[] = [];
      for (let i = 0; i < hasta; i++) {
        const a = en(i, w, h[i]),
          b = en(i, -w, h[i]),
          z = en(i, cerca * w, h[i] - 9);
        if (!a || !b || !z) continue;
        izq.push(a);
        der.push(b);
        abajo.push(z);
      }
      if (izq.length < 2) return;
      const [canto, otro] = cerca > 0 ? [izq, der] : [der, izq],
        e = izq[izq.length >> 1][2];
      poligono(c, [...canto, ...abajo.toReversed()].map(xy));
      figura(c, MADERA.oscura, 2.6 * e);
      poligono(c, [...izq, ...der.toReversed()].map(xy));
      figura(c, MADERA.media, 2.6 * e);
      c.beginPath();
      for (let i = 0; i < izq.length - 1; i++)
        for (const t of [0, 0.5]) {
          c.moveTo(...entre(izq[i], izq[i + 1], t));
          c.lineTo(...entre(der[i], der[i + 1], t));
        }
      c.strokeStyle = 'rgba(90, 52, 48, 0.55)';
      c.lineWidth = 1.5 * e;
      c.stroke();
      c.beginPath();
      otro.forEach((q, i) => c.lineTo(...entre(q, canto[i], 0.2)));
      c.strokeStyle = 'rgba(255, 236, 196, 0.5)';
      c.lineWidth = 5 * e;
      c.stroke();
    }
    function lado(s: number): void {
      postes(s);
      if (esPuente) baranda(s);
    }
    lado(-cerca);
    tablas();
    lado(cerca);
  }

  /** Stones appear one after the other, from where the path comes. */
  function losas(c: Lienzo, { id, largo, pasos }: SobreAgua): void {
    const n = Math.max(2, Math.round(largo / 30)),
      edad = tiempos.edad(id);
    for (let k = 0; k <= n; k++) {
      const nace = limitar(edad * 4 - k * 0.5, 0, 1);
      if (!nace) continue;
      const s = salePasado(nace),
        { p } = pasos[Math.round((k / n) * (pasos.length - 1))];
      ver(p, 6 * s - 4);
      if (!deEsteLado()) continue;
      const { x, y, k: e } = P,
        a = achate(p),
        r = (13 + azar(k + largo) * 4) * e * s,
        elipse = (dx: number, dy: number, rx: number, ry: number) => {
          c.beginPath();
          c.ellipse(x + dx, y + dy, rx, ry, 0, 0, TAU);
        };
      elipse(0, 7 * e, r * 1.28, r * 1.22 * a);
      c.fillStyle = MAR.espuma;
      c.globalAlpha = 0.8;
      c.fill();
      c.globalAlpha = 1;
      elipse(0, 6 * e, r, r * a);
      figura(c, '#8d80a6', 2.4 * e);
      elipse(0, 0, r, r * a);
      figura(c, '#d6cbd9', 2 * e);
      elipse(-r * 0.2, -r * a * 0.2, r * 0.6, r * a * 0.45);
      c.fillStyle = '#ece4ec';
      c.fill();
    }
  }

  return {
    /** Only what is on this side of the horizon, or only what is past it. */
    sobreAgua(c: Lienzo, o: SobreAgua, deAca: boolean): void {
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (o.tipo !== 'piedras') pasarela(c, o, deAca);
      // Stones are too low to come out from there.
      else if (deAca) losas(c, o);
    },
    /** What a bridge or a pier leaves on the water. */
    sombra(c: Lienzo, o: SobreAgua): void {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.beginPath();
      const corrida = o.pasos.map((q) => ({ ...q, p: unidad(mas(q.p, cam.r, 12 / R)) }));
      franja(c, corrida, anchoDe(o) * 0.95, 0);
      c.fillStyle = 'rgba(24, 52, 92, 0.3)';
      c.fill();
    },
    escalera(c: Lienzo, { p, d, h0, h1 }: Escalera): void {
      const l = cruz(d, p),
        w = ANCHO + 3,
        en = (k: number, a: number, h: number): [number, number] => {
          ver(mas(mas(p, d, k / R), l, a / R), h);
          return [P.x, P.y];
        },
        alto = (i: number) => mezcla(h0, h1, i / PELDANOS),
        en0 = (i: number) => PRIMERO + i * HUELLA;
      c.setTransform(1, 0, 0, 1, 0, 0);
      // Seen from the top of the hill, the near step is the highest one and what rises between two is hidden.
      const deArriba = punto(d, cam.u) > 0;
      const pasos = Array.from({ length: PELDANOS }, (_, v): Paso => {
        const i = deArriba ? v : PELDANOS - 1 - v,
          a = en0(i),
          h = alto(i + 1),
          [q, z] = [en(a, w, h), en(a, -w, h)];
        return {
          sube: deArriba ? null : [en(a, w, alto(i)), en(a, -w, alto(i)), z, q],
          huella: [q, z, en(a + HUELLA + 1.2, -w, h), en(a + HUELLA + 1.2, w, h)],
        };
      });
      // All of them at once when none hides a part of another. If not, one by one and the farthest first.
      const juntos =
        !deArriba &&
        pasos.every(({ huella }, v) => !v || separadas(pasos[v - 1].huella, huella, 1.6 * P.k));
      for (const suyos of juntos ? [pasos] : pasos.map((s) => [s])) {
        for (const [caras, color, linea] of [
          [suyos.flatMap(({ sube }) => (sube ? [sube] : [])), '#b8987a', 2],
          [suyos.map(({ huella }) => huella), '#f4e2bb', 1.6],
        ] as const) {
          if (!caras.length) continue;
          c.beginPath();
          for (const [[x, y], ...resto] of caras) {
            c.moveTo(x, y);
            for (const p of resto) c.lineTo(...p);
            c.closePath();
          }
          figura(c, color, linea * P.k);
        }
      }
      const lado = cercano(p, l) * w,
        canto = [en(PRIMERO, lado, h0)];
      for (let i = 0; i < PELDANOS; i++)
        canto.push(en(en0(i), lado, alto(i + 1)), en(en0(i + 1), lado, alto(i + 1)));
      canto.push(en(en0(PELDANOS), lado, h0));
      poligono(c, canto);
      figura(c, '#a08069', 2 * P.k);
    },
  };
}
const entre = (a: Pixel, b: Pixel, t: number): [number, number] => [
  mezcla(a[0], b[0], t),
  mezcla(a[1], b[1], t),
];
type Cara = readonly (readonly [x: number, y: number])[];
interface Paso {
  readonly sube: Cara | null;
  readonly huella: Cara;
}
/** Whether all of a step is seen past the far edge of the one that is nearer, with room for the ink between them. */
function separadas([q0, z0]: Cara, [cerca, , b, a]: Cara, tinta: number): boolean {
  // The two edges are the same one, a bit apart: the far one of a step, and the near one of the next.
  const lado = ([x, y]: readonly [number, number]): number =>
    (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const otro = -Math.sign(lado(cerca)) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  return lado(q0) * otro > tinta && lado(z0) * otro > tinta;
}
