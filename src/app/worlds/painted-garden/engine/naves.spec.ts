import type { Estampas } from './estampas';
import { crearMundo } from './mundo';
import { crearNaves, type Nave } from './naves';
import type { Casa, Punto } from './tipos';

const casa = (id: number, x: number, y: number): Casa => ({
  id,
  x,
  y,
  estilo: 'gema',
  ancho: 120,
  pisos: 1,
  giro: 0,
});

describe('the ships', () => {
  const montar = () => {
    const mundo = crearMundo({
        tierra: [],
        casas: [casa(1, -420, 60)],
        semillas: [],
        camino: [
          { id: 1, puntos: Array.from({ length: 24 }, (_, k): Punto => [-520 + k * 20, 200]) },
        ],
      }),
      aterrizan: Nave[] = [],
      naves = crearNaves(mundo, {} as Estampas, (n) => aterrizan.push({ ...n }));
    const pasan = (s: number): void => {
      for (let t = 0; t < s; t += 0.05) naves.vivir(0.05, false);
    };
    pasan(0.1);
    return { mundo, naves, aterrizan, pasan };
  };

  it('go to the door of the new house, also when it has the number of one that is gone', () => {
    const { mundo, naves, aterrizan, pasan } = montar();
    expect(naves.todas().map((n) => n.estado)).toEqual(['vive']);
    mundo.casas.set([]);
    pasan(0.5);
    expect(naves.todas().map((n) => n.estado)).toEqual(['seVa']);
    mundo.casas.set([casa(1, -140, 60)]);
    pasan(6);
    expect(naves.todas().length).toBe(1);
    expect(aterrizan.length).toBe(1);
    expect(Math.abs(aterrizan[0].x + 140)).toBeLessThan(60);
  });

  it('turn around when their house comes back', () => {
    const { mundo, naves, pasan } = montar(),
      casas = mundo.casas(),
      [suya] = naves.todas();
    mundo.casas.set([]);
    pasan(0.5);
    mundo.casas.set([{ ...casas[0], pisos: 2 }]);
    pasan(6);
    expect(naves.todas()).toEqual([suya]);
    expect(suya.estado).toBe('vive');
  });
});
