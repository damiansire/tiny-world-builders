/* A tap with an empty hand: whatever is there answers. */
import { HOJA, AGUA, hojasDe } from './herramientas/herramienta';
import type { Mundo } from './mundo';
import type { Vista } from './vista';

export function crearSaludo(mundo: Mundo, vista: Vista): (x: number, y: number) => void {
  const { angie, apuntar, camara, motas, tiempos } = vista;
  return (x, y) => {
    const [ax, ay, z] = camara.en(angie.en.n, angie.en.h + 30);
    if (z > 0 && Math.hypot(ax - x, ay - y) < 42 * camara.cam.E) {
      angie.saltar();
      motas.soltar(angie.en.n, angie.en.h, 6, 'polvo', '#ffd3e6');
      return;
    }
    const c = apuntar.cosa(x, y);
    if (c && !c.puente) {
      tiempos.golpear(c.clave);
      if (c.planta && c.planta !== 'piedra')
        motas.soltar(c.n, c.h + c.alto * 0.6, 7, 'hoja', hojasDe(c.planta));
      return;
    }
    const p = apuntar.suelo(x, y);
    if (!p) return;
    const agua = mundo.agua().has(p.c);
    motas.soltar(p.n, p.h, 6, agua ? 'gota' : 'hoja', agua ? AGUA : HOJA);
  };
}
