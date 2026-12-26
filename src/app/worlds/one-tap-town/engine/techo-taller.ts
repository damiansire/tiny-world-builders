/* The roof of the workshops: a striped awning all around, and a terrace with something on it. */
import { azar, limitar } from '../../../drawings/azar';
import { figura } from '../../../drawings/pincel';
import { VERDES, copa } from './arboles';
import { centro, type Parte } from './huella';
import { LADOS, ver } from './mapa';
import { punto, type Celda } from './tablero';
import { ESQUINAS, abiertos, deFrente, entreNudos, malla, type Nudo } from './techo';
import type { Dibujo, Lienzo } from './tipos';
import { cara, cinta, cuadrado, normal, prisma, redondo, sombrea, tintar } from './trazos';
import type { Linea } from './trazos';

const ALTO = 21,
  TELA = '#55bda5',
  TELA_QUE_CUELGA = '#4fb39c',
  CLARA = '#fdf6ea',
  CAJA = ['#e8b173', '#c98d52'] as const;
type Malla = readonly (readonly Nudo[])[];

/** One side of the awning: `p` and `q` are its ends outside, `A` and `B` the ones on the terrace. */
interface Toldo {
  readonly k: number;
  readonly p: Nudo;
  readonly q: Nudo;
  readonly A: Nudo;
  readonly B: Nudo;
}
function toldos(m: Malla, lado: readonly boolean[]): Toldo[] {
  const enLaTerraza = (j: number, i: number) => m[limitar(j, 1, 2)][limitar(i, 1, 2)];
  return LADOS.filter((k) => !lado[k]).map((k) => {
    const [i0, j0] = ESQUINAS[k].map((t) => t * 3),
      [i1, j1] = ESQUINAS[(k + 1) % 4].map((t) => t * 3);
    // Beside a side where the roof goes on, the strip goes on too, up to the edge of the piece.
    const recta = (j: number, i: number) =>
      k % 2 ? m[j][limitar(i, 1, 2)] : m[limitar(j, 1, 2)][i];
    return {
      k,
      p: m[j0][i0],
      q: m[j1][i1],
      A: lado[(k + 3) % 4] ? recta(j0, i0) : enLaTerraza(j0, i0),
      B: lado[(k + 1) % 4] ? recta(j1, i1) : enLaTerraza(j1, i1),
    };
  });
}
const visible = (t: Toldo): boolean => deFrente(t.p, t.q, t.B);

function tintaDeToldos(todos: readonly Toldo[], lado: readonly boolean[]): Linea[] {
  const lineas: Linea[] = [],
    deLado = (k: number) => todos.find((t) => t.k === k % 4),
    escondido = (t: Toldo | undefined) => !!t && !visible(t);
  for (const t of todos) {
    const corta = lado[(t.k + 3) % 4] || lado[(t.k + 1) % 4];
    if (!visible(t)) {
      lineas.push([t.A.p, t.B.p, corta]);
      continue;
    }
    lineas.push([t.p.p, t.q.p, corta]);
    if (escondido(deLado(t.k + 3))) lineas.push([t.p.p, t.A.p]);
    if (escondido(deLado(t.k + 1))) lineas.push([t.q.p, t.B.p]);
  }
  return lineas;
}

/** The stripes. The ones that look at us have a scalloped edge that hangs. */
function rayas(t: Toldo): Parte {
  const cuantas = Math.max(5, Math.round(Math.hypot(t.q.x - t.p.x, t.q.y - t.p.y) / 13) | 1),
    [nx] = normal([t.p.x, t.p.y], [t.q.x, t.q.y]),
    cuelga = t.p.x - t.q.x > 3,
    todas = Array.from({ length: cuantas }, (_, r) => r),
    afuera = (r: number) => entreNudos(t.p, t.q, r / cuantas).p,
    arriba = (r: number) => entreNudos(t.A, t.B, r / cuantas).p;
  return {
    x: (t.p.p[0] + t.B.p[0]) / 2,
    y: (t.p.p[1] + t.B.p[1]) / 2,
    dibujar(ctx) {
      if (cuelga)
        for (const r of todas) {
          const a = afuera(r),
            b = afuera(r + 1);
          ctx.beginPath();
          ctx.moveTo(...a);
          ctx.lineTo(a[0], a[1] + 4);
          ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 13, b[0], b[1] + 4);
          ctx.lineTo(...b);
          ctx.closePath();
          figura(ctx, sombrea(r % 2 ? CLARA : TELA_QUE_CUELGA, nx, 0.45), 2);
        }
      for (const r of todas) {
        const color = sombrea(r % 2 ? CLARA : TELA, nx, 0.4);
        cara(ctx, [afuera(r), afuera(r + 1), arriba(r + 1), arriba(r)], color, color, 0.8);
      }
      if (cuelga) cinta(ctx, [t.p.p, t.q.p], 1.3, 'rgba(43,27,51,0.5)');
      cinta(ctx, [t.A.p, t.B.p], 1.6);
    },
  };
}

/** The flat part in the middle: it goes on up to each side where there is another roof like this one. */
function bordeDeLaTerraza(m: Malla, lado: readonly boolean[], d: Dibujo): Nudo[] {
  return LADOS.flatMap((k) => {
    const [u, v] = ESQUINAS[k],
      [J, I] = [v ? 2 : 1, u ? 2 : 1],
      [je, ie] = [v ? 3 : 0, u ? 3 : 0],
      antes = lado[(k + 3) % 4],
      sigue = lado[k],
      porAntes = k % 2 ? m[je][I] : m[J][ie],
      porSigue = k % 2 ? m[J][ie] : m[je][I];
    if (antes && sigue) return [porAntes, d.rincones[k] ? m[je][ie] : m[J][I], porSigue];
    return [antes ? porAntes : sigue ? porSigue : m[J][I]];
  });
}
function terraza(ctx: Lienzo, c: Celda, borde: readonly Nudo[], h: number): void {
  cara(
    ctx,
    borde.map((o) => o.p),
    '#efe0bd',
  );
  ctx.save();
  ctx.beginPath();
  for (const o of borde) ctx.lineTo(...o.p);
  ctx.clip();
  const [x, y] = ver(c.x, c.y, h);
  ctx.beginPath();
  for (let dy = -50; dy < 50; dy += 7) {
    ctx.moveTo(x - 80, y + dy);
    ctx.lineTo(x + 80, y + dy);
  }
  ctx.strokeStyle = 'rgba(168,112,74,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}
/** In an elbow the awning turns: a little square of cloth. */
function codo(c: Celda, m: Malla, k: number, h0: number): Parte {
  const [u, v] = ESQUINAS[k],
    [J, I] = [v ? 2 : 1, u ? 2 : 1],
    [je, ie] = [v ? 3 : 0, u ? 3 : 0],
    q = [m[je][ie], m[je][I], m[J][I], m[J][ie]].map((o) => o.p);
  return {
    ...centro(c, h0),
    dibujar: (ctx) => cara(ctx, q, sombrea(TELA_QUE_CUELGA, u ? 0.6 : -0.2, 0.4)),
  };
}

/** Some boxes, a plant or a parasol: whoever lives there goes up to the terrace. */
function loDeArriba(ctx: Lienzo, c: Celda, h: number): void {
  const cual = Math.floor(azar(c.id * 2.3) * 3),
    [x, y] = punto(c, 0.42 + azar(c.id) * 0.2, 0.4);
  if (cual === 0) {
    prisma(ctx, cuadrado(x, y, 9), [h, h + 14], CAJA, 1.6);
    prisma(ctx, cuadrado(x + 17, y + 6, 7), [h, h + 10], CAJA, 1.6);
    return;
  }
  if (cual === 1) {
    prisma(ctx, redondo(x, y, 8), [h, h + 10], ['#7a5a44', '#e0803c'], 1.6);
    const [px, py] = ver(x, y, h + 10);
    copa(ctx, [[px - 7, py - 6, 8], [px + 6, py - 7, 8], [px, py - 15, 9]], VERDES[0], 2); // prettier-ignore
    return;
  }
  const [px, py] = ver(x, y, h);
  for (const s of [-12, 12]) cinta(ctx, [[px + s, py], [px + s * 0.4, py - 22]], 3); // prettier-ignore
  const tela = (r: number, sube: number, alto: number): void => {
    ctx.beginPath();
    ctx.moveTo(px - r, py - sube);
    ctx.quadraticCurveTo(px, py - alto, px + r, py - sube);
    ctx.closePath();
  };
  tela(24, 20, 42);
  figura(ctx, '#ffcf5a', 2.2);
  tela(8, 21, 34);
  ctx.fillStyle = '#fff1dc';
  ctx.fill();
}

export function techoTaller(c: Celda, d: Dibujo, h0: number): Parte[] {
  const m = malla(c, d, 0.27, ALTO, h0),
    lado = abiertos(d),
    todos = toldos(m, lado),
    vistos = todos.filter(visible).sort((a, b) => a.p.y + a.q.y - b.p.y - b.q.y),
    codos = LADOS.filter((k) => lado[k] && lado[(k + 3) % 4] && !d.rincones[k]),
    borde = bordeDeLaTerraza(m, lado, d),
    h = h0 + ALTO;
  const partes: Parte[] = [
    {
      ...centro(c, h0),
      quieta: true,
      dibujar: (ctx) => tintar(ctx, tintaDeToldos(todos, lado), 5),
    },
    ...vistos.filter((t) => t.p.x < t.q.x).map(rayas),
    { ...centro(c, h), dibujar: (ctx) => terraza(ctx, c, borde, h) },
    ...codos.map((k) => codo(c, m, k, h0)),
    ...vistos.filter((t) => t.p.x >= t.q.x).map(rayas),
  ];
  if (azar(c.id * 6.1) < 0.75)
    partes.push({ ...centro(c, h), dibujar: (ctx) => loDeArriba(ctx, c, h) });
  return partes;
}
