import type { World } from '../../kit/world';
import { floatingIslands } from '../floating-islands/world';
import { crearMano } from './engine/mano';
import { crearMundo } from './engine/mundo';
import { crearVista } from './engine/vista';

/** The floating islands, with the sun and the moon in the hand. */
export const islandsByTheHour: World = {
  tools: floatingIslands.tools,
  handHint: floatingIslands.handHint,
  mount(frame, stage) {
    const mundo = crearMundo();
    return crearMano(mundo, crearVista(stage, mundo), frame);
  },
};
