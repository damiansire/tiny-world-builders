import { crearAlcance } from './alcance';
import { crearApuntar } from './apuntar';
import { INICIO, NADA } from './inicio';
import { crearLugares } from './lugares';
import { MAX_NIVEL, altura, ver } from './mapa';
import { crearMundo } from './mundo';
import { crearOleada } from './oleada';
import { celdas, punto } from './tablero';
import type { Escrito, Mano } from './tipos';

function mirar(escrito: Escrito = INICIO) {
  const mundo = crearMundo(escrito),
    oleada = crearOleada(mundo, () => true),
    apuntar = crearApuntar(oleada.vistas, crearLugares()),
    alcance = crearAlcance(oleada.vistas, apuntar);
  let t = 0;
  const poner = (i: number, m: Mano): void => {
    oleada.tocar(i);
    mundo.manos[i].set(m);
    oleada.avanzar(++t);
  };
  /** The pieces that are touched all over its ground. Not in its trees: they may be gone tomorrow. */
  const enSuSuelo = (i: number): number[] => {
    const h = altura(oleada.vistas[i].d.nivel);
    return Array.from({ length: 144 }, (_, k) => {
      const p = punto(celdas[i], ((k % 12) + 0.5) / 12, (Math.floor(k / 12) + 0.5) / 12);
      return apuntar.piezaEn(...ver(...p, h));
    });
  };
  return { mundo, alcance, poner, enSuSuelo };
}
const { ajenas } = mirar().alcance;
const libres = celdas.map((c) => c.id).filter((i) => !ajenas.has(i));

describe('what the hand can reach', () => {
  it('never loses a piece: at any height, only what the hand can take away hides it', () => {
    // Everything that can be taken away is gone.
    const { poner, enSuSuelo } = mirar(INICIO.map((m, i) => (ajenas.has(i) ? m : NADA))),
      perdidas: string[] = [];
    for (const i of libres) {
      for (let nivel = 0; nivel <= MAX_NIVEL; nivel++) {
        poner(i, { ...NADA, nivel });
        if (!enSuSuelo(i).includes(i)) perdidas.push(`${i} at ${nivel}`);
      }
      poner(i, NADA);
    }
    expect(perdidas).toEqual([]);
  });

  it('lets the ground go back to where it was, and down to the water, whatever is in front', () => {
    const { alcance } = mirar(),
      escribe = (i: number, m: Mano, variante: string): Mano => {
        const e = alcance.escribir(i, m, 'tierra', variante);
        return e && 'mano' in e ? e.mano : m;
      };
    for (const i of libres) {
      const m = INICIO[i];
      if (m.nivel < MAX_NIVEL) expect(escribe(i, escribe(i, m, 'sube'), 'baja')).toEqual(m);
      let baja = m;
      for (let k = 0; k < MAX_NIVEL; k++) baja = escribe(i, baja, 'baja');
      expect(baja.nivel, `piece ${i}`).toBe(0);
    }
  });

  it('gives an owner only to the ground that a building hides', () => {
    const { alcance, enSuSuelo } = mirar(),
      suyas = [...ajenas].filter((i) => INICIO[i].que !== 'obra');
    expect(suyas.length).toBeGreaterThan(0);
    expect(suyas.length).toBeLessThan(10);
    for (const i of suyas) {
      expect(enSuSuelo(i)).not.toContain(i);
      for (const que of ['tierra', 'casa', 'camino', 'plantar', 'borrar'] as const)
        expect(alcance.escribir(i, INICIO[i], que, '')).toHaveProperty('no');
    }
  });
});
