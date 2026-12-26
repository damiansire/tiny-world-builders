/* Seeds. What each one becomes is asked to the same function that decides it when it is sown. */
import { TEXTS } from '../../texts';
import { asoma, type Punta } from '../apuntar';
import { tallaDe } from '../cosas';
import { brotar } from '../crecer';
import { poner } from '../lienzo';
import { BRIZNAS } from '../pasto/tintas';
import { ocupado, siguiente } from '../sitio';
import { CZ, NIVEL, lejos } from '../suelo';
import type { Planta } from '../tipos';
import type { Dicho, Herramienta, Taller } from './herramienta';

/** Between two seeds of a stroke, and between any two. */
const DE_UN_TRAZO = 46,
  JUNTAS = 26;

export function crearPlantar({ mundo, vista }: Taller): Herramienta {
  const { semillas, terreno, pasto, casas, plantas } = mundo;
  let ultima: Planta | null = null;

  const pieDe = ({ x, y, que }: Planta): number =>
    que === 'nenufar' ? y - NIVEL * CZ : vista.seVe(x, y);
  /** What a seed would give there. Where a building hides all of it, nothing: nobody could take it away. */
  function daria({ x, y }: Punta): Planta | null {
    if (ocupado(mundo, x, y, 0) || semillas().some((s) => lejos(s.x, s.y, x, y) < JUNTAS))
      return null;
    const semilla = { id: siguiente(semillas()), x: Math.round(x), y: Math.round(y) };
    const planta = brotar(semilla, terreno(), pasto(), casas(), plantas());
    if (!planta) return null;
    const copa = {
      ...planta,
      sy: pieDe(planta),
      orden: planta.y,
      e: tallaDe(planta.id, planta.que),
    };
    return asoma(vista.cosas(), copa) ? planta : null;
  }
  return {
    pasa(q) {
      if (ultima && lejos(ultima.x, ultima.y, q.x, q.y) <= DE_UN_TRAZO) return;
      const planta = daria(q);
      if (!planta) return;
      const { id, x, y } = planta;
      ultima = planta;
      semillas.update((l) => [...l, { id, x, y }]);
      vista.motas.hojas(x, vista.seVe(x, y) - 10, 5, BRIZNAS, 0.8);
      vista.pisadas.pisar(x, y, 52, 0.7);
    },
    olvida() {
      ultima = null;
    },
    muestra(ctx, q, _t, pulsada): Dicho | null {
      const planta = pulsada ? ultima : daria(q);
      if (!planta) return [TEXTS.seeds.none, true];
      const { id, x, que } = planta;
      if (!pulsada) {
        const e = tallaDe(id, que);
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.translate(x, pieDe(planta));
        ctx.scale(e, e);
        poner(ctx, vista.estampas.planta(que, id));
        ctx.restore();
      }
      return [TEXTS.plants[que]];
    },
  };
}
