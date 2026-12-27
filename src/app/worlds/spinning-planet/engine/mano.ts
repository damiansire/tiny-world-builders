/*
 * The hand: one stroke of a tool, what it would do there, the way back, and the planet that turns by itself when
 * a stroke gets to the edge.
 */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld, WayBack } from '../../../kit/world';
import { limitar } from '../../../drawings/azar';
import { TINTA, type Lienzo } from '../../../drawings/pincel';
import { TEXTS } from '../texts';
import { AVISOS } from './avisos';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import type { Herramienta, Muestra, Punta } from './herramientas/herramienta';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import { R } from './malla';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import { escuchar, type Pixel } from './punteros';
import { crearSaludo } from './saludo';
import type { Escrito } from './tipos';
import { redondel } from './trazo';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** A fast hand sends few points: between two of them these steps are walked, but no more than so many. */
const TRANCO_PX = 14,
  TRANCOS = 40;
/** A click moves this much without wanting to, with the mouse and with a finger. */
const TIEMBLA_PX = 5,
  TIEMBLA_DEDO_PX = 14;
/** How fast the planet turns when a stroke gets to the edge, in radians a second. */
const GIRA_SOLO = 0.85;
/** How long the hint of a tool stays before it says how to turn the planet. */
const LEIDA_S = 5;

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { camara, giro, tiempos, apuntar, trazo: trazar } = vista,
    { cam, bola } = camara,
    taller = { mundo, vista, frame },
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, tiempos.ahora),
    novedades = crearNovedades(mundo, (que) => avisos.add(que)),
    saludar = crearSaludo(mundo, vista);
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };
  const enMano = (): Herramienta | undefined => HERRAMIENTAS[untracked(frame.tool)];

  // --- One stroke, from the finger down to the finger up ------------------------------------------------
  interface Trazo {
    /** The tool that began it, even if another one is chosen before it ends. */
    readonly h: Herramienta;
    readonly antes: Escrito;
    readonly desde: Pixel;
    /** A house is put when the finger goes up: nothing is dragged. */
    readonly arrastra: boolean;
    hizo: boolean;
    /** It has gone further than a hand that shakes: until then it is a click, on the first place. */
    anda: boolean;
    ultimo: Pixel;
    /** How near the edge it has been, at the least. */
    borde: number;
  }
  let trazo: Trazo | null = null,
    /** Where the hand is over the scene, when it is. */
    apunta: Pixel | null = null,
    /** Until when what a finger pointed at is seen, after it is up. */
    seQueda = 0,
    recorrido: Pixel[] = [],
    muestra: Muestra | null = null;
  const punta = ([x, y]: Pixel): Punta => ({ x, y, p: apuntar.suelo(x, y) });
  /** The same, but the stroke that turns the planet from the sky goes on along the rim. */
  const alFilo = ([x, y]: Pixel): Punta => ({
    x,
    y,
    p: apuntar.suelo(x, y) ?? apuntar.filo(x, y),
  });

  function empezar(q: Pixel): void {
    const h = enMano();
    if (!h || trazo) return;
    trazo = {
      h,
      antes: mundo.foto(),
      desde: q,
      arrastra: !h.suelta,
      hizo: h.pasa(punta(q)),
      anda: false,
      ultimo: q,
      borde: cuantoBorde(q),
    };
    apunta = q;
  }
  const hizo = (algo: boolean | undefined): void => {
    if (trazo && algo) trazo.hizo = true;
  };
  function caminar(): void {
    const puntos = recorrido;
    recorrido = [];
    if (!trazo) return;
    for (const [x, y] of puntos) {
      const [x0, y0] = trazo.desde,
        tiembla = (punteros.dedo() ? TIEMBLA_DEDO_PX : TIEMBLA_PX) * cam.dpr;
      trazo.anda ||= Math.hypot(x - x0, y - y0) > tiembla;
      if (!trazo.anda) continue;
      const [ax, ay] = trazo.ultimo,
        n = Math.min(TRANCOS, Math.ceil(Math.hypot(x - ax, y - ay) / (TRANCO_PX * cam.dpr)));
      for (let k = 1; k <= n; k++)
        hizo(trazo.h.pasa(punta([ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n])));
      trazo.ultimo = [x, y];
    }
  }
  function terminar(q: Pixel): void {
    caminar();
    if (!trazo) return;
    const { h, antes } = trazo;
    hizo(h.suelta?.(punta(q)));
    const algo = trazo.hizo;
    trazo = null;
    h.olvida();
    if (algo) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      // What is left after taking something away is not a discovery, and what was going to be told may be gone.
      if (h.quita) {
        avisos.forget();
        novedades.callar();
      } else novedades.comparar();
      leida = Math.min(leida, tiempos.ahora() + 0.8);
    }
    // A finger has no hover: when nothing came of it, why stays a moment.
    seQueda = tiempos.ahora() + (algo ? 0 : 1.5);
  }
  function volver(f: Escrito): void {
    mundo.volver(f);
    avisos.forget();
    novedades.callar();
    vista.deSiempre();
  }
  function cancelar(): void {
    punteros.olvidar();
    recorrido = [];
    const t = trazo;
    trazo = null;
    t?.h.olvida();
    if (t?.hizo) volver(t.antes);
    // The mouse is still there.
    if (punteros.dedo()) apunta = null;
    callar();
  }

  // --- At the edge the planet turns by itself: a path can go all the way round in one stroke -------------
  /** From 0 to 1, how near the edge of the screen or the rim of the planet it is. */
  function cuantoBorde([x, y]: Pixel): number {
    const { W, H } = cam;
    return limitar(
      Math.max(
        (Math.abs(x - W / 2) / (W / 2) - 0.8) / 0.2,
        (Math.abs(y - H / 2) / (H / 2) - 0.8) / 0.2,
        (0.38 - bola(x, y)[2]) / 0.22,
      ),
      0,
      1,
    );
  }
  function orillar(dt: number): void {
    if (!trazo?.arrastra || !apunta) return;
    const [x, y] = apunta,
      [x0, y0] = trazo.desde,
      e = cuantoBorde(apunta);
    // A stroke that begins near the edge and goes inwards does not turn anything.
    trazo.borde = Math.min(trazo.borde, e);
    if (e > trazo.borde + 0.05 && Math.hypot(x - x0, y - y0) > 24 * cam.dpr) {
      giro.alCentro(x, y, e * GIRA_SOLO * dt);
      hizo(trazo.h.pasa(alFilo(apunta)));
    } else hizo(trazo.h.sostiene?.(punta(trazo.anda ? apunta : trazo.desde)));
  }

  // --- What would happen there ----------------------------------------------------------------------------
  function mirar(): void {
    const h = trazo?.h ?? enMano();
    if (punteros.dedo() && !trazo && tiempos.ahora() > seQueda) apunta = null;
    muestra = h && apunta && !giro.agarrado() ? h.muestra(punta(apunta), trazo !== null) : null;
    if (!muestra?.texto || !apunta) {
      callar();
      return;
    }
    const [x, y] = apunta,
      { W, dpr } = cam;
    frame.show(
      Math.round(limitar(x / dpr, 90, Math.max(90, W / dpr - 90))),
      Math.round(Math.max(y / dpr - (punteros.dedo() ? 34 : 0), 60)),
      muestra.texto,
      muestra.mal,
    );
  }
  function callar(): void {
    frame.hide(!punteros.dedo());
  }
  function marcar(ctx: Lienzo, t: number): void {
    if (!muestra) return;
    const { n, h, radio, mal } = muestra,
      { E } = cam;
    ctx.beginPath();
    trazar.pedazos(ctx, [redondel(n, radio, 40)], R + h + 1);
    ctx.lineJoin = 'round';
    ctx.fillStyle = mal ? 'rgba(255, 110, 90, 0.28)' : 'rgba(255, 246, 214, 0.34)';
    ctx.fill();
    ctx.lineWidth = 6 * E;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.lineWidth = 3 * E;
    ctx.strokeStyle = mal ? '#ff9a86' : '#fff1c4';
    ctx.setLineDash([14 * E, 9 * E]);
    ctx.lineDashOffset = -t * 24 * E;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const regreso = signal<WayBack | null>(null),
    aCasa: WayBack = { name: TEXTS.back, go: giro.aCasa };

  vista.enCadaCuadro({
    avanza(dt) {
      caminar();
      orillar(dt);
      mirar();
      avisos.advance(!!trazo?.arrastra);
      regreso.set(vista.lejosDeCasa() ? aCasa : null);
      if (tiempos.ahora() > leida) {
        leida = Infinity;
        const dedos = matchMedia('(pointer: coarse)').matches;
        frame.say(dedos ? TEXTS.turn.finger : TEXTS.turn.mouse);
      }
    },
    marca: marcar,
    encima(ctx, t) {
      if (muestra) (trazo?.h ?? enMano())?.fantasma?.(ctx, t);
    },
    ocupada: () => trazo !== null || giro.agarrado() || muestra !== null,
  });

  const punteros = escuchar(vista, {
    construye(q) {
      const h = enMano();
      // A roof past the rim has only the sky behind, and it can be touched too.
      return !!h && (apuntar.suelo(...q) !== null || h.muestra(punta(q), false) !== null);
    },
    vacia: () => !untracked(frame.tool),
    empezar,
    seguir(q) {
      apunta = q;
      if (trazo) recorrido.push(q);
    },
    terminar,
    cancelar,
    deja() {
      if (!trazo) apunta = null;
    },
    tocar: saludar,
  });

  // --- Around the hand ------------------------------------------------------------------------------------
  /** At what time the hint of the tool has been read. Then it says how to turn the planet. */
  let leida = Infinity;
  if (untracked(frame.tool)) frame.choose(untracked(frame.tool));
  const parar = onChange(() => {
    const cual = frame.tool();
    untracked(() => {
      cancelar();
      leida = cual ? tiempos.ahora() + LEIDA_S : Infinity;
      punteros.cursor();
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
    back: regreso,
    pan: (dx, dy) => giro.mover(dx * cam.dpr, dy * cam.dpr),
    destroy() {
      punteros.destruir();
      parar();
      vista.destruir();
    },
  };
}
