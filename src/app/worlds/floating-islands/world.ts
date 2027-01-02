import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

/** Land stretches and bites islands; hills raise and lower terraces. */
const PICTURES = {
  ...ICONS,
  mano: 'M11 17V8a2 2 0 0 1 4 0v7M15 14V6a2 2 0 0 1 4 0v8M19 14V8a2 2 0 0 1 4 0v10c0 6-3 10-8 10-4 0-6-2-8-6l-2.5-5a2 2 0 0 1 3.5-2l2 3',
  tierra:
    'M5 11Q16 8 27 11L22 18L16 20L10 18ZM5 26h22M8.5 22.5L5 26l3.5 3.5M23.5 22.5L27 26l-3.5 3.5',
  loma: ICONS.tierra,
} as const;
const IDS = Object.keys(TEXTS.tools) as (keyof typeof TEXTS.tools)[];

export const floatingIslands: World = {
  tools: IDS.map((id) => ({
    id,
    icon: PICTURES[id],
    ...TEXTS.tools[id],
    ...(id === 'casa' ? { variants: ESTILOS.map((e) => ({ id: e, name: TEXTS.styles[e] })) } : {}),
  })),
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
