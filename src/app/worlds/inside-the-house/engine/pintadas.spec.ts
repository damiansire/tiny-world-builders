import { D, ESCALERA } from './casa';
import { crearDibujoDeCasas } from './dibujar-casa';
import { VIVO } from './muebles/vivo';
import { crearMundo } from './mundo';
import { construir } from './obras';
import { crearPintadas } from './pintadas';
import { proyectar } from './proyeccion';
import type { Casa, Cosa, Luz, Mueble, NombreDeCasa } from './tipos';

const cofre = (id: number, casa: NombreDeCasa, x = 60): Cosa<'cofre'> => ({ id, casa, piso: 0, tipo: 'cofre', x, y: 0, z: 2 }); // prettier-ignore

describe('the pictures of the houses', () => {
  const ctx = document.createElement('canvas').getContext('2d')!;
  /** They are painted for `activa`, and only that house is drawn, as with a house open. */
  function conPintadas(activa: NombreDeCasa | null = 'gema') {
    const mundo = crearMundo(),
      pantalla = { w: 390, h: 640 },
      pintadas = crearPintadas(mundo, pantalla, () => 1, () => undefined); // prettier-ignore
    let reloj = 0,
      zoom = 1,
      sin: number | null = null;
    const cuadro = (): void => {
      reloj += 1 / 60;
      pintadas.avanzar(activa, sin, zoom, true, reloj);
      if (activa)
        for (const capa of ['atras', 'adelante'] as const) pintadas.poner(ctx, pintadas.de(activa), capa, reloj); // prettier-ignore
    };
    /** Until there is nothing left to do: how many frames. */
    const hastaElFin = (): number => {
      for (let k = 1; k < 900; k++) {
        cuadro();
        if (pintadas.ocupadas()) continue;
        // The fronts have no hurry.
        for (let n = 0; n < 4; n++) cuadro();
        return k;
      }
      return Infinity;
    };
    hastaElFin();
    return {
      mundo, pantalla, pintadas, cuadro, hastaElFin,
      acercar: (z: number) => (zoom = z), tomar: (id: number | null) => (sin = id),
      abrir: (id: NombreDeCasa | null) => (activa = id),
    }; // prettier-ignore
  }

  it('rest again after the screen changes its size, or another house does', () => {
    const { mundo, pantalla, pintadas, hastaElFin } = conPintadas();
    Object.assign(pantalla, { w: 700, h: 700 });
    pintadas.otraPantalla();
    expect(hastaElFin()).toBeLessThan(Infinity);
    mundo.muebles.update((l) => [...l, cofre(900, 'taller')]);
    expect(hastaElFin()).toBeLessThan(Infinity);
    expect(pintadas.de('taller').con!.cosas).toBe(mundo.hogar('taller').cosas());
    pintadas.soltar();
  });

  it('are painted in more than one frame, and nothing is lost if something else changes meanwhile', () => {
    const { mundo, pintadas, cuadro, hastaElFin } = conPintadas(),
      de = pintadas.de('gema');
    // Every look at the clock is another ten milliseconds: one step in each frame.
    let ms = 0;
    const reloj = vi.spyOn(performance, 'now').mockImplementation(() => (ms += 10));
    const antes = de.capas;
    mundo.muebles.update((l) => [...l, cofre(900, 'gema')]);
    cuadro();
    expect([de.capas === antes, pintadas.ocupadas()]).toEqual([true, true]);
    mundo.muebles.update((l) => [...l, cofre(901, 'gema', -100)]);
    expect(hastaElFin()).toBeGreaterThan(4);
    expect(de.con!.cosas).toBe(mundo.hogar('gema').cosas());
    // Somebody who does not stop sees what they do.
    for (let k = 0; k < 60; k++) {
      mundo.muebles.update((l) => l.map((m) => (m.id === 900 ? { ...m, x: m.x - 1 } : m)));
      cuadro();
    }
    expect(de.con!.cosas.some((m) => m.id === 900 && m.x < 60)).toBe(true);
    // A house with another shape does not wait.
    construir(mundo, mundo.hogar('gema').casa(), 'cols');
    cuadro();
    expect(de.con!.casa).toBe(mundo.hogar('gema').casa());
    reloj.mockRestore();
    pintadas.soltar();
  });

  it('are as big as they are seen, only while they are', () => {
    const { pintadas, acercar, abrir, hastaElFin } = conPintadas(),
      de = pintadas.de('gema'),
      ancho = de.capas!.atras.width;
    acercar(3);
    hastaElFin();
    expect(de.capas!.atras.width).toBeGreaterThan(ancho * 1.5);
    expect(de.vacia).not.toBeNull();
    abrir(null);
    hastaElFin();
    expect(de.capas!.atras.width).toBe(ancho);
    expect(de.vacia).toBeNull();
    pintadas.soltar();
  });

  it('change the front only when a floor is lit or goes dark', () => {
    const { mundo, pintadas, hastaElFin } = conPintadas(),
      { cerca } = pintadas.de('hongo'),
      pinta = vi.spyOn(cerca!.muro.img.getContext('2d')!, 'clearRect'),
      casa = 'hongo' as Casa['id'];
    const lampara = (id: number, piso: number): Cosa<'colgante'> => ({ id, casa, piso, tipo: 'colgante', x: 0, y: 0, z: 46 }); // prettier-ignore
    mundo.luces.set([lampara(900, 0)]);
    mundo.muebles.update((l) => l.filter((m) => m.tipo !== 'cocina'));
    hastaElFin();
    pinta.mockClear();
    mundo.luces.update((l) => [...l, lampara(901, 0)]);
    hastaElFin();
    expect(pinta).not.toHaveBeenCalled();
    mundo.luces.set([]);
    hastaElFin();
    expect(pinta).toHaveBeenCalledOnce();
    expect(pintadas.de('hongo').cerca).toBe(cerca);
    pintadas.soltar();
  });

  /** The color at a point of floor `p` of the only house, with nothing but this in it. */
  function conSolo(
    muebles: readonly Cosa<Mueble>[],
    luces: readonly Cosa<Luz>[] = [],
    enLaMano: number | null = null,
  ) {
    const { mundo, pintadas, tomar, hastaElFin } = conPintadas();
    tomar(enLaMano);
    const { capas } = (mundo.ventanas.set([]), mundo.muebles.set(muebles), mundo.luces.set(luces), hastaElFin(), pintadas.de('gema')), // prettier-ignore
      { x, y, q, atras, adelante } = capas!,
      hoja = document.createElement('canvas').getContext('2d')!;
    Object.assign(hoja.canvas, { width: atras.width, height: atras.height });
    for (const capa of [atras, adelante]) hoja.drawImage(capa, 0, 0);
    pintadas.soltar();
    return (p: number, ...donde: readonly [number, number, number]): readonly number[] => {
      const [a, b] = proyectar(p, ...donde);
      return [...hoja.getImageData((a - x) * q, (b - y) * q, 1, 1).data];
    };
  }

  it('have the hole of the stairs over a rug', () => {
    const { x0, x1 } = crearMundo().hogar('gema').escaleras()[0],
      alfombra = { ...cofre(900, 'gema', (x0 + x1) / 2), tipo: 'alfombra' as const, piso: 1, z: D - 78 }, // prettier-ignore
      lampara = { ...cofre(901, 'gema', 120), tipo: 'colgante' as const, piso: 1, z: 46 },
      [sin, con] = [[], [alfombra]].map((muebles) => conSolo(muebles, [lampara]));
    /** How much the rug changes the color, from `z` to the back. In the middle: the edges are never the same. */
    const cambia = (z: number, hasta: number): number => {
      const cuanto: number[] = [];
      for (; z < hasta; z += 5)
        for (let x = x0 + 10; x < x1 - 10; x += 9) {
          const [a, b] = [con, sin].map((color) => color(1, x, 0, z));
          cuanto.push(a.reduce((suma, v, k) => suma + Math.abs(v - b[k]), 0));
        }
      return cuanto.sort((p, q) => p - q)[cuanto.length >> 1];
    };
    expect(cambia(D - 74, D - ESCALERA.fondo - 6)).toBeGreaterThan(30);
    expect(cambia(D - ESCALERA.fondo + 6, D - 4)).toBeLessThan(5);
  });

  it('have the bulb of a lamp over the lamp, also at the front of the room', () => {
    const pie = (z: number): Cosa<'pie'> => ({ ...cofre(900, 'gema', 0), tipo: 'pie', z }),
      brillo = (z: number) => conSolo([], [pie(z)])(0, 0, 90, z + 14)[2];
    expect(brillo(0)).toBeGreaterThan(brillo(40) - 12);
  });

  it('have what moves in a piece over that piece, and behind the ones that are nearer', () => {
    const orden: string[] = [];
    vi.spyOn(VIVO, 'cocina').mockImplementation(() => orden.push('cocina'));
    const { mundo, pintadas, hastaElFin } = conPintadas(),
      poner = (...[, , capa]: Parameters<typeof pintadas.poner>) => void orden.push(capa),
      dibujo = crearDibujoDeCasas(mundo, { ...pintadas, poner }, () => 1, () => true); // prettier-ignore
    for (const z of [60, 0]) {
      mundo.muebles.set([{ ...cofre(900, 'gema'), tipo: 'cocina', z }]);
      hastaElFin();
      dibujo.dibujar(ctx, 'gema', 1, 1, null);
    }
    expect(orden).toEqual(['atras', 'cocina', 'adelante', 'atras', 'adelante', 'cocina']);
    dibujo.soltar();
    pintadas.soltar();
    vi.restoreAllMocks();
  });

  it('have the shadows of the furniture where they would be without the lamp in the hand', () => {
    const lampara: Cosa<'colgante'> = { ...cofre(901, 'gema', -40), tipo: 'colgante', z: 46 },
      mueble = { ...cofre(900, 'gema', 0), z: 60 },
      [con, sin] = [conSolo([mueble], [lampara], lampara.id), conSolo([mueble])];
    let cambia = 0;
    for (let x = -100; x <= 100; x += 5)
      for (let z = 6; z < D; z += 6) {
        const [a, b] = [con, sin].map((color) => color(0, x, 0, z));
        cambia += a.reduce((suma, v, k) => suma + Math.abs(v - b[k]), 0);
      }
    expect(cambia).toBeLessThan(200);
  });

  it('are not lit by the lamp that is in the hand', () => {
    const { mundo, pintadas, tomar, hastaElFin } = conPintadas(),
      de = pintadas.de('gema');
    const sola: Cosa<'colgante'> = { id: 900, casa: 'gema', piso: 0, tipo: 'colgante', x: 0, y: 0, z: 46 }; // prettier-ignore
    mundo.muebles.set([]);
    mundo.ventanas.set([]);
    mundo.luces.set([sola]);
    hastaElFin();
    tomar(sola.id);
    hastaElFin();
    const enLaMano = de.capas!.sombraEn(0, -90);
    mundo.luces.set([]);
    tomar(null);
    hastaElFin();
    expect(enLaMano).toBeCloseTo(de.capas!.sombraEn(0, -90), 2);
    pintadas.soltar();
  });
});
