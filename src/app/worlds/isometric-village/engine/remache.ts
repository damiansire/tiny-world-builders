/* Remache, parked by the garden. His drawing arrives after the page: until then, only his shade is there. */
import { cargarObra } from '../../../drawings/obras';
import type { Cosa, Dibujo } from './cosa';
import { U, type Punto } from './iso';
import { REMACHE } from './mapa';
import { redondo } from './sombras';

const TALLA = 0.64;
export function crearRemache() {
  const obra = cargarObra('remache');
  const dibujo: Dibujo = {
    id: 'remache',
    caja: [100, 120, 14],
    dibujar(c) {
      if (!obra.lista()) return;
      c.translate(0, 10 - (obra.h - obra.py) * TALLA);
      c.scale(TALLA, TALLA);
      obra.dibujar(c);
    },
  };
  return { cosa: estacionado(dibujo), lista: obra.lista };
}
function estacionado(dibujo: Dibujo): Cosa {
  const x = REMACHE.x * U,
    y = REMACHE.y * U;
  // He is long on the screen, so his foot is an oval that crosses the squares.
  const pie = redondo(0, 0, 1).map(([a, b]): Punto => {
    const u = a * 58,
      v = b * 14 - 4;
    return [x + v + u / 2 + 6, y + v - u / 2 - 6];
  });
  return {
    clave: 'remache',
    que: 'obra',
    x,
    y,
    z: 0,
    orden: (x + y) / U,
    dibujo,
    sombras: [{ pie, h: 14, z: 0 }],
  };
}
