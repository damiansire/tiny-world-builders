/*
 * The ground: water, steps of land with a soft outline, paths, shadows and grass. It is painted once, and when
 * something changes, only the part around it is painted again.
 */
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Adorno } from './adornos';
import type { Lazo } from './contorno';
import { caminos, patio, pisado } from './empedrado';
import { hierba, manchas, sombrasDe, type Mancha } from './hierba';
import { A, B, MAX_NIVEL, PISO, altura, ver } from './mapa';
import { crearDado } from './reja';
import {
  ARRIBA,
  NIEVE,
  SOMBRA,
  acantilado,
  arena,
  cae,
  enElPiso,
  filoDeLuz,
  flecos,
  sombraDeTierra,
} from './relieve';
import { alrededor, celdas, type Celda } from './tablero';
import type { Dibujo, Lienzo, Punto } from './tipos';
import { mezcla } from './trazos';

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** What the ground looks at: what is seen of each piece now, not what is already written. */
export interface Terreno {
  readonly dibujos: readonly Dibujo[];
  readonly adornos: readonly (readonly Adorno[])[];
  /** The outline of the land that is as high as each level, or more. */
  readonly lazos: readonly (readonly Lazo[])[];
}

/** How far from its piece something that lies on the ground can be painted. */
const AL_LADO = 34;
/** How far from a piece the outline of the land moves with it, with its sand and its foam. */
const ORILLA = 60;
/** The crown of the largest tree gives the shadow of something this high. */
const UN_ARBOL = 90;

const dado = crearDado(29);
const MANCHAS = Array.from({ length: 150 }, (_, k): Mancha => {
  const a = dado() * TAU,
    r = Math.sqrt(dado());
  return {
    x: Math.cos(a) * r * A,
    y: Math.sin(a) * r * B,
    rx: 34 + dado() * 100,
    ry: 26 + dado() * 50,
    clara: k % 5 < 3,
  };
});

/**
 * What has to be painted again when a piece stops being `antes` and is `ahora`: the piece at both heights, the
 * soft outline that it shares with the ones beside it, and its shadow, that falls to the right. If people walk on it,
 * the squares at its corners too: they get to the middle of the pieces around, that may have nothing else to change.
 */
export function loQueEnsucia(c: Celda, antes: Dibujo, ahora: Dibujo): Caja {
  const arriba = altura(Math.max(antes.nivel, ahora.nivel)),
    plazas = pisado(antes) || pisado(ahora) ? c.v.flatMap((v) => alrededor[v]) : [],
    puntos = [...c.q, ...plazas.map((j): Punto => [celdas[j].x, celdas[j].y])],
    ps = puntos.flatMap((p) => [ver(...p, arriba), ver(...p, altura(0))]),
    xs = ps.map((p) => p[0]),
    ys = ps.map((p) => p[1]),
    [corre, sube] = cae(Math.max(...[antes, ahora].map(loQueHaceSombra))),
    x = Math.min(...xs) - ORILLA,
    y = Math.min(...ys) - ORILLA + sube;
  return { x, y, w: Math.max(...xs) + ORILLA + corre - x, h: Math.max(...ys) + ORILLA - y };
}
const loQueHaceSombra = (d: Dibujo): number =>
  Math.max(d.volumen ? (d.volumen.pisos + 0.55) * PISO : 0, d.brota ? UN_ARBOL : 0);

/** `caja`: only what is inside of it, in the units of the planet. */
export function pintarSuelo(ctx: Lienzo, t: Terreno, caja: Caja): void {
  const { x, y, w, h } = caja;
  // The shadow of a tower falls far, and what is high is seen over what is behind it.
  const cerca = celdas.filter((c) => {
    const [cx, cy] = ver(c.x, c.y);
    return cx > x - 380 && cx < x + w + 130 && cy > y - 130 && cy < y + h + 290;
  });
  const enCaja = MANCHAS.filter((m) => {
    const [mx, my] = ver(m.x, m.y);
    return mx + m.rx * 1.2 > x && mx - m.rx < x + w && my + m.ry > y && my - m.ry < y + h + 130;
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.clearRect(x, y, w, h);
  agua(ctx, t, cerca, caja);
  for (let n = 1; n <= MAX_NIVEL; n++)
    if (t.lazos[n].length) tierra(ctx, t, n, cerca, enCaja, caja);
  ctx.restore();
}

/** The ones of `cuales` that are in the box, with what is painted on them. Shadows are not: they fall far. */
function enLaCaja(cuales: readonly Celda[], { x, y, w, h }: Caja, alto: number): Celda[] {
  return cuales.filter((c) => {
    const ps = c.q.map((p) => ver(...p, alto)),
      xs = ps.map((p) => p[0]),
      ys = ps.map((p) => p[1]);
    return (
      Math.max(...xs) > x - AL_LADO &&
      Math.min(...xs) < x + w + AL_LADO &&
      Math.max(...ys) > y - AL_LADO &&
      Math.min(...ys) < y + h + AL_LADO
    );
  });
}

/** Water from side to side: the land comes on top. */
function agua(
  ctx: Lienzo,
  { dibujos, adornos, lazos }: Terreno,
  cerca: readonly Celda[],
  caja: Caja,
): void {
  const h = altura(0),
    mojadas = cerca.filter((c) => dibujos[c.id].nivel === 0);
  enElPiso(ctx, lazos[0], h);
  ctx.lineWidth = 5;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
  ctx.fillStyle = '#4db3c2';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#41a3b8';
  for (const c of enLaCaja(mojadas, caja, h)) {
    ctx.beginPath();
    ctx.ellipse(...ver(c.x, c.y, h), 40, 20, 0, 0, TAU);
    ctx.fill();
  }
  enElPiso(ctx, lazos[1], h);
  ctx.lineJoin = 'round';
  for (const [ancho, color] of [
    [52, '#62c4cb'],
    [30, '#8bdad6'],
    [13, '#e4f8ef'],
  ] as const) {
    ctx.lineWidth = ancho;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  sombraDeTierra(ctx, lazos[1], h, 16);
  ctx.beginPath();
  for (const c of mojadas) sombrasDe(ctx, c, dibujos[c.id], adornos[c.id], h);
  ctx.fillStyle = SOMBRA;
  ctx.fill();
  ctx.restore();
}

function tierra(
  ctx: Lienzo,
  { dibujos, adornos, lazos }: Terreno,
  n: number,
  cerca: readonly Celda[],
  verdes: readonly Mancha[],
  caja: Caja,
): void {
  const h = altura(n),
    estas = cerca.filter((c) => dibujos[c.id].nivel === n),
    visibles = enLaCaja(estas, caja, h);
  if (n > 1) {
    ctx.save();
    enElPiso(ctx, lazos[n - 1], altura(n - 1));
    ctx.clip();
    sombraDeTierra(ctx, lazos[n], altura(n - 1), 32);
    ctx.restore();
  }
  acantilado(ctx, lazos[n], n, caja);
  enElPiso(ctx, lazos[n], h);
  ctx.fillStyle = ARRIBA[n];
  ctx.fill();
  ctx.save();
  ctx.clip();
  const nieve = n === NIEVE;
  for (const clara of [true, false]) {
    const color = nieve ? (clara ? '#ffffff' : '#ece8f2') : clara ? '#e3eda6' : '#6fae8d';
    manchas(
      ctx,
      verdes.filter((m) => m.clara === clara),
      h,
      mezcla(ARRIBA[n], color, 0.42),
    );
  }
  if (n === 1) arena(ctx, lazos[1], h);
  caminos(ctx, visibles, dibujos, h);
  for (const c of visibles) if (dibujos[c.id].patio) patio(ctx, c, h);
  ctx.beginPath();
  for (const c of estas) sombrasDe(ctx, c, dibujos[c.id], adornos[c.id], h);
  ctx.fillStyle = SOMBRA;
  ctx.fill();
  for (const c of visibles) hierba(ctx, c, dibujos[c.id], h);
  filoDeLuz(ctx, lazos[n], n);
  ctx.restore();
  flecos(ctx, lazos[n], n, caja);
}
