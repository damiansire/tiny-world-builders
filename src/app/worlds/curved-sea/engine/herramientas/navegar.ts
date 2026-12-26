/* Sailing: while the finger is down, the ship goes to what is under it. */
import { TAU } from '../../../../drawings/pincel';
import { lejos } from '../esfera';
import type { Herramienta, Taller } from './herramienta';

export function crearNavegar({ vista }: Taller): Herramienta {
  const { barco, camara, tiempos } = vista;
  return {
    pasa() {
      barco.pide = true;
      return false;
    },
    suelta() {
      barco.soltar();
      return false;
    },
    olvida() {
      barco.pide = false;
    },
    // The view moves with the ship, so a finger that stays still points to another place on each frame.
    avanza(_, q) {
      if (barco.pide && q) barco.irA(camara.tocarMar(q.x, q.y));
    },
    muestra(c) {
      const { meta } = barco,
        { P, ver, achate, deEsteLado } = camara;
      if (!meta || lejos(meta, barco.p) < 60) return null;
      ver(meta, 0);
      if (!deEsteLado()) return null;
      const a = achate(meta),
        r = (15 + Math.sin(tiempos.t() * 5) * 3) * P.k;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.strokeStyle = '#fff6e6';
      c.lineWidth = 3.4 * P.k;
      c.setLineDash([r * 0.7, r * 0.45]);
      c.beginPath();
      c.ellipse(P.x, P.y, r, r * a, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      return null;
    },
  };
}
