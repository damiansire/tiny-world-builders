/* What the drawing of a house has to know, and what it gives back. */
import type { Lienzo } from './trazos';
import type { Lado } from './volumen';

export type Estilo = 'gema' | 'hongo' | 'taller';
export interface Fachada {
  readonly estilo: Estilo;
  readonly pisos: number;
  /** Which of its two faces has the door. */
  readonly puerta: Lado;
  /** What makes it different from the others. */
  readonly semilla: number;
}
/** A house puts itself together one piece at a time: they come from the ground up, and the back ones first. */
export interface Pieza {
  /** Its middle: it turns around it while it arrives. */
  readonly x: number;
  readonly y: number;
  dibujar(c: Lienzo): void;
  /** It appears where it is, without flying. */
  readonly quieta?: boolean;
}

export const PISO = 50;
const PISO_BAJO = 59;
/** Where the floor `p` begins. The first one is taller: from up here, the eaves hide the top of the walls. */
export const hasta = (p: number): number => (p ? PISO_BAJO + (p - 1) * PISO : 0);
export const alturaDeCasa = ({ estilo, pisos }: Pick<Fachada, 'estilo' | 'pisos'>): number =>
  (estilo === 'hongo' ? 98 : 81) + hasta(pisos);
