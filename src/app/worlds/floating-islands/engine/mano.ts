/* The hand: mouse, fingers and wheel. It turns what they do into gestures of the tool that is chosen. */
import { computed, signal, untracked } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Frame } from '../../../kit/frame';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { TEXTS } from '../texts';
import { contar, crearAvisos, type Cuenta } from './avisos';
import { crearAgua } from './herramientas/agua';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import type { Dicho, Herramienta, Lugar, Taller } from './herramientas/herramienta';
import { crearPlantar } from './herramientas/plantar';
import { crearLoma, crearTierra } from './herramientas/tierra';
import type { Mundo } from './mundo';
import { ALTO, K, enCampo, islaEn } from './suelo';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many gestures can be undone. */
const MEMORIA = 200;
type Pixel = [x: number, y: number];

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, camara } = vista,
    oido = new AbortController(),
    esperas = new Set<number>();
  const pila = signal<readonly Escrito[]>([]),
    avisos = crearAvisos(mundo, frame);
  const puntero = { x: 0, y: 0, dentro: false, dedo: false };
  let numeros = 0;

  function despues(ms: number, f: () => void): void {
    const id = window.setTimeout(() => {
      esperas.delete(id);
      f();
    }, ms);
    esperas.add(id);
  }
  /** A terrace covers what is behind its edge, and each island is where it floats now. */
  function sueloEn(px: number, py: number, z?: number): Lugar {
    const { x, sy } = camara.aMundo(px, py),
      { loma } = mundo.suelo(),
      i = islaEn(mundo.islas(), x, sy / K),
      dy = i >= 0 ? vista.flota(i) : 0,
      /** The place of that height that is seen in the pixel, if nothing covers it. */
      aEsaAltura = (h: number): Lugar => ({ x, y: (sy - dy + h) / K, z: h });
    if (z !== undefined) return aEsaAltura(z);
    const arriba = aEsaAltura(ALTO),
      suelo = aEsaAltura(0);
    if (enCampo(loma, x, arriba.y) > 0) return arriba;
    // The look goes down and away from us, until it finds a wall or the ground. On a wall, the place is its foot.
    let { y } = arriba;
    while (y > suelo.y && enCampo(loma, x, y - 2) <= 0) y -= 2;
    return y > suelo.y ? { x, y, z: 0 } : suelo;
  }
  const lugar = () => sueloEn(puntero.x, puntero.y);
  function rotular([texto, mal]: Dicho): void {
    const { w } = camara.tamano();
    frame.show(
      limitar(puntero.x, 90, w - 90),
      Math.max(puntero.y - (puntero.dedo ? 46 : 0), 60),
      texto,
      mal,
    );
  }
  const taller: Taller = {
    mundo,
    vista,
    frame,
    puntero,
    sueloEn,
    despues,
    numero: () => ++numeros,
    no(texto) {
      rotular([texto, true]);
      // Nobody is going to move the pointer to make it go away.
      if (puntero.dedo) frame.hide();
      return false;
    },
  };
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    loma: crearLoma(taller),
    agua: crearAgua(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };
  const activa = () => HERRAMIENTAS[untracked(frame.tool)];

  // --- One gesture, from the finger down to the finger up -------------------------------------------
  /** A gesture belongs to the tool that began it, even if another one is chosen before it ends. */
  let gesto: { readonly h: Herramienta; readonly antes: Escrito; readonly cuenta: Cuenta } | null =
    null;
  function empezar(h: Herramienta): void {
    const antes = mundo.foto(),
      cuenta = contar(mundo);
    if (h.empieza(lugar())) gesto = { h, antes, cuenta };
    rotularSiHace();
  }
  function cerrar(): typeof gesto {
    const g = gesto;
    gesto = null;
    g?.h.olvida();
    return g;
  }
  function terminar(): void {
    if (!gesto) return;
    const ok = gesto.h.termina(lugar()),
      { h, antes, cuenta } = cerrar()!;
    if (ok) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      avisos.comparar(cuenta, h.quita?.() ?? false);
    } else mundo.volver(antes);
    if (puntero.dedo) {
      puntero.dentro = false;
      frame.hide();
    }
  }
  function cancelar(): void {
    const g = cerrar();
    if (g) mundo.volver(g.antes);
    frame.hide();
  }
  function rotularSiHace(): void {
    const h = gesto?.h ?? activa();
    if (!h || !puntero.dentro || (puntero.dedo && !gesto)) return;
    const d = h.dice(lugar());
    if (d) rotular(d);
    else frame.hide();
  }

  // --- Mouse and fingers ----------------------------------------------------------------------------
  const dedos = new Map<number, Pixel>();
  /** The view goes with the hand: with an empty hand, the right button, or two fingers. */
  let arrastre: { x: number; y: number; d: number; readonly dos: boolean; movido: boolean } | null =
    null;
  let recorrido: Pixel[] = [],
    ultimo: Pixel | null = null,
    pedido = 0;
  const local = (e: MouseEvent): Pixel => {
    const b = lienzo.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const entreDos = () => {
    const [a, b] = [...dedos.values()];
    return {
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
    };
  };

  /** The button was let go where nobody saw it: what it was doing ended there. */
  function soltada(e: PointerEvent): void {
    if (e.pointerType === 'mouse') sube(e, !!arrastre);
  }
  function baja(e: PointerEvent): void {
    soltada(e);
    const [x, y] = local(e);
    bienvenida(false);
    dedos.set(e.pointerId, [x, y]);
    lienzo.setPointerCapture(e.pointerId);
    Object.assign(puntero, { x, y, dentro: true, dedo: e.pointerType !== 'mouse' });
    camara.parar();
    if (dedos.size === 2) {
      cancelar();
      arrastre = { ...entreDos(), dos: true, movido: true };
      return;
    }
    if (dedos.size > 2 || arrastre || gesto) return;
    const h = activa();
    if (!h || e.button === 1 || e.button === 2) {
      arrastre = { x, y, d: 1, dos: false, movido: false };
      frame.hide();
      lienzo.style.cursor = 'grabbing';
      return;
    }
    if (e.button) return;
    recorrido = [];
    ultimo = [x, y];
    empezar(h);
    vista.despierta(1);
  }
  function mueve(e: PointerEvent): void {
    if (!e.buttons) soltada(e);
    const [x, y] = local(e);
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [x, y]);
    if (arrastre) {
      arrastrar(x, y);
      return;
    }
    if (e.pointerType !== 'mouse' && !gesto) return;
    // A fast hand sends few points: the way between them is walked too, on the next frame.
    if (gesto) recorrido.push([x, y]);
    Object.assign(puntero, { x, y, dentro: true, dedo: e.pointerType !== 'mouse' });
    vista.despierta(0.3);
    pedido ||= requestAnimationFrame(avanzar);
  }
  function arrastrar(x: number, y: number): void {
    if (!arrastre || (arrastre.dos && dedos.size < 2)) return;
    const n = arrastre.dos ? entreDos() : { x, y, d: 1 },
      { e } = camara.cam;
    if (!arrastre.movido && Math.hypot(n.x - arrastre.x, n.y - arrastre.y) <= 3) return;
    camara.mover((arrastre.x - n.x) / e, (arrastre.y - n.y) / e, true);
    if (arrastre.dos) camara.acercar(n.d / arrastre.d, n.x, n.y, true);
    Object.assign(arrastre, n, { movido: true });
    vista.despierta(0.3);
  }
  function avanzar(): void {
    cancelAnimationFrame(pedido);
    pedido = 0;
    if (gesto) {
      const { x, y } = puntero;
      for (const [px, py] of recorrido) {
        const [ax, ay] = ultimo ?? [px, py],
          n = Math.min(24, Math.ceil(Math.hypot(px - ax, py - ay) / 22));
        for (let k = 1; k <= n; k++) {
          puntero.x = ax + ((px - ax) * k) / n;
          puntero.y = ay + ((py - ay) * k) / n;
          gesto.h.sigue(lugar());
        }
        ultimo = [px, py];
      }
      Object.assign(puntero, { x, y });
    }
    recorrido = [];
    if (!arrastre) rotularSiHace();
  }
  function sube(e: PointerEvent, deja: boolean): void {
    if (!dedos.delete(e.pointerId)) return;
    if (arrastre) {
      if (!arrastre.movido && !deja) saludar(arrastre.x, arrastre.y);
      // When one more than two goes up, the first two that stay may be another pair.
      if (arrastre.dos && dedos.size >= 2) Object.assign(arrastre, entreDos());
      if (!dedos.size) {
        arrastre = null;
        lienzo.style.cursor = activa() ? '' : 'grab';
      }
      if (puntero.dedo) puntero.dentro = false;
      return;
    }
    if (dedos.size) return;
    avanzar();
    ultimo = null;
    if (deja) cancelar();
    else terminar();
  }
  /** With an empty hand, a tap says hello. */
  function saludar(px: number, py: number): void {
    const { x, sy } = camara.aMundo(px, py),
      g = vista.gente.find(
        (o) => Math.abs(o.x - x) < 36 && sy < o.y * K - o.z + 14 && sy > o.y * K - o.z - 80,
      );
    if (!g || activa()) return;
    g.salto = vista.ahora();
    vista.soltar(g.x, g.y * K - g.z - 60, 8, {
      colores: ['#ff8fbd', '#ffd25e', '#fff6e6'],
      r: 4,
      sube: 110,
    });
  }

  const escucha = { signal: oido.signal };
  lienzo.addEventListener('pointerdown', baja, escucha);
  lienzo.addEventListener('pointermove', mueve, escucha);
  lienzo.addEventListener('pointerup', (e) => sube(e, false), escucha);
  lienzo.addEventListener('pointercancel', (e) => sube(e, true), escucha);
  lienzo.addEventListener(
    'pointerleave',
    () => {
      if (gesto || puntero.dedo) return;
      puntero.dentro = false;
      vista.marcar(null);
      frame.hide();
      vista.despierta(0.2);
    },
    escucha,
  );
  lienzo.addEventListener('contextmenu', (e) => e.preventDefault(), escucha);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      bienvenida(false);
      camara.acercar(
        Math.exp(-limitar(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0016),
        ...local(e),
        // What the hand holds does not wait for the view to arrive.
        !!(arrastre ?? gesto),
      );
      vista.despierta(0.5);
    },
    { ...escucha, passive: false },
  );

  // --- Around the hand ------------------------------------------------------------------------------
  let recibe = true;
  /** How to move around is told at the beginning, until the hand does something. */
  function bienvenida(si: boolean): void {
    if (recibe && !si) frame.say(null);
    recibe &&= si;
  }
  frame.say(matchMedia('(pointer: coarse)').matches ? TEXTS.welcome.finger : TEXTS.welcome.mouse);
  despues(9000, () => bienvenida(false));

  const parar = onChange(() => {
    frame.tool();
    untracked(() => {
      cancelar();
      recibe &&= frame.tool() === 'mano';
      lienzo.style.cursor = activa() ? '' : 'grab';
      puntero.dentro = false;
      vista.marcar(null);
      vista.despierta(0.3);
    });
  });
  vista.encima((c, t) => {
    const h = gesto?.h ?? activa();
    if (h && puntero.dentro && !arrastre) h.pinta(c, lugar(), t);
  });

  return {
    canUndo: computed(() => pila().length > 0),
    undo() {
      const f = pila().at(-1);
      if (!f || gesto) return;
      mundo.volver(f);
      pila.update((p) => p.slice(0, -1));
      frame.hide();
      vista.despierta(0.5);
    },
    cancel: cancelar,
    pan(dx, dy) {
      bienvenida(false);
      camara.mover(dx / camara.cam.e, dy / camara.cam.e);
      vista.despierta(0.5);
    },
    destroy() {
      oido.abort();
      parar();
      cancelAnimationFrame(pedido);
      esperas.forEach((id) => clearTimeout(id));
      avisos.destruir();
      vista.destruir();
    },
  };
}
