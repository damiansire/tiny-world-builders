/* What only decorates: the clouds, the moon, the glints on the water and the fireflies of the night. */
import { computed } from '@angular/core';
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, escalon, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { LUZ } from './luz';
import { R, celda } from './malla';
import type { Mundo } from './mundo';
import { HUNDE } from './relieve';
import type { Tapar } from './tapar';
import { cruz, dot, norma, por, suma, tangente, type V3 } from './vector';
import type { Volumen } from './volumen';

/** The clouds go around this axis. */
const EJE = norma([0.2, 0.9, 0.35]),
  E1 = tangente(EJE, [1, 0, 0]),
  E2 = cruz(EJE, E1);
const LATITUDES = [0.32, -0.55, 0.05, 0.62, -0.2, -0.75, 0.45, -0.35, 0.18];
const NUBES = LATITUDES.map((lat, k) => ({
  lon: k * 0.72 + azar(k) * 0.5,
  lat,
  h: 205 + azar(k * 3) * 60,
  e: 0.8 + azar(k * 5) * 0.6,
}));
const COPOS = [
  [-44, 0, 0, 20],
  [-20, 6, 8, 27],
  [10, 10, -4, 31],
  [38, 2, 4, 23],
  [60, -3, 0, 14],
  [4, 2, 22, 22],
  [-6, 2, -24, 20],
] as const;
const CRATERES = Array.from({ length: 9 }, (_, k) => ({
  n: norma([azar(k * 3) - 0.5, azar(k * 3 + 1) - 0.5, azar(k * 3 + 2) - 0.5]),
  r: 0.1 + azar(k) * 0.14,
}));
const BICHOS = Array.from({ length: 170 }, (_, k): V3 => {
  const y = 1 - 2 * azar(k * 7.1),
    a = azar(k * 3.3) * TAU,
    r = Math.sqrt(1 - y * y);
  return [r * Math.cos(a), y, r * Math.sin(a)];
});

export function crearAire(mundo: Mundo, { cam, ver, en }: Camara, v: Volumen, tapar: Tapar) {
  /** Where the moon is over the planet: it turns with it. */
  let luna: V3 | null = null;
  const mojadas = computed(() => {
    const tierra = mundo.tierra();
    return [...mundo.agua()].filter((c, i) => tierra[c] < 0 && i % 2 === 0);
  });

  /** The ones past the rim, or the ones on this side. */
  function nubes(ctx: Lienzo, t: number, delante: boolean): void {
    for (const { lon, lat, h, e } of NUBES) {
      const a = lon + t * 0.011,
        c = Math.cos(lat),
        n = suma(por(EJE, Math.sin(lat)), suma(por(E1, Math.cos(a) * c), por(E2, Math.sin(a) * c))),
        [x, y, z] = ver(n);
      if (z >= 0 !== delante || (z < 0 && Math.hypot(x, y) * (R + h) < R - 60)) continue;
      // In front of the village it would be in the way of the hand: there it melts.
      const alfa = 1 - escalon(0.36, 0.6, z);
      if (alfa < 0.02) continue;
      v.pararse(ctx, n, tangente(n, cruz(EJE, n)), h, e);
      const bolas = COPOS.map(([x, y, z, r]) => [v.X(z, y, x), v.Y(z, y, x), r * v.f.s]);
      const copos = (q: number, corre: number, color: string): void => {
        ctx.beginPath();
        for (const [x, y, r] of bolas) {
          ctx.moveTo(x + r * (q - corre), y - r * corre);
          ctx.arc(x - r * corre, y - r * corre, r * q, 0, TAU);
        }
        v.rellenar(v.deNoche(color));
      };
      ctx.globalAlpha = alfa * 0.94;
      copos(1, 0, '#cfc6ea');
      copos(0.84, 0.16, '#fdfbff');
    }
    ctx.globalAlpha = 1;
  }

  function pintarLuna(ctx: Lienzo, delante: boolean): void {
    if (!luna) return;
    const [a, b, z] = ver(luna),
      d = R * 1.5 * cam.E,
      x = cam.cx + a * d,
      y = cam.cy - b * d,
      r = 52 * cam.E;
    if (z >= 0 !== delante) return;
    const disco = (corre: number, q: number, color: string): void => {
      ctx.beginPath();
      ctx.arc(x + LUZ[0] * r * corre, y - LUZ[1] * r * corre, r * q, 0, TAU);
      ctx.fillStyle = color;
      ctx.fill();
    };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.lineWidth = 7 * cam.E;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.clip();
    disco(0, 1, '#8f86b8');
    disco(0.4, 0.98, '#d8d2ea');
    disco(0.62, 0.72, '#f2eefb');
    ctx.fillStyle = 'rgba(120, 108, 168, 0.55)';
    for (const { n, r: q } of CRATERES) {
      const p = ver(n);
      if (p[2] < 0.1) continue;
      ctx.beginPath();
      ctx.ellipse(x + p[0] * r, y - p[1] * r, q * r, q * r * p[2], Math.atan2(p[0], p[1]), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function brillos(ctx: Lienzo, t: number): void {
    const { E } = cam,
      oculta = tapar.celdas();
    ctx.beginPath();
    for (const c of mojadas()) {
      const u = Math.sin(t * 1.1 + azar(c) * TAU);
      if (u < 0.35) continue;
      const [x, y, z] = en(celda[c], -HUNDE);
      if (z < 0.12 || oculta(c)) continue;
      const w = (7 + azar(c + 1) * 9) * E * (u - 0.2),
        [a, b] = ver(celda[c]),
        l = Math.hypot(a, b) || 1;
      // Level with the shore: a flat line leans with the ground.
      ctx.moveTo(x - (b / l) * w, y - (a / l) * w);
      ctx.lineTo(x + (b / l) * w, y + (a / l) * w);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.8 * E;
    ctx.strokeStyle = 'rgba(245, 255, 253, 0.8)';
    ctx.stroke();
  }

  function luciernagas(ctx: Lienzo, t: number): void {
    const { E } = cam,
      // The ones that shine nearly the same, all at once.
      brillan = Array.from({ length: 6 }, (): [x: number, y: number][] => []);
    BICHOS.forEach((n, k) => {
      const u = Math.sin(t * 1.6 + k * 1.7),
        [a, b, z] = ver(n);
      if (u < 0 || z < 0.03 || dot([a, b, z], LUZ) > 0.06) return;
      const q = (R + 24 + Math.sin(t * 0.7 + k) * 14) * E,
        x = cam.cx + a * q + Math.sin(t * 0.5 + k * 2) * 14 * E,
        y = cam.cy - b * q + Math.cos(t * 0.6 + k) * 10 * E;
      brillan[Math.min(5, Math.floor(u * 6))].push([x, y]);
    });
    ctx.fillStyle = '#ffe07a';
    brillan.forEach((suyas, k) => {
      if (!suyas.length) return;
      for (const [r, alfa] of [
        [7, 0.3],
        [2.6, 1],
      ]) {
        ctx.globalAlpha = ((k + 0.5) / 6) * alfa;
        ctx.beginPath();
        for (const [x, y] of suyas) {
          ctx.moveTo(x + r * E, y);
          ctx.arc(x, y, r * E, 0, TAU);
        }
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }
  return {
    nubes,
    pintarLuna,
    brillos,
    luciernagas,
    colgarLuna(n: V3): void {
      luna = n;
    },
  };
}
