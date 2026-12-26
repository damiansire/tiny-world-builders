import { bloque, celda, xDe, yDe } from './mapa';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';

describe('what is told', () => {
  function oyente() {
    const m = crearMundo(),
      oido: Suceso[] = [],
      comparar = crearNovedades(m, (que) => oido.push(que));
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
