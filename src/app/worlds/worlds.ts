import { inLanguage } from '../kit/language';
import type { World } from '../kit/world';
import type { WorldLink } from '../kit/world-list';

interface WorldEntry extends WorldLink {
  load(): Promise<World>;
}

/** Every world that can be opened. The id is its folder and its address. */
export const WORLDS: readonly WorldEntry[] = [
  {
    id: 'floating-islands',
    name: inLanguage({ en: 'Floating Islands', es: 'Islas flotantes' }),
    load: () => import('./floating-islands/world').then((m) => m.floatingIslands),
  },
  {
    id: 'islands-by-the-hour',
    name: inLanguage({ en: 'Islands by the Hour', es: 'Islas con hora del día' }),
    load: () => import('./islands-by-the-hour/world').then((m) => m.islandsByTheHour),
  },
  {
    id: 'isometric-village',
    name: inLanguage({ en: 'Isometric Village', es: 'Isométrica ilustrada' }),
    load: () => import('./isometric-village/world').then((m) => m.isometricVillage),
  },
  {
    id: 'curved-horizon',
    name: inLanguage({ en: 'Curved Horizon', es: 'Horizonte curvo' }),
    load: () => import('./curved-horizon/world').then((m) => m.curvedHorizon),
  },
  {
    id: 'one-tap-town',
    name: inLanguage({ en: 'One Tap, One Town', es: 'Un toque, un pueblo' }),
    load: () => import('./one-tap-town/world').then((m) => m.oneTapTown),
  },
  {
    id: 'inside-the-house',
    name: inLanguage({ en: 'Inside the House', es: 'La casa por dentro' }),
    load: () => import('./inside-the-house/world').then((m) => m.insideTheHouse),
  },
  {
    id: 'pop-up-book',
    name: inLanguage({ en: 'Pop-up Book', es: 'Libro desplegable' }),
    load: () => import('./pop-up-book/world').then((m) => m.popUpBook),
  },
  {
    id: 'painted-garden',
    name: inLanguage({ en: 'Painted Garden', es: 'Jardín pintado' }),
    load: () => import('./painted-garden/world').then((m) => m.paintedGarden),
  },
  {
    id: 'curved-sea',
    name: inLanguage({ en: 'Curved Sea', es: 'Mar que se curva' }),
    load: () => import('./curved-sea/world').then((m) => m.curvedSea),
  },
  {
    id: 'spinning-planet',
    name: inLanguage({ en: 'Spinning Planet', es: 'Planetita que gira' }),
    load: () => import('./spinning-planet/world').then((m) => m.spinningPlanet),
  },
];
