/* What is under the hand. What stands is touched where it is seen, not where its feet are. */
import type { Camara } from './camara';
import type { Cosa, CosaCasa, CosaPlanta } from './cosas';
import { DIBUJO_DE_OBRA, type Silueta } from './dibujos/obras';
import { PLANTAS } from './dibujos/plantas';
import { mez } from './numeros';
import { PISO } from './porte';
import { CZ, lejos, seVeEn, sueloBajo } from './suelo';
import type { Campo, Lugar, Punto } from './tipos';

/** A pixel of the scene, where it is in the drawing (`x`, `sy`) and the place of the ground that is seen there. */
export interface Punta extends Lugar {
  readonly px: number;
  readonly py: number;
  readonly sy: number;
}
/** The place is only looked for when somebody asks: the ground may still be moving. */
export function puntaEn(camara: Camara, terreno: () => Campo, px: number, py: number): Punta {
  const [x, sy] = camara.aMundo(px, py);
  let y: number | undefined;
  return {
    px,
    py,
    x,
    sy,
    get y() {
      return (y ??= sueloBajo(terreno(), x, sy));
    },
  };
}

type EnDibujo = Pick<Punta, 'x' | 'sy'>;
/** The one in front. */
const ultima = <T extends Cosa>(cosas: readonly Cosa[], es: (o: Cosa) => o is T): T | undefined =>
  cosas.findLast(es);

const casaEn = (cosas: readonly Cosa[], { x, sy }: EnDibujo): CosaCasa | undefined =>
  ultima(cosas, (o): o is CosaCasa => {
    if (o.tipo !== 'casa') return false;
    const { ancho, pisos } = o.casa,
      alto = (pisos * PISO + 40) * CZ;
    return (
      Math.abs(x - o.x) < ancho * 0.6 && sy < o.sy + ancho * 0.36 && sy > o.sy - alto - ancho * 0.16
    );
  });
type Copa = Pick<CosaPlanta, 'x' | 'sy' | 'orden' | 'e' | 'que'>;
/** A plant is touched in a circle, that is seen a bit flat: its middle and how wide it is. */
const copaDe = ({ que, x, sy, e }: Copa) => ({
  x,
  sy: sy - PLANTAS[que].alto * 0.9 * e,
  r: PLANTAS[que].radio * 1.02 * e,
});
const plantaEn = (cosas: readonly Cosa[], q: EnDibujo): CosaPlanta | undefined =>
  ultima(cosas, (o): o is CosaPlanta => {
    if (o.tipo !== 'planta') return false;
    const { x, sy, r } = copaDe(o);
    return Math.hypot(q.x - x, (q.sy - sy) / 0.9) < r;
  });
function dentro(silueta: Silueta, x: number, y: number): boolean {
  const k = silueta.findIndex(([h]) => h >= y);
  if (k < 1) return false;
  const [ya, a0, a1] = silueta[k - 1],
    [yb, b0, b1] = silueta[k],
    t = (y - ya) / (yb - ya);
  return x > mez(a0, b0, t) && x < mez(a1, b1, t);
}
/** Its shape and not its box: what is seen beside a lighthouse can be touched. */
const obraEn = (cosas: readonly Cosa[], { x, sy }: EnDibujo): Cosa | undefined =>
  cosas.find(
    (o) =>
      o.tipo === 'obra' &&
      DIBUJO_DE_OBRA[o.obra.id].siluetas.some((s) => dentro(s, x - o.x, sy - o.sy)),
  );
/** Whether some of a plant is seen beside or over the buildings. Behind one of them, nobody could take it away. */
export function asoma(cosas: readonly Cosa[], planta: Copa): boolean {
  const { x, sy, r } = copaDe(planta),
    delante = cosas.filter((o) => o.tipo === 'obra' && o.orden > planta.orden);
  return [0, 0.5, 0.9].some((parte) =>
    Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6).some(
      (a) =>
        !obraEn(delante, {
          x: x + Math.cos(a) * r * parte,
          sy: sy + Math.sin(a) * r * parte * 0.9,
        }),
    ),
  );
}
/** Whether the hand gets closer than `r` to that place of the ground: a building or the front of a hill can hide it. */
export function seAlcanza(
  cosas: readonly Cosa[],
  terreno: Campo,
  [x, y]: Punto,
  r: number,
): boolean {
  const sy = seVeEn(terreno, x, y);
  return !obraEn(cosas, { x, sy }) && lejos(x, y, x, sueloBajo(terreno, x, sy)) < r;
}
/** Whatever can be pushed there. */
export const cosaEn = (cosas: readonly Cosa[], q: EnDibujo): Cosa | undefined =>
  [plantaEn(cosas, q), casaEn(cosas, q), obraEn(cosas, q)]
    .filter((o) => o !== undefined)
    .sort((a, b) => b.orden - a.orden)[0];
