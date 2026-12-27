/* The hand: mouse, fingers and wheel. It turns what they do into strokes of the tool that is chosen. */
import { computed, signal, untracked } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { Action, MountedWorld } from '../../../kit/world';
import { TEXTS } from '../texts';
import { AVISOS, DEL_LIBRO } from './avisos';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import type { Dicho, Herramienta, Punta, Taller } from './herramientas/herramienta';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import type { Mundo } from './mundo';
import { cuantos, novedades, type Suceso } from './novedades';
import type { Escrito, Papel } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** One finger may be the first of two: it waits this long, or until it moves this much. */
const DUDA_MS = 90,
  DUDA_PX = 9;
/** A page that folds down, and one that stands up. */
const APLANAR = 'M4 25h24M16 6v13M10.5 13.5L16 19l5.5-5.5',
  ABRIR = 'M4 25h24M8 25V14h7v11M15 14L11.5 9L8 14M22 25v-6M22 19a4 4 0 1 1 .1 0';
/** What writes on a page is a pencil: its tip is where the ink goes. */
const LAPIZ = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" stroke="#2b1b33" stroke-width="2.4" stroke-linejoin="round">' +
    '<path d="M3 31l3-10L23 4q3-2 6 1t1 6L13 28z" fill="#f2ab41"/><path d="M3 31l3-10 7 7z" fill="#fff6e4"/>' +
    '<path d="M3 31l1.3-4.3 3 3z" fill="#2b1b33"/></svg>',
)}") 3 31, crosshair`;
type Pixel = readonly [X: number, Y: number];
interface Agarre {
  readonly X: number;
  readonly Y: number;
  /** How far apart the fingers are. */
  readonly d: number;
}

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, camara, piezas } = vista,
    oido = new AbortController(),
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, vista.ahora);
  let ultimo = 0;
  /** How many there were of each thing before its notice began to wait. */
  const habia = new Map<Suceso, number>();
  const siguiente = (): number =>
    1 + Math.max(ultimo, ...[...mundo.casas(), ...mundo.semillas()].map((o) => o.id));
  const taller: Taller = {
    mundo,
    vista,
    frame,
    siguiente,
    numero: () => (ultimo = siguiente()),
  };
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };

  // --- One stroke, from the finger down to the finger up ----------------------------------------------
  let trazo: { readonly cual: string; readonly h: Herramienta; en: Pixel } | null = null,
    dedo = false,
    /** The tool that wrote last: what appears is because of it. */
    causa = '',
    visto: Papel | null = null,
    /** What was computed when the book closed, and whether it has already said that the paper waits. */
    guardado: readonly unknown[] | null = null,
    yaDijo = false,
    /** A finger that is down and may be the first of two: where, and until when it waits. */
    duda: Pixel | null = null,
    espera = 0;
  const punta = (X: number, Y: number): Punta => ({ X, Y, dedo, ...vista.mirar(X, Y) });

  function rotular(dicho: Dicho | null, X: number, Y: number): void {
    if (!dicho) return frame.hide(!dedo);
    const [texto, mal] = dicho,
      x = Math.round(limitar(X, 90, camara.ancho() - 90));
    frame.show(x, Math.round(Math.max(Y - (dedo ? 46 : 0), 60)), texto, mal);
  }
  function empezar([X, Y]: Pixel): void {
    const cual = untracked(frame.tool),
      h = HERRAMIENTAS[cual];
    if (!h || trazo || vista.enMarcha()) return;
    trazo = { cual, h, en: [X, Y] };
    rotular(h.sigue(punta(X, Y)), X, Y);
  }
  /** A fast hand sends few points: the way between them is walked too. */
  function seguir([X, Y]: Pixel): void {
    if (!trazo) return;
    const [ax, ay] = trazo.en,
      n = limitar(Math.ceil(Math.hypot(X - ax, Y - ay) / 14), 1, 60);
    let dicho: Dicho | null = null;
    for (let k = 1; k <= n; k++)
      dicho = trazo.h.sigue(punta(ax + ((X - ax) * k) / n, ay + ((Y - ay) * k) / n));
    trazo.en = [X, Y];
    rotular(dicho, X, Y);
  }
  function terminar(q: Pixel): void {
    if (!trazo) return;
    if (q[0] !== trazo.en[0] || q[1] !== trazo.en[1]) seguir(q);
    const { h, cual } = trazo,
      p = punta(...q),
      antes = mundo.foto();
    vista.desde([p.x, p.z]);
    const hizo = h.suelta(p);
    trazo = null;
    h.olvida();
    if (hizo !== true) {
      // Why not stays a moment: a quick tap had no time to read it.
      if (hizo) rotular(hizo, ...q);
      return frame.hide();
    }
    frame.hide(true);
    pila.update((l) => [...l.slice(1 - MEMORIA), antes]);
    causa = cual;
    // What was going to be told may not be there any more.
    if (cual === 'borrar') avisos.forget();
    if (mundo.abierto() || yaDijo) return;
    yaDijo = true;
    frame.tell(DEL_LIBRO.espera);
  }
  function cancelar(): void {
    // Also the finger that has not begun yet: it would write when its wait ends, and with another tool.
    clearTimeout(espera);
    duda = null;
    trazo?.h.olvida();
    trazo = null;
    frame.hide(true);
  }

  // --- The book ---------------------------------------------------------------------------------------
  function alternar(): void {
    cancelar();
    const cerraba = mundo.abierto(),
      valores = cerraba ? mundo.valores() : null;
    if (!vista.alternar()) return;
    avisos.forget();
    causa = '';
    yaDijo = false;
    if (!cerraba) return;
    guardado = valores;
    frame.tell(DEL_LIBRO.plano, 6500);
  }
  const action = computed((): Action =>
    mundo.abierto()
      ? { name: TEXTS.book.flatten, icon: APLANAR, run: alternar }
      : { name: TEXTS.book.open, icon: ABRIR, run: alternar },
  );
  vista.enCadaCuadro({
    avanza() {
      const ahora = mundo.levantado();
      if (ahora !== visto) {
        if (ahora && visto && causa)
          for (const que of novedades(visto, ahora, causa))
            if (avisos.add(que)) habia.set(que, cuantos(visto)[que]);
        // The land can take away what was waiting for its turn to be told.
        const hay = ahora && cuantos(ahora);
        if (hay) avisos.forget(({ what }) => hay[what] <= habia.get(what)!);
        visto = ahora;
      }
      avisos.advance(trazo !== null || vista.enMarcha() || !ahora);
    },
    ocupada: () => trazo !== null,
    debajo(c) {
      if (trazo?.h.tinta) vista.conTinta(c, (P) => trazo?.h.tinta?.(c, P));
    },
    encima(c) {
      if (!trazo) return;
      const { h } = trazo;
      if (h.porEncima) {
        // The hand has to see its line, also where a tree stands in front.
        c.globalAlpha = 0.5;
        vista.conTinta(c, (P) => h.tinta?.(c, P));
        c.globalAlpha = 1;
      }
      h.idea?.(c);
    },
    abrio() {
      const antes = guardado;
      if (!antes) return;
      guardado = null;
      frame.tell(DEL_LIBRO.abrio(mundo.valores().filter((v, k) => v !== antes[k]).length), 6500);
    },
  });

  // --- Mouse and fingers ------------------------------------------------------------------------------
  const dedos = new Map<number, Pixel>();
  let agarre: Agarre | null = null;
  const local = (e: MouseEvent): Pixel => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  /** With one finger, where it is. With more, between the first two. */
  function deLosDedos(): Agarre {
    const [a, b = a] = [...dedos.values()],
      [ax, ay] = a,
      [bx, by] = b;
    return { X: (ax + bx) / 2, Y: (ay + by) / 2, d: Math.hypot(ax - bx, ay - by) || 1 };
  }
  function agarrar(desde: Agarre): void {
    cancelar();
    agarre = desde;
    lienzo.style.cursor = 'grabbing';
  }
  function arrastrar(a: Agarre): void {
    if (!agarre) return;
    if (a.d !== agarre.d) camara.acercar(a.d / agarre.d, a.X, a.Y);
    camara.mover(agarre.X - a.X, agarre.Y - a.Y);
    agarre = a;
  }
  function ponerCursor(): void {
    lienzo.style.cursor = untracked(frame.tool) ? LAPIZ : 'grab';
  }
  /** With nothing in the hand, it moves the view. */
  function tocar(q: Pixel): void {
    if (untracked(frame.tool)) empezar(q);
    else agarrar({ X: q[0], Y: q[1], d: 1 });
  }
  function decidir(): void {
    clearTimeout(espera);
    if (duda) tocar(duda);
    duda = null;
  }

  function baja(e: PointerEvent): void {
    e.preventDefault();
    const q = local(e);
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerType !== 'mouse';
    if (!vista.enMarcha()) camara.parar();
    if (!dedo) {
      if (e.button === 0 && !agarre) tocar(q);
      else if (!trazo) agarrar({ X: q[0], Y: q[1], d: 1 });
      return;
    }
    dedos.set(e.pointerId, q);
    clearTimeout(espera);
    if (dedos.size === 1) {
      duda = q;
      espera = window.setTimeout(decidir, DUDA_MS);
    } else if (dedos.size === 2) {
      duda = null;
      agarrar(deLosDedos());
    }
  }
  function mueve(e: PointerEvent): void {
    const q = local(e);
    if (e.pointerType === 'mouse') {
      dedo = false;
      // Its button went up where the page does not see it: it ended where it was last seen.
      if (!e.buttons) soltar(trazo?.en ?? q);
      if (agarre) arrastrar({ X: q[0], Y: q[1], d: 1 });
      else if (trazo) seguir(q);
      else asomar(q);
      return;
    }
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, q);
    if (dedos.size > 1) return arrastrar(deLosDedos());
    if (duda && Math.hypot(q[0] - duda[0], q[1] - duda[1]) < DUDA_PX) return;
    decidir();
    if (agarre) arrastrar(deLosDedos());
    else seguir(q);
  }
  /** A mouse that is still up: the plants shake, and the label says what a click would do. */
  function asomar([X, Y]: Pixel): void {
    if (vista.enMarcha()) return;
    if (mundo.abierto() && !vista.quieto()) piezas.rozar(X, Y);
    rotular(HERRAMIENTAS[untracked(frame.tool)]?.asoma?.(punta(X, Y)) ?? null, X, Y);
  }
  function soltar(q: Pixel): void {
    if (!agarre) return terminar(q);
    agarre = null;
    ponerCursor();
  }
  function sube(e: PointerEvent, deja: boolean): void {
    if (e.pointerType !== 'mouse') {
      if (!dedos.delete(e.pointerId)) return;
      if (dedos.size) {
        // The ones that stay hold the view from where they are.
        if (agarre) agarre = deLosDedos();
        return;
      }
      if (deja) duda = null;
      decidir();
    }
    if (deja && !agarre) cancelar();
    else soltar(local(e));
  }

  const escucha = { signal: oido.signal };
  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener('pointerleave', () => !trazo && !dedo && frame.hide(true), escucha);
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const f = e.deltaMode ? 33 : 1;
      camara.acercar(
        Math.exp(-limitar(e.deltaY * f, -160, 160) * 0.0016),
        ...local(e),
        // What the hand holds does not wait for the view to arrive.
        !!(agarre ?? trazo),
      );
    },
    { ...escucha, passive: false },
  );
  const parar = onChange(() => {
    frame.tool();
    untracked(cancelar);
    ponerCursor();
  });

  return {
    action,
    canUndo: computed(() => pila().length > 0),
    undo() {
      const f = pila().at(-1);
      // While the book moves, its ink and its paper have to say the same.
      if (!f || trazo || vista.enMarcha()) return;
      pila.update((l) => l.slice(0, -1));
      causa = '';
      avisos.forget();
      vista.desde(null);
      vista.aire.olvidar();
      mundo.volver(f);
      frame.hide(true);
    },
    cancel: cancelar,
    pan: (dx, dy) => camara.mover(dx, dy),
    destroy() {
      oido.abort();
      parar();
      clearTimeout(espera);
      vista.destruir();
    },
  };
}
