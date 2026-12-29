import { crearEstampas, type Estampa } from './plantas';

describe('the pictures of the plants', () => {
  it('are painted again some in each frame, and at once for what goes into another picture', () => {
    const estampas = crearEstampas(),
      plantas = ['pino', 'manzano', 'cerezo', 'alamo', 'sauce', 'arbusto', 'flores'] as const,
      esNitida = ({ img, w }: Estampa, E: number): boolean => Math.abs(img.width / w - E) < 1e-6,
      /** One frame: how many are at that size, and not stretched. */
      cuadro = (E: number): number => {
        estampas.empezar();
        return plantas.filter((p) => esNitida(estampas.de(p, 0, E), E)).length;
      };
    // There is nothing to stretch yet, so none waits.
    expect(cuadro(1)).toBe(plantas.length);
    expect(estampas.faltan()).toBe(false);
    const van: number[] = [];
    do van.push(cuadro(2));
    while (estampas.faltan() && van.length < 20);
    expect(van[0]).toBeLessThan(plantas.length);
    expect(van.at(-1)).toBe(plantas.length);
    // This frame has painted all that it can. A picture where one goes would keep it as it is now.
    cuadro(3);
    expect(esNitida(estampas.de('flores', 0, 3), 3)).toBe(false);
    expect(esNitida(estampas.de('flores', 0, 3, true), 3)).toBe(true);
    estampas.olvidar();
  });
});
