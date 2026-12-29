import type { Retrato } from '../../floating-islands/engine/dibujar-cosa';
import { poner, type Estampa } from '../../floating-islands/engine/estampas';
import { crearEstampas, type Cuantas } from './estampas';
import { crearMundo } from './mundo';
import { crearTalleres } from './talleres';

describe('the lit pictures', () => {
  it('do not show the light of another hour when a frame has no time left', () => {
    const mundo = crearMundo(),
      talleres = crearTalleres(),
      estampas = crearEstampas(mundo, talleres),
      /** The same thing, at one side of the light or at the other. */
      de = (lado: number) =>
        estampas.de(
          'cosa',
          [0, 0, 20, 20],
          (g) => g.fillRect(0, 0, 20, 20),
          mundo.astro()[0] + lado * 1000,
        ),
      pasar = (cuadros: number, tiempo: number): void => {
        while (cuadros-- > 0) {
          estampas.cuadro(tiempo);
          estampas.alDia(tiempo ? 'todas' : 'ninguna');
        }
      };
    mundo.hora.set(10);
    pasar(1, 1000);
    const izquierda = de(-1);
    // Nobody looks at it for a while, and then it does not get the light of each hour.
    pasar(2, 1000);
    mundo.hora.set(21);
    pasar(100, 1000);
    const derecha = de(1);
    expect(derecha).not.toBe(izquierda);
    pasar(1, 0);
    expect(de(-1)).toBe(derecha);
    // With time it gets its own again, and that one is good for some frames.
    pasar(1, 1000);
    expect(de(-1)).toBe(izquierda);
    mundo.hora.set(21.3);
    pasar(5, 1000);
    expect(de(1)).toBe(derecha);
    pasar(1, 0);
    expect(de(-1)).toBe(izquierda);
    talleres.vaciar();
  });

  /** Forty things of many sizes, at both sides of the light and under it. */
  const COSAS = Array.from({ length: 40 }, (_, k) => ({
    clave: 'cosa' + k,
    ancho: 20 + ((k * 13) % 50),
    alto: 20 + ((k * 29) % 70),
    x: (k % 9) * 300 - 1200,
    color: `hsl(${k * 9} 60% 50%)`,
  }));
  type UnaCosa = (typeof COSAS)[number];
  const retratoDe = ({ clave, ancho, alto, color }: UnaCosa): Retrato => ({
    clave,
    caja: [0, 0, ancho, alto],
    dibujar(g) {
      g.fillStyle = color;
      // Some drawings go out of their box, and get to the edge of their picture.
      const mas = ancho % 2 ? 20 : 0;
      g.fillRect(-mas, -mas, ancho + 2 * mas, alto + 2 * mas);
    },
  });
  function todo() {
    const mundo = crearMundo(),
      talleres = crearTalleres(),
      estampas = crearEstampas(mundo, talleres);
    return {
      mundo,
      cuadro(cuantas: Cuantas = 'algunas'): void {
        estampas.cuadro(10);
        estampas.alDia(cuantas);
      },
      de(o: UnaCosa): Estampa {
        const { clave, caja, dibujar } = retratoDe(o);
        return estampas.de(clave, caja, dibujar, o.x);
      },
      escala: (e: number): void => estampas.escala(e),
      sinLuz: (o: UnaCosa): Estampa => estampas.sinLuz(retratoDe(o)),
      /** As when many others have been painted in this frame. */
      sinTiempo<T>(f: () => T): T {
        estampas.cuadro(0);
        const r = f();
        estampas.cuadro(10);
        return r;
      },
      preparar: (cosas: readonly UnaCosa[]): void =>
        estampas.preparar(cosas.map((o) => [retratoDe(o), o.x])),
      /** All of them at once, in sheets that nobody has used. */
      deCero(hora: number): void {
        mundo.hora.set(hora);
        estampas.cuadro(10);
        estampas.preparar(COSAS.map((o) => [retratoDe(o), o.x]));
      },
      vaciar(): void {
        estampas.vaciar();
        talleres.vaciar();
      },
    };
  }
  function pixeles(s: Estampa): Uint8ClampedArray {
    const c = document.createElement('canvas');
    c.width = c.height = 130;
    const g = c.getContext('2d')!;
    g.fillStyle = '#708090';
    g.fillRect(0, 0, 130, 130);
    // It sways, and its pixels do not fall on the ones of the view: at its edges, the ones beside are looked at.
    g.setTransform(1.07, 0, 0.03, 1.07, 14.6, 14.3);
    poner(g, s);
    return g.getImageData(0, 0, 130, 130).data;
  }
  const distinta = (a: Estampa, b: Estampa): number => {
    const q = pixeles(b);
    return pixeles(a).reduce((m, v, k) => Math.max(m, Math.abs(v - q[k])), 0);
  };

  it('keep their light while others that were lit with them get the one of another hour', () => {
    const a = todo(),
      b = todo(),
      quietas = COSAS.filter((_, k) => k % 3 === 0),
      otras = COSAS.filter((_, k) => k % 3);
    a.mundo.hora.set(18);
    a.cuadro();
    COSAS.forEach(a.de);
    // The hour goes by and all of them go together from sheet to sheet, and then only some.
    for (let k = 0; k < 12; k++) {
      a.mundo.hora.set(17 + k / 12);
      a.cuadro();
      COSAS.forEach(a.de);
    }
    a.mundo.hora.set(18);
    a.cuadro('todas');
    for (let k = 0; k < 30; k++) {
      a.mundo.hora.set(19 + k / 10);
      a.cuadro();
      otras.forEach(a.de);
    }
    a.mundo.hora.set(18);
    b.deCero(18);
    // Some of them may have gone to another sheet, with the light of then: nobody was looking.
    const quedan = quietas.filter(
      (c) => (a.de(c) as Estampa & { readonly sello: number }).sello === a.mundo.paso(),
    );
    expect(quedan.length).toBeGreaterThan(4);
    expect(quedan.filter((c) => distinta(a.de(c), b.de(c)) > 3).map((c) => c.clave)).toEqual([]);
    a.vaciar();
    b.vaciar();
  });

  it('serve the same canvases again and again while the hour goes by', { timeout: 60_000 }, () => {
    const hechos: HTMLCanvasElement[] = [],
      crear = document.createElement.bind(document),
      espia = vi.spyOn(document, 'createElement').mockImplementation((n: string) => {
        const e = crear(n);
        if (e instanceof HTMLCanvasElement) hechos.push(e);
        return e;
      }),
      // The ones that nobody uses count too: until the memory is cleaned, they are there.
      ocupan = (): number => hechos.reduce((n, { width, height }) => n + width * height, 0);
    const a = todo();
    // As near as they are seen on a phone.
    a.escala(2);
    let k = 0;
    const pasar = (cuadros: number): void => {
      while (cuadros-- > 0) {
        a.mundo.hora.set(8 + (k++ % 50) / 5);
        a.cuadro();
        // Two islands, with what is seen in their water.
        a.preparar(COSAS.slice(k % 30, (k % 30) + 5));
        a.preparar(COSAS.slice((k + 9) % 30, ((k + 9) % 30) + 5));
        COSAS.forEach(a.de);
      }
    };
    // The whole way once: at each side of the light there is another picture.
    pasar(55);
    const suyos = hechos.length,
      antes = ocupan();
    pasar(50);
    expect(hechos.length - suyos).toBeLessThan(10);
    expect(ocupan()).toBeLessThan(antes * 1.3);
    // The hand stops, and the canvases to work on are given back.
    const descansar = (): void => {
      for (let n = 0; n < 100; n++) {
        a.cuadro();
        COSAS.forEach(a.de);
      }
    };
    const conTodo = ocupan();
    descansar();
    const quieto = ocupan();
    expect(conTodo - quieto).toBeGreaterThan(1e6);
    // Seen from further away all of them are smaller, and nothing is left of the big ones.
    a.escala(0.5);
    descansar();
    expect(ocupan()).toBeLessThan(quieto / 2);
    a.vaciar();
    expect(ocupan()).toBeLessThan(quieto / 6);
    espia.mockRestore();
  });

  it(
    'are never far behind the hour, and have its light when the hand stops',
    { timeout: 60_000 },
    () => {
      const a = todo(),
        b = todo(),
        vez = new Map<string, number>();
      const sello = (o: UnaCosa): number => (a.de(o) as Estampa & { readonly sello: number }).sello;
      a.mundo.hora.set(8);
      a.cuadro();
      COSAS.forEach(a.de);
      let espera = 0;
      for (let k = 1; k <= 120; k++) {
        a.mundo.hora.set(8 + k / 20);
        a.cuadro();
        for (const o of COSAS) {
          if (sello(o) === a.mundo.paso()) vez.set(o.clave, k);
          espera = Math.max(espera, k - (vez.get(o.clave) ?? 0));
        }
      }
      // Half of them in each frame, and the oldest first.
      expect(espera).toBeLessThan(4);
      for (let n = 0; n < 6; n++) {
        a.cuadro();
        COSAS.forEach(a.de);
      }
      b.deCero(a.mundo.hora());
      expect(COSAS.filter((c) => distinta(a.de(c), b.de(c)) > 3).map((c) => c.clave)).toEqual([]);
      a.vaciar();
      b.vaciar();
    },
  );

  it('serve until the end of the frame, also when the ones of another scale are painted in it', () => {
    const a = todo(),
      [o] = COSAS;
    a.cuadro();
    a.de(o);
    a.escala(3);
    const vieja = a.sinTiempo(() => a.sinLuz(o));
    a.preparar([o]);
    expect(a.sinLuz(o)).not.toBe(vieja);
    expect(vieja.c.width).toBeGreaterThan(0);
    a.cuadro();
    expect(vieja.c.width).toBe(0);
    a.vaciar();
  });

  it('shine at night, the ones that have lamps', () => {
    const a = todo(),
      // In the middle of the thing.
      brillo = (s: Estampa): number => pixeles(s)[(35 * 130 + 35) * 4],
      farol: UnaCosa = { clave: 'farol', ancho: 40, alto: 40, x: 0, color: '#ffe08a' };
    a.mundo.hora.set(23);
    a.cuadro();
    expect(brillo(a.de(farol))).toBeGreaterThan(brillo(a.de({ ...farol, clave: 'cosa' })) + 40);
    a.vaciar();
  });
});
