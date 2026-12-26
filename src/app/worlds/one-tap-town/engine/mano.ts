/* The hand. One touch is enough: it writes on a piece, and the rest is up to the rules. */
import { computed, signal, untracked } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { AVISOS } from './avisos';
import { HERRAMIENTAS, type Herramienta } from './escribir';
import { crearGestos, type Pixel } from './gestos';
import { PISO, altura, ver } from './mapa';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import { celdas } from './tablero';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** Just after a tap, what was built is what matters: nothing is shown until the pointer goes this far. */
const CALLA_PX = 22;
/** In pixels. A hand trembles: until it goes this far it is a tap, on the piece where it came down. */
const TIEMBLA = 6,
  TIEMBLA_UN_DEDO = 14;
/** In pixels: how far from each other a stroke looks at what is under it. */
const PASO = 4;

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, camara, oleada, idea, angie, ahora } = vista,
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, ahora),
    { comparar, sigue } = crearNovedades(mundo, (que) => avisos.add(que));

  // --- One stroke, from the finger down to the finger up ----------------------------------------------
  interface Trazo {
    /** It belongs to the tool that began it. */
    readonly que: Herramienta;
    readonly antes: Escrito;
    /** Each piece is written once in a stroke. */
    readonly hechas: Set<number>;
    /** Where it took its last step. */
    ultimo: Pixel;
    /** It went far: it is not a tap. */
    camina: boolean;
  }
  let trazo: Trazo | null = null,
    /** Where the hand is over the town, when it is. */
    apunta: Pixel | null = null,
    /** Where it was in the last frame. */
    vio: Pixel | null = null,
    callado: Pixel | null = null,
    recorrido: Pixel[] = [];

  const herramienta = (): Herramienta | undefined =>
    trazo?.que ?? HERRAMIENTAS.find((h) => h === untracked(frame.tool));
  /** Thinks what would be written there. */
  function pensar(q: Pixel, i = vista.piezaEn(...q)): void {
    const que = herramienta();
    if (!que || i < 0 || trazo?.hechas.has(i)) idea.olvidar();
    else idea.pensar(i, que, frame.variant(que));
  }
  function escribir(): void {
    const p = idea.actual();
    if (!p || !trazo) return;
    if (p.no) {
      vista.temblar(p.i);
      // A quick touch can begin and end between two frames: nobody has said why yet.
      rotular(trazo.ultimo);
    }
    if (!p.mano) return;
    trazo.hechas.add(p.i);
    oleada.tocar(p.i);
    mundo.manos[p.i].set(p.mano);
    idea.olvidar();
    angie.festejar(ahora() + 0.15);
  }
  function empezar(q: Pixel): void {
    const que = herramienta();
    if (!que || trazo) return;
    trazo = { que, antes: mundo.foto(), hechas: new Set(), ultimo: q, camina: false };
    apunta = q;
    callado = null;
    pensar(q);
    idea.apretar(ahora());
  }
  /**
   * A piece is written when the hand leaves it, or when it lets go. A fast hand sends few points and a slow one
   * many: the steps are as long for both, each one from the end of the last, so they touch the same pieces.
   */
  function pisar(q: Pixel): void {
    const i = vista.piezaEn(...q),
      p = idea.actual();
    if (p && i !== p.i) {
      // What is built hides what is behind: the way goes over the town as it was when the hand came down.
      vista.fijar();
      escribir();
    }
    pensar(q, i);
    trazo!.ultimo = q;
  }
  function caminar(): void {
    const puntos = recorrido;
    recorrido = [];
    if (!trazo) return;
    for (const [x, y] of puntos) {
      const [ax, ay] = trazo.ultimo,
        lejos = Math.hypot(x - ax, y - ay);
      if (!trazo.camina && lejos < (gestos.esDedo() ? TIEMBLA_UN_DEDO : TIEMBLA)) continue;
      trazo.camina = true;
      for (let va = PASO; va <= lejos; va += PASO)
        pisar([ax + ((x - ax) * va) / lejos, ay + ((y - ay) * va) / lejos]);
    }
  }
  function apuntar(q: Pixel | null): void {
    apunta = q;
    if (!q) callar();
    else if (trazo) recorrido.push(q);
  }
  function terminar(q: Pixel): void {
    recorrido.push(q);
    caminar();
    if (trazo?.camina) pisar(q);
    escribir();
    if (!trazo) return;
    const { antes, hechas } = trazo;
    trazo = null;
    vista.soltar();
    if (hechas.size) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      callado = q;
    }
    if (gestos.esDedo()) apuntar(null);
  }
  /** Back to what was written then. What changes at once is what the hand had touched. */
  function volver(f: Escrito): void {
    mundo.manos.forEach((m, i) => {
      if (m() !== f[i]) oleada.tocar(i);
    });
    mundo.volver(f);
    avisos.forget();
    comparar(true);
  }
  function cancelar(): void {
    const t = trazo;
    recorrido = [];
    trazo = null;
    vista.soltar();
    gestos.olvidar();
    apunta = null;
    if (t?.hechas.size) volver(t.antes);
    callar();
  }

  // --- The label over the piece -----------------------------------------------------------------------
  function callar(): void {
    idea.olvidar();
    frame.hide(!gestos.esDedo());
  }
  function rotular([, y]: Pixel): void {
    const p = idea.actual();
    if (!p || (!p.mano && !p.no)) {
      frame.hide(!gestos.esDedo());
      return;
    }
    const { x: cx, y: cy } = celdas[p.i],
      { nivel, pisos } = p.sobre,
      casa = p.que === 'casa',
      h = altura(nivel) + (pisos + (casa ? 1 : 0)) * PISO + (casa ? 40 : 26),
      [px, py] = camara.aPantalla(ver(cx, cy, h)),
      // A finger covers what it touches.
      arriba = gestos.esDedo() ? Math.min(py, y - 46) : py;
    frame.show(
      Math.round(limitar(px, 90, camara.cam.W - 90)),
      Math.round(Math.max(62, arriba)),
      p.no ?? idea.nombre(),
      !!p.no,
    );
  }

  vista.enCadaCuadro({
    avanza() {
      caminar();
      // In the middle of a stroke nothing is what it will be: half of a bridge is a pier.
      if (!trazo) comparar();
      avisos.forget(({ what }) => !sigue(what));
      avisos.advance(trazo !== null);
    },
    ocupada: () => trazo !== null || gestos.arrastra() || apunta !== vio,
    pinta(ctx, t) {
      vio = apunta;
      if (!apunta) return;
      if (callado && !trazo) {
        if (Math.hypot(apunta[0] - callado[0], apunta[1] - callado[1]) < CALLA_PX) {
          callar();
          return;
        }
        callado = null;
      }
      pensar(trazo?.ultimo ?? apunta);
      idea.pintar(ctx, t);
      rotular(apunta);
    },
  });

  const gestos = crearGestos(lienzo, camara, {
    empezar,
    apuntar,
    terminar,
    cancelar,
    hayTrazo: () => trazo !== null,
    mueveLaVista: () => untracked(frame.tool) === 'mover',
  });
  const parar = onChange(() => {
    frame.tool();
    untracked(() => {
      cancelar();
      gestos.cursor();
    });
  });

  return {
    canUndo: computed(() => pila().length > 0),
    undo() {
      const f = pila().at(-1);
      if (!f || trazo) return;
      pila.update((p) => p.slice(0, -1));
      volver(f);
      callar();
    },
    cancel: cancelar,
    pan(dx, dy) {
      // Under a hand that is writing, another piece would come.
      if (!trazo) camara.mover(-dx, -dy);
    },
    destroy() {
      gestos.destruir();
      parar();
      vista.destruir();
    },
  };
}
