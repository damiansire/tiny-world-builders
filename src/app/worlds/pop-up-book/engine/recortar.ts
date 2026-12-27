/* The list of what stands on the page, so that the drawing does not decide anything. */
import { nivel } from './campo';
import { FIJAS } from './pagina';
import type { Papel, Pieza, Banderin, Cima, Farol, Planta, Puente } from './tipos';

type Hechos = Pick<Papel, 'altura' | 'puentes' | 'escaleras' | 'plazas' | 'fachadas'> & {
  readonly plantas: readonly Planta[];
  readonly faroles: readonly Farol[];
  readonly cimas: readonly Cima[];
  readonly banderines: readonly Banderin[];
};
const conFirma = (...partes: readonly unknown[]): string => partes.join('|');

export function recortar(h: Hechos): Pieza[] {
  return [
    ...FIJAS.map((o): Pieza => {
      const z = o.id === 'baliza' ? o.z : o.z - 10;
      return { id: o.id, tipo: 'obra', x: o.x, z, nivel: 0, firma: '', obra: o.id };
    }),
    ...h.fachadas.map((c): Pieza => ({
      id: `casa:${c.id}`,
      tipo: 'casa',
      x: c.x,
      z: c.z,
      nivel: c.base,
      firma: conFirma(c.estilo, c.ancho, c.pisos, c.lado, c.patas, c.base),
      casa: c,
    })),
    ...h.plantas.map((p): Pieza => ({
      id: `planta:${p.id}${p.planta}`,
      tipo: 'planta',
      x: p.x,
      z: p.z,
      nivel: p.nivel,
      firma: '',
      planta: p.planta,
      semilla: p.id,
    })),
    ...h.cimas.map((c): Pieza => ({ ...c, tipo: 'cima', firma: conFirma(c.ancho) })),
    ...h.faroles.map((l): Pieza => ({ ...l, tipo: 'farol', firma: '' })),
    ...h.plazas
      .filter((p) => p.fuente)
      .map((p): Pieza => ({
        id: `fuente:${p.id}`,
        tipo: 'fuente',
        x: p.x,
        z: p.z - 8,
        nivel: nivel(h.altura, p.x, p.z),
        firma: '',
      })),
    ...h.puentes.flatMap(puenteEnDos),
    ...h.escaleras.map((s): Pieza => ({
      id: s.id,
      tipo: 'escalera',
      x: s.x,
      z: s.z + 30,
      nivel: 0,
      firma: conFirma(s.dx.toFixed(1), s.dz.toFixed(1), s.bajo, s.alto),
      escalera: s,
    })),
    ...h.banderines.map((g): Pieza => {
      const deCada = [g.de, g.a].flatMap((c) => [c.pisos, c.lado, c.base]);
      return {
        id: g.id,
        tipo: 'banderines',
        x: (g.de.x + g.a.x) / 2,
        z: Math.min(g.de.z, g.a.z) - 8,
        nivel: 0,
        firma: conFirma(...deCada),
        banderin: g,
      };
    }),
  ];
}
/** The deck goes behind who crosses it, and the near rail in front. */
function puenteEnDos(b: Puente): Pieza[] {
  const { puntos } = b,
    zs = puntos.map((p) => p[1]),
    firma = conFirma(puntos.length, puntos[0], b.x, b.z, puntos[puntos.length - 1]),
    comun = { x: b.x, nivel: 0, firma, puente: b };
  return [
    { ...comun, id: b.id, tipo: 'puente', z: Math.max(...zs) + 26 },
    { ...comun, id: `${b.id}-`, tipo: 'baranda', z: Math.min(...zs) - 26 },
  ];
}
