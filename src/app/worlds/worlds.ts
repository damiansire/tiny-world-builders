import type { World } from '../kit/world';

/** Every world that can be opened. The id is its folder and its address. */
export const WORLDS: readonly { readonly id: string; load(): Promise<World> }[] = [
  {
    id: 'floating-islands',
    load: () => import('./floating-islands/world').then((m) => m.floatingIslands),
  },
];
