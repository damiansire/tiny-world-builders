/* The treasury: a chest with a round lid, a funnel where the coins come in, and its bell. */
import { TAU, TINTA, bola, poligono } from '../../../../drawings/pincel';
import type { Lienzo, Punto } from '../tipos';
import { letra, letrero } from './letras';
import { caja, cara, enPared, enSombra, envolver, figura, girar, ovalo, vara } from './solido';

const P = girar(9),
  /** Half of its width and of its depth, where the chest begins, where its lid does and how much it curves. */
  A = 64,
  B = 44,
  BASE = 20,
  TAPA = 92,
  CURVA = 34,
  NARANJA = '#f2ab41',
  BANDA = '#a8602a';
/** The lid seen from its side, from the front to the back. */
const ARCO = Array.from({ length: 9 }, (_, k): Punto => {
  const a = (k / 8) * Math.PI;
  return [Math.cos(a) * B, TAPA + Math.sin(a) * CURVA];
});

export function dibujarTesoreria(ctx: Lienzo): void {
  caja(ctx, P, [-94, 94], [-68, 68], [0, 10], '#c3ad82', 2.6, '#d3bf95');
  caja(ctx, P, [-78, 78], [-56, 56], [10, BASE], '#dccaa2', 2.6, '#ebdcb8');
  cara(
    ctx,
    [P(A, -B, BASE), P(A, B, BASE), ...ARCO.map(([y, z]) => P(A, y, z))],
    enSombra(NARANJA, P.luz(1, 0, 0)),
  );
  franja(ctx, -A, A, NARANJA, 5);
  // The wooden bands go all the way around.
  for (const x of [-52, 38]) {
    franja(ctx, x, x + 14, BANDA, 4.4);
    for (const [y, z] of [[B, 34], [B, 78], ARCO[2], ARCO[4]])
      // prettier-ignore
      bola(ctx, ...P(x + 7, y, z), 2.5, '#f7dfa6');
  }
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...P(-30, ...ARCO[3]));
  ctx.lineTo(...P(26, ...ARCO[3]));
  ctx.stroke();
  enPared(ctx, P, [0, B, BASE], [1, 0], (c) => {
    c.beginPath();
    c.arc(0, -40, 32, 0, TAU);
    figura(c, '#fff6e6', 2.8);
    letra(c, '32', 0, -38, 34);
  });
  embudo(ctx);
  campana(ctx);
  palanca(ctx);
  letrero(ctx, P, [-112, 62], { alto: 74, ancho: 46, tabla: 36 }, '#dff3ee', (c) =>
    letra(c, '32', 0, 1, 22),
  );
  candado(ctx);
}

/** A slice of the chest, from the floor of its front to the back of its lid. */
function franja(ctx: Lienzo, x0: number, x1: number, color: string, tinta: number): void {
  const borde = [
    P(x0, B, BASE),
    P(x1, B, BASE),
    ...ARCO.flatMap(([y, z]) => [P(x0, y, z), P(x1, y, z)]),
  ];
  poligono(ctx, envolver(borde));
  ctx.lineWidth = tinta;
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  ctx.stroke();
  cara(
    ctx,
    [P(x0, B, BASE), P(x1, B, BASE), P(x1, B, TAPA), P(x0, B, TAPA)],
    enSombra(color, P.luz(0, 1, 0) + 0.16),
    0,
  );
  for (let k = ARCO.length - 2; k >= 0; k--) {
    const [y0, z0] = ARCO[k],
      [y1, z1] = ARCO[k + 1],
      luz = P.luz(0, z0 === z1 ? 0 : (y0 + y1) / 2, (z0 + z1) / 2 - TAPA + 8);
    cara(
      ctx,
      [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1)],
      enSombra(color, luz + 0.05),
      0,
    );
  }
}

/** Open to the sky, with coins inside. */
function embudo(ctx: Lienzo): void {
  const boca = (e: number, z: number): Punto[] => [
    P(-e, -e * 0.72, z),
    P(e, -e * 0.72, z),
    P(e, e * 0.72, z),
    P(-e, e * 0.72, z),
  ];
  const abajo = boca(13, 120),
    arriba = boca(32, 158);
  cara(ctx, envolver([...abajo, ...arriba]), enSombra('#b9a4ea', 0.6));
  cara(ctx, arriba, '#d9ccf8');
  cara(ctx, boca(25, 157), '#5a4886', 2);
  for (const [x, y] of [
    [-9, 2],
    [4, -5],
    [10, 5],
    [-1, 8],
  ]) {
    // prettier-ignore
    ovalo(ctx, ...P(x, y, 150), 6.5);
    figura(ctx, '#ffd46a', 1.8);
  }
}
function campana(ctx: Lienzo): void {
  const [x, y] = P(-34, 6, 126);
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 5);
  ctx.quadraticCurveTo(x - 15, y - 24, x, y - 24);
  ctx.quadraticCurveTo(x + 15, y - 24, x + 17, y + 5);
  ctx.quadraticCurveTo(x, y + 13, x - 17, y + 5);
  figura(ctx, '#ffe08a');
  bola(ctx, x - 6, y - 13, 3.4, '#fff8dc');
}
function palanca(ctx: Lienzo): void {
  vara(ctx, [P(A + 4, 14, 66), P(A + 24, 14, 66), P(A + 24, 14, 98)], 7, '#cbbcf2');
  ctx.beginPath();
  ctx.arc(...P(A + 4, 14, 66), 8.5, 0, TAU);
  figura(ctx, '#8a78c9');
  const [x, y] = P(A + 24, 14, 102);
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, TAU);
  figura(ctx, '#ff6f5e');
  bola(ctx, x - 3, y - 3.5, 2.8, '#ffc0b4');
}
function candado(ctx: Lienzo): void {
  const [x, y] = P(-88, 62, 78);
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, TAU);
  figura(ctx, '#fff6e6', 2.2);
  ctx.fillStyle = TINTA;
  ctx.beginPath();
  ctx.roundRect(x - 4.6, y - 1.5, 9.2, 7, 1.6);
  ctx.fill();
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y - 1.6, 2.8, Math.PI, 0);
  ctx.stroke();
}

export function sombraDeTesoreria(ctx: Lienzo): void {
  const LADOS = [-1, 1],
    esquinas = LADOS.flatMap((x) => LADOS.map((y) => [x, y] as const));
  poligono(
    ctx,
    envolver(
      esquinas.flatMap(([x, y]) => [P.sombra(x * 94, y * 68), P.sombra(x * 94, y * 68, 10)]),
    ),
  );
  ctx.fill();
  poligono(
    ctx,
    envolver(
      esquinas.flatMap(([x, y]) => [
        P.sombra(x * A, y * B, BASE),
        P.sombra(x * A, y * B, TAPA),
        P.sombra(x * 60, y * 16, 126),
        P.sombra(x * 30, y * 20, 158),
      ]),
    ),
  );
  ctx.fill();
}
