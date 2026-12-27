/* Which drawing each plant has. */
import { pino, redondo, sauce } from './arboles';
import { arbusto, flores, junco, nenufar } from './matas';
import { piedra } from './rocas';
import type { TipoDePlanta } from './tipos';
import type { Volumen } from './volumen';

export const PLANTA: Readonly<Record<TipoDePlanta, (v: Volumen, k: number, t: number) => void>> = {
  manzano: (v, k) => redondo(v, k, 'manzano'),
  cerezo: (v, k) => redondo(v, k, 'cerezo'),
  florido: (v, k) => redondo(v, k, 'florido'),
  pino: (v) => pino(v, false),
  pinoNevado: (v) => pino(v, true),
  sauce,
  arbusto,
  piedra: (v, k) => piedra(v, Math.floor(k)),
  junco,
  nenufar,
  flor: flores,
};
