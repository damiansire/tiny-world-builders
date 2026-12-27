import { crearMundo, type Mundo } from './mundo';
import { crearNovedades } from './novedades';
import { casaNueva } from './sitio';

/** What the garden says after one change. */
function dice(cambia: (m: Mundo) => void): readonly string[] {
  const m = crearMundo(),
    dicho: string[] = [],
    { comparar } = crearNovedades(m, (que) => !!dicho.push(que));
  cambia(m);
  comparar();
  return dicho;
}
const tirar = (x: number, y: number, alto: number) =>
  dice((m) => m.tierra.update((l) => [...l, { x, y, alto }]));

describe('what the garden says', () => {
  it('says that the water comes in when it comes in, and not when an island comes out', () => {
    expect(tirar(-250, 130, -78)).toContain('agua');
    // Joined to a lake, there are no more shores than before, and there is more water.
    expect(tirar(325, 390, -78)).toContain('agua');
    expect(tirar(325, 500, 120)).not.toContain('agua');
    expect(tirar(90, -222, 60)).not.toContain('agua');
  });

  it('has it there still when only the last one of two is taken away', () => {
    const m = crearMundo(),
      cola = new Set<string>(),
      { comparar, sigue } = crearNovedades(m, (que) => !cola.has(que) && !!cola.add(que)),
      habia = m.tierra(),
      son = (...mas: readonly number[]): boolean => {
        m.tierra.set([...habia, ...mas.map((x) => ({ x, y: 130, alto: -78 }))]);
        comparar();
        if (!sigue('agua')) cola.delete('agua');
        return cola.has('agua');
      },
      vuelve = (): void => {
        cola.clear();
        m.tierra.set([...habia, { x: -250, y: 130, alto: -78 }]);
        comparar(true);
      };
    expect([son(-250), son(-250, 330), son(-250), son(), son(330)]).toEqual([
      true,
      true,
      true,
      false,
      true,
    ]);
    // Going back to one, it is counted from there.
    vuelve();
    expect([son(-250, 330), son(-250)]).toEqual([true, false]);
    // Also when the notice waited too long, and nobody heard it.
    son();
    son(-250);
    cola.clear();
    expect([son(-250, 330), son(-250)]).toEqual([true, false]);
  });

  it('does not say it for a house, wherever it is', () => {
    const m = crearMundo();
    let casas = 0;
    for (let x = -900; x <= 900; x += 180)
      for (let y = -900; y <= 900; y += 180) {
        const { casa, no } = casaNueva(m, x, y, 'gema');
        if (no) continue;
        casas++;
        const dicho = dice((o) => o.casas.update((l) => [...l, casa]));
        expect(dicho).not.toContain('agua');
        expect(dicho).toContain('pasto');
      }
    expect(casas).toBeGreaterThan(50);
  });

  it('says that the grass gets short for a new path, and not for one that is cut in two', () => {
    const m = crearMundo(),
      [linea] = m.lineas(),
      medio = linea.puntos.length >> 1,
      trozos = [0, medio + 3].map((desde, k) => ({
        id: 90 + k,
        puntos: linea.puntos.slice(desde, k ? undefined : medio - 3),
        resto: { de: linea.id, desde },
      }));
    expect(
      dice((o) => o.camino.update((l) => [...l.filter((t) => t.id !== linea.id), ...trozos])),
    ).not.toContain('pasto');
    expect(dice((o) => o.camino.update((l) => [...l, { ...l[0], id: 90 }]))).toContain('pasto');
  });
});
