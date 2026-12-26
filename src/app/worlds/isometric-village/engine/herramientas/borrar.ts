/* Erase: the first thing it touches says what the whole stroke takes away. A house does not go with a path. */
import { TEXTS } from '../../texts';
import { enRojo, esSolida, type Cosa, type Ser } from '../cosa';
import { superficie } from '../guia';
import { P, U, type Punto } from '../iso';
import { celda, xDe, yDe } from '../mapa';
import type { Lugar } from '../tipos';
import { hayDonde, pasos } from './camino';
import { NADA, type Herramienta, type Punta, type Taller } from './herramienta';

const T = TEXTS.erase,
  COLOR = 'rgba(255,150,120,.55)',
  /** How far a hand trembles, in pixels, without wanting to go anywhere. */
  TEMBLOR = { raton: 6, dedo: 12 };
type Tocado =
  | { readonly que: 'casa' | 'planta'; readonly o: Cosa }
  | { readonly que: 'camino'; readonly c: number };

export function crearBorrar({ mundo, vista }: Taller): Herramienta {
  const { caminos, calles, semillas, plantas, casas } = mundo,
    { motas, sellos, guia } = vista,
    va = hayDonde(mundo);
  let solo: Tocado['que'] | null = null,
    listo = false,
    /** Where it last took something. A hand that trembles there does not want what was behind. */
    ida: Punto | null = null,
    /** The last square that it went over. */
    ultimo: Lugar | null = null,
    empezado = false;

  const tiembla = ({ en, dedo }: Punta): boolean =>
    !!ida &&
    Math.hypot(en[0] - ida[0], en[1] - ida[1]) * vista.camara.cam.z <
      (dedo ? TEMBLOR.dedo : TEMBLOR.raton);
  function queHay(q: Punta): Tocado | null {
    if (listo || tiembla(q)) return null;
    const quiere = (que: Tocado['que']): boolean => !solo || solo === que,
      // What is solid hides what is behind it, also when it is not what this stroke takes away.
      sirve = (s: Cosa): boolean => esSolida(s) || (!!s.planta && quiere('planta')),
      o = vista.tocar(...q.en, sirve, solo ? 'en el medio' : 'al lado');
    if (o?.casa) return quiere('casa') ? { que: 'casa', o } : null;
    if (o?.planta) return { que: 'planta', o };
    const c = q.p && celda(q.p.x, q.p.y);
    if (c === null) return null;
    if (quiere('camino') && caminos().has(c)) return { que: 'camino', c };
    // What was sown in a square that is hardly seen can be all behind a house: it goes from where it was sown.
    // Only where the stroke begins: after that, it takes what it goes over, and not what is beside.
    const suya =
      !empezado && plantas().has(c)
        ? vista.cosas.todas().find((s) => s.planta?.celda === c)
        : undefined;
    return suya ? { que: 'planta', o: suya } : null;
  }
  /**
   * A stroke of path that goes behind something also paves there, where the hand cannot be put. The same stroke
   * takes it away: it goes by the same squares.
   */
  function escondidos({ p }: Punta): readonly number[] {
    const de = ultimo ?? p;
    if (p && !va(celda(p.x, p.y))) return [];
    ultimo = p;
    if (!p || !de || listo || (solo && solo !== 'camino')) return [];
    const hay = (c: number): boolean => caminos().has(c);
    return pasos(de, p, hay).filter((c) => hay(c) && c !== celda(p.x, p.y) && !vista.alcanza(c));
  }
  function despejar(cs: readonly number[]): void {
    caminos.update((todos) => new Set([...todos].filter((c) => !cs.includes(c))));
    for (const c of cs)
      motas.soplar('polvo', (xDe(c) + 0.5) * U, (yDe(c) + 0.5) * U, superficie(mundo, c));
  }
  function quitar({ casa, planta, x, y, z }: Cosa): void {
    if (planta) {
      semillas.update((ss) => new Set([...ss].filter((c) => c !== planta.celda)));
      motas.soplar('hoja', x, y, z);
    }
    if (casa) {
      casas.update((hs) => hs.filter((h) => h.id !== casa.id));
      motas.soplar('papel', x, y, z, 16);
      // One house for each stroke: they are not weeds.
      listo = true;
    }
  }
  /** What is about to go, in red over itself. */
  const enPeligro = ({ x, y, z, orden, dibujo }: Cosa): Ser => ({
    en: P(x, y, z),
    orden: orden + 0.001,
    dibujar(c) {
      const { img, px, py, e } = sellos.sello(enRojo(dibujo));
      c.drawImage(img, -px / e, -py / e, img.width / e, img.height / e);
    },
  });
  return {
    pasa(q) {
      const detras = escondidos(q);
      if (detras.length) {
        solo = 'camino';
        despejar(detras);
      }
      const b = queHay(q);
      empezado = true;
      if (!tiembla(q)) ida = null;
      if (!b) return detras.length > 0;
      solo = b.que;
      ida = q.en;
      if (b.que === 'camino') despejar([b.c]);
      else quitar(b.o);
      return true;
    },
    olvida() {
      solo = ida = ultimo = null;
      listo = empezado = false;
    },
    muestra(q, _t, pulsada) {
      const b = queHay(q);
      if (b && b.que !== 'camino') {
        const { casa, planta } = b.o,
          texto = casa ? T.house : T.plant(TEXTS.plants[planta!.tipo]);
        return { dicho: pulsada ? null : [texto], marcas: [enPeligro(b.o)] };
      }
      if (!q.p) return NADA;
      const c = celda(q.p.x, q.p.y),
        marcas = [guia.cuadro(q.p, { color: b ? COLOR : undefined })];
      if (pulsada) return { dicho: null, marcas };
      if (b) return { dicho: [T.path], marcas };
      return { dicho: calles().has(c) ? [T.door, true] : null, marcas };
    },
  };
}
