import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

type Id = keyof typeof TEXTS.tools;
const VARIANTS: Partial<Record<Id, { id: string; name: string }[]>> = {
  tierra: [
    { id: 'sube', name: TEXTS.raise },
    { id: 'baja', name: TEXTS.lower },
  ],
  casa: ESTILOS.map((id) => ({ id, name: TEXTS.styles[id] })),
};
const IDS: readonly Id[] = ['tierra', 'casa', 'camino', 'plantar', 'borrar'];

export const popUpBook: World = {
  tools: IDS.map((id) => ({
    id,
    icon: ICONS[id],
    ...TEXTS.tools[id],
    ...(VARIANTS[id] ? { variants: VARIANTS[id] } : {}),
  })),
  handHint: TEXTS.hand,
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
