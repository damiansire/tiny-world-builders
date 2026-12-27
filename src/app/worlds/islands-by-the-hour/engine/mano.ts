/* The hand of the islands, and one thing more in it: the hour. */
import type { Frame } from '../../../kit/frame';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { crearMano as crearManoDeIslas } from '../../floating-islands/engine/mano';
import { crearAvisos } from './avisos';
import type { Mundo } from './mundo';
import { crearReloj } from './reloj';
import type { Vista } from './vista';

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const mano = crearManoDeIslas(mundo, vista, frame),
    reloj = crearReloj(mundo),
    avisos = crearAvisos(mundo, frame, vista.ahora),
    oido = new AbortController(),
    dedos = new Set<number>();
  vista.lienzo.addEventListener('pointerdown', (e) => dedos.add(e.pointerId), oido);
  for (const suelta of ['pointerup', 'pointercancel'] as const)
    vista.lienzo.addEventListener(suelta, (e) => dedos.delete(e.pointerId), oido);
  // The button was let go where nobody saw it.
  vista.lienzo.addEventListener('pointermove', (e) => e.buttons || dedos.delete(e.pointerId), oido);

  vista.alPasar((dt) => {
    if (reloj.avanzar(dt)) vista.despierta(0.1);
    avisos.avanzar(reloj.tocado(), dedos.size > 0);
  });
  // Another hour is a lot to light again: every frame is needed for a moment.
  const parar = onChange(() => {
    mundo.paso();
    vista.despierta(0.3);
  });
  return {
    ...mano,
    dial: reloj.dial,
    destroy() {
      oido.abort();
      parar();
      mano.destroy();
    },
  };
}
