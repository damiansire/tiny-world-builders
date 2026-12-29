import type { Camara } from '../../floating-islands/engine/camara';
import { crearCosas } from '../../floating-islands/engine/cosas';
import { crearRetratos } from '../../floating-islands/engine/dibujar-cosa';
import type { Estampa } from '../../floating-islands/engine/estampas';
import { crearPintura } from '../../floating-islands/engine/pintura';
import { crearLuz } from './luz';
import { crearMundo } from './mundo';

const camara = {
  cam: { x: 0, y: 0, e: 0.3 },
  LIMITE: { x: 900, y: 600 },
  tamano: () => ({ w: 400, h: 700 }),
  lejos: () => 0.3,
} as unknown as Camara;

/** The view without who walks and without the things: what is behind, the ground and the air. */
function crearFondo() {
  const mundo = crearMundo(),
    cosas = crearCosas(mundo),
    lienzos = [0, 1].map(() =>
      Object.assign(document.createElement('canvas'), { width: 400, height: 700 }),
    ),
    [cielo, ctx] = [lienzos[0], lienzos[1].getContext('2d')!],
    pintura = crearPintura(
      mundo,
      cosas,
      () => 0,
      () => false,
      () => undefined,
      false,
    ),
    luz = crearLuz(mundo, { mundo, camara, cosas, ctx, cielo, pintadas: () => pintura.pintadas() });
  pintura.escala(0.3);
  luz.estampas.escala(0.3);
  return {
    mundo,
    cuadro(todo = false): void {
      pintura.avanzar(Infinity, 0, 0);
      luz.estampas.cuadro(todo ? Infinity : 10);
      luz.avanzar(0.03, todo);
    },
    /** The sky, the ground, and the air over nothing. */
    pixeles(): Uint8ClampedArray[] {
      luz.fondo.dibujar(0, 1);
      const de = (dibujar: () => void): Uint8ClampedArray => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 400, 700);
        ctx.setTransform(0.3, 0, 0, 0.3, 200, 350);
        dibujar();
        return ctx.getImageData(0, 0, 400, 700).data;
      };
      return [
        cielo.getContext('2d')!.getImageData(0, 0, 400, 700).data,
        de(() => {
          for (const p of pintura.pintadas()) {
            const s = luz.hoja(p)!;
            ctx.drawImage(s.c, 0, 0, s.cw, s.ch, s.x, s.y, s.w, s.h);
          }
        }),
        de(() => luz.aire(0, () => false)),
      ];
    },
    destruir(): void {
      luz.destruir();
      pintura.destruir();
    },
  };
}

describe('the light of the whole view', () => {
  it('gets to the sky, to the ground and to the air, one after the other', async () => {
    const poco = crearFondo(),
      deCero = crearFondo();
    poco.mundo.hora.set(12);
    poco.cuadro(true);
    const antes = poco.pixeles();
    for (const { mundo } of [poco, deCero]) mundo.hora.set(20.5);
    for (let k = 0; k < 40; k++) poco.cuadro();
    deCero.cuadro(true);
    const ahora = poco.pixeles();
    deCero.pixeles().forEach((bien, i) => {
      const lejos = (de: Uint8ClampedArray): number =>
        de.reduce((n, v, k) => n + Number(Math.abs(v - bien[k]) > 6), 0);
      expect(lejos(antes[i])).toBeGreaterThan(5000);
      expect(lejos(ahora[i])).toBeLessThan(100);
    });
    poco.destruir();
    deCero.destruir();
  });

  it('gets to all that stands, some frames after the hour changed', () => {
    const mundo = crearMundo(),
      cosas = crearCosas(mundo),
      lienzo = () => document.createElement('canvas'),
      retratos = crearRetratos(),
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
