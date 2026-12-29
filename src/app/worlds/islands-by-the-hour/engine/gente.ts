/* Who walks, with the light of now: a shadow that goes with the hour, and Angie, who is made of pictures. */
import { dibujarAngie } from '../../../drawings/gente';
import { TAU } from '../../../drawings/pincel';
import { poner, type Estampa } from '../../floating-islands/engine/estampas';
import { TALLA_DE_ANGIE as TALLA, type Aspecto } from '../../floating-islands/engine/gente';
import { alumbrar, type SinLuz } from './alumbrar';
import { css, por } from './color';
import type { EstampasConLuz } from './estampas';
import type { Mundo } from './mundo';
import { nuevoLienzo, type Talleres } from './talleres';

/** In milliseconds: when all is drawn in every frame, half of them are enough for how she moves her arms and legs. */
const CADA = 20;
/** The box of Angie: from her feet, to each side and up. */
const LADO = 55,
  ARRIBA = 112,
  ANCHO = 110,
  ALTO = 130;

export function crearAspecto(
  mundo: Mundo,
  talleres: Talleres,
  { escalaDeAhora, zonaDe }: Pick<EstampasConLuz, 'escalaDeAhora' | 'zonaDe'>,
): Aspecto & { vaciar(): void } {
  let suya: { readonly e: number; readonly s: SinLuz; readonly con: Estampa } | null = null,
    pintada = 0;

  /** She moves on each frame, so she has a small canvas of her own where she is lit. */
  function lugarDeAngie(): NonNullable<typeof suya> {
    const e = Math.min(2.4, escalaDeAhora()) * TALLA;
    if (suya?.e === e) return suya;
    const caja = { x: -LADO * TALLA, y: -ARRIBA * TALLA, w: ANCHO * TALLA, h: ALTO * TALLA },
      nuevo = () => nuevoLienzo(ANCHO * e, ALTO * e);
    return (suya = {
      e,
      s: { ...caja, c: nuevo(), fino: 0.5, claro: 0.25 },
      con: { ...caja, c: nuevo() },
    });
  }

  return {
    sombra(c, g, salto) {
      const [sx, sy] = mundo.sombra()(g.x),
        l = mundo.luz(),
        d = Math.hypot(sx, sy) || 1,
        largo = d * 46 + 6,
        x = (sx / d) * largo * 0.5,
        y = (sy / d) * largo * 0.5;
      c.fillStyle = css(por(l.sombra, [158, 158, 158]), 0.2 + l.sombraA * 0.42);
      c.beginPath();
      c.ellipse(0, 1, 14 - salto * 0.2, 6 - salto * 0.1, 0, 0, TAU);
      c.closePath();
      c.moveTo(x, y);
      c.ellipse(x, y, largo * 0.5 + 8, 13 - salto * 0.1, Math.atan2(sy, sx), 0, TAU);
      c.fill();
    },
    angie(c, g, pose) {
      const antes = suya,
        { e, s, con } = lugarDeAngie(),
        q = s.c.getContext('2d')!,
        ahora = performance.now();
      if (antes === suya && ahora - pintada < CADA) {
        poner(c, con);
        return;
      }
      pintada = ahora;
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.clearRect(0, 0, s.c.width, s.c.height);
      q.setTransform(e, 0, 0, e, LADO * e, ARRIBA * e);
      dibujarAngie(q, pose);
      alumbrar(
        mundo,
        talleres,
        [{ s, zona: zonaDe(g.x), brilla: null, x: 0, y: 0 }],
        con.c,
        s.c.width,
        s.c.height,
      );
      poner(c, con);
    },
    vaciar() {
      suya = null;
    },
  };
}
