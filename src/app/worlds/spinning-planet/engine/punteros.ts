/*
 * Mouse, fingers and wheel. Over the planet and with a tool, the hand builds. With an empty hand, from the sky,
 * with the right button or with two fingers, it turns the planet.
 */
import type { Vista } from './vista';

/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** A press that moves less than this, and is shorter, is a tap. */
const TOQUE_PX = 7,
  TOQUE_MS = 400;

/** A pixel of the canvas. */
export type Pixel = readonly [x: number, y: number];
/** What the hand does with them. */
export interface Quien {
  /** Whether a press there would build. */
  construye(q: Pixel): boolean;
  /** Whether there is no tool in the hand. */
  vacia(): boolean;
  empezar(q: Pixel): void;
  /** The hand is there now, with the button down or not. */
  seguir(q: Pixel): void;
  terminar(q: Pixel): void;
  cancelar(): void;
  /** The pointer left the scene, or it is turning the planet. */
  deja(): void;
  tocar(x: number, y: number): void;
}

export function escuchar({ lienzo, camara: { cam }, giro }: Vista, quien: Quien) {
  const oido = new AbortController(),
    dedos = new Map<number, Pixel>();
  let dedo = false,
    duda: Pixel | null = null,
    espera = 0,
    /** Where the mouse was the last time, while it is pressed. */
    raton: Pixel | null = null,
    /** Where and when the hand took the planet, if it can still be a tap. */
    toque: { readonly q: Pixel; readonly ms: number } | null = null;
  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [(e.clientX - r.left) * cam.dpr, (e.clientY - r.top) * cam.dpr];
  };
  const lejos = (a: Pixel, b: Pixel): number => Math.hypot(a[0] - b[0], a[1] - b[1]) / cam.dpr;
  function entreDos(): readonly [x: number, y: number, d: number] {
    const [a, b] = [...dedos.values()];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1];
  }
  function olvidar(): void {
    clearTimeout(espera);
    duda = null;
  }
  function decidir(): void {
    const q = duda;
    olvidar();
    if (q) quien.empezar(q);
  }
  function agarrar(q: Pixel, toca: boolean): void {
    quien.deja();
    giro.agarrar(...q);
    toque = toca ? { q, ms: performance.now() } : null;
    cursor();
  }
  /** With `deja`, the press was taken away: it is not a tap, and it does not throw the planet. */
  function soltar(q: Pixel, deja: boolean): void {
    if (deja) toque = null;
    const esToque =
      !!toque && lejos(q, toque.q) < TOQUE_PX && performance.now() - toque.ms < TOQUE_MS;
    giro.soltar(esToque || deja);
    toque = null;
    if (esToque) quien.tocar(...q);
    cursor();
  }
  /** The button went up where the page could not see it: another window, or a menu. */
  function perdida(q: Pixel): void {
    raton = toque = null;
    if (!giro.agarrado()) return quien.terminar(q);
    giro.soltar(true);
    cursor();
  }
  function cursor(): void {
    lienzo.style.cursor = giro.agarrado() ? 'grabbing' : quien.vacia() ? 'grab' : '';
  }

  function baja(e: PointerEvent): void {
    e.preventDefault();
    const q = local(e);
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerType !== 'mouse';
    if (!dedo) {
      raton = q;
      if (giro.agarrado()) return;
      giro.parar();
      if (e.button === 0 && quien.construye(q)) quien.empezar(q);
      // The other buttons do not turn the planet under a stroke.
      else if (e.button === 0 || !(e.buttons & 1)) agarrar(q, e.button === 0);
      return;
    }
    dedos.set(e.pointerId, q);
    if (dedos.size === 1) {
      giro.parar();
      if (!quien.construye(q)) agarrar(q, true);
      else {
        duda = q;
        espera = window.setTimeout(decidir, DUDA_MS);
      }
    } else if (dedos.size === 2) {
      toque = null;
      quien.cancelar();
      giro.agarrar(...entreDos());
    }
  }
  function mueve(e: PointerEvent): void {
    const q = local(e);
    if (e.pointerType === 'mouse') {
      dedo = false;
      if (raton && !e.buttons) perdida(raton);
      if (raton) raton = q;
      if (giro.agarrado()) giro.llevar(...q);
      else quien.seguir(q);
      return;
    }
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, q);
    if (giro.agarrado()) {
      if (dedos.size === 1) giro.llevar(...q);
      else if (dedos.size === 2) giro.llevar(...entreDos());
      return;
    }
    if (duda && lejos(q, duda) < DUDA_PX) return;
    decidir();
    quien.seguir(q);
  }
  function sube(e: PointerEvent, deja: boolean): void {
    const q = local(e);
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      const [queda] = dedos.values();
      if (queda) {
        // The ones that stay go on turning from where they are: with three, the pair is another one now.
        if (!giro.agarrado()) return;
        if (dedos.size === 1) giro.agarrar(...queda);
        else giro.agarrar(...entreDos());
        return;
      }
      if (deja) olvidar();
      decidir();
    } else if (!e.buttons || deja) raton = null;
    if (giro.agarrado()) soltar(q, deja);
    else if (deja) quien.cancelar();
    else quien.terminar(q);
  }

  const { signal } = oido;
  lienzo.addEventListener('pointerdown', baja, { signal });
  lienzo.addEventListener('pointermove', mueve, { signal });
  lienzo.addEventListener('pointerup', (e) => sube(e, false), { signal });
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), { signal });
  // Without a mouse on the scene, nobody would tell it before it comes back, and the planet would go on turning.
  const pierde = (): void => {
    if (raton) perdida(raton);
  };
  lienzo.addEventListener('lostpointercapture', pierde, { signal });
  addEventListener('blur', pierde, { signal });
  lienzo.addEventListener('pointerleave', () => dedo || quien.deja(), { signal });
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const cuanto = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      // Two fingers on a trackpad arrive as a wheel with Ctrl, in smaller steps.
      giro.rueda(...local(e), -cuanto * (e.ctrlKey ? 0.006 : 0.0009));
    },
    { signal, passive: false },
  );
  return {
    /** Whether the last one was a finger: it has no hover, and it hides what is under it. */
    dedo: () => dedo,
    cursor,
    /** Whoever was waiting for a second finger does not build any more. */
    olvidar,
    destruir(): void {
      oido.abort();
      olvidar();
    },
  };
}
