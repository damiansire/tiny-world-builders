/* A house where the hand points, or one more floor on the one that is there. */
import { TEXTS } from '../../texts';
import { cosaEn, type Punta } from '../apuntar';
import { TARIMA, claveDeCasa } from '../cosas';
import { enElAgua } from '../derivar';
import { poner } from '../lienzo';
import { BRIZNAS } from '../pasto/tintas';
import { casaNueva } from '../sitio';
import { CZ, en } from '../suelo';
import { POLVO } from '../surgir';
import type { Casa, Estilo } from '../tipos';
import { anillo, type Dicho, type Herramienta, type Taller } from './herramienta';

export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
const MAS_ALTA = 3;

export function crearCasa({ mundo, vista, frame }: Taller): Herramienta {
  const { casas, terreno } = mundo;
  const nueva = ({ x, y }: Punta) => casaNueva(mundo, x, y, frame.variant('casa') as Estilo);

  /** The one that is there, unless something in front hides it. */
  function yaHay(q: Punta): Casa | null {
    const o = cosaEn(vista.cosas(), q);
    return o?.tipo === 'casa' ? o.casa : null;
  }
  function sumarPiso({ id, pisos }: Casa): void {
    if (pisos >= MAS_ALTA) vista.tiempos.sacudir(claveDeCasa(id), 0.8);
    else casas.update((l) => l.map((c) => (c.id === id ? { ...c, pisos: c.pisos + 1 } : c)));
  }
  function construir(casa: Casa): void {
    const { x, y } = casa,
      sy = vista.seVe(x, y);
    casas.update((l) => [...l, casa]);
    vista.pisadas.pisar(x, y, 130, 1);
    vista.ondas.echar(x, y, 50, 270);
    vista.motas.hojas(x, sy, 16, BRIZNAS, 1.3);
    vista.motas.polvo(x, sy, 12, POLVO);
  }
  return {
    // Nothing is built until the hand goes up: it can still look for a better place.
    pasa: () => undefined,
    suelta(q) {
      const ya = yaHay(q);
      if (ya) {
        sumarPiso(ya);
        return;
      }
      const { casa, no } = nueva(q);
      if (no) vista.motas.polvo(q.x, vista.seVe(q.x, q.y), 4, '#ffb3a8');
      else construir(casa);
    },
    olvida: () => undefined,
    muestra(ctx, q, t): Dicho | null {
      const ya = yaHay(q),
        T = TEXTS.house;
      if (ya) return ya.pisos >= MAS_ALTA ? [T.top, true] : [T.floor];
      const { casa, no } = nueva(q),
        alto = enElAgua(casa, terreno()) ? TARIMA : en(terreno(), casa.x, casa.y);
      ctx.save();
      ctx.translate(casa.x, casa.y - alto * CZ + Math.sin(t * 5) * 1.5);
      anillo(ctx, 0, 0, casa.ancho * 0.72, !no, true);
      ctx.globalAlpha = no ? 0.42 : 0.8;
      poner(ctx, vista.estampas.casa(casa));
      ctx.restore();
      return no && [T[no], true];
    },
  };
}
