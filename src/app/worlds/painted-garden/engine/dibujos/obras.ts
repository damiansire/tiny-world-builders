/*
 * The buildings that were already here. `caja` is the room that the picture of each one needs, and `siluetas`
 * what it covers: from above to below, from where to where it goes at each height.
 */
import type { NombreDeObra } from '../planeta';
import type { Caja, Lienzo } from '../tipos';
import { dibujarBaliza, sombraDeBaliza } from './baliza';
import { dibujarMercado, sombraDeMercado } from './mercado';
import { dibujarRemache, sombraDeRemache } from './remache';
import { dibujarTesoreria, sombraDeTesoreria } from './tesoreria';

export type Silueta = readonly (readonly [y: number, x0: number, x1: number])[];
interface Dibujo {
  readonly caja: Caja;
  readonly siluetas: readonly Silueta[];
  dibujar(ctx: Lienzo): void;
  sombra(ctx: Lienzo): void;
}
// prettier-ignore
const TESORERIA: readonly Silueta[] = [
    [
      [-121, -30, 4], [-110, -32, 34], [-109, -60, 34], [-85, -66, 71], [-56, -86, 71], [-49, -88, 104],
      [-1, -96, 96], [35, -105, 88], [41, -105, 87], [47, -70, 86], [59, 25, 84], [66, 72, 83],
    ],
    [[-32, -140, -92], [5, -144, -94]],
  ],
  MERCADO: readonly Silueta[] = [
    [
      [-214, -69, 50], [-207, -72, 53], [-160, -72, 54], [-159, -78, 101], [-153, -116, 102], [-69, -114, 122],
      [-51, -114, 104], [9, -103, 113], [45, -98, 110], [51, -97, 56], [64, -95, -52],
    ],
    [[-51, 141, 147], [-45, 124, 168], [-15, 119, 174], [-2, 119, 160]],
  ],
  BALIZA: readonly Silueta[] = [
    [
      [-142, -10, 9], [-123, -24, 23], [-99, -38, 37], [-81, -37, 36], [-69, -30, 29], [-57, -33, 32],
      [-45, -47, 46], [-33, -58, 57], [-27, -62, 77], [-1, -67, 77], [3, -67, 66], [21, -62, 66],
      [33, -53, 52], [45, -36, 35], [52, -21, 20],
    ],
  ],
  REMACHE: readonly Silueta[] = [
    [
      [-58, 8, 66], [-52, -87, 84], [-46, -96, 123], [-34, -105, 115], [-16, -106, 117], [2, -105, 132],
      [8, -104, 130], [14, -102, 82], [20, -98, 53], [33, -81, -45],
    ],
    [[-71, 112, 121], [-52, 94, 127]],
  ];

export const DIBUJO_DE_OBRA: Readonly<Record<NombreDeObra, Dibujo>> = {
  tesoreria: {
    caja: [-150, -175, 122, 78],
    siluetas: TESORERIA,
    dibujar: dibujarTesoreria,
    sombra: sombraDeTesoreria,
  },
  mercado: {
    caja: [-140, -225, 180, 92],
    siluetas: MERCADO,
    dibujar: dibujarMercado,
    sombra: sombraDeMercado,
  },
  baliza: {
    caja: [-76, -165, 90, 64],
    siluetas: BALIZA,
    dibujar: dibujarBaliza,
    sombra: sombraDeBaliza,
  },
  remache: {
    caja: [-128, -100, 146, 48],
    siluetas: REMACHE,
    dibujar: dibujarRemache,
    sombra: sombraDeRemache,
  },
};
