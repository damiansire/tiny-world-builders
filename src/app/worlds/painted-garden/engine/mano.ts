/* The hand: mouse, fingers and wheel. It turns what they do into strokes of the tool that is chosen. */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { limitar } from '../../../drawings/azar';
import { puntaEn, type Punta } from './apuntar';
import { crearArrastre, type Agarre } from './arrastre';
import { AVISOS } from './avisos';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import type { Dicho, Herramienta, Taller } from './herramientas/herramienta';
import { crearManoAbierta } from './herramientas/mano-abierta';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import type { Escrito, Lienzo } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** Under this, dragging the view was a tap. */
const TOQUE_PX = { dedo: 9, raton: 5 };
type Pixel = readonly [x: number, y: number];

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, camara, tiempos, lente } = vista,
    oido = new AbortController(),
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, tiempos.ahora),
    { comparar, sigue } = crearNovedades(mundo, (que) => avisos.add(que));
  const taller: Taller = { mundo, vista, frame },
    abierta = crearManoAbierta(taller),
    arrastre = crearArrastre(camara);
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };
  const elegida = (): string => untracked(frame.tool),
    punta = ([px, py]: Pixel): Punta => puntaEn(camara, mundo.terreno, px, py);

  // --- One stroke, from the finger down to the finger up ----------------------------------------------
  let trazo: {
      /** It belongs to the tool that began it, even if another one is chosen before it ends. */
      readonly cual: string;
      readonly h: Herramienta;
      readonly antes: Escrito;
      ultimo: Pixel;
    } | null = null,
    recorrido: Pixel[] = [];
  /** Where the hand is over the scene, when it is, and whether it is a finger. */
  let apunta: Pixel | null = null,
    dedo = false,
    /** Until when what a finger pointed at is seen, after it is up. */
    seQueda = 0,
    /** Where the last thing was made: nothing is said there until the hand goes somewhere else. */
    callado: Pixel | null = null,
    /** Where the grass was combed. */
    peinado: Punta | null = null;

  function empezar(q: Pixel): void {
    const cual = elegida(),
      h = HERRAMIENTAS[cual];
    if (!h || trazo) return;
    callado = null;
    trazo = { cual, h, antes: mundo.foto(), ultimo: q };
    apunta = q;
    h.pasa(punta(q));
  }
  /** A fast hand sends few points: the way between them is walked too. */
  function caminar(): void {
    const puntos = recorrido;
    recorrido = [];
    if (!trazo) return;
    for (const [x, y] of puntos) {
      const [ax, ay] = trazo.ultimo,
        n = Math.min(40, Math.ceil(Math.hypot(x - ax, y - ay) / 14));
      for (let k = 1; k <= n; k++)
        trazo.h.pasa(punta([ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n]));
      trazo.ultimo = [x, y];
    }
  }
  const cambio = (antes: Escrito): boolean => {
    const ahora = mundo.foto();
    return (Object.keys(ahora) as (keyof Escrito)[]).some((k) => ahora[k] !== antes[k]);
  };
  function terminar(q: Pixel): void {
    recorrido.push(q);
    caminar();
    if (!trazo) return;
    const { h, antes, cual } = trazo;
    h.suelta?.(punta(q));
    trazo = null;
    h.olvida();
    const hizo = cambio(antes);
    if (hizo) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      comparar();
      avisos.forget(({ what }) => !sigue(what));
      if (cual === 'casa' || cual === 'plantar') callado = q;
    }
    // A finger has no hover: when nothing came of it, why stays a moment.
    seQueda = tiempos.ahora() + (hizo ? 0 : 0.9);
    vista.apurar(900);
  }
  function volver(f: Escrito): void {
    mundo.volver(f);
    avisos.forget();
    comparar(true);
    vista.apurar(900);
  }
  function cancelar(): void {
    // Nor the stroke of a finger that was still waiting to be one.
    clearTimeout(espera);
    duda = null;
    recorrido = [];
    const t = trazo;
    trazo = null;
    t?.h.olvida();
    if (t && cambio(t.antes)) volver(t.antes);
    apunta = null;
    callar();
  }

  // --- What is seen before letting go -----------------------------------------------------------------
  function rotular([texto, mal = false]: Dicho, [x, y]: Pixel): void {
    const px = Math.round(limitar(x, 90, camara.cam.W - 90)),
      py = Math.round(Math.max(y - (dedo ? 46 : 0), 60));
    frame.show(px, py, texto, mal);
  }
  function callar(): void {
    frame.hide(!dedo);
  }
  /** The tool that has something to show, and where. */
  function aLaVista(): { readonly h: Herramienta; readonly q: Punta } | null {
    if (dedo && !trazo && tiempos.ahora() > seQueda) apunta = null;
    if (!apunta || arrastre.hay()) return null;
    if (callado && Math.hypot(apunta[0] - callado[0], apunta[1] - callado[1]) < 16) return null;
    callado = null;
    const h = trazo?.h ?? HERRAMIENTAS[elegida()];
    return h ? { h, q: punta(apunta) } : null;
  }
  function peinar(): void {
    const q = apunta && !dedo && !trazo && !arrastre.hay() ? punta(apunta) : null;
    if (q && peinado) abierta.peinar(peinado, q, elegida() === 'mano' ? 62 : 40);
    peinado = q;
  }
  vista.enCadaCuadro({
    avanza() {
      caminar();
      trazo?.h.avanza?.();
      peinar();
      avisos.advance(!!trazo);
    },
    marca(ctx: Lienzo) {
      const v = aLaVista();
      v?.h.marca?.(ctx, v.q, trazo !== null);
    },
    pinta(ctx: Lienzo, t: number) {
      const v = aLaVista(),
        dicho = v?.h.muestra(ctx, v.q, t, trazo !== null);
      if (dicho && apunta) rotular(dicho, apunta);
      else callar();
    },
  });

  // --- Moving the view --------------------------------------------------------------------------------
  const cursor = (): void => {
    lienzo.style.cursor = arrastre.hay() ? 'grabbing' : elegida() === 'mano' ? 'grab' : 'crosshair';
  };
  /** With `toque`, it may still be only a tap of the open hand. */
  function agarrar(a: Agarre, toque = false): void {
    apunta = null;
    arrastre.agarrar(a, toque ? (dedo ? TOQUE_PX.dedo : TOQUE_PX.raton) : 0);
    cursor();
  }

  // --- Mouse and fingers ------------------------------------------------------------------------------
  const dedos = new Map<number, Pixel>();
  let duda: Pixel | null = null,
    espera = 0;
  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function entreDos(): Agarre {
    const [a, b] = [...dedos.values()];
    return {
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
    };
  }
  function decidir(): void {
    clearTimeout(espera);
    if (duda) empezar(duda);
    duda = null;
  }
  function baja(e: PointerEvent): void {
    e.preventDefault();
    const q = local(e),
      [x, y] = q,
      abre = elegida() === 'mano';
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerType !== 'mouse';
    lente.enfocar(y / camara.cam.H);
    vista.apurar(600);
    if (!dedo) {
      // A mouse only says that a button goes down when there was no other one.
      if (!dedos.size) yaSolto(e.timeStamp);
      if (e.button === 0 && !abre && !arrastre.hay()) empezar(q);
      else if (!trazo) agarrar({ x, y, d: 1 }, e.button === 0);
      return;
    }
    dedos.set(e.pointerId, q);
    if (dedos.size === 1) {
      if (abre) {
        agarrar({ x, y, d: 1 }, true);
        return;
      }
      duda = q;
      clearTimeout(espera);
      espera = window.setTimeout(decidir, DUDA_MS);
    } else if (dedos.size === 2) {
      cancelar();
      agarrar(entreDos());
    }
  }
  /** The button went up where the page could not see it: it ends where it was, not where the mouse comes back. */
  function yaSolto(ms: number): void {
    if (trazo) terminar(recorrido.at(-1) ?? trazo.ultimo);
    if (arrastre.hay()) {
      arrastre.soltar(ms);
      cursor();
    }
  }
  function mueve(e: PointerEvent): void {
    const q = local(e),
      [x, y] = q,
      raton = e.pointerType === 'mouse';
    if (!raton && !dedos.has(e.pointerId)) return;
    if (raton && !e.buttons && !dedos.size) yaSolto(e.timeStamp);
    lente.enfocar(y / camara.cam.H);
    vista.apurar();
    if (raton) dedo = false;
    else dedos.set(e.pointerId, q);
    if (arrastre.hay()) {
      // The finger that is left after a pinch moves nothing.
      if (dedos.size > 1) arrastre.llevar(entreDos(), e.timeStamp);
      else if (!arrastre.conDos()) arrastre.llevar({ x, y, d: 1 }, e.timeStamp);
      return;
    }
    if (!raton) {
      if (duda && Math.hypot(x - duda[0], y - duda[1]) < DUDA_PX) return;
      decidir();
      if (!trazo) return;
    }
    apunta = q;
    if (trazo) recorrido.push(q);
  }
  function sube(e: PointerEvent, deja: boolean): void {
    const q = local(e);
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      // With one finger less, the two that hold the view may be others.
      if (dedos.size > 1) agarrar(entreDos());
      if (dedos.size) return;
      if (deja) duda = null;
      decidir();
    }
    if (arrastre.hay()) {
      if (arrastre.soltar(e.timeStamp) && !deja) abierta.tocar(punta(q));
      cursor();
    } else if (deja) cancelar();
    else terminar(q);
  }
  function rueda(e: WheelEvent): void {
    e.preventDefault();
    const [x, y] = local(e),
      cuanto = limitar(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240);
    camara.acercar(Math.exp(-cuanto * (e.ctrlKey ? 0.008 : 0.0015)), x, y);
    vista.apurar();
  }

  const escucha = { signal: oido.signal };
  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener(
    'pointerleave',
    () => {
      if (!trazo && !dedo) apunta = null;
    },
    escucha,
  );
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener('wheel', rueda, { ...escucha, passive: false });

  const parar = onChange(() => {
    const cual = frame.tool();
    untracked(() => {
      cancelar();
      cursor();
      // With a tool in the hand, more of the garden is sharp.
      lente.abrir(cual !== 'mano');
      vista.apurar(900);
    });
  });

  return {
    canUndo: computed(() => pila().length > 0),
    undo() {
      if (trazo) {
        cancelar();
        return;
      }
      const f = pila().at(-1);
      if (!f) return;
      pila.update((p) => p.slice(0, -1));
      volver(f);
      callar();
    },
    cancel: cancelar,
    pan(dx, dy) {
      camara.correr(dx, dy);
      vista.apurar();
    },
    destroy() {
      oido.abort();
      parar();
      clearTimeout(espera);
      vista.destruir();
    },
  };
}
