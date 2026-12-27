import { INICIO, NADA } from './inicio';
import { crearMundo } from './mundo';
import { crearOleada } from './oleada';
import { celdas } from './tablero';
import type { Escrito } from './tipos';
import { crearVecinos } from './vecinos';

/** In seconds. */
const CUADRO = 0.1;

describe('the small ships', () => {
  function montar(escrito: Escrito) {
    const mundo = crearMundo(escrito),
      { vistas } = crearOleada(mundo, () => true),
      como = { quieto: false },
      vecinos = crearVecinos(mundo, vistas, () => como.quieto);
    let t = 0;
    return { ...vecinos, como, pasa: () => vecinos.mover(CUADRO, (t += CUADRO)) };
  }

  it('stay in one place when the world gets still in the middle of a flight', () => {
    const { como, pasa, todos, vuelan } = montar(INICIO),
      estan = () => todos().map((n) => n.sitio);
    for (let k = 0; k < 300 && !vuelan(); k++) pasa();
    expect(vuelan()).toBe(true);
    como.quieto = true;
    pasa();
    const donde = estan();
    for (let k = 0; k < 20; k++) {
      pasa();
      expect(vuelan()).toBe(false);
      expect(estan()).toEqual(donde);
    }
  });

  it('stay at home when there is no path to go to', () => {
    const solo = celdas.map((c) =>
        c.id === 55 ? { ...NADA, que: 'casa' as const, pisos: 1 } : NADA,
      ),
      { pasa, todos, vuelan } = montar(solo);
    for (let k = 0; k < 600; k++) {
      pasa();
      expect(vuelan()).toBe(false);
    }
    expect(todos()).toHaveLength(1);
  });
});
