/* What is under a point of the drawing. The hand touches what is seen, and not what is behind it. */
import { enCaja, esSolida, type Cosa } from './cosa';
import type { Cosas } from './cosas';
import { lugar } from './derivar';
import { superficie, type Apuntado } from './guia';
import { ESCALON, NIVEL_DEL_AGUA, P, U, mirar } from './iso';
import { CELDAS, alto, cabe, celda } from './mapa';
import type { Mundo } from './mundo';
import type { Siluetas } from './silueta';
import { porteDe } from './dibujo/plantas';

/** How near is enough: what is thin also answers beside it, or only in its middle, or only where it is drawn. */
export type Cerca = 'al lado' | 'en el medio' | 'justo';

/** Points all over a square, from 0 to 1. */
const PARTES = Array.from(
  { length: 36 },
  (_, k) => [0.05 + (k % 6) * 0.18, 0.05 + Math.floor(k / 6) * 0.18] as const,
);

export function crearTacto(mundo: Mundo, cosas: Cosas, siluetas: Siluetas) {
  /** The square whose ground would be seen there if nothing stood on it. */
  function suelo(sx: number, sy: number): Apuntado | null {
    const terreno = mundo.terreno();
    return mirar(sx, sy, (x, y) => {
      const s = celda(x, y),
        h = alto(terreno, s);
      if (!cabe(x) || !CELDAS.has(s)) return null;
      return h < 0 ? NIVEL_DEL_AGUA : h * ESCALON;
    });
  }
  function tocaElMedio(sx: number, sy: number, o: Cosa): boolean {
    if (o.planta) {
      const { alto: h, ancho } = porteDe(o.planta.tipo);
      return enCaja(sx, sy, o, Math.max(12, ancho * 0.7), Math.max(16, h * 1.1));
    }
    const [lado, arriba] = o.dibujo.caja;
    return enCaja(sx, sy, o, lado * 0.4, arriba * 0.86);
  }
  function toca(sx: number, sy: number, o: Cosa, cerca: Cerca): boolean {
    if (!esSolida(o) && cerca !== 'justo') {
      if (tocaElMedio(sx, sy, o)) return true;
      if (cerca === 'en el medio') return false;
    }
    const [x, y] = P(o.x, o.y, o.z);
    return siluetas.cubre(o.dibujo, sx - x, sy - y);
  }
  /** The front one of `lista` that is seen there. */
  function primera(lista: readonly Cosa[], sx: number, sy: number, cerca: Cerca): Cosa | null {
    const s = suelo(sx, sy),
      c = s && celda(s.x, s.y),
      nivel = c === null ? 0 : alto(mundo.terreno(), c),
      orden = c === null ? 0 : cosas.delSuelo()(c),
      /** The ground that is seen there is nearer than the thing, and higher than its foot. */
      tapada = (o: Cosa): boolean => nivel * ESCALON > o.z && orden > o.orden;
    return lista.findLast((o) => toca(sx, sy, o, cerca) && !tapada(o)) ?? null;
  }
  function apuntar(sx: number, sy: number): Apuntado | null {
    const o = primera(cosas.solidas(), sx, sy, 'justo');
    if (!o) return suelo(sx, sy);
    const [fx, fy] = [o.x / U, o.y / U];
    return { x: Math.floor(fx), y: Math.floor(fy), fx, fy };
  }
  return {
    /** The square that is seen there. Of what is solid, the one where it stands, and not the ground that it hides. */
    apuntar,
    /** Whether the hand can be put on some part of a square, or something hides all of it. */
    alcanza(c: number): boolean {
      const { x, y } = lugar(c),
        z = superficie(mundo, c);
      return PARTES.some(([a, b]) => {
        const p = apuntar(...P((x + a) * U, (y + b) * U, z));
        return p?.x === x && p.y === y;
      });
    },
    /**
     * The front one of the things that are seen there. In a wood the crowns are one over the other: with
     * 'en el medio', a stroke takes the row that it goes over, and not the ones in front of it too.
     */
    tocar: (
      sx: number,
      sy: number,
      sirve: (o: Cosa) => boolean,
      cerca: Cerca = 'al lado',
    ): Cosa | null => primera(cosas.todas().filter(sirve), sx, sy, cerca),
  };
}
