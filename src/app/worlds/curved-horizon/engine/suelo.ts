/* What lies on the ground: tones of grass, water, paths, squares and the steps to each door. */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Lazo } from './contornos';
import { LO_MAS_LEJOS, empedrar } from './empedrar';
import { ALZA, C, N, celdaDe } from './mapa';
import type { Mundo } from './mundo';
import type { Pasto } from './pasto';
import type { Plano } from './plano';
import { W, esquina, type Rejilla } from './rejilla';
import type { Pieza, Relieve } from './relieve';
import type { Lienzo } from './tipos';

/** Two more tones for the grass of each level. The last ones are snow. */
const CLAROS = ['#cfe6a8', '#cbe3a6', '#dae8b2', '#ffffff', '#ffffff'],
  HONDOS = ['#79b083', '#a0ca8f', '#b5d398', '#dbe6f5', '#eaf1fb'];
const PIEDRITAS = ['#f9ecca', '#d3b582', '#c3b3b8'],
  LOSAS = ['#f2e4cf', '#e8d3c0', '#e2cbd0', '#efdcd6', '#dcc6d6'];
/** The pebbles of the path, five in each cell: where each one is, and its size. */
const GUIJARROS = Float32Array.from({ length: N * 15 }, (_, k) => {
  const c = Math.floor(k / 15),
    q = Math.floor((k % 15) / 3);
  return [azar(c + q * 7), azar(c * 3 + q * 5), 2.4 + 3.6 * azar(c * 5 + q)][k % 3];
});
/** In pixels: smaller than this, nobody would see it. */
const SE_NOTA = 0.7;
export const claroDe = (nivel: number): string => CLAROS[nivel];
export type Suelo = ReturnType<typeof crearSuelo>;

export function crearSuelo(
  mundo: Mundo,
  camara: Camara,
  { suelto }: Plano,
  rejilla: Rejilla,
  pasto: Pasto,
) {
  const { cam, P, en, enMundo, trazar } = camara;

  function llenar(ctx: Lienzo, lazos: readonly Lazo[], color: string, h: number, baja = 0): void {
    if (!lazos.length) return;
    ctx.beginPath();
    trazar(ctx, lazos, h, baja);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function orilla(
    ctx: Lienzo,
    lazos: readonly Lazo[],
    color: string,
    ancho: number,
    h: number,
    baja = 0,
  ): void {
    ctx.beginPath();
    trazar(ctx, lazos, h, baja, true);
    ctx.lineWidth = ancho * cam.S;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function pintarAgua(ctx: Lienzo, { agua }: Pieza, h: number): void {
    ctx.lineJoin = ctx.lineCap = 'round';
    orilla(ctx, agua, '#7fb286', 34, h);
    orilla(ctx, agua, '#f0dfb2', 27, h);
    orilla(ctx, agua, '#fbeecb', 12, h);
    // Its edge, and the water a little lower.
    ctx.beginPath();
    trazar(ctx, agua, h);
    ctx.lineWidth = 3 * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    trazar(ctx, agua, h, 11);
    ctx.fillStyle = '#4bb0c0';
    ctx.fill();
    orilla(ctx, agua, '#6cc7cf', 62, h, 11);
    orilla(ctx, agua, '#8fdde0', 34, h, 11);
    orilla(ctx, agua, '#c6f0ec', 14, h, 11);
    // The bank goes over it: what is in one of two outlines, one lower than the other, and not in both. A second
    // clip would do it too, but each one is a mask of all the water. From the ground down to the water, that is 11
    // under it: all of the bank, its damp part, and its edge in ink.
    for (const [de, a, color] of [
      [0, 11, '#c79a78'],
      [5.5, 10.5, '#a87a66'],
      [0, 1.5, TINTA],
    ] as const) {
      ctx.beginPath();
      trazar(ctx, agua, h, de);
      trazar(ctx, agua, h, a);
      ctx.fillStyle = color;
      ctx.fill('evenodd');
    }
    orilla(ctx, agua, '#ffffff', 3.2, h, 11);
    ctx.restore();
  }

  function pintarSenda(ctx: Lienzo, z: Pieza, h: number, g: Relieve): void {
    ctx.lineJoin = 'round';
    orilla(ctx, z.camino, '#7fae7c', 11, h);
    ctx.beginPath();
    trazar(ctx, z.camino, h);
    ctx.lineWidth = 4 * cam.S;
    ctx.strokeStyle = '#8b6d55';
    ctx.stroke();
    ctx.fillStyle = '#ecd8ab';
    ctx.fill();
    ctx.save();
    ctx.clip();
    orilla(ctx, z.camino, '#ddc290', 12, h);
    rejilla.medir(g);
    const { r } = rejilla,
      { camino, agua, enPlaza } = mundo.entorno(),
      piedras = PIEDRITAS.map(() => new Path2D());
    for (const k of z.suyas) {
      const c = g.de[k];
      if (!camino[c] || agua[c] || enPlaza[c]) continue;
      const q0 = esquina(k),
        q1 = q0 + 1,
        q2 = q0 + W;
      const x0 = r.x[q0] + r.sx[q0] * h,
        y0 = r.y[q0] + r.sy[q0] * h,
        abajo = r.y[q2] + r.sy[q2] * h > cam.H + 90;
      if (r.d[q2] > 0 || x0 < -90 || x0 > cam.W + 90 || abajo) continue;
      for (let q = 0; q < 5; q++) {
        const n = 3 * (c * 5 + q),
          t = GUIJARROS[n + 2] * r.s[q0];
        if (t < SE_NOTA) continue;
        const u = GUIJARROS[n],
          v = GUIJARROS[n + 1],
          x = x0 + (r.x[q1] - r.x[q0]) * u + (r.x[q2] - r.x[q0]) * v,
          y = y0 + (r.y[q1] - r.y[q0]) * u + (r.y[q2] - r.y[q0]) * v,
          p = piedras[q < 2 ? 0 : q < 4 ? 1 : 2];
        p.moveTo(x + t * 1.3, y);
        p.ellipse(x, y, t * 1.3, t * (0.25 + 0.75 * r.k[q0]), 0, 0, TAU);
      }
    }
    piedras.forEach((p, k) => {
      ctx.fillStyle = PIEDRITAS[k];
      ctx.fill(p);
    });
    ctx.restore();
  }

  /** Rings of flagstones around the fountain. */
  function pintarPlazas(ctx: Lienzo, z: Pieza, h: number): void {
    ctx.save();
    ctx.beginPath();
    trazar(ctx, z.plaza, h);
    ctx.lineWidth = 4.4 * cam.S;
    ctx.strokeStyle = '#5b4453';
    ctx.stroke();
    ctx.fillStyle = '#c0a5a4';
    ctx.fill();
    ctx.clip();
    const { enPlaza } = mundo.entorno();
    for (const p of mundo.plazas()) {
      if (p.nivel !== z.nivel) continue;
      const tonos = LOSAS.map(() => new Path2D()),
        radio = Math.min(p.radio + C, LO_MAS_LEJOS);
      // The middle of a big one can be in another turn than the part that is seen.
      for (const [u0, v0] of camara.vueltas(p.u, p.v, radio))
        empedrar(
          radio,
          // A big square is mostly out of sight, and a crooked one has holes.
          (u, v) => aLaVista(u0 + u, v0 + v) && cercaDePlaza(enPlaza, p.u + u, p.v + v),
          (tono, r, a0, a1) => {
            const losa = tonos[Math.floor(tono * LOSAS.length)],
              junta = 1.6 / (r + 14);
            ESQUINAS.forEach(([lado, lejos], q) => {
              const g = lado < 0 ? a0 + junta : lado > 0 ? a1 - junta : (a0 + a1) / 2,
                w = r + lejos;
              en(u0 + Math.cos(g) * w, v0 + Math.sin(g) * w, h, true);
              if (q) losa.lineTo(P.x, P.y);
              else losa.moveTo(P.x, P.y);
            });
            losa.closePath();
          },
        );
      tonos.forEach((s, k) => {
        ctx.fillStyle = LOSAS[k];
        ctx.fill(s);
      });
    }
    orilla(ctx, z.plaza, '#8f7480', 15, h);
    orilla(ctx, z.plaza, '#f7ead8', 11, h);
    ctx.restore();
  }
  const aLaVista = (u: number, v: number): boolean =>
    Math.abs(u - cam.u) < cam.uMedio + C && v > cam.desde && v < cam.v + 900;

  /** Stepping stones from a door to its path. */
  function pintarSenderos(ctx: Lienzo, nivel: number, h: number): void {
    const libre = mundo.libre();
    for (const s of mundo.senderos()) {
      if (s.nivel !== nivel) continue;
      const du = s.a[0] - s.de[0],
        dv = s.a[1] - s.de[1],
        n = Math.round(Math.hypot(du, dv) / 21);
      for (let k = 0; k <= n; k++) {
        const t = (k + 0.3) / (n + 0.3),
          u = s.de[0] + du * t * t,
          v = s.de[1] + dv * (1 - (1 - t) ** 2) - 8 * (1 - t);
        if (k && !libre[celdaDe(u, v)]) continue;
        enMundo(u + (k % 2 ? 5 : -5), v, h);
        if (P.d > 0 || P.x < -20 || P.x > cam.W + 20 || P.y > cam.H + 20) continue;
        ctx.beginPath();
        ctx.ellipse(P.x, P.y, 12 * P.s, (3 + 8 * P.k) * P.s, 0, 0, TAU);
        ctx.lineWidth = 2.6 * P.s;
        ctx.strokeStyle = '#6d5a5c';
        ctx.stroke();
        ctx.fillStyle = k % 2 ? '#efe4d2' : '#e0cfc6';
        ctx.fill();
      }
    }
  }

  return {
    /** All that decides how a piece of ground looks while the camera is still. */
    partes(z: Pieza, g: Relieve): unknown[] {
      // The outlines of the same cells are the same list.
      const con = (l: readonly Lazo[]) => (l.length ? l : null),
        en = <T extends { readonly nivel: number }>(l: readonly T[], f: (o: T) => unknown) =>
          l
            .filter((o) => o.nivel === z.nivel)
            .map(f)
            .join(' ');
      return [
        ...[z.borde, z.agua, z.camino, z.plaza, z.claro, z.hondo].map(con),
        ...z.hijos.map((h) => h.borde),
        en(mundo.senderos(), (s) => [s.de, s.a].join()),
        en(mundo.plazas(), (p) => [p.u, p.v, p.radio].join()),
        ...pasto.de(z, g),
      ];
    },
    pintar(ctx: Lienzo, z: Pieza, g: Relieve): void {
      const h = z.nivel * ALZA;
      suelto(ctx);
      ctx.globalAlpha = z.nivel ? 1 : 0.55;
      llenar(ctx, z.claro, CLAROS[z.nivel], h);
      llenar(ctx, z.hondo, HONDOS[z.nivel], h);
      ctx.globalAlpha = 1;
      if (z.agua.length) pintarAgua(ctx, z, h);
      if (z.camino.length) pintarSenda(ctx, z, h, g);
      if (z.plaza.length) pintarPlazas(ctx, z, h);
      pintarSenderos(ctx, z.nivel, h);
    },
    /** Never inside a clip: hundreds of small stamps cost ten times more there, on a phone. */
    matas: pasto.pintar,
  };
}
/** The outline of a flagstone: which of its sides, and how far from the middle of the square. */
const ESQUINAS = [
  [-1, 1.5],
  [-1, 25.5],
  [0, 25.5],
  [1, 25.5],
  [1, 1.5],
  [0, 1.5],
] as const;
const cercaDePlaza = (enPlaza: Uint8Array, u: number, v: number): boolean =>
  [-30, 30].some((a) => [-30, 30].some((b) => enPlaza[celdaDe(u + a, v + b)]));
