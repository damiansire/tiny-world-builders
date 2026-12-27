/* What can be chosen. Outside there is nothing to put: the same tools wait there, without their variants. */
import { ICONS } from '../../../drawings/icons';
import type { Tool } from '../../../kit/world';
import { TEXTS } from '../texts';
import { LUCES, MUEBLES, VENTANAS } from './catalogo';
import { pintarEnElCajon } from './muebles/pintar';
import type { Tipo } from './tipos';

export type NombreDeHerramienta = keyof typeof TEXTS.tools;
const ICONOS: Readonly<Record<NombreDeHerramienta, string>> = {
  mueble:
    'M9 14V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7M5 14a3 3 0 0 1 4 3v3h14v-3a3 3 0 0 1 4-3v10H5ZM8 24v4M24 24v4',
  luz: 'M16 3v4M9 17a7 7 0 0 1 14 0ZM13 20a3 3 0 0 0 6 0M6 25l3-2M26 25l-3-2M16 26v3',
  ventana: 'M8 27V14a8 8 0 0 1 16 0v13ZM16 6v21M8 17h16M5 27h22',
  cuarto: 'M5 27V13L16 5l11 8v14ZM16 13v9M11.5 17.5h9',
  borrar: ICONS.borrar,
};
const variantes = (tipos: readonly Tipo[]) => tipos.map((id) => ({ id, name: TEXTS.things[id] }));
const CON: Partial<Record<NombreDeHerramienta, Pick<Tool, 'variants' | 'drawer'>>> = {
  mueble: {
    variants: variantes(MUEBLES),
    drawer: (ctx, tipo) => pintarEnElCajon(ctx, tipo as Tipo),
  },
  luz: { variants: variantes(LUCES) },
  ventana: { variants: variantes(VENTANAS) },
};
const NOMBRES = Object.keys(TEXTS.tools) as NombreDeHerramienta[];

export const AFUERA: readonly Tool[] = NOMBRES.map((id) => ({
  id,
  icon: ICONOS[id],
  name: TEXTS.tools[id].name,
  hint: TEXTS.outside,
}));
/** While the front moves nothing can be put yet, but it is already known what for. */
export const ABRIENDO: readonly Tool[] = NOMBRES.map((id) => ({
  id,
  icon: ICONOS[id],
  ...TEXTS.tools[id],
}));
export const ADENTRO: readonly Tool[] = NOMBRES.map((id) => ({
  id,
  icon: ICONOS[id],
  ...TEXTS.tools[id],
  ...CON[id],
}));
