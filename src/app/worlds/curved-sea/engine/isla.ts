/*
 * How an island is painted, from the water up: the floor that shows through, the foam, the beach, the grass,
 * and each terrace with its slope. The same lines come back at each height, moved a little in or out.
 */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import type { Camara } from './camara';
import {
  ARENA,
  CAMINO,
  FILO,
  MAR,
  PARED,
  PASTO,
  PASTO_BORDE,
  PASTO_CLARO,
  PASTO_OSCURO,
  SOMBRA,
} from './colores';
import { menosPuntos } from './contornos';
import { R, punto, type V3 } from './esfera';
import { claveDe, firmaDe, manchasDe, type Encima, type Mancha, type Plato } from './platos';
import { ALTURA } from './suelo';
import type { Tiempos } from './tiempos';
import type { Isla, Lazo, Lienzo, Lineas } from './tipos';
import type { Trazos } from './trazos';

/** An island with the places that are needed at its size. */
export interface Vista extends Lineas {
  readonly isla: Isla;
  /** So small that nobody would see its foam move. */
  readonly lejos: boolean;
}
type Onda = [Float32Array, Float32Array, Float32Array];
/** Where the plain is, and the beach. */
const [, PLAYA, LLANO] = ALTURA;
export type Pintor = ReturnType<typeof crearIsla>;

/** How far out of its line the edge of a terrace is painted: at the top, and at the foot of its slope. */
export const FILO_ARRIBA = 1.8,
  FILO_ABAJO = 6.5;
export function crearIsla(
  { cam, P, ver, achate, deEsteLado }: Camara,
  { lazo, llenar, paredes, franja, deAlto, abajo, arriba }: Trazos,
  tiempos: Tiempos,
  encima: () => ReadonlyMap<string, Encima>,
) {
  // --- Less detail for what is far --------------------------------------------------------------------
  const ligeras = new WeakMap<Isla, Map<number, Vista>>();
  function aLaDistancia(isla: Isla, k: 1 | 2 | 4): Vista {
    let suyas = ligeras.get(isla);
    if (!suyas) ligeras.set(isla, (suyas = new Map()));
    let v = suyas.get(k);
    if (!v) {
      const m = (ls: readonly Lazo[]) => (k === 1 ? ls : ls.map((l) => menosPuntos(l, k)));
      v = {
        isla,
        lejos: k > 2,
        bajo: m(isla.bajo),
        claro: m(isla.claro),
        arena: m(isla.arena),
        pasto: m(isla.pasto),
        lomas: isla.lomas.map((piezas) => piezas.map(m)),
        luz: m(isla.luz),
        sombra: m(isla.sombra),
      };
      suyas.set(k, v);
    }
    return v;
  }

  // --- The water around it ----------------------------------------------------------------------------
  const ondas = new WeakMap<Lazo, Onda>();
  /** The line of a shore that breathes: how far out each place of it is now. */
  function vaiven(l: Lazo, cual: 0 | 1 | 2, base: number, amplio: number): Float32Array {
    let o = ondas.get(l);
    if (!o) {
      const una = () => new Float32Array(l.n);
      ondas.set(l, (o = [una(), una(), una()]));
    }
    const q = o[cual],
      t = tiempos.t();
    for (let i = 0; i < l.n; i++)
      q[i] =
        base +
        amplio *
          (Math.sin(i * 0.42 + t * 1.4 + cual * 2) * 0.6 +
            Math.sin(i * 0.17 - t * 0.9 + cual) * 0.8);
    return q;
  }
  function espuma(c: Lienzo, { arena, lejos, isla }: Vista): void {
    const respira = 0.5 + 0.5 * Math.sin(tiempos.t() * 0.8 + isla.rad),
      capa = (cual: 0 | 1 | 2, base: number, amplio: number, color: string) =>
        llenar(c, arena, 0, 0, color, true, (l) => vaiven(l, cual, base, amplio));
    if (!lejos) {
      c.globalAlpha = 0.55;
      capa(0, 12 + respira * 5, 2.6, MAR.espuma);
      c.globalAlpha = 1;
      capa(1, 9.5 + respira * 5, 2.4, MAR.mojada);
    }
    capa(2, 4.5 + respira * 1.5, 1.6, MAR.espuma);
  }
  /** Lines that go around it on the water, farther and farther out. */
  function rizos(c: Lienzo, { bajo, lejos, isla }: Vista): void {
    const t = tiempos.t(),
      e = cam.foco / 1000;
    c.lineCap = 'round';
    c.strokeStyle = MAR.onda;
    RIZOS.slice(0, lejos ? 1 : 3).forEach(([corre, alfa], k) => {
      c.beginPath();
      for (const l of bajo)
        if (l.radio > 40) lazo(c, l, 0, corre + 5 * Math.sin(t * 0.7 - k * 0.9));
      c.globalAlpha = alfa;
      c.lineWidth = (2.2 - k * 0.4) * e;
      c.setLineDash([70 - k * 14, 26 + k * 22, 24 + k * 6, 34 + k * 16].map((x) => x * e));
      c.lineDashOffset = (k % 2 ? 1 : -1) * t * 7 * e + isla.rad;
      c.stroke();
    });
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  // --- What lies on a plate ---------------------------------------------------------------------------
  function caminos(c: Lienzo, { bandas, plazas }: Encima, h: number): void {
    const banda = (sale: number, color: string) => {
      c.beginPath();
      for (const b of bandas) franja(c, b.pasos, b.w + sale, h);
      c.fillStyle = color;
      c.fill();
    };
    if (bandas.length) banda(3.4, CAMINO.borde);
    for (const z of plazas) llenar(c, [z.lazo], h, 3.4, CAMINO.borde);
    if (bandas.length) banda(0, CAMINO.piso);
    for (const { lazo: l, radio } of plazas) {
      llenar(c, [l], h, 0, '#e4cba0');
      llenar(c, [l], h, -radio * 0.16, '#f6e6c4');
      llenar(c, [l], h, -radio * 0.3, '#e9d2a8');
      if (radio > 60) llenar(c, [l], h, -radio * 0.44, '#f6e6c4');
    }
    c.beginPath();
    for (const { pasos, w } of bandas) {
      if (w < 15) continue;
      for (let i = 1; i < pasos.length - 1; i++) {
        const { p, l } = pasos[i];
        if (plazas.some((z) => punto(z.lazo.c, p) > Math.cos((z.radio + 4) / R))) continue;
        for (const s of [0, 1]) piedrita(c, p, l, i * 7.3 + s * 3 + pasos[0].p[0] * 900, h);
      }
    }
    c.fillStyle = CAMINO.piedra;
    c.fill();
  }
  function piedrita(c: Lienzo, p: V3, l: V3, k: number, h: number): void {
    const a = ((azar(k) - 0.5) * 34) / R;
    ver([p[0] + l[0] * a, p[1] + l[1] * a, p[2] + l[2] * a], h);
    if (!deEsteLado()) return;
    const r = (3 + azar(k * 2) * 3.4) * P.k;
    c.moveTo(P.x + r, P.y);
    c.ellipse(P.x, P.y, r, r * 0.55, 0, 0, TAU);
  }
  function sombras(c: Lienzo, { cosas }: Encima): void {
    c.beginPath();
    for (const s of cosas) {
      ver(s.p, s.alto);
      if (!deEsteLado()) continue;
      const a = achate(s.p),
        e = P.k * Math.min(1, tiempos.edad(s.clave) * 3),
        rx = s.sombra * 1.02 * e,
        x = P.x + s.sombra * 0.34 * e,
        y = P.y + s.sombra * 0.1 * a * e;
      c.moveTo(x + rx, y);
      c.ellipse(x, y, rx, Math.max(2, rx * a * 0.52), 0.05, 0, TAU);
    }
    c.fillStyle = SOMBRA;
    c.fill();
    c.beginPath();
    for (const s of cosas) {
      if (!s.alumbra) continue;
      ver(s.p, s.alto);
      if (!deEsteLado()) continue;
      const rx = s.alumbra * P.k;
      c.moveTo(P.x + rx, P.y);
      c.ellipse(P.x, P.y, rx, rx * achate(s.p), 0, 0, TAU);
    }
    c.fillStyle = 'rgba(255, 222, 140, 0.24)';
    c.fill();
  }
  function loQueCarga(c: Lienzo, plato: Plato, h: number): void {
    const e = encima().get(claveDe(plato));
    if (!e) return;
    if (e.bandas.length || e.plazas.length) caminos(c, e, h);
    if (e.cosas.length) sombras(c, e);
  }

  /** Cracks on a slope and grass that hangs from its edge: without them it is a wall. */
  function grietas(c: Lienzo, l: Lazo, h0: number, h1: number, n: number): void {
    deAlto(l, h0, h1, 5);
    const { u, hor } = cam,
      { X, Y, K } = arriba;
    const cuelga: (readonly [x: number, y: number, r: number, a: number])[] = [];
    let ancho = 0;
    c.beginPath();
    for (let i = 0, j = 0; i < arriba.n; i++, j += 3) {
      const sig = (i + 1) % arriba.n;
      if (!K[i] || !K[sig] || !abajo.K[i]) continue;
      const dx = X[sig] - X[i],
        dy = Y[sig] - Y[i],
        bx = abajo.X[i] - X[i],
        by = abajo.Y[i] - Y[i];
      if (dx * by - dy * bx <= 0) continue;
      if (l.P[j] * u[0] + l.P[j + 1] * u[1] + l.P[j + 2] * u[2] < hor) continue;
      const s = azar(i * 3.7 + n),
        e = K[i];
      cuelga.push([X[i], Y[i], (5 + s * 5) * e, (4 + azar(i * 1.3) * 8) * e]);
      if (s <= 0.35) continue;
      const a = 0.3 + s * 0.2,
        b = a + 0.2 + azar(i) * 0.3;
      ancho ||= Math.max(1, e * 1.7);
      c.moveTo(X[i] + bx * a, Y[i] + by * a);
      c.lineTo(X[i] + bx * b + (azar(i * 9) - 0.5) * 5 * e, Y[i] + by * b);
    }
    c.strokeStyle = 'rgba(43, 27, 51, 0.34)';
    c.lineWidth = ancho || 1;
    c.lineCap = 'round';
    c.stroke();
    c.beginPath();
    for (const [x, y, r, a] of cuelga) {
      c.moveTo(x + r, y - 1);
      c.ellipse(x, y - 1, r, a, 0, 0, TAU);
    }
    c.fillStyle = n === 2 ? '#ffffff' : PASTO_OSCURO[n + 1];
    c.fill();
  }

  return {
    aLaDistancia,
    // What moves with the sea.
    rizos,
    espuma,
    /**
     * All that a plate has on it, as a number: with the same one, it is painted the same. Null while something is
     * still coming out of the ground there.
     */
    firma(plato: Plato): number | null {
      const e = encima().get(claveDe(plato));
      if (!e) return 0;
      return e.cosas.some((s) => tiempos.edad(s.clave) * 3 < 1) ? null : firmaDe(e);
    },
    /** The squares that a plate has on it, that may go out of its line. */
    plazas: (plato: Plato): readonly Lazo[] =>
      encima()
        .get(claveDe(plato))
        ?.plazas.map((z) => z.lazo) ?? [],
    /** The places that are covered by the paths, the shadows and the lights that it has. */
    manchas(plato: Plato): readonly Mancha[] {
      const e = encima().get(claveDe(plato));
      return e ? manchasDe(e, ALTURA[plato.n + 3]) : [];
    },
    /** The floor that shows through the water. */
    fondo(c: Lienzo, v: Vista): void {
      llenar(c, v.bajo, 0, 0, MAR.bajo);
      llenar(c, v.claro, 0, 0, MAR.orilla);
    },
    /** Upside down in the water. */
    reflejo(c: Lienzo, { pasto, lomas }: Vista): void {
      c.globalAlpha = 0.3;
      llenar(c, pasto, -13, 3, '#2f7f8f');
      c.globalAlpha = 0.24;
      lomas.forEach((ls, n) => llenar(c, ls.flat(), -ALTURA[n + 3] * 0.8, 0, EN_EL_AGUA[n]));
      c.globalAlpha = 1;
    },
    /** The beach and the grass. With `corta` false it is past the horizon: the sea will cover its foot. */
    suelo(c: Lienzo, v: Vista, corta: boolean): void {
      const { arena, pasto, luz, sombra, lejos, isla } = v;
      llenar(c, arena, 0, 1.8, ARENA.linea, corta);
      paredes(c, arena, [0, PLAYA], ARENA.pared, corta);
      llenar(c, arena, PLAYA, 0, ARENA.borde, corta);
      llenar(c, arena, PLAYA, -4, ARENA.piso, corta);
      if (corta) loQueCarga(c, { isla, n: -2, k: 0 }, PLAYA);
      if (!lejos) llenar(c, pasto, PLAYA, 5, 'rgba(150, 105, 95, 0.32)', corta);
      llenar(c, pasto, PLAYA, 1.8, FILO, corta);
      paredes(c, pasto, [PLAYA, LLANO], PARED[0], corta, 1.5);
      llenar(c, pasto, LLANO, 1.7, FILO, corta);
      llenar(c, pasto, LLANO, 0, PASTO_BORDE, corta);
      llenar(c, pasto, LLANO, -3.6, PASTO[0], corta);
      llenar(c, sombra, LLANO, 0, PASTO_OSCURO[0], corta);
      llenar(c, luz, LLANO, 0, PASTO_CLARO, corta);
      if (corta) loQueCarga(c, { isla, n: -1, k: 0 }, LLANO);
    },
    /** One terrace: its slope, also down to its hollows, and the grass or the snow on top. */
    terraza(c: Lienzo, v: Vista, n: number, k: number, corta: boolean): void {
      const l = v.lomas[n][k],
        h0 = ALTURA[n + 2],
        h1 = ALTURA[n + 3],
        nieve = n === 2;
      llenar(c, l, h0, 14, 'rgba(38, 34, 92, 0.2)', corta);
      llenar(c, l, h0, FILO_ABAJO, FILO, corta);
      paredes(c, l, [h0, h1], PARED[n + 1], corta, 5);
      if (corta) for (const o of l) grietas(c, o, h0, h1, n);
      llenar(c, l, h1, FILO_ARRIBA, FILO, corta);
      llenar(c, l, h1, 0, nieve ? '#ffffff' : PASTO_BORDE, corta);
      llenar(c, l, h1, nieve ? -8 : -4, nieve ? '#eef0fa' : PASTO[n + 1], corta);
      if (corta) loQueCarga(c, { isla: v.isla, n, k }, h1);
    },
  };
}
const RIZOS = [
  [13, 0.55],
  [30, 0.34],
  [50, 0.2],
] as const;
const EN_EL_AGUA = ['#5d8f86', '#6d8296', '#a9b4cf'];
