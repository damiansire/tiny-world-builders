/* Who lives there: Angie on the paths, and a small ship in each house that a path reaches. */
import { computed } from '@angular/core';
import { dibujarAngie, dibujarCasco, dibujarVarado } from '../../../drawings/gente';
import { limitar } from '../../../drawings/azar';
import { cosa, type Cosa } from './a-la-vista';
import type { Camara } from './camara';
import { tamanoDeFuente } from './cosas';
import { ALZA, C, DI, DJ, MV, NU, NV, celda, celdaDe, mezcla, mod, vecina } from './mapa';
import type { Mundo } from './mundo';
import type { Plano } from './plano';
import { altoDelPuente } from './puentes';
import type { Sellos } from './sellos';
import type { Tiempos } from './tiempos';
import type { Desnivel, Lienzo, Puente, Punto } from './tipos';

/** Units each second. */
const PASEA = 74;
/** The poses of Angie that are asked for, in degrees. */
const CADA = 15;
const SALTA = 0.62;

export function crearGente(
  mundo: Mundo,
  { cam }: Camara,
  { pararse }: Plano,
  sellos: Sellos,
  tiempos: Tiempos,
  quieto: () => boolean,
) {
  // --- How high somebody walks: over a bridge, on the steps, or on the ground -------------------------
  const puenteEn = computed(() => {
    const m = new Map<number, Puente>();
    for (const q of mundo.puentes()) for (const { c } of q.celdas) m.set(c, q);
    return m;
  });
  const escaleraEn = computed(() => {
    const m = new Map<number, Desnivel>();
    for (const e of mundo.escaleras())
      for (let k = 0; k < e.n; k++)
        m.set(vecina(celda(e.i + (e.d & 1 ? k : 0), e.j + (e.d & 1 ? 0 : k)), e.d), e);
    return m;
  });
  function pisoEn(u: number, v: number): number {
    const i = Math.floor(u / C),
      j = Math.floor(v / C),
      c = celda(i, j),
      base = mundo.tierra()[c] * ALZA;
    // A bridge goes a little over the cells at its ends.
    for (const d of [-1, 0, 1, 2, 3]) {
      const q = puenteEn().get(d < 0 ? c : vecina(c, d));
      // Only at its ends: what goes along its side is on the ground.
      if (!q || (d >= 0 && q.tipo !== (d & 1 ? 'v' : 'h'))) continue;
      const du = Math.round((i - (q.i0 + q.i1) / 2) / NU) * NU,
        dv = Math.round((j - (q.j0 + q.j1) / 2) / NV) * NV,
        h = altoDelPuente(q, u - du * C, v - dv * C);
      if (d < 0 || (q.tipo !== 'muelle' && h > base + 0.5 && q.nivel * ALZA === base)) return h;
    }
    const e = escaleraEn().get(c);
    if (!e) return base;
    const x = mod(u, C) / C,
      y = mod(v, C) / C,
      lejos = [x, y, 1 - x, 1 - y][e.d];
    return base + (e.de - e.a) * ALZA * limitar(1 - lejos * 1.15, 0, 1);
  }

  // --- Angie ------------------------------------------------------------------------------------------
  /** The path, without what the fountains take. */
  const seCamina = computed(() => {
    const m = mundo.camino().slice();
    for (const p of mundo.plazas())
      for (const { i, j, c } of p.celdas)
        if (Math.hypot((i + 0.5) * C - p.u, ((j + 0.5) * C - p.v) * 1.3) < 74 * tamanoDeFuente(p))
          m[c] = 0;
    return m;
  });
  const paseo = { yaw: 0, gira: 0, paso: 0, espera: 5, salto: -9, ruta: [] as Punto[] };
  /** Where she could walk when she chose her way. */
  let pisable = seCamina();
  const angie: Cosa = cosa({
    u: 25.2 * C,
    v: 10.7 * C,
    nivel: 0,
    media: 22,
    alto: 70,
    pinta(ctx) {
      const e = tiempos.ahora() - paseo.salto,
        medio = SALTA / 2,
        alto = e < medio ? 26 : 11.7;
      pararse(ctx, 1.12);
      if (e < SALTA && !quieto())
        ctx.translate(0, -Math.abs(Math.sin((e / medio) * Math.PI)) * alto);
      dibujarAngie(ctx, { yaw: Math.round(paseo.gira / CADA) * CADA, paso: paseo.paso });
    },
  });
  /** Every pose is a picture that has to load: asked for one by one, she never loses her face. */
  const ensayo = document.createElement('canvas').getContext('2d')!;
  let pose = -180;
  function ensayar(): void {
    if (pose > 180) return;
    dibujarAngie(ensayo, { yaw: pose, paso: 0 });
    pose += CADA;
  }

  function buscarRuta(): Punto[] {
    const m = seCamina(),
      t = mundo.tierra(),
      i0 = Math.floor(angie.u / C),
      j0 = Math.floor(angie.v / C);
    let ini: Punto | null = null,
      cerca = 1e9;
    for (let b = -5; b <= 5; b++)
      for (let a = -5; a <= 5; a++)
        if (m[celda(i0 + a, j0 + b)] && a * a + b * b < cerca) {
          cerca = a * a + b * b;
          ini = [i0 + a, j0 + b];
        }
    if (!ini) return [];
    const antes = new Map<number, Punto | null>([[celda(...ini), null]]),
      cola: (readonly [i: number, j: number, d: number])[] = [[...ini, 0]],
      lejos: Punto[] = [];
    for (const [i, j, d] of cola) {
      const c = celda(i, j);
      if (d > 4 && d < 30) lejos.push([i, j]);
      if (d >= 30) break;
      for (let q = 0; q < 4; q++) {
        const o = vecina(c, q);
        if (!m[o] || antes.has(o) || Math.abs(t[o] - t[c]) > 1) continue;
        antes.set(o, [i, j]);
        cola.push([i + DI[q], j + DJ[q], d + 1]);
      }
    }
    if (!lejos.length) return [];
    // Rather a place that can be seen.
    const vistos = lejos.filter(([, j]) => mod(j * C - cam.v - cam.bAbajo, MV) < 1000),
      lista = vistos.length ? vistos : lejos;
    let p: Punto | null | undefined = lista[Math.floor(Math.random() * lista.length)];
    const pasos: Punto[] = [];
    while (p) {
      pasos.unshift([(p[0] + 0.5) * C, (p[1] + 0.5) * C]);
      p = antes.get(celda(...p));
    }
    return suavizar(suavizar([[angie.u, angie.v], ...pasos])).slice(1);
  }
  function mover(dt: number): void {
    const m = seCamina();
    if (m !== pisable) {
      // Somebody took away the ground of her walk. When it was the one under her, she can still go back.
      if (paseo.ruta.some(([u, v]) => pisable[celdaDe(u, v)] && !m[celdaDe(u, v)])) paseo.ruta = [];
      pisable = m;
    }
    if (!paseo.ruta.length) {
      paseo.yaw = 0;
      paseo.espera -= dt;
      if (paseo.espera <= 0) {
        paseo.espera = 1.5 + Math.random() * 2.5;
        paseo.ruta = buscarRuta();
      }
    }
    for (let queda = PASEA * dt; queda > 0 && paseo.ruta.length;) {
      const [u, v] = paseo.ruta[0],
        du = u - angie.u,
        dv = v - angie.v,
        d = Math.hypot(du, dv);
      if (d <= queda) {
        angie.u = u;
        angie.v = v;
        queda -= d;
        paseo.ruta.shift();
        continue;
      }
      angie.u += (du / d) * queda;
      angie.v += (dv / d) * queda;
      paseo.paso += queda * 0.13;
      paseo.yaw = (Math.atan2(du, -dv) * 180) / Math.PI;
      queda = 0;
    }
    const giro = mod(paseo.yaw - paseo.gira + 180, 360) - 180;
    paseo.gira = mod(paseo.gira + giro * Math.min(1, dt * 9) + 180, 360) - 180;
  }
  /** The ground may move under her when she does not. */
  function pisar(): void {
    angie.nivel = mundo.tierra()[celdaDe(angie.u, angie.v)];
    angie.h = pisoEn(angie.u, angie.v) - angie.nivel * ALZA;
  }

  // --- The ships --------------------------------------------------------------------------------------
  interface Nave {
    readonly cosa: Cosa;
    /** From 0, in the sky, to 1, at its house. */
    llega: number;
    mira: number;
    fuego: number;
  }
  function casco(ctx: Lienzo, cual: number): void {
    const s = sellos.estampa(`casco${cual}`, [52, 52, 26, 31], (c) => dibujarCasco(c, cual));
    ctx.drawImage(s.img, -s.px, -s.py, s.w, s.h);
  }
  const naves = new Map<number, Nave>();
  let empezo = false;
  function nave(id: number): Nave {
    const n: Nave = {
      llega: empezo ? 0 : 1,
      mira: 1,
      fuego: 0,
      cosa: cosa({
        u: 0,
        v: 0,
        nivel: 0,
        media: 22,
        alto: 60,
        pinta(ctx: Lienzo, t: number) {
          const lejos = (1 - n.llega) ** 3;
          pararse(ctx, 1.05);
          ctx.translate(-lejos * 420, -lejos * 520);
          dibujarVarado(ctx, id, quieto() ? 0 : t, n, casco);
        },
      }),
    };
    return n;
  }
  function volar(dt: number, t: number): void {
    const hoy = mundo.vecinos(),
      ids = new Set(hoy.map((h) => h.id));
    for (const id of naves.keys()) if (!ids.has(id)) naves.delete(id);
    for (const h of hoy) {
      let n = naves.get(h.id);
      if (!n) naves.set(h.id, (n = nave(h.id)));
      n.llega = quieto() ? 1 : Math.min(1, n.llega + dt / 2.4);
      const a = quieto() ? 1 : t * 0.35 + h.id * 2.1,
        o = n.cosa;
      o.u = (h.i + h.an / 2) * C + Math.sin(a) * (h.ancho * 0.5 + 34);
      o.v = h.j * C - 26 - 16 * Math.cos(a * 1.3);
      o.nivel = mundo.tierra()[celdaDe(o.u, o.v)];
      o.h = 4 + 5 * Math.sin(t * 0.9 + h.id) ** 2;
      n.mira = Math.cos(a) > 0 ? 1 : -1;
      n.fuego = n.llega < 1 ? 1 : 0.12 * Math.abs(Math.cos(a));
    }
    empezo = true;
  }

  return {
    andar(dt: number, t: number): void {
      ensayar();
      if (!quieto()) mover(dt);
      pisar();
      volar(dt, t);
    },
    todos: (): Cosa[] => [angie, ...[...naves.values()].map((n) => n.cosa)],
    /** She likes what was made. */
    festejar(): void {
      paseo.salto = tiempos.ahora();
    },
  };
}

/** The corners of a walk, cut. Its ends stay. */
function suavizar(ruta: readonly Punto[]): Punto[] {
  const entre = (a: Punto, b: Punto, t: number): Punto => [
    mezcla(a[0], b[0], t),
    mezcla(a[1], b[1], t),
  ];
  return ruta.flatMap((a, k) => {
    const b = ruta[k + 1];
    if (!b) return [a];
    return [k ? entre(a, b, 0.25) : a, entre(a, b, 0.75)];
  });
}
