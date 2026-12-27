/* Plant: the hand sows, and the place decides what stands up. */
import { TAU } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { queCrece } from '../crecer';
import { tintaDeSemilla } from '../tinta';
import type { NombreDePlanta, Semilla } from '../tipos';
import { enLaPagina, type Dicho, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.seeds;
/** How far apart the seeds of a stroke are, and how much each one leaves the line. */
const PASO = 84,
  SE_DESVIA = 20;

export function crearPlantar({ mundo, vista, siguiente, numero }: Taller): Herramienta {
  const { semillas, abierto, altura, camino, casas, plazas } = mundo;
  let puestas: Semilla[] = [],
    ultima: readonly [number, number] | null = null,
    dicho: Dicho | null = null;

  const crece = (s: Semilla): NombreDePlanta | null =>
    queCrece(s, altura(), camino(), casas(), plazas(), [...semillas(), ...puestas, s]);
  /** On the flat page nobody knows yet: it would have to read the paper. */
  const decir = (s: Semilla): Dicho | null => {
    if (!abierto()) return null;
    const planta = crece(s);
    return planta ? [T.grows(TEXTS.plants[planta])] : [T.none, true];
  };
  return {
    sigue({ x, z }) {
      if (!enLaPagina(x, z)) return [TEXTS.outside, true];
      if (ultima && Math.hypot(x - ultima[0], z - ultima[1]) <= PASO) return dicho;
      const a = Math.random() * TAU,
        d = ultima ? SE_DESVIA : 0,
        s = { id: siguiente() + puestas.length, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d };
      dicho = decir(s);
      if (dicho?.[1]) return dicho;
      ultima = [x, z];
      puestas = [...puestas, s];
      return dicho;
    },
    suelta({ x, z }) {
      if (!puestas.length) return dicho ?? [enLaPagina(x, z) ? T.none : TEXTS.outside, true];
      const nuevas = puestas.map((s) => ({ ...s, id: numero() }));
      semillas.update((l) => [...l, ...nuevas]);
      return true;
    },
    olvida() {
      puestas = [];
      ultima = dicho = null;
    },
    asoma: ({ x, z }) => (enLaPagina(x, z) ? decir({ id: siguiente(), x, z }) : null),
    tinta(c, P) {
      for (const s of puestas) tintaDeSemilla(c, P, s, vista.alto(s.x, s.z));
    },
  };
}
