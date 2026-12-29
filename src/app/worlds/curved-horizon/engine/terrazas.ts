/* The plain up to the horizon, and the terraces with their walls of cut stone. */
import { azar, limitar } from '../../../drawings/azar';
import { TINTA } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Lazo } from './contornos';
import { ALZA, C, MU, MV, NU, NV, mezcla, mod } from './mapa';
import type { Plano } from './plano';
import type { Pieza, Relieve } from './relieve';
import type { Sombras } from './sombras';
import { claroDe, type Suelo } from './suelo';
import type { Lienzo } from './tipos';

const VERDES = ['#a6cf9a', '#b9d99c', '#cbe0a6', '#eef4fb', '#ffffff'],
  PASTO_DEL_BORDE = ['', '#80b880', '#93c583', '#ffffff', '#ffffff'];
/** The tones of the stone at each level, from the light to the shadow. */
const BAJA = ['#f0d2a8', '#dbb08a', '#c39076', '#a5736a'],
  MEDIA = ['#ead0ba', '#cfaa9c', '#b0878a', '#8f6c7c'],
  ALTA = ['#ddd3e2', '#c3b6cf', '#a598b8', '#897da0'],
  ROCA = [BAJA, BAJA, MEDIA, ALTA, ALTA];
type Pixel = readonly [x: number, y: number];
interface EnPantalla {
  readonly x: ArrayLike<number>;
  readonly y: ArrayLike<number>;
  readonly d: ArrayLike<number>;
}
/** Something that is the same wherever the world is turned: it looks at the place and not at the point. */
const suya = (l: Lazo, k: number): number =>
  azar(Math.round(mod(l.u[k], MU)) * 0.37 + Math.round(mod(l.v[k], MV)) * 0.11);

export type Terrazas = ReturnType<typeof crearTerrazas>;

export function crearTerrazas(camara: Camara, { suelto }: Plano, suelo: Suelo, sombras: Sombras) {
  const { cam, P, en, bordeEn, seVe, trazar, proyectado } = camara;

  /** The rim of the planet, from the left to the right of the scene. */
  function lineaDelHorizonte(ctx: Lienzo): void {
    const m = cam.uMedio;
    for (let k = 0; k <= 90; k++) {
      en(cam.u - m + (2 * m * k) / 90, cam.v + 9999, 0, true);
      ctx.lineTo(P.x, P.y);
    }
  }
  /** The circle that is most like it: the light of the plain and the air follow it. */
  function anillo() {
    en(cam.u, cam.v + 9999, 0, true);
    const x = P.x,
      y = P.y;
    en(cam.u + cam.uMedio, cam.v + 9999, 0, true);
    const dx = P.x - x,
      dy = Math.max(1, P.y - y),
      r = Math.min(60000, (dx * dx + dy * dy) / (2 * dy));
    return { x, y: y + r, r, alto: cam.H - y };
  }

  function llano(ctx: Lienzo, g: Relieve): void {
    suelto(ctx);
    ctx.beginPath();
    lineaDelHorizonte(ctx);
    ctx.lineTo(P.x + 50, cam.H + 90);
    ctx.lineTo(-90, cam.H + 90);
    ctx.closePath();
    const q = anillo(),
      luz = ctx.createRadialGradient(q.x, q.y, Math.max(0, q.r - q.alto), q.x, q.y, q.r);
    luz.addColorStop(0, '#86bd8c');
    luz.addColorStop(0.42, '#9ccb94');
    luz.addColorStop(0.78, '#b4d8a0');
    luz.addColorStop(1, '#e2edbf');
    ctx.fillStyle = luz;
    ctx.fill();
    ctx.save();
    // There is nothing else in its canvas: to paint only over what there is does the same as a clip, without its mask.
    ctx.globalCompositeOperation = 'source-atop';
    suelo.pintar(ctx, g.llano, g);
    ctx.globalCompositeOperation = 'source-over';
    // Under the grass that stands over it.
    ctx.beginPath();
    lineaDelHorizonte(ctx);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4 * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    suelo.matas(ctx, g.llano, g);
    ctx.globalCompositeOperation = 'source-atop';
    sombras.pintar(ctx, g.llano);
    ctx.restore();
  }

  /** A loop with all of its height, also past the horizon. */
  function pasado(l: Lazo, h: number): EnPantalla {
    const x: number[] = [],
      y: number[] = [],
      d: number[] = [];
    for (let k = 0; k < l.n; k++) {
      en(l.u[k], l.v[k], h);
      x.push(P.x);
      y.push(P.y);
      d.push(P.d);
    }
    return { x, y, d };
  }
  /** Whether a point of it, with room for its ink, comes over the line of the horizon, that covers all the rest. */
  function sobresale(l: Lazo, k: number, { y, d }: EnPantalla): boolean {
    if (d[k] <= 0) return true;
    en(l.u[k], l.v[k], 0, true);
    return y[k] < P.y + 6 * cam.S;
  }
  /**
   * The walls that look at us, as cut stone: each facet has its own tone. With `lejos`, only what is past the
   * horizon. `crece` is how much of its height it has, while it rises.
   */
  function paredes(
    ctx: Lienzo,
    { nivel, borde }: { readonly nivel: number; readonly borde: readonly Lazo[] },
    lejos: boolean,
    crece = 1,
  ): void {
    const h1 = (nivel - 1) * ALZA,
      h0 = h1 + ALZA * crece;
    for (const l of borde) {
      if (!lejos && !seVe(l)) continue;
      const a = lejos ? pasado(l, h0) : proyectado(l, h0),
        hay = (q: number): boolean =>
          lejos ? a.d[q] >= -0.012 && a.d[q] <= 0.75 && sobresale(l, q, a) : a.d[q] <= 0,
        seVen = Array.from({ length: l.n }, (_, q) => hay(q));
      if (!seVen.includes(true)) continue;
      const b = lejos ? pasado(l, h1) : proyectado(l, h1);
      for (const tramo of frentes(a, b, l.n, 2.5 * cam.S, !lejos)) {
        if (!tramo.some((q) => seVen[q])) continue;
        const arriba = tramo.map((q): Pixel => [a.x[q], a.y[q]]),
          abajo = tramo.map((q): Pixel => [b.x[q], b.y[q]]);
        if (abajo.every(([, y]) => y < -20) || arriba.every(([, y]) => y > cam.H + 10)) continue;
        muro(ctx, l, tramo, arriba, abajo, nivel, crece);
      }
    }
  }
  function muro(
    ctx: Lienzo,
    l: Lazo,
    tramo: readonly number[],
    arriba: readonly Pixel[],
    abajo: readonly Pixel[],
    nivel: number,
    crece: number,
  ): void {
    const S = cam.S,
      roca = ROCA[nivel],
      ultimo = tramo.length - 1,
      cuerpo = new Path2D();
    for (const p of arriba) cuerpo.lineTo(...p);
    for (let q = ultimo; q >= 0; q--) cuerpo.lineTo(...abajo[q]);
    cuerpo.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5 * S;
    ctx.strokeStyle = TINTA;
    ctx.stroke(cuerpo);
    ctx.fillStyle = roca[1];
    ctx.fill(cuerpo);
    ctx.save();
    ctx.clip(cuerpo);
    // The facets of the same tone in one stroke: a wall has dozens, and each fill has its price.
    const caras = roca.map(() => new Path2D()),
      brillos = roca.map(() => new Path2D());
    let desde = 0;
    for (let q = 1; q <= ultimo; q++) {
      const c = tramo[q],
        s = suya(l, c);
      // Some facets are up to three points wide.
      if (q < ultimo && s > 0.62 && q - desde < 3) continue;
      const a = tramo[desde],
        mira = (l.v[c] - l.v[a]) / Math.max(4, l.u[c] - l.u[a]),
        tono = limitar(Math.round(1 + mira * 1.3 + (s - 0.5) * 1.8), 0, 3),
        sesgo = (azar(s * 99) - 0.5) * 16 * S,
        cara = caras[tono];
      cara.moveTo(arriba[desde][0], arriba[desde][1] - 1);
      for (let w = desde + 1; w <= q; w++) cara.lineTo(arriba[w][0], arriba[w][1] - 1);
      cara.lineTo(abajo[q][0] + sesgo, abajo[q][1] + 3);
      cara.lineTo(abajo[desde][0], abajo[desde][1] + 3);
      cara.closePath();
      if (s > 0.3) {
        // A chip of light on some edges.
        const [x, y] = arriba[q],
          brillo = brillos[Math.max(0, tono - 1)];
        brillo.moveTo(x, y);
        brillo.lineTo(x - 13 * S, y);
        brillo.lineTo(x + sesgo * 0.6 - 2, y + (abajo[q][1] - y) * 0.72);
        brillo.closePath();
      }
      desde = q;
    }
    for (const de of [caras, brillos])
      de.forEach((p, k) => {
        ctx.fillStyle = roca[k];
        ctx.fill(p);
      });
    // Darker near the foot.
    ctx.fillStyle = 'rgba(66, 44, 92, 0.2)';
    ctx.beginPath();
    abajo.forEach(([x, y], q) =>
      ctx.lineTo(x, y - (0.24 + 0.1 * Math.sin(tramo[q] * 1.7)) * (y - arriba[q][1])),
    );
    for (let q = ultimo; q >= 0; q--) ctx.lineTo(abajo[q][0], abajo[q][1] + 4);
    ctx.fill();
    ctx.restore();
    // The grass hangs over the edge.
    const labio = new Path2D();
    for (const [x, y] of arriba) labio.lineTo(x, y - 1.5 * S);
    for (let q = ultimo; q > 0; q--) {
      const [x1, y1] = arriba[q],
        [x0, y0] = arriba[q - 1],
        plano = (Math.abs(x1 - x0) / (Math.hypot(x1 - x0, y1 - y0) + 0.01)) ** 2;
      for (let w = 0; w < 2; w++) {
        const cuelga = (7 + 10 * azar(tramo[q] * 3.3 + w * 7 + nivel)) * S * crece * plano,
          m = (w + 0.5) / 2,
          f = (w + 1) / 2;
        labio.quadraticCurveTo(
          mezcla(x1, x0, m),
          mezcla(y1, y0, m) + cuelga * 1.7,
          mezcla(x1, x0, f),
          mezcla(y1, y0, f) + 4 * S,
        );
      }
    }
    labio.closePath();
    ctx.lineWidth = 2.6 * S;
    ctx.strokeStyle = TINTA;
    ctx.stroke(labio);
    ctx.fillStyle = PASTO_DEL_BORDE[nivel];
    ctx.fill(labio);
  }

  /** Where a terrace goes over the horizon it has its own rim. */
  function sobreElHorizonte(ctx: Lienzo, z: Pieza, g: Relieve): void {
    const cual = g.lugarDe[z.nivel];
    let pluma = false;
    ctx.beginPath();
    for (let u = cam.u - cam.uMedio; u <= cam.u + cam.uMedio; u += 20) {
      const v = bordeEn(u),
        i = Math.floor(u / C) - g.i0,
        j = Math.floor(v / C) - g.j0;
      if (i < 0 || j < 0 || i >= NU || j >= NV || cual[j * NU + i] !== z.lugar) {
        pluma = false;
        continue;
      }
      en(u, v, z.nivel * ALZA, true);
      if (pluma) ctx.lineTo(P.x, P.y);
      else ctx.moveTo(P.x, P.y);
      pluma = true;
    }
    ctx.lineWidth = 3.4 * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
  }

  return {
    anillo,
    llano,
    paredes,
    /** With `sola`, there is nothing else in that canvas. */
    pintar(ctx: Lienzo, z: Pieza, g: Relieve, sola: boolean): void {
      const h = z.nivel * ALZA,
        S = cam.S;
      const contorno = (): void => {
        ctx.beginPath();
        trazar(ctx, z.borde, h, 0, true);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 5 * S;
        ctx.strokeStyle = TINTA;
        ctx.stroke();
      };
      suelto(ctx);
      if (!sola) contorno();
      ctx.beginPath();
      trazar(ctx, z.borde, h);
      ctx.fillStyle = VERDES[z.nivel];
      ctx.fill();
      ctx.save();
      if (sola) ctx.globalCompositeOperation = 'source-atop';
      else ctx.clip();
      ctx.beginPath();
      trazar(ctx, z.borde, h, 3, true);
      ctx.lineWidth = 9 * S;
      ctx.strokeStyle = claroDe(z.nivel);
      ctx.stroke();
      suelo.pintar(ctx, z, g);
      if (sola) {
        ctx.globalCompositeOperation = 'destination-over';
        contorno();
      }
      ctx.restore();
      // All the ink goes under the grass that stands over it.
      sobreElHorizonte(ctx, z, g);
      suelo.matas(ctx, z, g);
      ctx.save();
      ctx.beginPath();
      trazar(ctx, z.borde, h);
      ctx.clip();
      sombras.pintar(ctx, z);
      ctx.restore();
      paredes(ctx, z, false);
    },
    /** A piece of ground on its way up or down. */
    subiendo(ctx: Lienzo, z: { nivel: number; borde: readonly Lazo[] }, x: number): void {
      suelto(ctx);
      ctx.beginPath();
      trazar(ctx, z.borde, (z.nivel - 1 + x) * ALZA);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5 * cam.S;
      ctx.strokeStyle = TINTA;
      ctx.stroke();
      ctx.fillStyle = claroDe(z.nivel);
      ctx.fill();
      paredes(ctx, z, false, x);
    },
  };
}

/**
 * The runs of a loop whose wall looks at us, from `arriba` to `abajo`. It is asked on the screen: at the sides of the
 * planet a hill leans outwards, so it hides its wall of that side and shows the other. One that is not even as wide
 * as `fino` is left to the outline. With `corta`, what is past the horizon is left out.
 */
export function frentes(
  arriba: EnPantalla,
  abajo: EnPantalla,
  n: number,
  fino: number,
  corta = false,
): number[][] {
  /** How wide the wall between two points is seen. It is negative when it looks away. */
  const ancho = (k: number): number => {
    const a = k % n,
      b = (k + 1) % n;
    if (corta && arriba.d[a] > 0 && arriba.d[b] > 0) return -1;
    const x = abajo.x[a] + abajo.x[b] - arriba.x[a] - arriba.x[b],
      y = abajo.y[a] + abajo.y[b] - arriba.y[a] - arriba.y[b];
    return (
      ((arriba.x[b] - arriba.x[a]) * y - (arriba.y[b] - arriba.y[a]) * x) / (Math.hypot(x, y) || 1)
    );
  };
  const out: number[][] = [];
  let ini = 0;
  while (ini < n && ancho(ini) > 0) ini++;
  for (let k = 0; k < n; k++) {
    let suma = ancho(ini + k);
    if (suma <= 0) continue;
    const tramo = [(ini + k) % n];
    for (let mas = suma; k < n && mas > 0; mas = ancho(ini + k)) {
      if (tramo.length > 1) suma += mas;
      k++;
      tramo.push((ini + k) % n);
    }
    if (suma > fino) out.push(tramo);
  }
  return out;
}
