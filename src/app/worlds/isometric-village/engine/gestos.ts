/* The mouse, the fingers and the wheel. One finger, or the left button, is the tool; two fingers are the view. */
export type Pixel = readonly [x: number, y: number];

/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** What moves less than this was a tap. */
const TOQUE_PX = 6;
/** How much the wheel has to turn for one step of the zoom. */
const VUELTA = 50;

export interface Manejo {
  /** Dragging with one finger moves the view: there is no tool in the hand. */
  mueveLaVista(): boolean;
  /** The hand is there, or it is gone. */
  apuntar(q: Pixel | null, dedo: boolean): void;
  empezar(q: Pixel): void;
  terminar(q: Pixel): void;
  cancelar(): void;
  /** A tap with no tool. */
  tocar(q: Pixel): void;
  arrastrar(dx: number, dy: number): void;
  pellizcar(f: number, x: number, y: number): void;
  paso(cuantos: number, x: number, y: number): void;
}
/** What holds the view: a point, and how far apart the fingers are. */
interface Agarre {
  readonly x: number;
  readonly y: number;
  readonly d: number;
}

export function escuchar(lienzo: HTMLCanvasElement, m: Manejo) {
  const oido = new AbortController(),
    dedos = new Map<number, Pixel>();
  let agarre: Agarre | null = null,
    /** Where a drag of the view began, while it can still be a tap. */
    toque: Pixel | null = null,
    /** Where the mouse was last seen with its button down. */
    raton: Pixel | null = null,
    /** The first finger, while the second one may still come. */
    duda: Pixel | null = null,
    espera = 0,
    /** There were two fingers: the one that stays does not draw. */
    huboDos = false,
    rueda = 0;

  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const lejos = ([ax, ay]: Pixel, [bx, by]: Pixel): number => Math.hypot(ax - bx, ay - by);
  function entreDedos(): Agarre {
    const [a, b = a] = [...dedos.values()];
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: lejos(a, b) || 1 };
  }
  function agarrar(desde: Agarre): void {
    agarre = desde;
    lienzo.style.cursor = 'grabbing';
  }
  function soltar(): void {
    agarre = toque = null;
    lienzo.style.cursor = m.mueveLaVista() ? 'grab' : 'pointer';
  }
  function llevar(a: Agarre): void {
    if (!agarre) return;
    if (toque && lejos(toque, [a.x, a.y]) > TOQUE_PX) toque = null;
    m.arrastrar(a.x - agarre.x, a.y - agarre.y);
    if (dedos.size === 2) m.pellizcar(a.d / agarre.d, a.x, a.y);
    agarre = a;
  }
  /** The button went up where the page does not see it, as in another window: it ends where it was. */
  function seSolto(): void {
    const q = raton;
    raton = null;
    if (!q) return;
    if (agarre) soltar();
    else m.terminar(q);
  }
  function decidir(): void {
    clearTimeout(espera);
    if (duda) m.empezar(duda);
    duda = null;
  }

  function baja(e: PointerEvent): void {
    e.preventDefault();
    const q = local(e),
      [x, y] = q,
      dedo = e.pointerType !== 'mouse';
    lienzo.setPointerCapture(e.pointerId);
    if (dedo) dedos.set(e.pointerId, q);
    else {
      seSolto();
      raton = q;
    }
    if (dedos.size === 2) {
      clearTimeout(espera);
      duda = toque = null;
      huboDos = true;
      m.cancelar();
      agarrar(entreDedos());
      return;
    }
    if (dedos.size > 2) return;
    if (m.mueveLaVista() || (!dedo && e.button)) {
      if (agarre) return;
      if (!dedo && e.button) m.cancelar();
      toque = e.button ? null : q;
      agarrar({ x, y, d: 1 });
      return;
    }
    m.apuntar(q, dedo);
    if (!dedo) {
      if (!agarre) m.empezar(q);
      return;
    }
    duda = q;
    espera = window.setTimeout(decidir, DUDA_MS);
  }
  function mueve(e: PointerEvent): void {
    const q = local(e),
      [x, y] = q;
    if (e.pointerType === 'mouse') {
      if (!e.buttons) seSolto();
      else if (raton) raton = q;
      if (agarre) llevar({ x, y, d: 1 });
      else m.apuntar(q, false);
      return;
    }
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, q);
    if (agarre) {
      if (dedos.size <= 2) llevar(entreDedos());
      return;
    }
    if (huboDos || (duda && lejos(duda, q) < DUDA_PX)) return;
    decidir();
    m.apuntar(q, true);
  }
  function sube(e: PointerEvent, deja: boolean): void {
    const q = local(e);
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      if (dedos.size) {
        // The other finger goes on moving the view, from where it is.
        if (agarre) agarre = entreDedos();
        return;
      }
      if (deja) duda = null;
      decidir();
    } else raton = null;
    huboDos = false;
    if (agarre) {
      const tocado = deja ? null : toque;
      soltar();
      if (tocado) m.tocar(tocado);
    } else if (deja) m.cancelar();
    else m.terminar(q);
  }

  const escucha = { signal: oido.signal };
  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) m.apuntar(null, false);
  }, escucha); // prettier-ignore
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const cuanto = e.deltaY * (e.deltaMode ? 33 : 1),
        q = local(e);
      // Two fingers on a trackpad: it comes closer as they do.
      if (e.ctrlKey && Math.abs(cuanto) < VUELTA) {
        m.pellizcar(Math.exp(-cuanto * 0.01), ...q);
        return;
      }
      rueda += cuanto;
      if (Math.abs(rueda) < VUELTA) return;
      m.paso(rueda > 0 ? -1 : 1, ...q);
      rueda = 0;
    },
    { ...escucha, passive: false },
  );
  return {
    /** The hand is moving the view. */
    arrastra: () => agarre !== null,
    /** The finger that was waiting does not begin anything, also if it stays there. */
    olvidar(): void {
      clearTimeout(espera);
      duda = null;
    },
    dejar(): void {
      oido.abort();
      clearTimeout(espera);
    },
  };
}
