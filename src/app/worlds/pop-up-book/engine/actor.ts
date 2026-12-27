/* A cut-out that moves by itself: what it covers on the screen, its shadow and how it is drawn. */
import { tam, type Camara } from './camara';
import { junta } from './cajas';
import type { Recorte } from './papel';
import { ALFA, girar } from './pintar-piezas';
import type { Lienzo, Rect } from './tipos';

export interface Actor {
  readonly z: number;
  readonly caja: Rect;
  sombra(c: Lienzo): void;
  pintar(c: Lienzo): void;
}
interface Postura {
  readonly talla?: number;
  readonly inclina?: number;
  readonly alfa?: number;
  /** The height of the ground under it. Without it there is no shadow. */
  readonly suelo?: number;
}
export function crearActor(
  camara: Camara,
  r: Recorte,
  { x, z, h }: { readonly x: number; readonly z: number; readonly h: number },
  { talla = 1, inclina = 0, alfa = 1, suelo }: Postura = {},
): Actor {
  const { pr, cam } = camara,
    [X, Y] = pr(x, z, h),
    s = tam(z) * cam.Z * talla,
    [a, b, w, alto] = r.caja,
    cuerpo: Rect = [X + a * s - 3, Y + b * s - 3, w * s + 6, alto * s + 6],
    pie = suelo === undefined ? null : pr(x, z, suelo),
    k = s * camara.dpr(),
    dpr = camara.dpr();
  return {
    z,
    caja: pie ? junta(cuerpo, [pie[0] - 30 * s, pie[1] - 34 * s, 100 * s, 46 * s]) : cuerpo,
    sombra(c) {
      if (!pie) return;
      const { sx, sy } = girar(1, z);
      c.globalAlpha = ALFA;
      c.setTransform(k, 0, sx * k, sy * k, pie[0] * dpr, pie[1] * dpr);
      c.drawImage(r.sombra, ...r.caja);
      c.globalAlpha = 1;
    },
    pintar(c) {
      const cos = Math.cos(inclina) * k,
        sen = Math.sin(inclina) * k;
      c.globalAlpha = alfa;
      c.setTransform(cos, sen, -sen, cos, X * dpr, Y * dpr);
      c.drawImage(r.frente, ...r.caja);
      c.globalAlpha = 1;
    },
  };
}
