import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

const ICONS: Record<keyof typeof TEXTS.tools, string> = {
  tierra: 'M3 25Q9 25 13 15Q16 7 20 15Q23 25 29 25M16 3v5M13.5 5.5L16 3l2.5 2.5',
  agua: 'M16 4C16 4 7 14 7 20a9 9 0 0 0 18 0C25 14 16 4 16 4ZM12 20a4 4 0 0 0 4 4',
  casa: 'M4 16L16 5l12 11M7.5 13.5V27h17V13.5M13 27v-7h6v7',
  camino: 'M11 28C5 21 24 18 16 11C13 8 14 5 17 3M21 28C17 21 32 17 22 9',
  plantar:
    'M16 28V14M16 17C8 17 6 12 6 7C13 7 16 11 16 17ZM16 21C22 21 26 17 26 12C20 12 16 15 16 21Z',
  borrar: 'M12 26L4.5 18.5L17 6l10 10L17 26ZM10 12.5L20.5 23M10 27h18',
};
const IDS = Object.keys(ICONS) as (keyof typeof ICONS)[];

export const floatingIslands: World = {
  name: TEXTS.name,
  handHint: TEXTS.hand,
  tools: IDS.map((id) => ({
    id,
    icon: ICONS[id],
    ...TEXTS.tools[id],
    ...(id === 'casa' ? { variants: ESTILOS.map((e) => ({ id: e, name: TEXTS.styles[e] })) } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
