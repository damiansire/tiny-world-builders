import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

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
