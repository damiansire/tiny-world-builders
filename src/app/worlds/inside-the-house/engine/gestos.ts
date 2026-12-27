/* The pointer, the fingers and the wheel: what they are doing, from when they go down until they go up. */
import type { Hogar } from './mundo';
import type { Cosa, Punto } from './tipos';
import type { Vista } from './vista';

/** How far it can go, and it is still a tap. A finger trembles more. */
const TIEMBLA = { mouse: 6, dedo: 12 };
/** How much the wheel has to turn to open or close a house. */
const EMPUJE = 160,
  /** The pixels of a line. */
  LINEA = 30;

/** What a pointer that is down is doing. */
type Gesto =
  /** It can still be a tap. If it moves, the view goes with it. */
  | { readonly que: 'toque'; readonly boton: number; readonly en: Hogar | null; movio: boolean }
  /** On a piece: if it moves, it takes it. */
  | { readonly que: 'agarra'; readonly cosa: Cosa }
  | { readonly que: 'lleva' }
  | { readonly que: 'pinza'; d: number };

/** What the hand does with it. The points are of the screen. */
export interface Hace {
  /** The open house, once it is open. */
  hogar(): Hogar | null;
  /** The piece that can be taken there. */
  agarrable(h: Hogar, q: Punto): Cosa | null;
  /** Takes out a new piece there, if one was chosen. */
  sacar(h: Hogar, q: Punto, delCajon: boolean): boolean;
  tomar(h: Hogar, m: Cosa, desde: Punto): void;
  llevar(h: Hogar, q: Punto): void;
  dejar(): void;
  tocar(q: Punto): void;
  /** Lets go of everything, as if it had never been taken. */
  abandonar(): void;
  /** Nothing is down: it shows what it would do here. */
  mirar(): void;
  /** Whatever it was showing, not anymore. */
  esconder(): void;
}

export function crearGestos(
  { lienzo, mirada, casaEn, caer }: Vista,
  hace: Hace,
  signal: AbortSignal,
) {
  const dedos = new Map<number, Punto>();
  let gesto: Gesto | null = null,
    /** Where the gesture was the last time, and where it began. */
    ultimo: Punto = [0, 0],
    primero: Punto = [0, 0],
    /** Where the mouse is when it is over the scene. A finger is nowhere until it touches. */
    puntero: Punto | null = null,
    dedo = false,
    /** Something of the page is over the scene there, such as a drawer. */
    tapado = false,
    empuje = 0;

  const local = (e: MouseEvent): Punto => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function hayAlgoEncima({ clientX, clientY }: PointerEvent): boolean {
    const { left, top, right, bottom } = lienzo.getBoundingClientRect(),
      arriba = document.elementFromPoint(clientX, clientY);
    if (arriba) return arriba !== lienzo;
    return clientX < left || clientX > right || clientY < top || clientY > bottom;
  }
  function entreDos(): { readonly medio: Punto; readonly d: number } {
    const [a, b] = [...dedos.values()];
    return {
      medio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
    };
  }
  function tomarPar(): void {
    const { medio, d } = entreDos();
    ultimo = medio;
    gesto = { que: 'pinza', d };
  }
  /** The button of the mouse was let go where nobody saw it: what it was doing ended there. */
  function soltada(e: PointerEvent): void {
    if (e.pointerType === 'mouse') sube(e, true);
  }
  function baja(e: PointerEvent): void {
    e.preventDefault();
    soltada(e);
    const q = local(e);
    dedo = e.pointerType !== 'mouse';
    puntero = dedo ? null : q;
    dedos.set(e.pointerId, q);
    lienzo.setPointerCapture(e.pointerId);
    mirada.detener();
    if (dedos.size === 2) {
      hace.abandonar();
      tomarPar();
    }
    if (dedos.size > 1) return;
    ultimo = primero = q;
    tapado = false;
    const h = hace.hogar();
    gesto = { que: 'toque', boton: e.button, en: h, movio: false };
    if (!h || e.button) return;
    const cosa = hace.agarrable(h, q);
    if (cosa) gesto = { que: 'agarra', cosa };
    else if (hace.sacar(h, q, false)) gesto = { que: 'lleva' };
  }
  function mueve(e: PointerEvent): void {
    if (!e.buttons) soltada(e);
    const q = local(e);
    if (e.pointerType === 'mouse') puntero = q;
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, q);
    // The mouse can go by while a finger is doing something.
    else if (gesto) return;
    if (!gesto) {
      if (!salioDelCajon(e, q)) hace.mirar();
      return;
    }
    if (gesto.que === 'pinza') {
      if (dedos.size === 2) pellizcar(gesto);
      return;
    }
    const h = hace.hogar(),
      [dx, dy] = [q[0] - ultimo[0], q[1] - ultimo[1]],
      tiembla = dedo ? TIEMBLA.dedo : TIEMBLA.mouse,
      lejos = Math.hypot(q[0] - primero[0], q[1] - primero[1]) > tiembla;
    if (gesto.que === 'agarra') {
      if (!lejos || !h) return;
      ultimo = q;
      hace.tomar(h, gesto.cosa, primero);
      gesto = { que: 'lleva' };
    }
    if (gesto.que === 'lleva') {
      ultimo = q;
      tapado = hayAlgoEncima(e);
      if (h) hace.llevar(h, q);
      return;
    }
    if (!lejos && !gesto.movio) return;
    if (!gesto.movio) {
      gesto.movio = true;
      hace.esconder();
      lienzo.style.cursor = 'grabbing';
    }
    mirada.correr(-dx, -dy, true);
    ultimo = q;
  }
  /** The piece that was taken out of the drawer arrives with the pointer already down. */
  function salioDelCajon(e: PointerEvent, q: Punto): boolean {
    const h = hace.hogar();
    // If it went down here, what it was doing was called off.
    if (!h || !(e.buttons & 1) || dedos.has(e.pointerId)) return false;
    const [antes, donde] = [dedo, ultimo];
    dedo = e.pointerType !== 'mouse';
    ultimo = primero = q;
    tapado = false;
    mirada.detener();
    if (!hace.sacar(h, q, true)) {
      [dedo, ultimo] = [antes, donde];
      return false;
    }
    dedos.set(e.pointerId, q);
    lienzo.setPointerCapture(e.pointerId);
    gesto = { que: 'lleva' };
    return true;
  }
  function pellizcar(g: Gesto & { que: 'pinza' }): void {
    const { medio, d } = entreDos();
    mirada.acercar(d / g.d, ultimo, undefined, medio);
    mirada.yaEsta();
    ultimo = medio;
    g.d = d;
  }
  function sube(e: PointerEvent, sinVerlo = false): void {
    if (!dedos.delete(e.pointerId)) return;
    const g = gesto,
      h = hace.hogar();
    // The two that are left are not the pair of before.
    if (g?.que === 'pinza' && dedos.size === 2) tomarPar();
    // The other finger of a pinch does nothing alone.
    if (dedos.size) return;
    asentar(g?.que === 'pinza' && e.type !== 'pointercancel');
    if (!g) return;
    gesto = null;
    lienzo.style.cursor = '';
    if (e.type === 'pointercancel') hace.abandonar();
    else if (g.que === 'lleva') {
      if (h) hace.dejar();
    } else if (g.que === 'agarra') caer(g.cosa);
    // What began before the house was open, or closed, was not for what there is now.
    else if (g.que === 'toque' && !g.movio && !g.boton && g.en === h && !sinVerlo) {
      hace.esconder();
      // Where it went down: the hand trembles, and that is where it was aimed.
      if (mirada.moviendo()) reabrir(primero);
      else hace.tocar(primero);
    }
  }
  /** Made smaller than it fits, the house closes. However it ends, it never stays small. */
  function asentar(cierra: boolean): void {
    if (cierra && mirada.zoom() < 0.8) mirada.cerrar();
    else if (mirada.zoom() < 1) mirada.acercar(1 / mirada.zoom(), ultimo, 1);
  }
  /** While a house closes, another one can already be asked for. */
  function reabrir(q: Punto): void {
    const casa = mirada.moviendo() === 'cerrar' && casaEn(...q);
    if (casa) mirada.abrir(casa);
  }
  function rueda(e: WheelEvent): void {
    e.preventDefault();
    // Some browsers count lines, not pixels.
    const q = local(e),
      [deltaX, deltaY] = [e.deltaX, e.deltaY].map((d) => d * (e.deltaMode ? LINEA : 1));
    if (mirada.moviendo() || gesto) return;
    if (hace.hogar()) {
      if (deltaY > 0 && mirada.zoom() <= 1.001) return empujar(deltaY, () => mirada.cerrar());
      empuje = 0;
      mirada.acercar(Math.exp(-deltaY * 0.0016), q, 1);
      return;
    }
    const casa = deltaY < 0 ? casaEn(...q) : null;
    if (casa) return empujar(-deltaY, () => mirada.abrir(casa));
    mirada.correr((Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY) * 1.1, 0, false);
  }
  function empujar(cuanto: number, hacer: () => void): void {
    empuje += cuanto;
    if (empuje <= EMPUJE) return;
    empuje = 0;
    hacer();
  }
  function seVa(): void {
    puntero = null;
    if (!gesto) hace.mirar();
  }

  const op = { signal };
  lienzo.addEventListener('pointerdown', baja, op);
  lienzo.addEventListener('pointermove', mueve, op);
  for (const fin of ['pointerup', 'pointercancel'] as const)
    lienzo.addEventListener(fin, (e) => sube(e), op);
  lienzo.addEventListener('pointerleave', seVa, op);
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), op);
  lienzo.addEventListener('wheel', rueda, { ...op, passive: false });

  return {
    /** Something is down. */
    hay: () => !!gesto,
    ultimo: () => ultimo,
    puntero: () => puntero,
    esDedo: () => dedo,
    tapado: () => tapado,
    /** What is down does nothing more until it goes up. */
    olvidar(): void {
      gesto = null;
    },
  };
}
