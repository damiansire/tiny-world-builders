import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

const VARIANTS: Partial<Record<keyof typeof TEXTS.tools, { id: string; name: string }[]>> = {
  tierra: [
    { id: 'subir', name: TEXTS.raise },
    { id: 'bajar', name: TEXTS.lower },
  ],
  casa: ESTILOS.map((id) => ({ id, name: TEXTS.styles[id] })),
};
const IDS = Object.keys(TEXTS.tools) as (keyof typeof TEXTS.tools)[];

export const spinningPlanet: World = {
  handHint: TEXTS.hand,
  tools: IDS.map((id) => ({
    id,
    icon: ICONS[id],
    ...TEXTS.tools[id],
    ...(VARIANTS[id] ? { variants: VARIANTS[id] } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
