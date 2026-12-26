/* From a house of the world to what is seen of it: its picture, its place in the order and its shade. */
import { azar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';
import type { Cosa, Dibujo } from './cosa';
import { ESCALON, U, type Punto } from './iso';
import { cuadrado, redondo, type Sombra } from './sombras';
import type { Tiempos } from './tiempos';
import type { Casa, Lienzo } from './tipos';
import { piezasDeCasa, dibujarPilotes } from './dibujo/casa';
import { alturaDeCasa, type Fachada, type Pieza } from './dibujo/fachada';
import type { Lado } from './dibujo/volumen';

/** How many different houses of each style there are. A picture is made for each one that is seen. */
const DISTINTAS = 12;
export const fachadaDe = ({ id, estilo, pisos }: Casa, puerta: Lado): Fachada => ({
  estilo,
  pisos,
  puerta,
  semilla: id % DISTINTAS,
});

interface DibujoDeCasa extends Dibujo {
  readonly fachada: Fachada;
  readonly pilotes: number;
}
function dibujoDeCasa(f: Fachada, pilotes: number): DibujoDeCasa {
  const silueta = `casa${f.estilo}${f.pisos}${f.puerta},${pilotes}`;
  return {
    fachada: f,
    pilotes,
    id: `${silueta},${f.semilla}`,
    silueta,
    caja: [112, alturaDeCasa(f) + 26, 74 + (pilotes ? pilotes + 8 : 0)],
    dibujar(c) {
      if (pilotes) dibujarPilotes(c, pilotes);
      for (const pieza of piezasDeCasa(f)) pieza.dibujar(c);
    },
  };
}
function sombrasDeCasa(f: Fachada, x: number, y: number, z: number): Sombra[] {
  const h = alturaDeCasa(f);
  return f.estilo === 'hongo'
    ? [
        { pie: redondo(x, y, 40), h: 8, z },
        { pie: redondo(x, y, 48), h: h - 56, z },
      ]
    : [{ pie: cuadrado(x, y, 42), h: h - 44, z, arriba: cuadrado(x, y, 30) }];
}
function chimeneaDe(f: Fachada): Punto {
  const alto = alturaDeCasa(f),
    lado = f.puerta === 'i' ? -1 : 1;
  if (f.estilo === 'hongo') return [58, -alto - 2];
  return f.estilo === 'gema' ? [36 * lado, -alto] : [8 * lado, -alto - 18];
}
export function cosaDeCasa(casa: Casa, puerta: Lado, pilotes: number, nivel: number): Cosa {
  const x = (casa.x + 1) * U,
    y = (casa.y + 1) * U,
    z = nivel * ESCALON,
    f = fachadaDe(casa, puerta);
  return {
    clave: `casa${casa.id}`,
    que: 'casa',
    x,
    y,
    z,
    orden: casa.x + casa.y + 2,
    dibujo: dibujoDeCasa(f, pilotes),
    sombras: sombrasDeCasa(f, x, y, z),
    casa,
    chimenea: chimeneaDe(f),
  };
}

/** The house while its pieces arrive, from the ground up, or null when all of them are in their place. */
export function armandose(
  { casa, dibujo }: Cosa,
  { desde, pisoYa }: { readonly desde: number; readonly pisoYa: number },
  { vuelo }: Tiempos,
): ((c: Lienzo) => void) | null {
  const { fachada, pilotes } = dibujo as DibujoDeCasa,
    piezas = piezasDeCasa(fachada),
    // What it already had is in its place. The roof always comes again.
    ya = Math.round(piezas.length * (pisoYa / fachada.pisos) * 0.62);
  if (vuelo(desde, piezas.length - 1 - ya) >= 1) return null;
  return (c) => {
    if (pilotes) dibujarPilotes(c, pilotes);
    piezas.forEach((pieza, k) => {
      const q = k < ya ? 1 : vuelo(desde, k - ya);
      if (q >= 1) pieza.dibujar(c);
      else if (q > 0) enVuelo(c, pieza, q, azar(k * 9.1 + casa!.id) - 0.5);
    });
  };
}
/** It falls from above and from one side, turning less and less. */
function enVuelo(c: Lienzo, { x, y, quieta, dibujar }: Pieza, q: number, lado: number): void {
  const falta = quieta ? 0 : 1 - salePasado(q);
  c.save();
  c.globalAlpha = Math.min(1, q * 3);
  c.translate(x + lado * 150 * falta, y - 150 * falta);
  c.rotate(lado * 2 * falta);
  c.translate(-x, -y);
  dibujar(c);
  c.restore();
}
