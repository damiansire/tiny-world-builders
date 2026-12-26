/* The paths on the ground, their squares and the floor of the buildings: earth, and stones inside of it. */
import { TAU } from '../../../drawings/pincel';
import { distancia, tramos } from './camino';
import { K, LADOS, ver } from './mapa';
import { crearDado } from './reja';
import { V, alrededor, celdas, dentro, punto, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { cara } from './trazos';

/** Every stone that a piece can have, in its own measures: only the ones that fall on a path are seen. */
const dado = crearDado(41),
  POR_LADO = 9;
const PIEDRAS = celdas.map(() =>
  Array.from({ length: POR_LADO ** 2 }, (_, k): readonly [u: number, v: number, suya: number] => {
    const i = k % POR_LADO,
      j = Math.floor(k / POR_LADO),
      corre = () => (dado() - 0.5) * 0.7;
    return [(i + 0.5 + corre() + (j % 2) * 0.4) / POR_LADO, (j + 0.5 + corre()) / POR_LADO, dado()];
  }),
);
const COLORES = ['#f6ecd0', '#ecdcb6', '#d6bf90', '#f2e4c2', '#dcc9a6'];

/** People walk on it: it is a path or the floor of a building, and it joins the ones around in the squares. */
export const pisado = (d: Dibujo): boolean => (d.que === 'camino' && !d.puente) || d.que === 'obra';
/** The floor of a building: inside its piece, but up to the edge where something else is walked on. */
function losa(c: Celda, d: Dibujo, dibujos: readonly Dibujo[]): readonly Punto[] {
  const sigue = c.lados.map((j) => j >= 0 && pisado(dibujos[j]) && dibujos[j].nivel === d.nivel);
  return LADOS.map((k) => {
    const v = c.q[k],
      [antes, luego] = [sigue[(k + 3) % 4], sigue[k]];
    const hacia = (o: Punto, si: boolean): Punto => {
      const l = Math.hypot(o[0] - v[0], o[1] - v[1]);
      return si ? [((o[0] - v[0]) / l) * 20, ((o[1] - v[1]) / l) * 20] : [0, 0];
    };
    const [a, b] = [hacia(c.q[(k + 3) % 4], !luego), hacia(c.q[(k + 1) % 4], !antes)];
    return [v[0] + a[0] + b[0], v[1] + a[1] + b[1]];
  });
}

/** `estas` are of the same level, `h` high. */
export function caminos(
  ctx: Lienzo,
  estas: readonly Celda[],
  dibujos: readonly Dibujo[],
  h: number,
): void {
  const con = estas.filter((c) => pisado(dibujos[c.id]));
  if (!con.length) return;
  const nivel = dibujos[con[0].id].nivel,
    todos = (v: number) =>
      alrededor[v].every((j) => pisado(dibujos[j]) && dibujos[j].nivel === nivel),
    plazas = new Set(con.flatMap((c) => c.v.filter((v, k) => !c.enElBorde[k] && todos(v)))),
    trazado = new Map(
      con.filter((c) => dibujos[c.id].que !== 'obra').map((c) => [c, tramos(c, dibujos[c.id])]),
    );
  // A stroke on the ground is flat: it is drawn squashed, like the ground.
  const seguir = (puntos: readonly Punto[]): void =>
    puntos.forEach((p, k) => {
      const [x, y] = ver(...p, h);
      if (k) ctx.lineTo(x, y / K);
      else ctx.moveTo(x, y / K);
    });
  ctx.save();
  ctx.scale(1, K);
  ctx.beginPath();
  for (const c of con)
    if (trazado.has(c)) for (const l of trazado.get(c)!) seguir(l);
    else {
      seguir(losa(c, dibujos[c.id], dibujos));
      ctx.closePath();
    }
  for (const v of plazas) {
    seguir(ruedo(v));
    ctx.closePath();
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [ancho, color, lleno] of [
    [62, 'rgba(94, 140, 104, 0.55)', false],
    [54, '#b99c74', true],
    [47, '#e2cda0', true],
  ] as const) {
    ctx.lineWidth = ancho;
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.stroke();
    if (lleno) ctx.fill();
  }
  ctx.restore();

  for (const c of con) {
    const suyos = trazado.get(c),
      piso = losa(c, dibujos[c.id], dibujos),
      cerca = c.v.filter((v) => plazas.has(v)).map((v) => V[v]);
    piedras(ctx, c, h, (x, y) =>
      suyos
        ? distancia(suyos, x, y) <= 20 || cerca.some((p) => haciaLaPlaza(c, p, x, y))
        : dentro(piso, x, y),
    );
  }
}
/** The middles of the pieces around a corner, in a circle. */
function ruedo(v: number): Punto[] {
  const [x, y] = V[v],
    vuelta = (c: Celda) => Math.atan2(c.y - y, c.x - x);
  return alrededor[v]
    .map((j) => celdas[j])
    .sort((a, b) => vuelta(a) - vuelta(b))
    .map((c) => [c.x, c.y]);
}
/** The quarter of the piece that belongs to the square. */
const haciaLaPlaza = (c: Celda, p: Punto, x: number, y: number): boolean =>
  (x - c.x) * (p[0] - c.x) >= -120 && (y - c.y) * (p[1] - c.y) >= -120;

function piedras(ctx: Lienzo, c: Celda, h: number, va: (x: number, y: number) => boolean): void {
  for (const [u, v, suya] of PIEDRAS[c.id]) {
    const p = punto(c, u, v),
      r = 5.4 + suya * 2.6;
    if (!va(...p)) continue;
    ctx.fillStyle = COLORES[Math.floor(suya * COLORES.length)];
    ctx.beginPath();
    ctx.ellipse(...ver(...p, h), r * 1.08, r * K * 1.02, (suya - 0.5) * 0.9, 0, TAU);
    ctx.fill();
  }
}

export function patio(ctx: Lienzo, c: Celda, h: number): void {
  const q = c.q.map(([x, y]) => ver(c.x + (x - c.x) * 0.8, c.y + (y - c.y) * 0.8, h));
  cara(ctx, q, '#d9ecae', '#8dbb84', 3);
}

/** A path alone, over the ground that is already painted: it is how the next one is shown. */
export function sendero(ctx: Lienzo, c: Celda, d: Dibujo, h: number): void {
  ctx.save();
  ctx.scale(1, K);
  ctx.beginPath();
  for (const l of tramos(c, d))
    l.forEach((p, k) => {
      const [x, y] = ver(...p, h);
      if (k) ctx.lineTo(x, y / K);
      else ctx.moveTo(x, y / K);
    });
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [ancho, color] of [
    [52, '#b99c74'],
    [45, '#f0e2bf'],
  ] as const) {
    ctx.lineWidth = ancho;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}
