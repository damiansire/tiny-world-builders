/* What is in sight now, from the back to the front, each thing with the terrace that hides its feet. */
import {
  LO_MAS_ALTO,
  R,
  haciaElMedio,
  paraTapar,
  planoDetras,
  tapaDesde,
  type Camara,
} from './camara';
import type { Casa, Lienzo, Planta } from './tipos';
import type { Lugar } from './apuntar';
import { ALZA, C, MU, MV, NU, NV, O, TOPE, mod } from './mapa';
import type { Punta } from './herramientas/herramienta';
import type { Relieve } from './relieve';
import type { Sello } from './sellos';

/** Where a thing is on the screen: the last point of the camera, kept. */
interface Donde {
  x: number;
  y: number;
  s: number;
  c: number;
  n: number;
  k: number;
  d: number;
  /** Its place, in the turn that is in sight. */
  u: number;
  v: number;
  /** The terrace it stands on, and the one that hides its feet, by their order. */
  lugar: number;
  tapa: number;
  /** It stands past the horizon, but it comes this side of it. */
  asoma: boolean;
  /** How far it is from its turn that is in sight: nothing, or one turn at a side, behind or in front. */
  du: number;
  dv: number;
}
/** Nothing hides it. */
export const NADIE = 999;

/** Something that stands on the ground. What moves writes its own place. */
export interface Cosa {
  /** The key of what it grows from, to know when it appeared. */
  readonly clave: string;
  u: number;
  v: number;
  nivel: number;
  /** Over the ground of its level. */
  h: number;
  /** Half of its width, and its height. */
  readonly media: number;
  readonly alto: number;
  /** What its body has of that height: the foam of a waterfall is nothing that a hill has to cover. */
  readonly cuerpo: number;
  /** How many rows it comes towards us from the one where it stands, or -1 when it is flat, as a house is. */
  readonly hondo: number;
  /** Its size. */
  readonly e: number;
  /** How much of its width its foot darkens: 0 when it has no shadow. */
  readonly sombra: number;
  readonly sello?: () => Sello | null;
  readonly pinta: (ctx: Lienzo, t: number) => void;
  /** What the hand can take: a house or a plant. */
  readonly casa?: Casa;
  readonly planta?: Planta;
  readonly en: Donde;
}
type Suelta = Pick<Cosa, 'u' | 'v' | 'nivel' | 'media' | 'alto' | 'pinta'> & Partial<Cosa>;
export const cosa = (o: Suelta): Cosa => ({
  clave: '',
  h: 0,
  cuerpo: o.alto,
  hondo: -1,
  e: 1,
  sombra: 0,
  ...o,
  en: {
    x: 0,
    y: 0,
    s: 1,
    c: 1,
    n: 0,
    k: 1,
    d: 0,
    u: 0,
    v: 0,
    lugar: -1,
    tapa: NADIE,
    asoma: false,
    du: 0,
    dv: 0,
  },
});

export type AlaVista = ReturnType<typeof crearAlaVista>;

export function crearAlaVista({ cam, P, en, enMundo, anclar, bordeEn }: Camara) {
  const lista: Cosa[] = [];
  let suelo: Relieve | null = null,
    /** The highest level that there is now, and in each row of this window. */
    cima = 0,
    ventana: Relieve | null = null;
  const cimas = new Int8Array(NV);
  function medir(g: Relieve): void {
    ventana = g;
    for (let j = 0; j < NV; j++) cimas[j] = Math.max(...g.alto.subarray(j * NU, (j + 1) * NU));
    cima = Math.max(...cimas);
  }
  /**
   * The far end of a long bridge can be in the next turn when its near end is already here, and also when its own
   * far end is still going out below: then there are two of it. The same at the sides, when the world is seen from
   * so far that both of its ends are nearly there: what is wide goes out at one while it comes in at the other.
   * And the roof of a tall house is still over the last row of the screen when its foot is already at the far side.
   */
  const atras = new WeakMap<Cosa, Cosa>(),
    delante = new WeakMap<Cosa, Cosa>(),
    alLado = new WeakMap<Cosa, Cosa>();
  function gemela(cuales: WeakMap<Cosa, Cosa>, o: Cosa, du: number, dv: number): Cosa {
    let g = cuales.get(o);
    if (!g) cuales.set(o, (g = { ...o, en: { ...o.en } }));
    g.u = o.u;
    g.v = o.v;
    g.nivel = o.nivel;
    g.h = o.h;
    g.en.du = du;
    g.en.dv = dv;
    return g;
  }

  function entra(o: Cosa): boolean {
    enMundo(o.u, o.v, o.nivel * ALZA + o.h);
    if (o.en.du || o.en.dv) en((O.u += o.en.du), (O.v += o.en.dv), o.nivel * ALZA + o.h);
    if (o.en.dv <= 0 && P.y - (o.alto + 40) * P.s > cam.H) return false;
    if (Math.abs(O.u - cam.u) > cam.uMedio + o.media + 60) return false;
    const e = o.en;
    e.x = P.x;
    e.y = P.y + P.f * (o.alto + 40) * P.s;
    e.s = P.s;
    e.c = P.c;
    e.n = P.n;
    e.k = P.k;
    e.d = P.d;
    e.u = O.u;
    e.v = O.v;
    e.asoma = P.d > 0 && o.hondo >= 0 && O.v - mod(o.v, C) - o.hondo * C < bordeEn(O.u);
    if (e.dv > 0) return e.asoma;
    if (P.d > 0 && !e.asoma) {
      en(O.u, O.v, 0, true);
      if (e.y - (o.alto * 1.2 + 20) * e.s > P.y) return false;
    }
    return true;
  }
  /**
   * A terrace is painted all at once, and one with a hollow is in front of what stands there and also behind it. How
   * high over the foot of the thing the part that is behind begins: over all of it when there is none. What is past
   * the horizon is seen on its line.
   */
  function empiezaDetras(o: Cosa, g: Relieve, z: number, ii: number, jj: number, m: number) {
    const suya = (x: number, y: number) =>
      x >= 0 && x < NU && y >= 0 && y < NV && g.lugarDe[o.nivel + 1][y * NU + x] === z;
    // Stairs and falls lean on the wall that is at their side.
    for (let y = jj - o.hondo; y <= jj; y++) if (suya(ii - 1, y) || suya(ii + 1, y)) return 0;
    for (let y = jj + 1; y < NV; y++)
      for (let x = ii - m; x <= ii + m; x++) {
        if (!suya(x, y)) continue;
        const d = Math.min((y - jj) * C - mod(o.v, C), Math.max(0, -o.en.d * R));
        return paraTapar(planoDetras(o.en.k, d), d);
      }
    return o.cuerpo;
  }
  function suma(o: Cosa, g: Relieve): void {
    // Past the horizon there is another canvas, that is under all of the terraces.
    o.en.tapa = o.en.d > 0 && !o.en.asoma ? NADIE : quienTapa(o, g);
    lista.push(o);
  }
  /** The terrace that is in front of it and high enough to cover it. */
  const alcance = new Float64Array(TOPE + 1);
  function quienTapa(o: Cosa, g: Relieve): number {
    // Its cell, in the turn where it is painted: the window begins a bit before the place where that changes.
    const ii = Math.floor((o.u + MU * Math.round((o.en.u - o.u) / MU)) / C) - g.i0,
      jj = Math.floor((o.v + MV * Math.round((o.en.v - o.v) / MV)) / C) - g.j0,
      m = Math.max(0, Math.round((o.media - 12) / C)),
      hondo = Math.max(0, o.hondo);
    // The ground of its near end: a pier stands one row behind itself, and there the land can be lower.
    o.en.lugar =
      g.lugarDe[o.nivel][Math.max(0, jj - hondo) * NU + Math.max(0, Math.min(NU - 1, ii))];
    if (g !== ventana) medir(g);
    const sobra = cima - o.nivel;
    let tapa = NADIE,
      otra = -1,
      detras = 0;
    if (sobra <= 0) return tapa;
    for (let s = 1; s <= sobra; s++) alcance[s] = tapaDesde(o.en.k, s * ALZA);
    for (let q = Math.max(1, jj - NV + 1); q <= jj; q++) {
      // What is beside it covers from its back, and what is in front of it, from its front.
      const antes = q > hondo ? q - 1 - hondo : q - 1,
        d = mod(o.v, C) + antes * C;
      // The highest hill would not cover it from here, nor from any place that is nearer.
      if (q > hondo && d >= alcance[sobra]) break;
      // Most rows have nothing that is high enough.
      const suben = cimas[jj - q] - o.nivel;
      if (suben <= 0 || d >= alcance[suben]) continue;
      // The line of sight comes to the middle, and at the sides of the planet the hills lean out.
      const alto = Math.max(0, paraTapar(o.en.k, d)),
        corre = (o.en.u - cam.u) * (haciaElMedio(o.en.k, d) - 1) - o.en.n * alto,
        iq = ii + Math.floor((o.u + corre) / C) - Math.floor(o.u / C);
      for (let w = -m; w <= m; w++) {
        const x = iq + w;
        if (x < 0 || x >= NU) continue;
        const k = (jj - q) * NU + x,
          sube = g.alto[k] - o.nivel;
        if (sube <= 0 || d >= alcance[sube]) continue;
        // Never one that is painted before its own terrace: the grass of its ground would cover it.
        const z = g.lugarDe[o.nivel + 1][k];
        if (z <= o.en.lugar || z >= tapa) continue;
        if (z !== otra) detras = empiezaDetras(o, g, (otra = z), ii, jj, m);
        // Before it, the part that is behind would cover what is seen of the thing. After it, its foot is seen.
        const pie = sube * ALZA - paraTapar(o.en.k, d);
        if (detras >= o.cuerpo || pie >= o.cuerpo - Math.max(pie, detras)) tapa = z;
      }
    }
    return tapa;
  }
  /** The ground that is seen there, `p`, was painted over it. */
  function tapada({ en: { d, tapa } }: Cosa, p: Lugar | null): boolean {
    if (!p || !suelo) return false;
    if (d > 0) return true;
    const k = (p.j - suelo.j0) * NU + p.i - suelo.i0;
    return suelo.lugarDe[suelo.alto[k]][k] >= tapa;
  }
  /** The last point of the camera is where this thing stands. */
  function pisar({ en: { x, y, s, c, n, k, d } }: Cosa): void {
    P.x = x;
    P.y = y;
    P.s = s;
    P.c = c;
    P.n = n;
    P.k = k;
    P.d = d;
  }

  return {
    lista,
    pisar,
    mirar(g: Relieve, ...grupos: readonly (readonly Cosa[])[]): void {
      lista.length = 0;
      suelo = g;
      for (const grupo of grupos)
        for (const o of grupo) {
          if (entra(o)) suma(o, g);
          const lado = O.u - cam.u,
            techo = o.hondo < 0 && O.v - MV > cam.v + cam.bAbajo - LO_MAS_ALTO;
          if (MU - Math.abs(lado) < cam.uMedio + o.media) {
            const otra = gemela(alLado, o, lado < 0 ? MU : -MU, 0);
            if (entra(otra)) suma(otra, g);
          }
          if (techo) {
            const otra = gemela(delante, o, 0, -MV);
            if (entra(otra)) suma(otra, g);
          }
          if (o.hondo > 0) {
            const otra = gemela(atras, o, 0, MV);
            if (entra(otra)) suma(otra, g);
          }
        }
      lista.sort((a, b) => b.en.v - a.en.v);
      // Whoever is hidden takes along those further back that it covers.
      for (let q = lista.length - 1; q >= 0; q--) {
        const y = lista[q];
        if (y.en.tapa === NADIE || y.en.d > 0) continue;
        for (let w = q - 1; w >= 0; w--) {
          const x = lista[w];
          if (x.en.v - y.en.v > 320) break;
          if (
            x.en.tapa > y.en.tapa &&
            x.en.lugar < y.en.tapa &&
            Math.abs(x.en.u - y.en.u) < x.media + y.media
          )
            x.en.tapa = y.en.tapa;
        }
      }
    },
    /** With `corta`, only what is this side of the horizon. */
    pintar(ctx: Lienzo, o: Cosa, t: number, corta = false): void {
      anclar(o.u, o.v, corta, o.en.du, o.en.dv);
      pisar(o);
      o.pinta(ctx, t);
    },
    /** The terrace that something on this ground has to be painted before. */
    tapaDe: (o: Cosa, g: Relieve): number => (entra(o) ? quienTapa(o, g) : NADIE),
    /** The nearest house or plant that is seen at a pixel, where the ground is `p`. */
    en({ x, y, p }: Punta, si: (o: Cosa) => unknown): Cosa | null {
      return (
        lista.findLast((o) => {
          if (o.en.d > 0.25 || tapada(o, p)) return false;
          const dx = x - o.en.x,
            dy = y - o.en.y,
            lx = (dx * o.en.c + dy * o.en.n) / o.en.s,
            ly = (dy * o.en.c - dx * o.en.n) / o.en.s;
          const ancho = o.casa ? o.media - 14 : Math.max(20, o.media * 0.62),
            alto = o.casa ? o.alto - 26 : o.alto * 0.95;
          return Math.abs(lx) < ancho && ly < 10 && ly > -alto && !!si(o);
        }) ?? null
      );
    },
  };
}
