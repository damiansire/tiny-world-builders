import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/escribir';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

type Id = keyof typeof TEXTS.tools;
/** In the order of the bar. */
const IDS: readonly Id[] = ['tierra', 'casa', 'camino', 'plantar', 'borrar', 'mover'];
const FOUR_WAYS =
  'M16 4v24M4 16h24M12.5 7.5L16 4l3.5 3.5M12.5 24.5L16 28l3.5-3.5M7.5 12.5L4 16l3.5 3.5M24.5 12.5L28 16l-3.5 3.5';
const VARIANTS: Partial<Record<Id, { id: string; name: string }[]>> = {
  tierra: [
    { id: 'sube', name: TEXTS.raise },
    { id: 'baja', name: TEXTS.lower },
  ],
  casa: ESTILOS.map((id) => ({ id, name: TEXTS.styles[id] })),
};

export const oneTapTown: World = {
  tools: IDS.map((id) => ({
    id,
    icon: id === 'mover' ? FOUR_WAYS : ICONS[id],
    ...TEXTS.tools[id],
    ...(VARIANTS[id] ? { variants: VARIANTS[id] } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    // One tap is enough: the first one is a house.
    frame.choose('casa');
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
