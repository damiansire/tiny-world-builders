/* The hand: mouse, fingers and wheel. It turns what they do into strokes of the tool that is chosen. */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { limitar } from '../../../drawings/azar';
import { TEXTS } from '../texts';
import { AVISOS } from './avisos';
import { crearBorrar } from './herramientas/borrar';
import { crearCasa } from './herramientas/casa';
import type { Dicho, Herramienta, Punta, Taller } from './herramientas/herramienta';
import { crearLinea } from './herramientas/linea';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import { ULTIMO } from './inicio';
import { MU, MV, lejos } from './mapa';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** How far around what was made things shake. */
const SACUDE = 190;
type Pixel = readonly [x: number, y: number];

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, giro, gente, tiempos, aLaVista } = vista,
    oido = new AbortController(),
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, tiempos.ahora),
    { comparar, sigue } = crearNovedades(mundo, tiempos, (que) => avisos.add(que));
  let numeros = ULTIMO;
  const taller: Taller = {
    mundo,
    vista,
    frame,
    siguiente: () => numeros + 1,
    numero: () => ++numeros,
  };
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    agua: crearLinea(taller, 'agua'),
    casa: crearCasa(taller),
    camino: crearLinea(taller, 'camino'),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };

  // --- One stroke, from the finger down to the finger up ----------------------------------------------
  interface Trazo {
    /** It belongs to the tool that began it, even if another one is chosen before it ends. */
    readonly cual: string;
    readonly h: Herramienta;
    readonly antes: Escrito;
    hizo: boolean;
    ultimo: Pixel;
  }
  let trazo: Trazo | null = null,
    /** Where the hand is over the scene, when it is, and whether it is a finger. */
    apunta: Pixel | null = null,
    dedo = false,
    /** Until when what a finger pointed at is seen, after it is up. */
    seQueda = 0,
    /** Where the last thing was made: nothing is said there until the hand goes somewhere else. */
    callado: Pixel | null = null;
  let recorrido: Pixel[] = [];
  const punta = ([x, y]: Pixel): Punta => ({ x, y, p: vista.suelo(x, y) });

  function empezar(q: Pixel): void {
    const cual = untracked(frame.tool),
      h = HERRAMIENTAS[cual];
    if (!h || trazo) return;
    trazo = { cual, h, antes: mundo.foto(), hizo: h.pasa(punta(q)), ultimo: q };
    apunta = q;
    callado = null;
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
        if (trazo.h.pasa(punta([ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n])))
          trazo.hizo = true;
      trazo.ultimo = [x, y];
    }
  }
  function terminar(q: Pixel): void {
    caminar();
    if (!trazo) return;
    const { h, antes, cual } = trazo,
      ultima = punta(q),
      hizo = h.suelta?.(ultima) || trazo.hizo;
    trazo = null;
    h.olvida();
    if (hizo) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      festejar(ultima);
      if (cual !== 'camino' && cual !== 'agua') callado = q;
    }
    // A finger has no hover: when nothing came of it, why stays a moment.
    seQueda = tiempos.ahora() + (hizo ? 0 : 1.5);
  }
  function volver(f: Escrito): void {
    mundo.volver(f);
    avisos.forget();
    tiempos.olvidar();
    vista.surgir.olvidar();
    comparar(true);
  }
  function cancelar(): void {
    // A finger that was still about to begin does not begin with what comes next.
    clearTimeout(espera);
    duda = null;
    recorrido = [];
    const t = trazo;
    trazo = null;
    t?.h.olvida();
    if (t?.hizo) volver(t.antes);
    apunta = null;
    callar();
  }
  /** What stands close by shakes, and Angie jumps. */
  function festejar({ p }: Punta): void {
    if (!p) return;
    for (const o of aLaVista.lista) {
      const clave = o.casa ? `casa${o.casa.id}` : o.planta && o.clave,
        d = Math.hypot(lejos(o.u, p.u, MU), lejos(o.v, p.v, MV));
      if (clave && d < SACUDE) tiempos.golpear(clave, 0.0006 * d);
    }
    gente.festejar();
  }

  // --- The label beside the hand ----------------------------------------------------------------------
  function rotular([texto, mal = false]: Dicho, [x, y]: Pixel): void {
    const { W } = vista.camara.cam,
      px = Math.round(limitar(x, 90, W - 90)),
      py = Math.round(Math.max(y - (dedo ? 46 : 0), 60));
    frame.show(px, py, texto, mal);
  }
  function callar(): void {
    frame.hide(!dedo);
  }

  vista.enCadaCuadro({
    avanza() {
      caminar();
      comparar();
      avisos.forget(({ what }) => !sigue(what));
      avisos.advance(!!trazo && trazo.cual !== 'casa');
    },
    ocupada: () => trazo !== null || giro.agarrado(),
    pinta(ctx, t) {
      const h = trazo?.h ?? HERRAMIENTAS[untracked(frame.tool)];
      if (dedo && !trazo && tiempos.ahora() > seQueda) apunta = null;
      if (!h || !apunta || giro.agarrado() || giro.corre()) {
        callar();
        return;
      }
      const [x, y] = apunta;
      if (callado && !trazo && Math.hypot(x - callado[0], y - callado[1]) < 16) {
        callar();
        return;
      }
      callado = null;
      const d = h.muestra(ctx, punta(apunta), t, trazo !== null);
      if (d) rotular(d, apunta);
      else callar();
    },
  });

  // --- Mouse and fingers ------------------------------------------------------------------------------
  const dedos = new Map<number, Pixel>();
  let duda: Pixel | null = null,
    espera = 0,
    /** What drags the view: a point, and how far apart the fingers are. */
    arrastre: { x: number; y: number; d: number } | null = null;
  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function entreDos(): { x: number; y: number; d: number } {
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
  function agarrar(desde: { x: number; y: number; d: number }): void {
    apunta = null;
    arrastre = desde;
    giro.agarrar(true);
    lienzo.style.cursor = 'grabbing';
  }
  function soltar(): void {
    arrastre = null;
    giro.agarrar(false);
    lienzo.style.cursor = '';
  }
  function arrastrar(a: { x: number; y: number; d: number }): void {
    if (!arrastre) return;
    giro.arrastrar(a.x - arrastre.x, a.y - arrastre.y, a.y);
    if (dedos.size === 2) giro.acercar(a.d / arrastre.d);
    arrastre = a;
  }

  /** The button was let go where nobody saw it: what it was doing ended there. */
  function soltada(): void {
    if (dedos.size) return;
    if (arrastre) soltar();
    if (trazo) terminar(recorrido.at(-1) ?? trazo.ultimo);
  }
  function baja(e: PointerEvent): void {
    e.preventDefault();
    if (e.pointerType === 'mouse') soltada();
    const q = local(e),
      [x, y] = q;
    bienvenida(false);
    giro.llegar();
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerType !== 'mouse';
    if (!dedo) {
      if (e.button === 0 && !arrastre) empezar(q);
      else if (!trazo) agarrar({ x, y, d: 1 });
      return;
    }
    dedos.set(e.pointerId, q);
    if (dedos.size === 1) {
      duda = q;
      clearTimeout(espera);
      espera = window.setTimeout(decidir, DUDA_MS);
    } else if (dedos.size === 2) {
      cancelar();
      agarrar(entreDos());
    }
  }
  function mueve(e: PointerEvent): void {
    const q = local(e),
      [x, y] = q;
    if (e.pointerType === 'mouse') {
      dedo = false;
      if (!e.buttons) soltada();
      if (arrastre) arrastrar({ x, y, d: 1 });
      else {
        apunta = q;
        if (trazo) recorrido.push(q);
      }
      return;
    }
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, q);
    if (arrastre) {
      if (dedos.size === 2) arrastrar(entreDos());
      return;
    }
    if (duda && Math.hypot(x - duda[0], y - duda[1]) < DUDA_PX) return;
    decidir();
    if (!trazo) return;
    apunta = q;
    recorrido.push(q);
  }
  function sube(e: PointerEvent, deja: boolean): void {
    const q = local(e);
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      // Of three fingers, the two that stay are another pair.
      if (arrastre && dedos.size === 2) arrastre = entreDos();
      if (dedos.size) return;
      if (deja) duda = null;
      decidir();
    }
    if (arrastre) soltar();
    else if (deja) cancelar();
    else terminar(q);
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
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      bienvenida(false);
      const f = e.deltaMode ? 33 : 1,
        // With Shift, some systems already say that the wheel goes to a side.
        dx = (e.deltaX || (e.shiftKey ? e.deltaY : 0)) * f,
        dy = (e.shiftKey ? 0 : e.deltaY) * f;
      if (e.ctrlKey || e.metaKey) giro.acercar(Math.exp(-e.deltaY * f * 0.0022));
      else giro.mover(dx * 1.4, dy);
    },
    { ...escucha, passive: false },
  );

  // --- Around the hand --------------------------------------------------------------------------------
  let recibe = true;
  /** How to turn the planet is told at the beginning, until the hand does something. */
  function bienvenida(si: boolean): void {
    if (recibe && !si) frame.say(null);
    recibe &&= si;
  }
  frame.say(matchMedia('(pointer: coarse)').matches ? TEXTS.welcome.finger : TEXTS.welcome.mouse);
  const saluda = window.setTimeout(() => bienvenida(false), 9000);
  const parar = onChange(() => {
    const cual = frame.tool();
    untracked(() => {
      cancelar();
      recibe &&= cual === 'tierra';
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
      bienvenida(false);
      giro.mover(dx, dy);
    },
    destroy() {
      oido.abort();
      parar();
      clearTimeout(saluda);
      clearTimeout(espera);
      vista.destruir();
    },
  };
}
