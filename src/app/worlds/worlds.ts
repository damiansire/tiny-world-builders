import { inLanguage } from '../kit/language';
import type { World } from '../kit/world';
import type { WorldLink } from '../kit/world-list';

/** Every world that can be opened. The id is its folder and its address. */
export const WORLDS: readonly (WorldLink & { load(): Promise<World> })[] = [
  {
    id: 'floating-islands',
    name: inLanguage({ en: 'Floating Islands', es: 'Islas flotantes' }),
    load: () => import('./floating-islands/world').then((m) => m.floatingIslands),
  },
];
