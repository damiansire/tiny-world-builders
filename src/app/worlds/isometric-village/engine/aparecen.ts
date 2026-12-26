/* The things that no tool puts: each one is here because something met something. */
import type { Cosa } from './cosa';
import { ESCALON, U } from './iso';
import { celda, piso, vecinas, xDe, yDe } from './mapa';
import { AL_BORDE, TABLAS } from './orden';
import { cuadrado, redondo } from './sombras';
import type { Borde, Celdas, Lugar, Terreno, Tramo } from './tipos';
import { dibujarBanco, dibujarCerca, dibujarFarola, dibujarFuente, type Eje } from './dibujo/calle';
import { dibujarPuente, type ParteDePuente } from './dibujo/pasos';
import { dibujarPico } from './dibujo/pico';

export function cerca({ x: cx, y: cy, a, b }: Borde, t: Terreno): Cosa {
  const eje: Eje = b ? 'x' : 'y',
    x = (cx + (a === 1 ? 1 : 0)) * U,
    y = (cy + (b === 1 ? 1 : 0)) * U,
    [mx, my] = b ? [x + U / 2, y] : [x, y + U / 2],
    nivel = piso(t, celda(cx, cy)),
    z = nivel * ESCALON,
    // It is on the line between two squares: a bit to the side of its garden, or behind a higher one.
    corre = a + b < 0 ? -0.02 : 0.02,
    detras = a + b > 0 && piso(t, celda(cx + a, cy + b)) > nivel;
  return {
    clave: `cerca${cx},${cy},${a}${b}`,
    que: 'cerca',
    x,
    y,
    z,
    orden: detras ? cx + cy + AL_BORDE : (mx + my) / U + corre,
    dibujo: { id: `cerca${eje}`, caja: [54, 26, 32], dibujar: (c) => dibujarCerca(c, eje) },
    sombras: [{ pie: b ? cuadrado(mx, my, U / 2, 2) : cuadrado(mx, my, 2, U / 2), h: 14, z }],
  };
}
export function farola({ x: cx, y: cy, a, b }: Borde, t: Terreno): Cosa {
  const x = (cx + 0.5 + a * 0.5) * U,
    y = (cy + 0.5 + b * 0.5) * U,
    z = piso(t, celda(cx, cy)) * ESCALON;
  return {
    clave: `farola${cx},${cy}`,
    que: 'farola',
    x,
    y,
    z,
    orden: (x + y) / U,
    dibujo: { id: 'farola', caja: [20, 94, 12], dibujar: dibujarFarola },
    sombras: [{ pie: redondo(x, y, 5), h: 74, z, arriba: redondo(x, y, 7) }],
  };
}
/** The fountain, and two benches in the corners that do not hide it. */
export function plaza({ x: cx, y: cy }: Lugar, t: Terreno): Cosa[] {
  const x = (cx + 0.5) * U,
    y = (cy + 0.5) * U,
    z = piso(t, celda(cx, cy)) * ESCALON;
  const banco = (a: number, b: number, eje: Eje): Cosa => ({
    clave: `banco${cx},${cy}${eje}`,
    que: 'banco',
    x: x + a * U,
    y: y + b * U,
    z,
    orden: (x + y) / U + a + b,
    dibujo: { id: `banco${eje}`, caja: [32, 42, 20], dibujar: (c) => dibujarBanco(c, eje) },
    sombras: [
      {
        pie: eje === 'x' ? cuadrado(x + a * U, y + b * U, 18, 7) : cuadrado(x + a * U, y + b * U, 7, 18), // prettier-ignore
        h: 16,
        z,
      },
    ],
  });
  return [
    {
      clave: `fuente${cx},${cy}`,
      que: 'fuente',
      x,
      y,
      z,
      orden: (x + y) / U,
      dibujo: { id: 'fuente', caja: [60, 84, 34], dibujar: dibujarFuente },
      sombras: [{ pie: redondo(x, y, 37), h: 18, z }],
    },
    banco(1.36, -1.3, 'x'),
    banco(-1.3, 1.36, 'y'),
  ];
}
export function pico({ x: cx, y: cy }: Lugar, t: Terreno): Cosa {
  const x = (cx + 1) * U,
    y = (cy + 1) * U,
    z = piso(t, celda(cx, cy)) * ESCALON,
    cual = (((cx + cy) % 3) + 3) % 3;
  return {
    clave: `pico${cx},${cy}`,
    que: 'pico',
    x,
    y,
    z,
    orden: (x + y) / U,
    dibujo: {
      id: `pico${cual}`,
      caja: [96, 126, 48],
      dibujar(c) {
        c.scale(0.98, 0.84);
        dibujarPico(c, cual + 1);
      },
    },
    // It also falls on the step below.
    sombras: [
      { pie: redondo(x, y, 50), h: 96, z, arriba: redondo(x, y, 15) },
      { pie: redondo(x, y, 44), h: 130, z: z - ESCALON, arriba: redondo(x, y, 13) },
    ],
  };
}
/**
 * Its near rail, by itself: who crosses goes between that and the rest. What goes over each shore is already on
 * that square: under who comes along a street, and behind what is there when something hides it. From a hill nobody
 * comes: there it goes over the wall.
 */
export function puente(
  c: number,
  { eje, n, j }: Tramo,
  { calles, tapa }: { readonly calles: Celdas; readonly tapa: (c: number) => boolean },
): Cosa[] {
  const cx = xDe(c),
    cy = yDe(c),
    enX = eje === 'x',
    junto = vecinas(c),
    [sigue, antes] = enX ? [junto[0], junto[2]] : [junto[1], junto[3]],
    x = (cx + (enX ? 0 : 0.5)) * U,
    y = (cy + (enX ? 0.5 : 0)) * U,
    [mx, my] = [(cx + 0.5) * U, (cy + 0.5) * U];
  const pieza = (parte: ParteDePuente, orden: number): Cosa => ({
    clave: `puente${c}${parte}`,
    que: 'puente',
    x,
    y,
    z: 0,
    orden: cx + cy + orden,
    dibujo: {
      id: `puente${eje}${n},${j}${parte}`,
      caja: [90, 70, 60],
      dibujar: (g) => dibujarPuente(g, { eje, n, j }, parte),
    },
    sombras:
      parte === 'tablas'
        ? [{ pie: enX ? cuadrado(mx, my, U / 2, 14) : cuadrado(mx, my, 14, U / 2), h: 14, z: 0 }]
        : [],
  });
  return [
    ...(j ? [] : [pieza('entrada', calles.has(antes) && !tapa(antes) ? TABLAS - 1 : TABLAS)]),
    pieza('tablas', TABLAS),
    pieza('baranda', AL_BORDE),
    ...(j === n - 1 ? [pieza('remate', tapa(sigue) ? AL_BORDE : AL_BORDE + 1)] : []),
  ];
}
