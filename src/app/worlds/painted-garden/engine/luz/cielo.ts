/* Space, behind the planet: stars and three quiet worlds. */
import { limitar } from '../../../../drawings/azar';
import { bola } from '../../../../drawings/pincel';
import { ovalo } from '../dibujos/solido';
import { crearHoja, soltarHoja, type Hoja } from '../lienzo';
import { azar } from '../numeros';
import { R } from '../suelo';
import type { Lienzo } from '../tipos';

/** It is this much bigger than the screen: when the camera goes, it goes a little less. */
const SOBRA = 1.12;
/** Where each one is, its radius, its color in the light and in the shade. */
const MUNDOS = [
  [0.9, 0.2, 34, '#f2a58e', '#a85f7d', true],
  [0.075, 0.27, 17, '#9fd8cb', '#4d7f9b', false],
  [0.13, 0.12, 6, '#ffe2a6', '#b98a63', false],
] as const;
/** The air of the planet, from the outside in. */
const AIRE = [
  [R + 40, 'rgba(150,206,232,.1)'],
  [R + 24, 'rgba(160,220,226,.16)'],
  [R + 11, 'rgba(196,240,214,.3)'],
] as const;

export function crearCielo() {
  let foto: Hoja | null = null;
  function olvidar(): void {
    if (foto) soltarHoja(foto);
    foto = null;
  }
  return {
    /** In pixels of the screen: `dpr` is how many each one of the page has. */
    pintar(ctx: Lienzo, cam: { readonly x: number; readonly y: number }, dpr: number): void {
      const { width: w, height: h } = ctx.canvas;
      if (!foto) {
        foto = crearHoja(w * SOBRA, h * SOBRA);
        pintarEstrellas(foto, dpr);
        const e = Math.max(0.5, Math.min(w, h * 1.6) / dpr / 1700) * dpr;
        for (const [x, y, r, claro, oscuro, anillo] of MUNDOS)
          pintarMundo(
            foto.ctx,
            [x * foto.tela.width, y * foto.tela.height, r * e],
            claro,
            oscuro,
            anillo,
          );
      }
      const corre = (n: number): number => limitar(0.5 + n / R / 2.4, 0, 1);
      ctx.drawImage(
        foto.tela,
        -corre(cam.x) * (foto.tela.width - w),
        -corre(cam.y) * (foto.tela.height - h),
      );
    },
    /** In units of the planet. */
    pintarAire(ctx: Lienzo): void {
      for (const [r, color] of AIRE) bola(ctx, 0, 0, r, color);
    },
    /** The screen has another size. */
    olvidar,
  };
}

function pintarEstrellas({ ctx, tela: { width: w, height: h } }: Hoja, dpr: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0f1138');
  g.addColorStop(0.6, '#2a2360');
  g.addColorStop(1, '#51397f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const cuantas = Math.round((w * h) / (dpr * dpr) / 5200);
  for (let k = 0; k < cuantas; k++) {
    const a = azar(k, 71),
      r = (a > 0.985 ? 3 : a > 0.9 ? 2 : 1.05) * dpr;
    ctx.globalAlpha = 0.3 + azar(k, 72) * 0.65;
    bola(ctx, azar(k, 73) * w, azar(k, 74) * h, r, a > 0.94 ? '#ffe9c0' : '#e6e4ff');
  }
  ctx.globalAlpha = 1;
}
function pintarMundo(
  ctx: Lienzo,
  [x, y, r]: readonly [number, number, number],
  claro: string,
  oscuro: string,
  anillo: boolean,
): void {
  const medioAnillo = (color: string, desde: number): void => {
    if (!anillo) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.5, -0.35, desde, desde + Math.PI);
    ctx.stroke();
  };
  ctx.save();
  ctx.translate(x, y);
  medioAnillo('#8f7fc4', Math.PI);
  ctx.save();
  bola(ctx, 0, 0, r, oscuro);
  ctx.clip();
  bola(ctx, -r * 0.24, -r * 0.24, r * 0.98, claro);
  ctx.globalAlpha = 0.35;
  ovalo(ctx, -r * 0.3, -r * 0.35, r * 0.5, r * 0.16, -0.3);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
  medioAnillo('#b9a8ea', 0);
  ctx.restore();
}
