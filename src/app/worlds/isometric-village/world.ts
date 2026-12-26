import { ICONS } from '../../drawings/icons';
import type { World } from '../../kit/world';
import { ESTILOS } from './engine/herramientas/casa';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';
import { TEXTS } from './texts';

/** An open hand. The first tool: with it, dragging only moves the view. */
const HAND =
  'M11 17V8a2 2 0 0 1 4 0v7M15 14V6a2 2 0 0 1 4 0v8M19 14V8a2 2 0 0 1 4 0v10c0 6-3 10-8 10-4 0-6-2-8-6l-2.5-5a2 2 0 0 1 3.5-2l2 3';
const T = TEXTS.tools;

export const isometricVillage: World = {
  tools: [
    { id: 'mover', icon: HAND, ...T.mover },
    {
      id: 'tierra',
      icon: ICONS.tierra,
      ...T.tierra,
      variants: [
        { id: 'subir', name: TEXTS.raise },
        { id: 'bajar', name: TEXTS.lower },
      ],
    },
    {
      id: 'casa',
      icon: ICONS.casa,
      ...T.casa,
      variants: ESTILOS.map((id) => ({ id, name: TEXTS.styles[id] })),
    },
    { id: 'camino', icon: ICONS.camino, ...T.camino },
    { id: 'plantar', icon: ICONS.plantar, ...T.plantar },
    { id: 'borrar', icon: ICONS.borrar, ...T.borrar },
  ],
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
