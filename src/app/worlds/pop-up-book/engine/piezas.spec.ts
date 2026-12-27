import { crearMundo } from './mundo';
import { crearPiezas } from './piezas';
import type { Recortes } from './recortes';
import type { Escrito, Pieza, Trazo } from './tipos';

const VACIO: Escrito = { terreno: [], camino: [], casas: [], semillas: [] };

describe('a piece that is folded on the page', () => {
  it('keeps its picture only while it is in the same place', () => {
    const papel = crearMundo().papel(),
      p = papel.piezas.find((q) => q.tipo === 'escalera')!,
      piezas = crearPiezas(
        () => 0,
        {} as Recortes,
        () => true,
        () => undefined,
      ),
      levantar = (q: Pieza): void => piezas.levantar({ ...papel, piezas: [q] }, null),
      img = document.createElement('canvas'),
      picture = { img, caja: [0, 0, 9, 9] as const, e: 1, x: 0, bajo: 0, alto: 9 };
    levantar(p);
    piezas.orden()[0].horneado = picture;
    levantar({ ...p, escalera: { ...p.escalera } });
    expect(piezas.orden()[0].horneado).toBe(picture);
    // The same name, as it did not go far.
    levantar({ ...p, x: p.x + 9, escalera: { ...p.escalera, x: p.escalera.x + 9 } });
    expect(piezas.orden()[0].horneado).toBeNull();
    // Nor does it fold again.
    expect(piezas.orden()[0].anim?.de ?? 0).not.toBe(0.75);
    piezas.destruir();
  });
});

describe('what stands behind a hill', () => {
  /** What hides a piece, with that land. */
  const hidden = (p: Pieza, ...terreno: Trazo[]) => {
    const papel = crearMundo({ ...VACIO, terreno }).papel(),
      piezas = crearPiezas(
        () => 0,
        { planta: () => null, casa: () => null, obra: () => null } as unknown as Recortes,
        () => true,
        () => undefined,
      );
    piezas.levantar({ ...papel, piezas: [p] }, null, true);
    return piezas.orden()[0].delante.map((l) => l.nivel);
  };
  const at = { id: 'a', firma: '', semilla: 1 } as const;

  it('is hidden also when only one of its sides is', () => {
    const house = { ...at, tipo: 'casa', nivel: 0, casa: { ancho: 110 } } as unknown as Pieza,
      hill: Trazo = { sube: 1, r: 92, puntos: [[0, 500]] };
    expect(hidden({ ...house, x: 0, z: 620 }, hill)).toEqual([1]);
    expect(hidden({ ...house, x: 100, z: 560 }, hill)).toEqual([1]);
    expect(hidden({ ...house, x: 300, z: 560 }, hill)).toEqual([]);
    expect(hidden({ ...house, x: 0, z: 380 }, hill)).toEqual([]);
    // On its legs: the ground before it is lower, and the hill comes after.
    expect(hidden({ ...house, nivel: 1, x: 0, z: 640 }, hill, hill, hill)).toEqual([2, 3]);
    const market = { ...at, tipo: 'obra', obra: 'mercado', nivel: 0, x: 455, z: 760 } as const;
    expect(hidden(market, { ...hill, puntos: [[600, 665]] })).toEqual([1]);
  });

  it('is hidden by the bank when it floats', () => {
    const lily = { ...at, tipo: 'planta', planta: 'nenufar', nivel: -1 } as const,
      lake: Trazo = { sube: -1, r: 120, puntos: [[0, 500]] };
    expect(hidden({ ...lily, x: 0, z: 400 }, lake)).toEqual([0]);
    expect(hidden({ ...lily, x: 0, z: 540 }, lake)).toEqual([]);
  });
});
