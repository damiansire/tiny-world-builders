/* Mouse, fingers and wheel: what the hand does with them, without knowing what it is building. */
import { limitar } from '../../../drawings/azar';
import type { Camara } from './camara';

/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
export type Pixel = readonly [x: number, y: number];

/** What is told to whoever listens. */
export interface AlGesto {
  empezar(q: Pixel): void;
  /** The pointer is there, with a stroke or without it. Null: it is nowhere. */
  apuntar(q: Pixel | null): void;
  terminar(q: Pixel): void;
  cancelar(): void;
  /** A stroke is being made. */
  hayTrazo(): boolean;
  /** The tool of the hand is the one that moves the view. */
  mueveLaVista(): boolean;
}
/** What drags the view: a point, and how far apart the fingers are. */
interface Agarre {
  readonly x: number;
  readonly y: number;
  readonly d: number;
}

export function crearGestos(lienzo: HTMLElement, camara: Camara, al: AlGesto) {
  const oido = new AbortController(),
    dedos = new Map<number, Pixel>();
  let dedo = false,
    duda: Pixel | null = null,
    espera = 0,
    /** Where the mouse was heard the last time. */
    aqui: Pixel = [0, 0],
    arrastre: Agarre | null = null;

  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function cursor(): void {
    lienzo.style.cursor = arrastre ? 'grabbing' : al.mueveLaVista() ? 'grab' : '';
  }
  function entreDos(): Agarre {
    const [a, b] = [...dedos.values()];
    return {
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
    };
  }
  function agarrar(desde: Agarre): void {
    arrastre = desde;
    al.apuntar(null);
    cursor();
  }
  function arrastrar(a: Agarre): void {
    if (!arrastre) return;
    camara.mover(a.x - arrastre.x, a.y - arrastre.y);
    if (a.d !== arrastre.d) camara.acercar(a.d / arrastre.d, a.x, a.y);
    arrastre = a;
  }
  /** The finger was alone: it is a touch. */
  function decidir(): void {
    const q = duda;
    olvidar();
    if (q && al.mueveLaVista()) agarrar({ x: q[0], y: q[1], d: 1 });
    else if (q) al.empezar(q);
  }

  /** Nobody waits any more for the second finger, nor for the first one to move. */
  function olvidar(): void {
    clearTimeout(espera);
    duda = null;
  }

  /** The mouse was let go where the page could not hear it: it ends where it was seen, not where it is now. */
  function perdido(): void {
    if (!dedos.size && (arrastre || al.hayTrazo())) soltar(false, aqui);
  }

  /** While there is a finger, the mouse is not heard: what is being done is not of its own. */
  const calla = (e: PointerEvent): boolean => e.pointerType === 'mouse' && dedos.size > 0;

  function baja(e: PointerEvent): void {
    e.preventDefault();
    if (calla(e)) return;
    perdido();
    const q = local(e),
      [x, y] = q;
    lienzo.setPointerCapture(e.pointerId);
    aqui = q;
    dedo = e.pointerType !== 'mouse';
    if (!dedo) {
      if (e.button === 0 && !arrastre && !al.mueveLaVista()) al.empezar(q);
      else if (!al.hayTrazo()) agarrar({ x, y, d: 1 });
      return;
    }
    dedos.set(e.pointerId, q);
    clearTimeout(espera);
    if (dedos.size === 1) {
      duda = q;
      espera = window.setTimeout(decidir, DUDA_MS);
    } else if (dedos.size === 2) {
      olvidar();
      al.cancelar();
      agarrar(entreDos());
    }
  }
  function mueve(e: PointerEvent): void {
    if (calla(e)) return;
    const q = local(e),
      [x, y] = q;
    if (e.pointerType === 'mouse') {
      dedo = false;
      if (!e.buttons) perdido();
      aqui = q;
      if (arrastre) arrastrar({ x, y, d: 1 });
      else al.apuntar(q);
      return;
    }
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, q);
    if (duda && Math.hypot(x - duda[0], y - duda[1]) >= DUDA_PX) decidir();
    if (!arrastre) {
      if (al.hayTrazo()) al.apuntar(q);
    } else if (dedos.size > 1) arrastrar(entreDos());
    // After two fingers, the one that stays does nothing.
    else if (arrastre.d === 1 && dedos.size === 1) arrastrar({ x, y, d: 1 });
  }
  function sube(e: PointerEvent, deja: boolean): void {
    if (calla(e)) return;
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      // Of three, two stay, and they may be another pair: the view goes on from where they are.
      if (dedos.size > 1) agarrar(entreDos());
      if (dedos.size) return;
      if (deja) olvidar();
      decidir();
    }
    soltar(deja, local(e));
  }
  function soltar(deja: boolean, donde: Pixel): void {
    if (arrastre) {
      arrastre = null;
      cursor();
    } else if (deja) al.cancelar();
    else al.terminar(donde);
  }

  const escucha = { signal: oido.signal };
  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener(
    'pointerleave',
    () => {
      if (!al.hayTrazo() && !dedo) al.apuntar(null);
    },
    escucha,
  );
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      // Under a hand that is writing the view stays: another piece would come.
      if (al.hayTrazo()) return;
      const f = e.deltaMode ? 33 : 1;
      camara.acercar(Math.exp(-limitar(e.deltaY * f, -160, 160) * 0.0016), ...local(e));
    },
    { ...escucha, passive: false },
  );

  return {
    cursor,
    /** The last one that touched was a finger: it covers what it touches, and it is nowhere when it goes up. */
    esDedo: () => dedo,
    arrastra: () => arrastre !== null,
    olvidar,
    destruir(): void {
      oido.abort();
      olvidar();
    },
  };
}
