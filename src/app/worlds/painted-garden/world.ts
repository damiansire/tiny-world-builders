import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

const HAND =
  'M10 17V8.5a2 2 0 0 1 4 0V15V6a2 2 0 0 1 4 0V15V7.5a2 2 0 0 1 4 0V16V11.5a2 2 0 0 1 4 0V19C26 25 23 28 18 28C13 28 11 26 9 22L5.5 16.5a2 2 0 0 1 3.5 -1.8L10 17';
const finger = matchMedia('(pointer: coarse)').matches,
  { mano, ...building } = TEXTS.tools;

export const paintedGarden: World = {
  tools: [
    { id: 'mano', name: mano.name, icon: HAND, hint: finger ? TEXTS.fingerHand : mano.hint },
    ...(Object.keys(building) as (keyof typeof building)[]).map((id) => ({
      id,
      icon: ICONS[id],
      ...building[id],
      ...(id === 'casa'
        ? { variants: ESTILOS.map((e) => ({ id: e, name: TEXTS.styles[e] })) }
        : {}),
    })),
  ],
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
