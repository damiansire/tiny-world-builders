/* What appeared by itself after a gesture, told once with the line of `mundo.ts` that made it. */
import type { Frame } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Mundo } from './mundo';

const ISLAS = 'islas = computed(() => separar(suelo()))',
  COLGANTES = 'colgantes = computed(() => cruces(camino(), suelo()))',
  PLANTAS = 'plantas = computed(() => brotes(semillas(), entorno()))';
export const CODIGO = {
  parte: ISLAS,
  nace: ISLAS,
  une: ISLAS,
  colgante: COLGANTES,
  muelle: COLGANTES,
  puente: 'puentes = computed(() => pasos(camino(), mojado(), suelo()))',
  escalera: 'escaleras = computed(() => subidas(camino(), suelo()))',
  cascada: 'cascadas = computed(() => caidas(mojado(), islas()))',
  plaza: 'plazas = computed(() => encuentros(camino(), suelo(), mojado(), [...casas(), ...FIJAS]))',
  guirnalda: 'guirnaldas = computed(() => postes(entorno()))',
  vecino: 'vecinos = computed(() => casas().filter((c) => llegaElCamino(c, pisado())))',
  farol: 'faroles = computed(() => luces(camino(), entorno()))',
  sauce: PLANTAS,
  junco: PLANTAS,
  nenufar: PLANTAS,
  pino: PLANTAS,
  helecho: PLANTAS,
  cerezo: PLANTAS,
} as const satisfies Record<keyof typeof TEXTS.notices, string>;
type Suceso = keyof typeof CODIGO;

/** What there was: the number of islands, and the keys of each thing that comes by itself. */
export interface Cuenta {
  readonly islas: number;
  readonly de: ReadonlyMap<string, ReadonlySet<string>>;
}
export function contar(mundo: Mundo): Cuenta {
  const de = new Map<string, Set<string>>();
  const suma = (que: string, clave: string): void => {
    const s = de.get(que);
    if (s) s.add(clave);
    else de.set(que, new Set([clave]));
  };
  for (const p of mundo.colgantes()) suma(p.muelle ? 'muelle' : 'colgante', p.clave);
  for (const p of mundo.plantas()) suma(p.tipo, p.clave);
  for (const c of mundo.vecinos()) suma('vecino', String(c.c));
  const otras = {
    puente: mundo.puentes,
    escalera: mundo.escaleras,
    cascada: mundo.cascadas,
    plaza: mundo.plazas,
    guirnalda: mundo.guirnaldas,
    farol: mundo.faroles,
  };
  for (const [que, lista] of Object.entries(otras)) for (const o of lista()) suma(que, o.clave);
  return { islas: mundo.islas().length, de };
}

export function crearAvisos(mundo: Mundo, frame: Frame) {
  const dichos = new Set<Suceso>(),
    cola: Suceso[] = [];
  let hablando = 0;
  function decir(): void {
    const k = cola.shift();
    if (!k) {
      hablando = 0;
      return;
    }
    frame.tell({ text: TEXTS.notices[k], code: CODIGO[k] }, cola.length ? 4200 : 5600);
    hablando = window.setTimeout(decir, 4000);
  }
  return {
    /** `quita` when the gesture took something away. */
    comparar(antes: Cuenta, quita: boolean): void {
      const ahora = contar(mundo),
        nuevos: Suceso[] = [];
      if (ahora.islas > antes.islas) nuevos.push(quita ? 'parte' : 'nace');
      if (ahora.islas < antes.islas && !quita) nuevos.push('une');
      for (const k of Object.keys(CODIGO) as Suceso[])
        if ([...(ahora.de.get(k) ?? [])].some((x) => !antes.de.get(k)?.has(x))) nuevos.push(k);
      for (const k of nuevos)
        if (!dichos.has(k) && cola.length < 2) {
          dichos.add(k);
          cola.push(k);
        }
      if (!hablando) decir();
    },
    destruir: (): void => clearTimeout(hablando),
  };
}
