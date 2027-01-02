import type { Routes } from '@angular/router';
import { WorldPage } from './kit/world-page';
import { WORLDS } from './worlds/worlds';

export const NAME = 'Tiny World Builders';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: WORLDS[0].id },
  ...WORLDS.map(({ id, name, load }) => ({
    path: id,
    component: WorldPage,
    data: { id, worlds: WORLDS },
    resolve: { world: load },
    title: `${name} · ${NAME}`,
  })),
  { path: '**', redirectTo: WORLDS[0].id },
];
