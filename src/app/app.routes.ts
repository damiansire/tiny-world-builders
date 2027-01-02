import type { Routes } from '@angular/router';
import { WorldPage } from './kit/world-page';
import { WORLDS, loadWorld, preloadWorld } from './worlds/worlds';

export const NAME = 'Tiny World Builders';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: WORLDS[0].id },
  ...WORLDS.map(({ id, name }) => ({
    path: id,
    component: WorldPage,
    data: { id, worlds: WORLDS, preload: preloadWorld },
    resolve: { world: () => loadWorld(id) },
    title: `${name} · ${NAME}`,
  })),
  { path: '**', redirectTo: WORLDS[0].id },
];
