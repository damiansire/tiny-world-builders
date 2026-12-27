import { bloque, celda, xDe, yDe } from './mapa';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';

describe('what is told', () => {
  function oyente() {
    const m = crearMundo(),
      oido: Suceso[] = [],
      { comparar } = crearNovedades(m, (que) => !!oido.push(que));
    return { m, oido, comparar };
  }
  it('is that a street gets longer when it does, and not when it is cut', () => {
    const { m, oido, comparar } = oyente(),
      antes = m.foto(),
      lamparas = m.farolas().length;
    let mas = 0;
    for (const cual of ['caminos', 'semillas'] as const)
      for (const c of antes[cual]) {
        m[cual].set(new Set([...antes[cual]].filter((q) => q !== c)));
        if (m.farolas().length > lamparas) mas++;
        comparar();
        m.volver(antes);
        comparar(true);
      }
    // There are more lamps in some of them: that is not the reason.
    expect(mas).toBeGreaterThan(0);
    expect(oido).not.toContain('farola');
    m.caminos.update((cs) => new Set([...cs, ...bloque({ x: -11, y: 4 }, 1, 5)]));
    expect(m.farolas().length).toBeGreaterThan(lamparas);
    comparar();
    expect(oido).toContain('farola');
  });
  it('is still there when only the last one of two is taken away', () => {
    const m = crearMundo(),
      cola = new Set<Suceso>(),
      { comparar, sigue } = crearNovedades(m, (que) => !cola.has(que) && !!cola.add(que)),
      [una, otra] = [celda(-13, 2), celda(14, -3)],
      habia = [...m.semillas()].filter((c) => c !== una && c !== otra),
      son = (...mas: readonly number[]): boolean => {
        m.semillas.set(new Set([...habia, ...mas]));
        comparar();
        if (!sigue('planta')) cola.delete('planta');
        return cola.has('planta');
      },
      vuelve = (...mas: readonly number[]): void => {
        m.semillas.set(new Set([...habia, ...mas]));
        cola.clear();
        comparar(true);
      };
    son();
    expect([son(una), son(una, otra), son(una), son(), son(otra)]).toEqual([
      true,
      true,
      true,
      false,
      true,
    ]);
    // Going back to one, it is counted from there.
    vuelve(una);
    expect([son(una, otra), son(una)]).toEqual([true, false]);
    // Also when the notice waited too long, and nobody heard it.
    vuelve();
    son(una);
    cola.clear();
    expect([son(una, otra), son(una)]).toEqual([true, false]);
  });
  it('is nothing when the world goes back', () => {
    const { m, oido, comparar } = oyente(),
      antes = m.foto(),
      hondo = [...antes.terreno].find(([, h]) => h < 0)![0];
    m.terreno.update((t) => new Map([...t, [celda(xDe(hondo) - 1, yDe(hondo)), 0], [hondo, 0]]));
    comparar();
    m.volver(antes);
    comparar(true);
    expect(oido).not.toContain('agua');
    comparar();
    expect(oido).not.toContain('agua');
  });
});
