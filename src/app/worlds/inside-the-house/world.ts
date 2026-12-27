import type { World } from '../../kit/world';
import { AFUERA } from './engine/herramientas';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';

export const insideTheHouse: World = {
  tools: AFUERA,
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
