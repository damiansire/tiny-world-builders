/* Who walks: Angie, and a small ship for each house that a path reaches. */
import { computed } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import {
  dibujarAngie,
  dibujarVarado,
  llegadaDelVarado,
  type PoseDeAngie,
} from '../../../drawings/gente';
import { TAU } from '../../../drawings/pincel';
import { onChange } from '../../../kit/on-change';
import { conFuente } from './derivar';
import type { Mundo } from './mundo';
import { SOMBRA } from './pintar';
import { alturaDelPuente } from './puentes';
import { ALTO, LARGO, enCampo, hash, islaEn, recorrer } from './suelo';
import type { Colgante, Lienzo } from './tipos';

/** How many ships can be out at once. The rest stay at home. */
const FUERA = 24;
/** A place where a foot can go, with the ones it leads to. */
interface Nudo {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Its island, or -1 on a bridge between two. */
  readonly i: number;
  /** That bridge, and how far along it is, from 0 to 1. */
  readonly p: Colgante | null;
  readonly s: number;
  readonly v: number[];
}
export interface Alguien {
  /** The house where it lives; 0 is Angie. */
  readonly casa: number;
  readonly vel: number;
  readonly llega: number;
  x: number;
  y: number;
  z: number;
  i: number;
  p: Colgante | null;
  s: number;
  en: number;
  ruta: number[] | null;
  paso: number;
  u: number;
  espera: number;
  vuelta: number;
  anda: number;
  mira: number;
  salto: number;
  nudos: Nudo[] | null;
}

/** What the light changes of somebody: the shadow, and Angie, who is made of pictures. */
export interface Aspecto {
  /** `salto` is how high the feet are now. */
  sombra(c: Lienzo, g: Alguien, salto: number): void;
  angie(c: Lienzo, g: Alguien, pose: PoseDeAngie): void;
}
export const TALLA_DE_ANGIE = 1.12;
const DE_SIEMPRE: Aspecto = {
  sombra(c, _, salto) {
    c.fillStyle = SOMBRA;
    c.beginPath();
    c.ellipse(5, 1, 19 - salto * 0.3, 7 - salto * 0.1, 0, 0, TAU);
    c.fill();
  },
  angie(c, _, pose) {
    c.scale(TALLA_DE_ANGIE, TALLA_DE_ANGIE);
    dibujarAngie(c, pose);
  },
};

/** The net of paths, with the height of each place. */
function tejer(mundo: Mundo): Nudo[] {
  const { suelo } = mundo.entorno(),
    islas = mundo.islas(),
    nudos: Nudo[] = [];
  const colgantes = mundo.colgantes(),
    puentes = mundo.puentes(),
    escaleras = mundo.escaleras(),
    fuentes = mundo.plazas().filter(conFuente);
  interface Tramo {
    readonly a: { x: number; y: number };
    readonly b: { x: number; y: number };
    readonly largo: number;
  }
  const cuanto = (p: Tramo, x: number, y: number): number | null => {
    const dx = p.b.x - p.a.x,
      dy = p.b.y - p.a.y,
      s = ((x - p.a.x) * dx + (y - p.a.y) * dy) / (dx * dx + dy * dy);
    return s > 0 && s < 1 && Math.abs((x - p.a.x) * dy - (y - p.a.y) * dx) / p.largo < 60
      ? s
      : null;
  };
  for (const c of mundo.camino()) {
    let antes = -1;
    for (const q of recorrer(c.puntos, 22)) {
      const n = nudoEn(q.x, q.y);
      if (!n) {
        antes = -1;
        continue;
      }
      const k = nudos.push(n) - 1;
      if (antes >= 0) {
        n.v.push(antes);
        nudos[antes].v.push(k);
      }
      antes = k;
    }
  }
  function nudoEn(x: number, y: number): Nudo | null {
    if (fuentes.some((f) => Math.hypot(f.x - x, f.y - y) < 62)) return null;
    if (enCampo(suelo.tierra, x, y) < 10)
      for (const p of colgantes) {
        const s = cuanto(p, x, y);
        if (s === null) continue;
        if (p.muelle && s > 0.8) return null;
        return {
          x: p.a.x + (p.b.x - p.a.x) * s,
          y: p.a.y + (p.b.y - p.a.y) * s,
          z: 0,
          i: -1,
          p,
          s,
          v: [],
        };
      }
    const i = islaEn(islas, x, y);
    if (i < 0) return null;
    let z = enCampo(suelo.loma, x, y) > 0 ? ALTO : 0;
    for (const e of escaleras) {
      const u = ((x - e.x) * e.dx + (y - e.y) * e.dy) / LARGO;
      if (u > -0.05 && u < 1 && Math.hypot(x - e.x, y - e.y) < 84) z = ALTO * (1 - Math.max(0, u));
    }
    for (const b of puentes) {
      const s = cuanto(b, x, y);
      if (s !== null) {
        z = alturaDelPuente(b, s);
        break;
      }
    }
    return { x, y, z, i, p: null, s: 0, v: [] };
  }
  // Around the fountain, never through it.
  for (const f of fuentes) {
    const n = 16,
      a = nudos.length;
    for (let k = 0; k < n; k++) {
      const g = (k / n) * TAU;
      nudos.push({
        x: f.x + Math.cos(g) * 74,
        y: f.y + Math.sin(g) * 74,
        z: f.z,
        i: islaEn(islas, f.x, f.y),
        p: null,
        s: 0,
        v: [a + ((k + 1) % n), a + ((k + n - 1) % n)],
      });
    }
  }
  // Two places that touch are joined, whichever path each one belongs to.
  const casillas = new Map<number, number[]>();
  nudos.forEach((n, k) => {
    const cx = Math.floor(n.x / 40),
      cy = Math.floor(n.y / 40);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const j of casillas.get((cx + a) * 999 + cy + b) ?? []) {
          const o = nudos[j];
          if (
            Math.hypot(n.x - o.x, n.y - o.y) < 34 &&
            Math.abs(n.z - o.z) < 24 &&
            !n.v.includes(j)
          ) {
            n.v.push(j);
            o.v.push(k);
          }
        }
    const g = cx * 999 + cy,
      l = casillas.get(g);
    if (l) l.push(k);
    else casillas.set(g, [k]);
  });
  return nudos;
}
function cercano(nudos: readonly Nudo[], x: number, y: number): number {
  let r = -1,
    m = Infinity;
  nudos.forEach((n, k) => {
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d < m) {
      m = d;
      r = k;
    }
  });
  return r;
}
/** The shortest way from one place to another, or nothing when no path joins them. */
function rumbo(nudos: readonly Nudo[], a: number, b: number): number[] | null {
  const de = new Int32Array(nudos.length).fill(-1),
    cola = [a];
  de[a] = a;
  for (let q = 0; q < cola.length && de[b] < 0; q++)
    for (const v of nudos[cola[q]].v)
      if (de[v] < 0) {
        de[v] = cola[q];
        cola.push(v);
      }
  if (de[b] < 0) return null;
  const r = [b];
  while (r[r.length - 1] !== a) r.push(de[r[r.length - 1]]);
  return r.reverse();
}

export function crearGente(mundo: Mundo, reloj: () => number, empezo: () => boolean) {
  const red = computed(() => tejer(mundo));
  const nuevo = (
    casa: number,
    x: number,
    y: number,
    vel: number,
    espera: number,
    llega: number,
  ): Alguien => ({
    casa,
    x,
    y,
    vel,
    espera,
    llega,
    z: 0,
    i: 0,
    p: null,
    s: 0,
    en: 0,
    ruta: null,
    paso: 0,
    u: 0,
    vuelta: Math.floor(hash(casa, 5, 202) * 50),
    anda: 0,
    mira: 0,
    salto: -9,
    nudos: null,
  });
  const gente = [nuevo(0, -60, 150, 62, 0, -9)];
  const parar = onChange(() => {
    const viven = mundo.vecinos().slice(0, FUERA),
      ids = new Set(viven.map((c) => c.c));
    for (let k = gente.length - 1; k > 0; k--) if (!ids.has(gente[k].casa)) gente.splice(k, 1);
    for (const c of viven)
      if (!gente.some((g) => g.casa === c.c))
        gente.push(
          nuevo(c.c, c.x + 24, c.y + 74, 46, 1 + hash(c.c, 3, 201) * 9, empezo() ? reloj() : -9),
        );
  });

  function andar(g: Alguien, dt: number): void {
    const nudos = red();
    if (!nudos.length) return;
    if (g.nudos !== nudos) {
      g.nudos = nudos;
      g.ruta = null;
      g.en = cercano(nudos, g.x, g.y);
      const { x, y, z, i, p, s } = nudos[g.en];
      Object.assign(g, { z, i, p, s });
      if (Math.hypot(x - g.x, y - g.y) > 60 || !g.casa) {
        g.x = x;
        g.y = y;
      }
    }
    if (!g.ruta) {
      g.espera -= dt;
      if (g.espera > 0) return;
      g.vuelta++;
      // One time out of two it goes home.
      const casa = g.casa && g.vuelta % 2 ? mundo.casas().find((c) => c.c === g.casa) : null;
      g.ruta = rumbo(
        nudos,
        g.en,
        casa
          ? cercano(nudos, casa.x, casa.y + 66)
          : Math.floor(hash(g.vuelta, g.casa, 203) * nudos.length),
      );
      g.paso = g.u = 0;
      if (!g.ruta || g.ruta.length < 2) {
        g.ruta = null;
        g.espera = 0.4;
      }
      return;
    }
    const a = nudos[g.ruta[g.paso]],
      b = nudos[g.ruta[g.paso + 1]],
      l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    g.u += (g.vel * dt) / l;
    g.anda += dt * g.vel;
    const u = Math.min(1, g.u),
      mas = (p: number, q: number) => p + (q - p) * u;
    g.x = mas(a.x, b.x);
    g.y = mas(a.y, b.y);
    g.z = mas(a.z, b.z);
    g.p = a.p ?? b.p;
    g.i = a.i >= 0 ? a.i : b.i;
    g.s =
      a.p && b.p
        ? mas(a.s, b.s)
        : a.p
          ? mas(a.s, Math.round(a.s))
          : b.p
            ? mas(Math.round(b.s), b.s)
            : 0;
    g.mira += (((b.x - a.x) / l) * 60 - g.mira) * Math.min(1, dt * 7);
    if (g.u < 1) return;
    g.u = 0;
    g.paso++;
    g.en = g.ruta[g.paso];
    if (g.paso >= g.ruta.length - 1) {
      g.ruta = null;
      g.espera = 1.5 + hash(g.vuelta, 7, 204) * 5;
    }
  }

  return {
    gente: gente as readonly Alguien[],
    andar(dt: number): void {
      for (const g of gente) if (dt || !g.nudos) andar(g, dt);
    },
    /** Stands on (0, 0). `quieto` when the person asked for no movement. */
    dibujar(g: Alguien, c: Lienzo, t: number, quieto: boolean, como = DE_SIEMPRE): void {
      c.save();
      const salto = Math.max(0, Math.sin(limitar((t - g.salto) / 0.45, 0, 1) * Math.PI)) * 26;
      como.sombra(c, g, salto);
      c.translate(0, (g.casa ? -7 : 0) - salto);
      if (!g.casa) {
        como.angie(c, g, {
          yaw: g.ruta ? g.mira : g.mira * 0.4,
          paso: g.ruta ? g.anda * 0.13 : 0,
        });
      } else {
        const l = llegadaDelVarado(quieto ? 1 : limitar((t - g.llega) / 1.8, 0, 1));
        c.translate(l.lejos * 260, -l.lejos * 420);
        dibujarVarado(c, g.casa, quieto ? 0 : t, {
          mira: limitar(g.mira / 60, -1, 1),
          fuego: Math.max(l.fuego, g.ruta ? 0.25 : 0),
        });
      }
      c.restore();
    },
    destruir: parar,
  };
}
