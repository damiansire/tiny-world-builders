/* What goes on the houses with corners: a roof of crystal, one of striped canvas, and the chimney. */
import { limitar } from '../../../../drawings/azar';
import { TAU, TINTA, poligono } from '../../../../drawings/pincel';
import { azar, mez } from '../numeros';
import { CP, CZ } from '../suelo';
import type { Lienzo, Punto } from '../tipos';
import type { Pieza } from './pared';
import {
  caja,
  cara,
  enPared,
  enSombra,
  envolver,
  figura,
  ovalo,
  type Proyector,
  type Vertice,
} from './solido';

/** From the darkest to the one that shines. */
const ROSAS = [
  '#8f0a52',
  '#a80a5a',
  '#c30263',
  '#dc0467',
  '#f0167f',
  '#f637a8',
  '#ff66bd',
  '#ff9ad3',
];
const media = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0) / n.length;
const en = ([x, y]: Punto, dibujar: (ctx: Lienzo) => void): Pieza => ({ x, y, dibujar });

export function chimenea(P: Proyector, [x, y, z]: Vertice, alto: number): Pieza {
  const [px, py] = P(x, y, z + alto);
  return {
    x: px,
    y: py,
    humo: true,
    dibujar(ctx) {
      const cima = z + alto;
      caja(ctx, P, [x - 8, x + 8], [y - 8, y + 8], [z, cima], '#c48f6c');
      caja(ctx, P, [x - 11, x + 11], [y - 11, y + 11], [cima, cima + 8], '#d8ab88');
      ovalo(ctx, ...P(x, y, cima + 8), 5.5);
      ctx.fillStyle = TINTA;
      ctx.fill();
    },
  };
}

/** Crystal: rings of points joined with triangles, each one with the pink that its light gives. */
export function techoDeGema(
  P: Proyector,
  a: number,
  b: number,
  z: number,
  alto: number,
  id: number,
): readonly Pieza[] {
  const anillo = (cuanto: number, h: number, esquina: number): Vertice[] => {
    const x = a * cuanto,
      y = b * cuanto,
      c = Math.min(x, y) * esquina;
    return [
      [-x + c, y, h],
      [x - c, y, h],
      [x, y - c, h],
      [x, -y + c, h],
      [x - c, -y, h],
      [-x + c, -y, h],
      [-x, -y + c, h],
      [-x, y - c, h],
    ];
  };
  const [alero, medio, cima] = [
    anillo(1, z, 0.42),
    anillo(0.8, z + alto * 0.56, 0.5),
    anillo(0.4, z + alto, 0.62),
  ];
  const facetas: { readonly puntos: readonly Punto[]; readonly color: string }[] = [];
  const faceta = (v: readonly Vertice[], brillo = 0): void => {
    const [p, q, r] = v,
      u = [0, 1, 2].map((k) => q[k] - p[k]),
      w = [0, 1, 2].map((k) => r[k] - p[k]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    // Whichever way its corners go around, it looks outwards.
    if (n[0] * media([p[0], q[0], r[0]]) + n[1] * media([p[1], q[1], r[1]]) + n[2] * 20 < 0)
      n = n.map((k) => -k);
    if ((n[0] * P.s + n[1] * P.c) * CZ + n[2] * CP <= 0) return;
    const luz = P.luz(n[0], n[1], n[2]) + (azar(id, facetas.length, 5) - 0.5) * 0.1 + brillo,
      tono = Math.round(mez(-0.6, 7.4, limitar((luz - 0.14) / 0.82, 0, 1)));
    facetas.push({ puntos: v.map((k) => P(...k)), color: ROSAS[limitar(tono, 0, 7)] });
  };
  for (let k = 0; k < 8; k++) {
    const s = (k + 1) % 8;
    faceta([alero[k], alero[s], medio[k]]);
    faceta([alero[s], medio[s], medio[k]]);
    faceta([medio[k], medio[s], cima[s]]);
    faceta([medio[k], cima[s], cima[k]]);
  }
  faceta(cima, 0.06);

  // From the back to the front, and they arrive in handfuls.
  const bajo = (f: { readonly puntos: readonly Punto[] }) => Math.max(...f.puntos.map((p) => p[1])),
    enOrden = [...facetas].sort((f, g) => bajo(f) - bajo(g)),
    PUNADOS = 7,
    piezas: Pieza[] = [];
  for (let g = 0; g < PUNADOS; g++) {
    const suyas = enOrden.filter((_, k) => Math.floor((k * PUNADOS) / enOrden.length) === g),
      puntos = suyas.flatMap((f) => f.puntos);
    if (puntos.length)
      piezas.push(
        en([media(puntos.map((p) => p[0])), media(puntos.map((p) => p[1]))], (ctx) => {
          for (const f of suyas) cara(ctx, f.puntos, f.color, 0);
        }),
      );
  }
  piezas.push({
    x: 0,
    y: 0,
    quieta: true,
    dibujar(ctx) {
      poligono(ctx, envolver([...alero, ...medio, ...cima].map((v) => P(...v))));
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = TINTA;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // The edge of the top, where the light comes from.
      ctx.strokeStyle = 'rgba(255,240,250,.85)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const k of [7, 6, 5, 4]) ctx.lineTo(...P(...cima[k]));
      ctx.stroke();
    },
  });
  return piezas;
}

/** Striped canvas on both slopes, with the scalloped edge towards us and the ridge along it. */
export function techoDeTaller(
  P: Proyector,
  a: number,
  b: number,
  z: number,
  alto: number,
  color: string,
  muroX: number,
  muroY: number,
): readonly Pieza[] {
  const lado = P.s > 0 ? 1 : -1,
    cima = z + alto,
    borde = z - 4,
    cuantas = Math.max(6, Math.round((a * 2) / 19)) | 1,
    w = (a * 2) / cuantas,
    luzAtras = P.luz(0, -alto, b),
    luzDeFrente = P.luz(0, alto, b),
    piezas: Pieza[] = [];
  if (Math.abs(P.s) > 0.04) {
    const x = lado * muroX;
    piezas.push(
      en(P(x, 0, z + alto / 2), (ctx) => {
        cara(
          ctx,
          [P(x, -muroY, z), P(x, muroY, z), P(x, 0, cima)],
          enSombra(color, P.luz(lado, 0, 0)),
        );
        enPared(ctx, P, [x, 0, z + 1], [0, -lado], (c) => {
          c.beginPath();
          c.arc(0, -13, 7, 0, TAU);
          figura(c, '#ffd96a', 2);
        });
      }),
    );
  }
  for (let k = 0; k < cuantas; k++) {
    const x0 = -a + w * k,
      x1 = x0 + w,
      tela = k % 2 ? '#fdf6ea' : '#4fb39c';
    piezas.push(
      en(P((x0 + x1) / 2, b / 2, z + alto / 2), (ctx) => {
        cara(
          ctx,
          [P(x0, 0, cima), P(x1, 0, cima), P(x1, -b, borde), P(x0, -b, borde)],
          enSombra(tela, luzAtras + 0.05),
          2,
        );
        const p = P(x0, b, borde),
          q = P(x1, b, borde);
        ctx.beginPath();
        ctx.moveTo(...P(x0, 0, cima));
        ctx.lineTo(...P(x1, 0, cima));
        ctx.lineTo(...q);
        ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 13, ...p);
        ctx.closePath();
        figura(ctx, enSombra(tela, luzDeFrente + 0.12), 2);
      }),
    );
  }
  piezas.push(
    en(P(0, 0, cima), (ctx) =>
      caja(ctx, P, [-a - 3, a + 3], [-4, 4], [cima - 3, cima + 4], '#c98a55', 2.2),
    ),
  );
  return piezas;
}
