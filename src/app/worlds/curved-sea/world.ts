import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

/** Here there is a ship, and land is stretched before it goes up. */
const PICTURES = {
  ...ICONS,
  navegar: 'M4 20h24l-4 7H9ZM15 17V4M15 5l10 10H15M12 8l-6 8h6',
  tierra:
    'M4 18Q9 18 12 11Q16 4 20 11Q23 18 28 18M4 25h24M7.5 21.5L4 25l3.5 3.5M24.5 21.5L28 25l-3.5 3.5',
};
const IDS = Object.keys(TEXTS.tools) as (keyof typeof TEXTS.tools)[];
const VARIANTS: Partial<Record<keyof typeof TEXTS.tools, { id: string; name: string }[]>> = {
  tierra: Object.entries(TEXTS.ways).map(([id, name]) => ({ id, name })),
  casa: ESTILOS.map((id) => ({ id, name: TEXTS.styles[id] })),
};

export const curvedSea: World = {
  tools: IDS.map((id) => ({
    id,
    icon: PICTURES[id],
    ...TEXTS.tools[id],
    ...(VARIANTS[id] ? { variants: VARIANTS[id] } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
