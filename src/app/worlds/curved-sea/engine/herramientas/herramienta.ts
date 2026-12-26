/* What every tool has in common, and what it can use. */
import type { Frame } from '../../../../kit/frame';
import { TAU } from '../../../../drawings/pincel';
import type { Lugar } from '../apuntar';
import { CERCA } from '../camara';
import type { V3 } from '../esfera';
import type { Mundo } from '../mundo';
import type { Lienzo } from '../tipos';
import type { Vista } from '../vista';

/** Where the hand is: a pixel of the canvas, and the ground under it. In the sky there is none. */
export interface Punta {
  readonly x: number;
  readonly y: number;
  /** It is a finger, and not a mouse. */
  readonly dedo: boolean;
  readonly p: Lugar | null;
}
/** What the label says, and whether it is a no. */
export type Dicho = readonly [texto: string, mal?: boolean];

/** Each tool keeps its own stroke. It writes in the signals while it drags: what comes out is seen at once. */
export interface Herramienta {
  /** The finger is down over a place. True when something was made. */
  pasa(q: Punta): boolean;
  /** The finger goes up. If it is here, only this says whether something was made. */
  suelta?(q: Punta): boolean;
  /** The stroke is over, or it was left halfway: what was written is put back by the hand. */
  olvida(): void;
  /** On every frame, also when it is not in the hand. */
  avanza?(dt: number, q: Punta | null): void;
  /** Something that it made is still moving. */
  seMueve?(): boolean;
  /** What still moves gets to its place now: somebody is going to look at the world, or to undo it. */
  asienta?(): void;
  /** Paints what it would do there, and says it. Without a pointer over the scene there is no `q`. */
  muestra(c: Lienzo, q: Punta | null, pulsada: boolean): Dicho | null;
}
export interface Taller {
  readonly mundo: Mundo;
  readonly vista: Vista;
  readonly frame: Frame;
  /** The number that the next thing will have. */
  siguiente(): number;
  numero(): number;
  /** What stands less than `r` units from `p` jumps. */
  sacudir(p: V3, r: number, fuerza: number): void;
}

/** A dashed circle of `r` units that lies on the ground. */
export function marcar(
  c: Lienzo,
  { camara, tiempos }: Vista,
  p: V3,
  alto: number,
  r: number,
  bien: boolean,
): void {
  const { P, ver, achate } = camara,
    t = tiempos.t();
  ver(p, alto);
  if (P.z < CERCA) return;
  const a = achate(p),
    k = r * P.k * (1 + Math.sin(t * 4) * 0.025);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.beginPath();
  c.ellipse(P.x, P.y, k, k * a, 0, 0, TAU);
  c.fillStyle = bien ? 'rgba(255, 246, 230, 0.26)' : 'rgba(255, 125, 104, 0.3)';
  c.fill();
  c.lineWidth = 3.2 * P.k;
  c.setLineDash([k * 0.22, k * 0.14]);
  c.lineDashOffset = -t * 14 * P.k;
  c.strokeStyle = bien ? '#fff6e6' : '#ff9a86';
  c.stroke();
  c.setLineDash([]);
}
