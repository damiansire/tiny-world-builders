/* Small things in the air: petals under the cherry trees, and butterflies over the flowers. */
import { computed } from '@angular/core';
import { azar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import { cosa, type Cosa } from './a-la-vista';
import type { Mundo } from './mundo';
import type { Plano } from './plano';
import type { Sellos } from './sellos';
import type { Lienzo, Planta } from './tipos';

const PETALOS = ['#ffb1cf', '#ffd9e6', '#ee86b4'],
  ALAS = ['#ffd46a', '#ffffff', '#c9b6ff', '#ff9a86'],
  /** How many ways a butterfly has its wings: each one is a picture. */
  ALETEOS = 8;
interface Vuela {
  readonly cosa: Cosa;
  mover(t: number): void;
}

function dibujarPetalo(ctx: Lienzo, color: string): void {
  bola(ctx, 0, 0, 4.2, TINTA);
  bola(ctx, 0, 0, 3, color);
}
/** With its wings open from 0 to 1. */
function dibujarMariposa(ctx: Lienzo, color: string, abre: number): void {
  const ala = (x: number, y: number, rx: number, ry: number, giro: number): void => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, giro, 0, TAU);
    figura(ctx, color, 2);
  };
  for (const l of [-1, 1]) {
    ala(l * 5 * abre, -3, 5.4 * abre + 0.8, 6, l * 0.5);
    ala(l * 4 * abre, 4, 3.8 * abre + 0.6, 4, -l * 0.4);
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.4, 6, 0, 0, TAU);
  ctx.fillStyle = TINTA;
  ctx.fill();
}

export function crearAire(
  mundo: Mundo,
  { pararse, estampar }: Plano,
  sellos: Sellos,
  quieto: () => boolean,
) {
  function petalo(p: Planta, id: number): Vuela {
    let cae = 0;
    const o = cosa({
      u: p.u,
      v: p.v,
      nivel: p.nivel,
      media: 4,
      alto: 90,
      pinta(ctx, t) {
        const { img, w, h, px, py } = sellos.estampa(`petalo${id % 3}`, [10, 10, 5, 5], (c) =>
          dibujarPetalo(c, PETALOS[id % 3]),
        );
        pararse(ctx);
        ctx.globalAlpha = Math.min(1, (1 - cae) * 4, cae * 6);
        ctx.rotate(t * 1.4 + id);
        ctx.scale(1, 0.45 + 0.5 * Math.abs(Math.sin(t * 2.2 + id)));
        ctx.drawImage(img, -px, -py, w, h);
        ctx.globalAlpha = 1;
      },
    });
    return {
      cosa: o,
      mover(t) {
        cae = (t * 0.13 + azar(id)) % 1;
        o.u = p.u + (azar(id * 3) - 0.5) * 80 + cae * 70 + Math.sin(t * 1.3 + id) * 8;
        o.v = p.v - 6 - azar(id * 7) * 50;
        o.h = 96 * (1 - cae);
      },
    };
  }
  function mariposa(p: Planta): Vuela {
    const { id } = p;
    const o = cosa({
      u: p.u,
      v: p.v,
      nivel: p.nivel,
      media: 8,
      alto: 60,
      pinta(ctx, t) {
        const abre = Math.round(Math.abs(Math.sin(t * 9 + id)) * ALETEOS);
        const s = sellos.estampa(`mariposa${id % 4},${abre}`, [32, 28, 16, 14], (c) =>
          dibujarMariposa(c, ALAS[id % 4], abre / ALETEOS),
        );
        estampar(ctx, s, 1, -0.25 * Math.sin(t + id));
      },
    });
    return {
      cosa: o,
      mover(t) {
        o.u = p.u + Math.sin(t * 0.5 + id) * 60 + Math.sin(t * 1.7 + id) * 14;
        o.v = p.v - 14 + Math.cos(t * 0.37 + id) * 34;
        o.h = 40 + 14 * Math.sin(t * 1.9 + id);
      },
    };
  }
  const vuelan = computed(() =>
    mundo.plantas().flatMap((p): Vuela[] => {
      if (p.tipo === 'cerezo') return [0, 1, 2, 3, 4].map((k) => petalo(p, p.id * 9 + k));
      return p.tipo === 'flor' && p.id % 3 === 0 ? [mariposa(p)] : [];
    }),
  );
  const cosas = computed(() => vuelan().map((x) => x.cosa));
  return (t: number): readonly Cosa[] => {
    if (quieto()) return [];
    for (const x of vuelan()) x.mover(t);
    return cosas();
  };
}
