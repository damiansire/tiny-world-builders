import { crearMundo } from './mundo';
import { crearDesdeAfuera, crearNovedades } from './novedades';
import type { Casa, Cosa, Escrito, Tipo } from './tipos';

const CASA: Casa = { id: 'gema', estilo: 'gema', cols: 6, pisos: 1, vive: 1 };
let serie = 100;
const cosa = <T extends Tipo>(tipo: T, x: number, mas: Partial<Cosa> = {}): Cosa<T> => ({
  id: serie++,
  casa: 'gema',
  piso: 0,
  x,
  y: 0,
  z: 40,
  ...mas,
  tipo,
});
const conCasa = (mas: Partial<Casa> = {}, que: Partial<Escrito> = {}) => {
  const m = crearMundo({ casas: [{ ...CASA, ...mas }], muebles: [], luces: [], ventanas: [], ...que }); // prettier-ignore
  return { m, h: m.hogar('gema') };
};

describe('what appears by itself', () => {
  it('is told once it happens, and not when it is undone', () => {
    const { m } = conCasa({}, { ventanas: [cosa('arco', 0, { y: 90 })] }),
      dicho: string[] = [],
      quiere: number[] = [],
      comparar = crearNovedades(m, {
        contar: (que) => dicho.push(que),
        olvidar: () => dicho.push('olvidar'),
        quiere: (_, id) => quiere.push(id),
      });
    const antes = m.foto(),
      cocina = cosa('cocina', -150);
    m.muebles.set([cocina]);
    comparar();
    expect(dicho.sort()).toEqual(['humo', 'nombre', 'tarea']);
    expect(quiere).toEqual([cocina.id]);
    dicho.length = 0;
    m.volver(antes);
    comparar(true);
    comparar();
    expect(dicho).toEqual([]);
  });

  it('is only told when it did happen', () => {
    const silla = cosa('silla', -40),
      mesa = cosa('mesa', 60),
      planta = cosa('planta', -200),
      arco = cosa('arco', -200, { y: 90 }),
      { m } = conCasa({}, { muebles: [silla, mesa, planta], ventanas: [arco] }),
      dicho: string[] = [];
    const comparar = crearNovedades(m, {
      contar: (que) => dicho.push(que),
      olvidar: () => dicho.push('olvidar'),
      quiere: () => undefined,
    });
    const alEscribir = (hacer: () => void): string[] => {
      dicho.length = 0;
      hacer();
      comparar();
      return dicho.filter((que) => que !== 'nombre');
    };
    // Without its table, the chair turns to the front, and that is not a chair that looks for a table.
    expect(alEscribir(() => m.muebles.set([silla, planta]))).toEqual(['olvidar']);
    expect(alEscribir(() => m.muebles.set([silla, planta, mesa]))).toEqual(['silla']);
    // Without its window, a plant does not flower.
    expect(alEscribir(() => m.ventanas.set([]))).toEqual(['olvidar']);
    expect(alEscribir(() => m.ventanas.set([arco])).sort()).toEqual(['flor', 'ventana']);
    // With nothing standing there, a lamp moves no shadow.
    m.muebles.set([]);
    comparar();
    expect(alEscribir(() => m.luces.set([cosa('colgante', 0, { z: 46 })]))).toEqual([]);
  });

  it('is only seen from outside when a floor that was dark is lit', () => {
    const { m, h } = conCasa({ pisos: 2 }, { luces: [cosa('colgante', 0, { z: 46 })] }),
      seEnciende = crearDesdeAfuera(m);
    m.muebles.set([cosa('cofre', 0)]);
    expect(seEnciende(h.id)).toBe(false);
    m.luces.update((l) => [...l, cosa('colgante', 0, { piso: 1, z: 46 })]);
    expect([seEnciende(h.id), seEnciende(h.id)]).toEqual([true, false]);
  });
});
