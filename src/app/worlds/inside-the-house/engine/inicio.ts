/* How the three houses are when somebody arrives. */
import { TAMANOS, esLuz, esMueble, esVentana } from './catalogo';
import type { Casa, Cosa, Escrito, NombreDeCasa, Tipo } from './tipos';

const CASAS: readonly Casa[] = [
  { id: 'gema', estilo: 'gema', cols: 6, pisos: 2, vive: 4 },
  { id: 'hongo', estilo: 'hongo', cols: 4, pisos: 2, vive: 9 },
  { id: 'taller', estilo: 'taller', cols: 5, pisos: 1, vive: 2 },
];

/** What it is, X, and how deep it is on the floor or, on the wall, the height of its middle. */
type Puesto = readonly [tipo: Tipo, x: number, donde: number];
const enCuarto = (
  casa: NombreDeCasa,
  piso: number,
  puestos: readonly Puesto[],
): Omit<Cosa, 'id'>[] =>
  puestos.map(([tipo, x, donde]) => {
    const enPared = TAMANOS[tipo].va === 'pared';
    return { casa, piso, tipo, x, y: enPared ? donde : 0, z: enPared ? 0 : donde };
  });

// prettier-ignore
const COSAS: readonly Cosa[] = [
  ...enCuarto('gema', 0, [
    ['cocina', -298, 84], ['estante', -186, 104], ['alfombra', 0, 14], ['mesa', 0, 34],
    ['silla', -64, 40], ['silla', 66, 40], ['planta', 128, 92], ['cofre', 316, 12],
    ['cuadro', 122, 92], ['helecho', -118, 46], ['helecho', 176, 46], ['planta', -346, 6],
    ['sillon', 226, 16],
  ]),
  ...enCuarto('gema', 1, [
    ['cama', -288, 70], ['alfombra', -160, 10], ['cofre', -196, 92], ['escritorio', -62, 88],
    ['silla', -62, 54], ['estante', 50, 104], ['reloj', 118, 104], ['planta', -340, 8],
    ['cuadro', -122, 196], ['cuadro', 122, 196], ['sillon', 60, 26], ['planta', 172, 94],
    ['cofre', 322, 10], ['repisa', 284, 128], ['helecho', -230, 46], ['helecho', 236, 46],
  ]),
  ...enCuarto('hongo', 0, [
    ['cocina', -186, 84], ['mesa', -18, 38], ['silla', -82, 42], ['silla', 46, 42],
    ['planta', 58, 98], ['alfombra', -18, 14], ['estante', -84, 104], ['planta', -224, 8],
    ['cofre', 200, 12], ['helecho', 120, 46],
  ]),
  ...enCuarto('hongo', 1, [
    ['cama', -168, 68], ['alfombra', -30, 12], ['planta', 25, 98], ['cuadro', 104, 212],
    ['cuadro', -76, 236], ['sillon', 48, 40], ['reloj', -86, 104], ['estante', -31, 104],
    ['helecho', -110, 46], ['repisa', 156, 120], ['planta', 214, 10],
  ]),
  ...enCuarto('taller', 0, [
    ['banco', -220, 84], ['estante', 100, 104], ['cofre', -270, 12], ['escritorio', 214, 86],
    ['silla', 212, 52], ['cuadro', -60, 98], ['planta', 44, 96], ['alfombra', -20, 16],
    ['repisa', 250, 104], ['planta', 282, 8], ['cofre', -112, 92], ['helecho', -128, 46],
    ['reloj', 286, 100],
  ]),
  ...enCuarto('gema', 0, [
    ['colgante', 0, 46], ['farol', -122, 92], ['farol', 186, 84],
  ]),
  ...enCuarto('gema', 1, [
    ['pie', -214, 34], ['guirnalda', 0, 146], ['pie', 118, 36], ['farol', 226, 104],
    ['farol', -330, 112],
  ]),
  ...enCuarto('hongo', 0, [
    ['colgante', -18, 50], ['farol', -132, 88], ['farol', 95, 88],
  ]),
  ...enCuarto('hongo', 1, [
    ['pie', -90, 40], ['farol', -204, 112], ['farol', 92, 108], ['guirnalda', 88, 158],
  ]),
  ...enCuarto('taller', 0, [
    ['colgante', -190, 46], ['colgante', 60, 46], ['farol', 156, 100], ['guirnalda', 30, 138],
    ['pie', 268, 44],
  ]),
  ...enCuarto('gema', 0, [
    ['arco', -61, 82], ['arco', 61, 82],
  ]),
  ...enCuarto('gema', 1, [
    ['arco', -183, 96], ['arco', -61, 96], ['redonda', 0, 214], ['arco', 183, 96],
  ]),
  ...enCuarto('hongo', 0, [
    ['redonda', -18, 84], ['redonda', 54, 84],
  ]),
  ...enCuarto('hongo', 1, [
    ['redonda', 22, 98], ['redonda', -140, 200], ['redonda', 0, 210],
  ]),
  ...enCuarto('taller', 0, [
    ['cuadrada', -122, 92], ['cuadrada', 0, 92],
  ]),
].map((m, k) => ({ id: k + 1, ...m }));

export const INICIO: Escrito = {
  casas: CASAS,
  muebles: COSAS.filter(esMueble),
  luces: COSAS.filter(esLuz),
  ventanas: COSAS.filter(esVentana),
};
