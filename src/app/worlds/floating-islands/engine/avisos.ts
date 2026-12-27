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
  /** For each one that waits, whether what was new is still there: it could be undone or erased before its turn. */
  const sigue = new Map<Suceso, (hoy: Cuenta) => boolean>();
  let hablando = 0;
  /** The next time that there is one, it is told. */
  function olvidar(hoy: Cuenta): void {
    for (const k of cola.filter((q) => !sigue.get(q)!(hoy))) {
      cola.splice(cola.indexOf(k), 1);
      dichos.delete(k);
    }
  }
  function decir(): void {
    olvidar(contar(mundo));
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
        nuevos = new Map<Suceso, (hoy: Cuenta) => boolean>();
      // What is gone, undone before this gesture or taken away by it, does not take the place of what is new.
      olvidar(ahora);
      if (ahora.islas > antes.islas)
        nuevos.set(quita ? 'parte' : 'nace', (hoy) => hoy.islas > antes.islas);
      if (ahora.islas < antes.islas && !quita) nuevos.set('une', (hoy) => hoy.islas < antes.islas);
      for (const k of Object.keys(CODIGO) as Suceso[]) {
        const claves = [...(ahora.de.get(k) ?? [])].filter((x) => !antes.de.get(k)?.has(x));
        if (claves.length) nuevos.set(k, (hoy) => claves.some((x) => hoy.de.get(k)?.has(x)));
      }
      for (const [k, hay] of nuevos)
        if (cola.includes(k)) {
          // One more of the same: with any of them, it is still true.
          const habia = sigue.get(k)!;
          sigue.set(k, (hoy) => habia(hoy) || hay(hoy));
        } else if (!dichos.has(k) && cola.length < 2) {
          dichos.add(k);
          cola.push(k);
          sigue.set(k, hay);
        }
      if (!hablando) decir();
    },
    destruir: (): void => clearTimeout(hablando),
  };
}
