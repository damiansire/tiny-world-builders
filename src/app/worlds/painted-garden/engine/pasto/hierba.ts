/* The grass in each frame: the blades of the wind and the ones that something touches. */
import { soltarHoja, crearHoja } from '../lienzo';
import type { Caja, Lienzo } from '../tipos';
import type { Aire, Ondas, Pisadas } from './viento';
import type { Vivas } from './vivas';

/** How often the wind is drawn while the hand works. */
const VIENTO_MS = 30;

/**
 * While the hand works there are twice as many frames. The wind keeps its pace in a layer of its own, and only
 * the grass that something touches is drawn in every one.
 */
export function crearHierba(vivas: Vivas, pisadas: Pisadas, ondas: Ondas) {
  const capa = crearHoja(1, 1);
  let deCuando = -Infinity,
    donde: Caja = [0, 0, 1, 1];
  return {
    /** `escala` is how many pixels a unit has, `cerca` the same without the ones of the screen. */
    pintar(
      ctx: Lienzo,
      vista: Caja,
      escala: number,
      cerca: number,
      aire: Aire,
      conPrisa: boolean,
      ms: number,
    ): void {
      const { tela } = capa;
      if (!conPrisa) {
        deCuando = -Infinity;
        vivas.pintar(ctx, vista, cerca, aire, 'todas');
        return;
      }
      const w = ctx.canvas.width,
        h = ctx.canvas.height;
      if (ms - deCuando > VIENTO_MS || tela.width !== w || tela.height !== h) {
        if (tela.width !== w || tela.height !== h) {
          tela.width = w;
          tela.height = h;
        }
        capa.ctx.setTransform(1, 0, 0, 1, 0, 0);
        capa.ctx.clearRect(0, 0, w, h);
        capa.ctx.setTransform(escala, 0, 0, escala, -vista[0] * escala, -vista[1] * escala);
        vivas.pintar(capa.ctx, vista, cerca, aire, 'viento');
        deCuando = ms;
        donde = vista;
      }
      const [x0, y0, x1, y1] = donde;
      ctx.drawImage(tela, x0, y0, x1 - x0, y1 - y0);
      if (pisadas.hay() || ondas.hay()) vivas.pintar(ctx, vista, cerca, aire, 'tocadas');
    },
    destruir: () => soltarHoja(capa),
  };
}
