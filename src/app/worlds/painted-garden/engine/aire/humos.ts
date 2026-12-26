/* The smoke of the chimneys. */
import { TAU } from '../../../../drawings/pincel';
import type { crearCasas } from '../dibujos/casa';
import type { CosaCasa } from '../cosas';
import { crearHoja, soltarHoja } from '../lienzo';
import { azar } from '../numeros';
import type { Lienzo } from '../tipos';

const BOCANADAS = 4;
export function crearHumos(casas: ReturnType<typeof crearCasas>) {
  const nube = crearHoja(64, 64);
  nube.ctx.fillStyle = '#fff';
  nube.ctx.arc(32, 32, 30, 0, TAU);
  nube.ctx.fill();
  return {
    pintar(ctx: Lienzo, { x, sy, casa }: CosaCasa, t: number): void {
      const [bx, by] = casas.chimenea(casa);
      for (let k = 0; k < BOCANADAS; k++) {
        const u = (t * 0.2 + k / BOCANADAS + azar(casa.id)) % 1,
          r = 4 + u * 11,
          hx = x + bx + u * 26 + Math.sin(u * 5 + k) * 4,
          hy = sy + by - u * 62;
        ctx.globalAlpha = 0.52 * Math.sin(u * Math.PI);
        ctx.drawImage(nube.tela, hx - r, hy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    },
    destruir: () => soltarHoja(nube),
  };
}
