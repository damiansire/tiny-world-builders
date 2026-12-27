/* What each thing takes: for its shadow, for the hand, and to know if it peeps over the rim. */
import type { NombreDeObra, TipoDePlanta } from './tipos';

export type Que =
  | NombreDeObra
  | TipoDePlanta
  | 'casa'
  | 'pico'
  | 'fuente'
  | 'farol'
  | 'escalera'
  | 'cascada'
  | 'puente';
/** How tall it is, how far its foot goes, and how far anything of it goes when that is more. */
export const TALLA: Readonly<Record<Que, readonly [alto: number, pie: number, bulto?: number]>> = {
  manzano: [112, 34, 50],
  cerezo: [112, 34, 50],
  florido: [98, 30, 44],
  arbusto: [30, 24, 34],
  pino: [98, 26, 38],
  pinoNevado: [98, 26, 38],
  sauce: [104, 40, 58],
  piedra: [28, 18, 30],
  pico: [100, 50, 84],
  junco: [46, 7, 24],
  nenufar: [4, 26, 34],
  flor: [24, 8, 34],
  fuente: [46, 38, 48],
  farol: [64, 6, 54],
  tesoreria: [196, 78, 170],
  mercado: [240, 100, 190],
  // Its beams go far at night.
  baliza: [170, 42, 350],
  remache: [110, 78, 140],
  casa: [130, 52],
  escalera: [36, 0, 80],
  cascada: [10, 0, 50],
  puente: [20, 0],
};
