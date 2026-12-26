import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

const SHIP = 'M4 20h24l-4 7H9ZM15 17V4M15 5l10 10H15M12 8l-6 8h6';
const IDS = Object.keys(TEXTS.tools) as (keyof typeof TEXTS.tools)[];

export const curvedSea: World = {
  tools: IDS.map((id) => ({
    id,
    icon: id === 'navegar' ? SHIP : ICONS[id],
    ...TEXTS.tools[id],
    ...(id === 'casa' ? { variants: ESTILOS.map((e) => ({ id: e, name: TEXTS.styles[e] })) } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
