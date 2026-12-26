import { crearCosas } from './cosas';
import { U } from './iso';
import { CELDAS, EN_OBRA, OBRAS, bloque, celda, xDe, yDe } from './mapa';
import { crearMundo } from './mundo';
import { AL_BORDE, DEL_SUELO, ordenDePie } from './orden';
import { crearGente } from './gente';
import { crearRemache } from './remache';
import { crearSellos } from './sellos';
import type { Casa, Lugar } from './tipos';

interface Bloque extends Lugar {
  readonly w: number;
  readonly h: number;
}
const fila = (x: number, y: number, n: number) => bloque({ x, y }, n, 1);
const casa = (x: number, y: number): Casa => ({ id: 9, x, y, estilo: 'gema', pisos: 1 });
/** A flat world with hills, paths, houses and seeds. */
function llano(
  cerros: readonly number[],
  caminos: readonly number[] = [],
  casas: readonly Casa[] = [],
  semillas: readonly number[] = [],
  agua: readonly number[] = [],
) {
  const mundo = crearMundo({
    terreno: new Map([...cerros.map((c) => [c, 1] as const), ...agua.map((c) => [c, -1] as const)]),
    caminos: new Set(caminos),
    casas,
    semillas: new Set(semillas),
  });
  const cosas = crearCosas(mundo, crearRemache().cosa);
  return { mundo, cosas, de: (clave: string) => cosas.todas().find((o) => o.clave === clave)! };
}
/** Whether a square is before a block of them, after it, or beside it: then it does not matter. */
function donde({ x, y, w, h }: Bloque, c: number): 'before' | 'after' | null {
  const [a, b] = [xDe(c), yDe(c)];
  if (a - b - 1 >= x + w - y || a - b + 1 <= x - y - h) return null;
  return a >= x + w || b >= y + h ? 'after' : 'before';
}

describe('the order', () => {
  const BLOQUES: Readonly<Record<string, Bloque>> = {
    ...Object.fromEntries(OBRAS.map((o) => [o.id, o])),
    casa9: { x: -9, y: 3, w: 2, h: 2 },
  };
  it.each(Object.entries(BLOQUES))('is right around %s, with plants and with hills', (clave, q) => {
    const alrededor = bloque({ x: q.x - 2, y: q.y - 2 }, q.w + 4, q.h + 4).filter(
        (c) => CELDAS.has(c) && !EN_OBRA.has(c) && !bloque(q, q.w, q.h).includes(c),
      ),
      casas = clave === 'casa9' ? [casa(q.x, q.y)] : [],
      { mundo, cosas, de } = llano(alrededor, [], casas, alrededor),
      suyo = de(clave).orden,
      // The feet of somebody, all over each square, and also when nothing around is raised.
      pies = alrededor.flatMap((c) =>
        [0.02, 0.3, 0.6, 0.98].flatMap((a) =>
          [0.02, 0.3, 0.6, 0.98].flatMap((b) =>
            [mundo.terreno(), new Map<number, number>()].map((t) => ({
              celda: c,
              orden: ordenDePie(t, xDe(c) + a, yDe(c) + b),
            })),
          ),
        ),
      ),
      otros = [
        ...pies,
        // And what goes on the border of a square, as the rail of a bridge.
        ...alrededor.map((c) => ({ celda: c, orden: xDe(c) + yDe(c) + AL_BORDE })),
        ...cosas.tapas(),
        ...cosas.todas().flatMap((o) => (o.planta ? { celda: o.planta.celda, orden: o.orden } : [])), // prettier-ignore
      ];
    const vistos = new Set<string>();
    for (const { celda: c, orden } of otros) {
      const va = donde(q, c);
      if (!va) continue;
      vistos.add(va);
      expect(orden < suyo, `${xDe(c)},${yDe(c)}`).toBe(va === 'before');
    }
    expect(vistos.size).toBe(2);
  });

  it.each(['x', 'y'] as const)(
    'lets somebody cross a bridge along %s, and a hill hide it',
    (eje) => {
      const en = (a: number, b: number) => (eje === 'x' ? celda(-9 + a, 4 + b) : celda(-9 + b, 4 + a)),
      largo = [0, 1, 2, 3, 4].map((a) => en(a, 0)),
      agua = largo.slice(1, 4),
      cerros = agua.map((_, j) => en(j + 1, 1)),
      { mundo, cosas, de } = llano(cerros, largo, [], agua.map((_, j) => en(j + 1, -1)), agua); // prettier-ignore
      agua.forEach((c, j) => {
        const [tablas, baranda] = [de(`puente${c}tablas`).orden, de(`puente${c}baranda`).orden],
          remate = j === 2 ? de(`puente${c}remate`).orden : Infinity,
          entrada = j ? -Infinity : de(`puente${c}entrada`).orden,
          tapa = cosas.tapas().find((q) => q.celda === cerros[j])!,
          planta = cosas.todas().find((o) => o.planta?.celda === en(j + 1, -1))!;
        expect(planta.orden).toBeLessThan(tablas);
        expect(baranda).toBeLessThan(tapa.orden);
        // Whoever crosses is 28 units wide. The near rail is 18 units to the side of the middle, and its end goes
        // 9 units over the shore, as its beginning does on the other one.
        for (let u = -U; u < U * 2; u += 2) {
          const medio = 0.5 * U,
            [x, y] = eje === 'x' ? [u, medio] : [medio, u],
            quien = ordenDePie(mundo.terreno(), xDe(c) + x / U, yDe(c) + y / U),
            juntos = (de: number, a: number) =>
              Math.min(u + 14, a - 18) - Math.max(u - 14, de - 18) > 2;
          if (u >= 0 && u < U) expect(quien).toBeGreaterThan(tablas);
          expect(quien, `${j}, ${u}`).toBeGreaterThan(entrada);
          if (juntos(0, U)) expect(quien, `${j}, ${u}`).toBeLessThan(baranda);
          if (juntos(U, U + 9)) expect(quien, `${j}, ${u}`).toBeLessThan(remate);
        }
      });
    },
  );

  it.each([
    ['x', 'a hill'],
    ['y', 'a hill'],
    ['x', 'a house'],
    ['y', 'a house'],
    ['x', 'the market'],
    ['y', 'the market'],
  ] as const)('leaves the end of a bridge along %s behind %s', (eje, que) => {
    const enX = eje === 'x',
      // The square after the bridge.
      [x, y] = que === 'the market' ? (enX ? [3, -2] : [5, -3]) : [-7, 5],
      agua = [2, 1].map((k) => (enX ? celda(x - k, y) : celda(x, y - k))),
      sigue = celda(x, y);
    // A house can have that square in any of the ones that look at the bridge.
    for (const corre of que === 'a house' ? [0, 1] : [0]) {
      const suya = enX ? casa(x, y - corre) : casa(x - corre, y),
        { cosas, de } = llano(que === 'a hill' ? [sigue] : [], agua, que === 'a house' ? [suya] : [], [], agua), // prettier-ignore
        remate = de(`puente${agua[1]}remate`),
        delante =
          que === 'a hill' ? cosas.tapas().find((q) => q.celda === sigue)! : de(que === 'a house' ? 'casa9' : 'mercado'); // prettier-ignore
      expect(remate.orden).toBeLessThan(delante.orden);
      expect(remate.orden).toBeGreaterThan(de(`puente${agua[1]}tablas`).orden);
    }
  });

  it.each([1, 64])('begins a bridge over the wall of the hill that it comes out of', (paso) => {
    const calle = [0, 1, 2, 3].map((k) => celda(-9, 4) + paso * k),
      { cosas, de } = llano(calle.slice(0, 2), calle, [], [], calle.slice(2)),
      cerro = cosas.tapas().find((q) => q.celda === calle[1])!;
    expect(de(`puente${calle[2]}entrada`).orden).toBeGreaterThan(cerro.orden);
  });

  it('puts a fence over its ground, and behind the hill in front of it', () => {
    const huerta = bloque({ x: -8, y: 3 }, 2),
      frente = fila(-8, 5, 2);
    for (const cerros of [frente, [...huerta, ...frente]]) {
      const { cosas } = llano(cerros, [], [], huerta),
        deFrente = cosas.todas().filter((o) => o.que === 'cerca' && o.clave.endsWith('01'));
      expect(deFrente.length).toBeGreaterThan(0);
      for (const cerca of deFrente) {
        const c = celda(Math.floor(cerca.x / U), 5),
          { orden } = cosas.tapas().find((q) => q.celda === c)!;
        expect(cerca.orden < orden).toBe(cerros === frente);
      }
    }
  });

  it('keeps who stands anywhere in a square over it, and behind a higher one', () => {
    const c = celda(-8, 3),
      esquina = -8 + 3,
      orden = (cerros: readonly number[], a: number, b: number) =>
        ordenDePie(new Map(cerros.map((q) => [q, 1])), -8 + a, 3 + b) - esquina;
    expect(orden([c], 0.02, 0.02)).toBeGreaterThan(DEL_SUELO);
    expect(orden([celda(-7, 3)], 0.95, 0.9)).toBeCloseTo(AL_BORDE);
    expect(orden([c, celda(-7, 3), celda(-8, 4)], 0.95, 0.9)).toBeGreaterThan(DEL_SUELO + 1);
  });

  it.each(['x', 'y'] as const)('lets nobody jump at the ends of a bridge along %s', (eje) => {
    const en = (a: number) => (eje === 'x' ? celda(-9 + a, 4) : celda(-9, 4 + a)),
      calle = [0, 1, 2, 3, 4].map(en),
      { mundo } = llano([], calle, [], [], calle.slice(1, 4)),
      { alturaEn } = crearGente(mundo, crearSellos(), () => false),
      alturas = Array.from({ length: 5 * U }, (_, u) =>
        eje === 'x' ? alturaEn(-9 * U + u, 4.5 * U) : alturaEn(-8.5 * U, 4 * U + u),
      ),
      saltos = alturas.slice(1).map((z, k) => Math.abs(z - alturas[k]));
    expect(Math.max(...alturas)).toBeGreaterThan(20);
    // The boards are two units thick over the shore.
    expect(Math.max(...saltos)).toBeLessThan(3);
  });

  it('keeps who lost her path over the ground that she walks on', () => {
    const cerro = bloque({ x: -9, y: 3 }, 3),
      { mundo, cosas } = llano(cerro, fila(-4, 9, 3)),
      gente = crearGente(mundo, crearSellos(), () => false),
      tapa = (c: number) => cosas.tapas().find((q) => q.celda === c)!.orden;
    // Close to the far corner of a square on top of a hill.
    Object.assign(gente.angie, { x: -7.95 * U, y: 4.04 * U });
    const [angie] = gente.todos(0, 0);
    expect(angie.orden).toBeGreaterThan(tapa(celda(-8, 4)));
    expect(angie.orden).toBeLessThan(tapa(celda(-7, 4)));
  });
});
