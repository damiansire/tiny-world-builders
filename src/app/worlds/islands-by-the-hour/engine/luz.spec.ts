import type { Camara } from '../../floating-islands/engine/camara';
import { crearCosas } from '../../floating-islands/engine/cosas';
import { crearRetratos } from '../../floating-islands/engine/dibujar-cosa';
import type { Estampa } from '../../floating-islands/engine/estampas';
import { crearLuz } from './luz';
import { crearMundo } from './mundo';

describe('the light of the whole view', () => {
  it('gets to all that stands, some frames after the hour changed', () => {
    const mundo = crearMundo(),
      cosas = crearCosas(mundo),
      lienzo = () => document.createElement('canvas'),
      retratos = crearRetratos(),
      camara = {
        cam: { x: 0, y: 0, e: 0.3 },
        LIMITE: { x: 900, y: 600 },
        tamano: () => ({ w: 400, h: 700 }),
        lejos: () => 0.3,
      } as unknown as Camara,
      luz = crearLuz(mundo, {
        mundo,
        camara,
        cosas,
        ctx: lienzo().getContext('2d')!,
        cielo: lienzo(),
        pintadas: () => [],
      });
    luz.estampas.escala(0.4);
    const cuadro = (todo = false): Set<number> => {
      luz.estampas.cuadro(todo ? Infinity : 10);
      luz.avanzar(0.03, todo);
      const sellos = cosas()
        .flat()
        .flatMap((o) => {
          const r = retratos.de(o);
          if (!r) return [];
          const s = luz.estampas.de(r.clave, r.caja, r.dibujar, o.x);
          return [(s as Estampa & { readonly sello: number }).sello];
        });
      expect(sellos.length).toBeGreaterThan(50);
      return new Set(sellos);
    };
    expect([...cuadro(true)]).toEqual([mundo.paso()]);
    // At this hour the light comes from the other side, too.
    for (const hora of [18.3, 23]) {
      mundo.hora.set(hora);
      for (let k = 0; k < 40; k++) cuadro();
      expect([...cuadro()]).toEqual([mundo.paso()]);
    }
    luz.destruir();
  });
});
