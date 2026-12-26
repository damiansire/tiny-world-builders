/* All the light of the planet in one picture that goes over the grass: shadows, hills, sun and the round of it. */
import { TAU } from '../../../../drawings/pincel';
import type { Cosa } from '../cosas';
import { crearHoja, soltarHoja } from '../lienzo';
import { LADO, X0 } from '../pasto/pedazo';
import { G, N, O, R } from '../suelo';
import type { Campo, Lienzo } from '../tipos';
import { crearRelieve } from './relieve';
import { ESCALA_DE_SOMBRA, crearSombras } from './sombras';

export function crearLuz() {
  const S = ESCALA_DE_SOMBRA,
    hoja = crearHoja(LADO * S, LADO * S),
    { ctx } = hoja,
    sombras = crearSombras(),
    relieve = crearRelieve(),
    redondo = degradado(
      ctx,
      [-250, -330, R * 0.55, -110, -140, R * 1.17],
      [
        [0, 'rgba(28,38,98,0)'],
        [0.55, 'rgba(28,38,98,.1)'],
        [0.8, 'rgba(28,38,98,.32)'],
        [1, 'rgba(24,26,84,.7)'],
      ],
    ),
    sol = degradado(
      ctx,
      [-620, -760, 60, -520, -620, R * 1.15],
      [
        [0, 'rgba(255,232,140,.2)'],
        [0.5, 'rgba(255,226,140,.09)'],
        [1, 'rgba(255,226,150,0)'],
      ],
    );
  return {
    mirar(cosas: readonly Cosa[], z: Campo, crece: (o: Cosa) => number): void {
      sombras.pintar(cosas, crece);
      relieve.mirar(z);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'copy';
      ctx.globalAlpha = 0.4;
      ctx.drawImage(sombras.tela, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(S, 0, 0, S, -X0 * S, -X0 * S);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R + 2, 0, TAU);
      ctx.clip();
      ctx.drawImage(relieve.tela, O - G / 2, O, N * G, N * G);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, R + 4, 0, TAU);
      for (const luz of [sol, redondo]) {
        ctx.fillStyle = luz;
        ctx.fill();
      }
    },
    pintar(en: Lienzo): void {
      en.drawImage(hoja.tela, X0, X0, LADO, LADO);
    },
    destruir(): void {
      soltarHoja(hoja);
      sombras.destruir();
      relieve.destruir();
    },
  };
}
function degradado(
  ctx: Lienzo,
  donde: readonly [number, number, number, number, number, number],
  pasos: readonly (readonly [number, string])[],
): CanvasGradient {
  const g = ctx.createRadialGradient(...donde);
  for (const [t, color] of pasos) g.addColorStop(t, color);
  return g;
}
