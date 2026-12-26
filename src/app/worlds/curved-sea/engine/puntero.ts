/* Mouse, fingers and wheel: which of them draws, which one moves the view, and when nobody knows yet. */
import { limitar } from '../../../drawings/azar';

/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** A pixel of the page, from the corner of the canvas. */
export type Pixel = readonly [x: number, y: number];
/** What drags the view: a point, and how far apart the fingers are. */
export interface Agarre {
  readonly x: number;
  readonly y: number;
  readonly d: number;
}
/** What the hand does with it. */
export interface Ordenes {
  empieza(q: Pixel): void;
  /** It moved, with a stroke or without one. */
  sigue(q: Pixel): void;
  termina(q: Pixel): void;
  cancela(): void;
  /** It went out of the scene. */
  sale(): void;
  arrastra(de: Agarre, a: Agarre): void;
  /** Toward the ground, with less than 0. `q` is where the pointer is. */
  acerca(d: number, q: Pixel): void;
  /** There is a stroke. */
  dibuja(): boolean;
}

export function crearPuntero(lienzo: HTMLElement, mano: Ordenes) {
  const oido = new AbortController(),
    escucha = { signal: oido.signal },
    dedos = new Map<number, Pixel>();
  let dedo = false,
    /** The first finger, while it is not known whether another one comes. */
    duda: Pixel | null = null,
    espera = 0,
    arrastre: Agarre | null = null,
    /** The last place of the mouse that was heard. */
    raton: Pixel = [0, 0];

  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function entreDos(): Agarre {
    const [[ax, ay], [bx, by]] = [...dedos.values()];
    return { x: (ax + bx) / 2, y: (ay + by) / 2, d: Math.hypot(ax - bx, ay - by) || 1 };
  }
  /** The finger that was waiting does not draw. */
  function olvidar(): void {
    clearTimeout(espera);
    duda = null;
  }
  function decidir(): void {
    clearTimeout(espera);
    if (duda) mano.empieza(duda);
    duda = null;
  }
  function agarrar(desde: Agarre | null): void {
    if (desde) mano.sale();
    arrastre = desde;
    lienzo.style.cursor = desde ? 'grabbing' : '';
  }
  function arrastrar(a: Agarre): void {
    if (arrastre) mano.arrastra(arrastre, a);
    arrastre = a;
  }

  /** The button of the mouse went up where nobody heard it, like over another window. */
  function perder(): void {
    if (arrastre) agarrar(null);
    else if (mano.dibuja()) mano.termina(raton);
  }

  function baja(e: PointerEvent): void {
    e.preventDefault();
    const q = local(e),
      [x, y] = q;
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerType !== 'mouse';
    if (!dedo) {
      raton = q;
      if (e.button === 0 && !arrastre) mano.empieza(q);
      else if (!mano.dibuja()) agarrar({ x, y, d: 1 });
      return;
    }
    dedos.set(e.pointerId, q);
    if (dedos.size === 1) {
      duda = q;
      clearTimeout(espera);
      espera = window.setTimeout(decidir, DUDA_MS);
    } else if (dedos.size === 2) {
      olvidar();
      mano.cancela();
      agarrar(entreDos());
    }
  }
  function mueve(e: PointerEvent): void {
    const q = local(e),
      [x, y] = q;
    if (e.pointerType === 'mouse') {
      dedo = false;
      if (!e.buttons) perder();
      raton = q;
      if (arrastre) arrastrar({ x, y, d: 1 });
      else mano.sigue(q);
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
    if (mano.dibuja()) mano.sigue(q);
  }
  function sube(e: PointerEvent, deja: boolean): void {
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      // When one more than two goes up, the two that stay may be another pair.
      if (arrastre && dedos.size > 1) arrastre = entreDos();
      if (dedos.size) return;
      if (deja) duda = null;
      decidir();
    }
    if (arrastre) agarrar(null);
    else if (deja) mano.cancela();
    else mano.termina(local(e));
  }

  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener(
    'pointerleave',
    () => {
      if (!mano.dibuja() && !dedo) mano.sale();
    },
    escucha,
  );
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      mano.acerca(limitar((e.deltaY * (e.deltaMode ? 33 : 1)) / 120, -1, 1) * 0.055, local(e));
    },
    { ...escucha, passive: false },
  );
  return {
    olvidar,
    /** The last one that touched was a finger, and not a mouse. */
    esDedo: () => dedo,
    /** The view is being dragged. */
    arrastra: () => arrastre !== null,
    destruir(): void {
      oido.abort();
      clearTimeout(espera);
    },
  };
}
