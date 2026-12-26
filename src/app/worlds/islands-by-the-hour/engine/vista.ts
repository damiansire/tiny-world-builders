/* The view of the islands, with the light of the hour. */
import { crearVista as crearVistaDeIslas } from '../../floating-islands/engine/vista';
import { crearLuz } from './luz';
import type { Mundo } from './mundo';

export type Vista = ReturnType<typeof crearVista>;

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  let luz: ReturnType<typeof crearLuz> | null = null,
    antes: ((dt: number) => void) | null = null;
  const vista = crearVistaDeIslas(escena, mundo, (escenario) => {
    const suya = (luz = crearLuz(mundo, escenario));
    return {
      ...suya,
      avanzar(dt, todo) {
        antes?.(dt);
        suya.avanzar(dt, todo);
      },
    };
  });
  return {
    ...vista,
    /** What the tool marks is not part of the world: the light does not change it. */
    encima: (f: Parameters<typeof vista.encima>[0]): void =>
      vista.encima((c, t) => luz?.enCrudo(() => f(c, t))),
    /** Before each frame, with the seconds that went by. */
    alPasar(f: (dt: number) => void): void {
      antes = f;
    },
  };
}
