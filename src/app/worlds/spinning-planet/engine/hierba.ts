/* The grass, drawn all together: one path for each distance, light and green, so that it goes between the things. */
import { limitar } from '../../../drawings/azar';
import type { Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ, type Tono } from './luz';
import { CELDAS, R, celda } from './malla';
import { CENTROS, FLORES } from './matas';
import type { Mundo } from './mundo';
import { PASTO, type Brizna } from './pasto';
import { ALTURA, escalonDe } from './relieve';
import type { Tapar } from './tapar';

/** From the rim to the middle of the disc. The first one is what is past the rim. */
export const CAPAS = 16;
const VERDES = ['#4f9a70', '#6fb47c', '#86c587'],
  LUCES = [0, 0.22, 0.5];

/** A list of numbers that keeps its place from one frame to the next. */
class Cesto {
  private a = new Float32Array(256);
  n = 0;
  /** Two points. One by one: a list for each blade would be thousands of them in each frame. */
  poner(ax: number, ay: number, bx: number, by: number): void {
    if (this.n + 4 > this.a.length) this.agrandar();
    const { a, n } = this;
    a[n] = ax;
    a[n + 1] = ay;
    a[n + 2] = bx;
    a[n + 3] = by;
    this.n += 4;
  }
  /** A triangle. */
  hoja(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
    this.poner(ax, ay, bx, by);
    if (this.n + 2 > this.a.length) this.agrandar();
    this.a[this.n++] = cx;
    this.a[this.n++] = cy;
  }
  private agrandar(): void {
    const b = new Float32Array(this.a.length * 2);
    b.set(this.a);
    this.a = b;
  }
  get v(): Float32Array {
    return this.a;
  }
}
const cestos = (cuantos: number): Cesto[] => Array.from({ length: cuantos }, () => new Cesto());

export function crearHierba(mundo: Mundo, { cam }: Camara, tapar: Tapar, tono: Tono) {
  const { m } = cam,
    hojas = cestos(CAPAS * 9),
    petalos = cestos(CAPAS * 4);

  /** Works out every blade for this frame, and keeps it with the ones of its distance, light and green. */
  function repartir(t: number, viento: boolean): void {
    for (const c of hojas) c.n = 0;
    for (const c of petalos) c.n = 0;
    const { E, W, H, cx, cy, dpr } = cam,
      pelado = mundo.pelado(),
      tierra = mundo.tierra(),
      oculta = tapar.celdas(),
      // The ones that only show up near the ground grow little by little as we come closer.
      crece = [1, limitar((E / dpr - 0.72) / 0.28, 0, 1), limitar((E / dpr - 1.15) / 0.5, 0, 1)],
      margen = 60 * E;
    for (let c = 0; c < CELDAS; c++) {
      const [a, b, d] = celda[c],
        z = m[6] * a + m[7] * b + m[8] * d;
      if (z < -0.2 || pelado.has(c)) continue;
      const r = (R + ALTURA[escalonDe(tierra, c) as 0]) * E,
        x = cx + (m[0] * a + m[1] * b + m[2] * d) * r,
        y = cy - (m[3] * a + m[4] * b + m[5] * d) * r;
      if (x < -margen || x > W + margen || y < -margen || y > H + margen || oculta(c)) continue;
      for (const q of PASTO[c]) {
        if (!crece[q.tanda]) break;
        una(q, r, crece[q.tanda], viento ? t : null);
      }
    }
  }
  function una(
    { n, e, alto, fase, tinte, flor }: Brizna,
    r: number,
    crece: number,
    t: number | null,
  ): void {
    const { E, cx, cy } = cam,
      z = m[6] * n[0] + m[7] * n[1] + m[8] * n[2];
    if (z < -0.16) return;
    const x = m[0] * n[0] + m[1] * n[1] + m[2] * n[2],
      y = m[3] * n[0] + m[4] * n[1] + m[5] * n[2],
      sx = cx + x * r,
      sy = cy - y * r,
      capa = z < 0 ? 0 : Math.min(CAPAS - 1, 1 + Math.floor(z * (CAPAS - 1))),
      a = alto * E * crece,
      // From straight above it would be a star of three points: it leans up the screen, and still reads as grass.
      dx = x * a,
      dy = -y * a - a * 0.62 * z * z,
      l = Math.hypot(dx, dy) || 1e-6,
      deFrente = Math.hypot(x, y) < 0.02,
      px = deFrente ? E : (-dy / l) * E,
      py = deFrente ? 0 : (dx / l) * E,
      mece = t === null ? 0 : Math.sin(t * 1.7 + fase + n[0] * 9) * 2.2 * E,
      ex = m[0] * e[0] + m[1] * e[1] + m[2] * e[2],
      ey = -(m[3] * e[0] + m[4] * e[1] + m[5] * e[2]),
      wx = ex * mece,
      wy = ey * mece;
    if (flor) {
      petalos[capa * 4 + flor - 1].poner(
        sx,
        sy,
        sx + dx * 0.7 + wx * 0.5,
        sy + dy * 0.7 + wy * 0.5,
      );
      if (fase <= 3) return;
      // Some have a smaller one beside.
      const ox = sx + ex * 9 * E,
        oy = sy + ey * 9 * E;
      petalos[capa * 4 + (flor % 4)].poner(ox, oy, ox + dx * 0.5, oy + dy * 0.5);
      return;
    }
    const luz = x * LUZ[0] + y * LUZ[1] + z * LUZ[2],
      cual = luz > 0.22 ? 0 : luz > 0 ? 1 : 2,
      c = hojas[(capa * 3 + cual) * 3 + tinte];
    c.hoja(
      sx - px * 2.4,
      sy - py * 2.4,
      sx + dx * 1.25 + wx,
      sy + dy * 1.25 + wy,
      sx + px * 2.4,
      sy + py * 2.4,
    );
    c.hoja(
      sx - px * 5,
      sy - py * 5,
      sx + dx * 0.85 + px * 7 + wx,
      sy + dy * 0.85 + py * 7 + wy,
      sx - px * 0.6,
      sy - py * 0.6,
    );
    c.hoja(
      sx + px * 0.6,
      sy + py * 0.6,
      sx + dx * 0.9 - px * 7 + wx,
      sy + dy * 0.9 - py * 7 + wy,
      sx + px * 5,
      sy + py * 5,
    );
  }

  function pintar(ctx: Lienzo, capa: number): void {
    for (let luz = 0; luz < 3; luz++)
      for (let verde = 0; verde < 3; verde++) {
        const { v, n } = hojas[(capa * 3 + luz) * 3 + verde];
        if (!n) continue;
        ctx.beginPath();
        for (let i = 0; i < n; i += 6) {
          ctx.moveTo(v[i], v[i + 1]);
          ctx.lineTo(v[i + 2], v[i + 3]);
          ctx.lineTo(v[i + 4], v[i + 5]);
        }
        ctx.fillStyle = tono(VERDES[verde], LUCES[luz]);
        ctx.fill();
      }
    pintarFlores(ctx, capa);
  }
  function pintarFlores(ctx: Lienzo, capa: number): void {
    const { E } = cam,
      q = 3.1 * E;
    /** One stroke for all the flowers of some kinds: they are small and many, and each stroke has its price. */
    const lineas = (
      ancho: number,
      color: string,
      si: (flor: number) => boolean,
      trazar: (v: Float32Array, i: number) => void,
    ): void => {
      let hay = false;
      for (let flor = 0; flor < 4; flor++) {
        const { v, n } = petalos[capa * 4 + flor];
        if (!n || !si(flor)) continue;
        if (!hay) ctx.beginPath();
        hay = true;
        for (let i = 0; i < n; i += 4) trazar(v, i);
      }
      if (!hay) return;
      ctx.lineWidth = ancho * E;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    lineas(
      1.7,
      '#5aa077',
      () => true,
      (v, i) => {
        ctx.moveTo(v[i], v[i + 1]);
        ctx.lineTo(v[i + 2], v[i + 3]);
      },
    );
    // Two short thick strokes that cross are four petals.
    FLORES.forEach((color, flor) =>
      lineas(
        4.4,
        color,
        (k) => k === flor,
        (v, i) => {
          const x = v[i + 2],
            y = v[i + 3];
          ctx.moveTo(x - q, y - q * 0.4);
          ctx.lineTo(x + q, y + q * 0.4);
          ctx.moveTo(x - q * 0.4, y + q);
          ctx.lineTo(x + q * 0.4, y - q);
        },
      ),
    );
    for (const color of new Set(CENTROS))
      lineas(
        3.4,
        color,
        (k) => CENTROS[k] === color,
        (v, i) => {
          ctx.moveTo(v[i + 2], v[i + 3]);
          ctx.lineTo(v[i + 2] + 0.01, v[i + 3]);
        },
      );
  }
  return { repartir, pintar };
}
