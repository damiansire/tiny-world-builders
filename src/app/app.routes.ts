import type { Routes } from '@angular/router';
import { StartPage } from './kit/start-page';
import { WorldPage } from './kit/world-page';
import { WORLDS } from './worlds/worlds';

export const NAME = 'Tiny World Builders';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: StartPage, data: { worlds: WORLDS }, title: NAME },
  ...WORLDS.map(({ id, name, load }) => ({
    path: id,
    component: WorldPage,
    data: { id, worlds: WORLDS },
    resolve: { world: load },
    title: `${name} · ${NAME}`,
  })),
  { path: '**', redirectTo: '' },
];
