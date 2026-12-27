/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const T = TEXTS.notices;
export const AVISOS: Readonly<Record<Suceso, Notice>> = {
  escalera: {
    text: T.escalera,
    code: 'escaleras = computed(() => escalerasDe(casa(), apoyados()))',
  },
  humo: { text: T.humo, code: 'tubos = computed(() => tubosDe(casa(), suyos()))' },
  silla: { text: T.silla, code: 'sillas = computed(() => haciaLaMesa(suyos()))' },
  flor: { text: T.flor, code: 'flores = computed(() => conSol(suyos(), charcos()))' },
  nombre: { text: T.nombre, code: 'nombres = computed(() => nombresDe(casa(), suyos()), mismos)' },
  tarea: { text: T.tarea, code: 'tareas = computed(() => tareasDe(suyos(), lamparas(), vanos()))' },
  ventana: {
    text: T.ventana,
    code: 'charcos = computed(() => charcosDeLuz(vanos(), lamparas(), suyos()))',
  },
  lampara: { text: T.lampara, code: 'sombras = computed(() => sombrasDe(suyos(), charcos()))' },
  afuera: {
    text: T.afuera,
    code: 'encendidos = computed(() => pisosConLuz(casa(), charcos()), mismos)',
  },
};
