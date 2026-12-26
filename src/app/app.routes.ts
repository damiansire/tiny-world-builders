import type { Routes } from '@angular/router';
import { WorldPage } from './kit/world-page';
import { WORLDS } from './worlds/worlds';

export const NAME = 'Tiny World Builders';

export const routes: Routes = [
  ...WORLDS.map(({ id, load }) => ({
    path: id,
    component: WorldPage,
    data: { id },
    resolve: { world: load },
    title: async () => `${(await load()).name} · ${NAME}`,
  })),
  { path: '**', redirectTo: WORLDS[0].id },
];
