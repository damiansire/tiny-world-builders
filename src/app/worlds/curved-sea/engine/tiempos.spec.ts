import { crearTiempos } from './tiempos';

describe('what was shaken', () => {
  it('stops moving also when nobody paints it: it may be out of the screen', () => {
    const tiempos = crearTiempos(() => false);
    tiempos.saltar('casa', 1, 0.3);
    tiempos.estirar('casa');
    tiempos.avanzar(0.6);
    expect(tiempos.seMueve()).toBe(true);
    tiempos.avanzar(0.6);
    expect(tiempos.seMueve()).toBe(false);
    expect(tiempos.salto('casa')).toBe(0);
    expect(tiempos.estirado('casa')).toBe(1);
  });
});
