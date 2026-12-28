/* The hand: it turns what the pointer and the keys do into strokes of the tool that is chosen, and undoes them. */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { limitar } from '../../../drawings/azar';
import { TEXTS } from '../texts';
import { AVISOS } from './avisos';
import { lejos } from './esfera';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import { crearEstirar } from './herramientas/estirar';
import type { Dicho, Herramienta, Punta, Taller } from './herramientas/herramienta';
import { crearNavegar } from './herramientas/navegar';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import { ULTIMO } from './inicio';
import type { Mundo } from './mundo';
import type { Timon } from './nave';
import { crearNovedades } from './novedades';
import { crearPuntero, type Agarre, type Pixel } from './puntero';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** The keys move the view this fast, in units per second. */
const CORRE = 420;
/** Backwards, the ship is slower. */
const ATRAS = 0.45;
/** What the arrows on the screen do to the ship lasts this much for each pixel, in seconds. */
const PULSO = 0.006;
/** What the label says has this long to be read, in seconds. */
const SE_LEE = 1.5;
export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { camara, mirada, barco, tiempos, cosas } = vista,
    { cam } = camara,
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, tiempos.ahora),
    novedades = crearNovedades(
      mundo,
      cosas,
      tiempos,
      (que) => avisos.add(que),
      (cuales) => avisos.forget(cuales),
    ),
    conDedos = matchMedia('(pointer: coarse)').matches;
  let numeros = ULTIMO;
  const taller: Taller = {
    mundo,
    vista,
    frame,
    siguiente: () => numeros + 1,
    numero: () => ++numeros,
    sacudir(p, r, fuerza) {
      for (const s of cosas()) {
        const d = lejos(s.p, p);
        if (d < r) tiempos.saltar(s.clave, fuerza, d / 900);
      }
    },
  };
  const HERRAMIENTAS: Readonly<Record<string, Herramienta>> = {
    navegar: crearNavegar(taller),
    estirar: crearEstirar(taller),
    levantar: crearTierra(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };
  /** With land there are two, and each one is a variant of it. The house has variants too, and is always one. */
  const enUso = computed(() =>
    frame.tool() === 'tierra' ? frame.variant('tierra') : frame.tool(),
  );
  const enMano = () => untracked(enUso),
    construye = () => enMano() !== 'navegar';
  function asentar(): void {
    for (const h of Object.values(HERRAMIENTAS)) h.asienta?.();
  }

  // --- One stroke, from the finger down to the finger up ----------------------------------------------
  interface Trazo {
    /** It belongs to the tool that began it, even if another one is chosen before it ends. */
    readonly cual: string;
    readonly h: Herramienta;
    readonly antes: Escrito;
    hizo: boolean;
    ultimo: Pixel;
    /** The last thing that the label said about it. */
    dicho: Dicho | null;
  }
  let trazo: Trazo | null = null,
    /** Where the hand is over the scene, when it is. */
    apunta: Pixel | null = null,
    /** Until when the hand is taken as moving. */
    movida = 0,
    /** Until when what a finger pointed at is seen, after it is up. */
    seQueda = 0,
    /** Why the last stroke made nothing: it stays where it was said. */
    porQue: { readonly dicho: Dicho; readonly q: Pixel; readonly hasta: number } | null = null,
    /** Where the last thing was made: nothing is said there until the hand goes somewhere else. */
    callado: Pixel | null = null;
  let recorrido: Pixel[] = [];
  function punta([x, y]: Pixel): Punta {
    const [a, b] = [x * cam.dpr, y * cam.dpr];
    return { x: a, y: b, dedo: puntero.esDedo(), p: vista.apuntar.suelo(a, b) };
  }

  function empezar(q: Pixel): void {
    if (trazo) return;
    const cual = enMano(),
      h = HERRAMIENTAS[cual];
    asentar();
    trazo = { cual, h, antes: mundo.foto(), hizo: h.pasa(punta(q)), ultimo: q, dicho: null };
    apunta = q;
    porQue = null;
    callado = null;
    frame.hide(true);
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
    const { h, antes, cual, dicho, hizo: antesDeSoltar } = trazo,
      hizo = h.suelta ? h.suelta(punta(q)) : antesDeSoltar,
      hasta = tiempos.ahora() + SE_LEE;
    trazo = null;
    h.olvida();
    if (hizo) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      if (cual !== 'camino') callado = q;
      ensenar();
    } else {
      volver(antes);
      if (dicho?.[1]) porQue = { dicho, q, hasta };
    }
    // A finger has no hover: when nothing came of it, what is there stays a moment.
    seQueda = hizo ? 0 : hasta;
  }
  /** Everything as it was, and nobody hears about it. */
  function volver(f: Escrito): void {
    const hay = mundo.foto();
    if (Object.entries(f).every(([k, v]) => hay[k as keyof Escrito] === v)) return;
    mundo.volver(f);
    avisos.forget();
    tiempos.olvidar();
    novedades.callar();
  }
  function cancelar(): void {
    puntero.olvidar();
    recorrido = [];
    const t = trazo;
    trazo = null;
    t?.h.olvida();
    if (t) volver(t.antes);
    apunta = null;
    frame.hide(!puntero.esDedo());
  }

  // --- The label beside the hand ----------------------------------------------------------------------
  function rotular([texto, mal = false]: Dicho, [x, y]: Pixel): void {
    const ancho = cam.W / cam.dpr,
      px = Math.round(limitar(x, 90, ancho - 90)),
      py = Math.round(Math.max(y - (puntero.esDedo() ? 46 : 18), 60));
    frame.show(px, py, texto, mal);
  }
  /** The hand is still there. */
  const cerca = ([x, y]: Pixel) => !!apunta && Math.hypot(apunta[0] - x, apunta[1] - y) < 16;
  /** Whether there is something to say where the hand is. */
  function habla(): Pixel | null {
    if (puntero.esDedo() && !trazo && tiempos.ahora() > seQueda) apunta = null;
    if (puntero.arrastra()) return null;
    if (callado && !trazo && cerca(callado)) return null;
    callado = null;
    return apunta;
  }

  // --- How the view moves -----------------------------------------------------------------------------
  let flechas = { dx: 0, dy: 0 },
    pulso = { dx: 0, dy: 0, hasta: 0 },
    /** Whether they already know how to move. */
    sabe = false,
    antesEraNavegar = true;
  /** The hint of the tool, or null for the one that it has. A finger sails in another way, and land has two. */
  function pista(): string | null {
    if (enMano() === 'levantar') return TEXTS.pull;
    return conDedos && !construye() ? TEXTS.sailWithFinger : null;
  }
  let dicha: string | null = null;
  function decir(texto: string | null): void {
    dicha = texto;
    frame.say(texto);
  }
  /** After the first thing is made, the hint says how to move, until they do it. */
  function ensenar(): void {
    if (!sabe) decir(puntero.esDedo() ? TEXTS.move.finger : TEXTS.move.mouse);
  }
  function seMovio(): void {
    if (!sabe) decir(pista());
    sabe = true;
  }
  /** There is a stroke of a tool, or the view is being dragged over the ground. */
  const sujeta = () => construye() && (trazo !== null || puntero.arrastra());
  function acercar(d: number, [x, y]: Pixel): void {
    seMovio();
    if (sujeta()) mirada.acercarEn(d, x * cam.dpr, y * cam.dpr);
    else mirada.acercar(d, construye());
  }
  function timon(): Timon | null {
    if (construye()) return null;
    const { dx, dy } = tiempos.ahora() < pulso.hasta ? pulso : flechas;
    return dx || dy ? { gira: -dx, gas: dy > 0 ? -ATRAS : -dy } : null;
  }

  function arrastrar({ x, y, d }: Agarre, a: Agarre): void {
    const { dpr } = cam;
    seMovio();
    if (construye()) mirada.arrastrar(x * dpr, y * dpr, a.x * dpr, a.y * dpr);
    else mirada.girar((a.x - x) * dpr);
    if (a.d !== d) acercar(Math.log(Math.max(20, d) / Math.max(20, a.d)) * 0.36, [a.x, a.y]);
  }

  const puntero = crearPuntero(vista.lienzo, {
    empieza: empezar,
    sigue(q) {
      movida = tiempos.ahora() + 0.3;
      apunta = q;
      if (trazo) recorrido.push(q);
    },
    termina: terminar,
    cancela: cancelar,
    sale() {
      apunta = null;
    },
    arrastra: arrastrar,
    acerca: acercar,
    dibuja: () => trazo !== null,
  });

  vista.enCadaCuadro({
    avanza(dt) {
      caminar();
      const { dx, dy } = flechas,
        v = CORRE * dt * (1 + mirada.z * 3);
      if (construye()) mirada.mover(dx * v, -dy * v);
      const q = trazo && apunta ? punta(apunta) : null;
      for (const h of Object.values(HERRAMIENTAS)) h.avanza?.(dt, q);
      novedades.nacer();
      if (!trazo) novedades.decir();
      avisos.advance(!!trazo && trazo.cual !== 'navegar');
    },
    timon,
    construye,
    sujeta,
    ocupada: () =>
      trazo !== null ||
      puntero.arrastra() ||
      tiempos.ahora() < movida ||
      Object.values(HERRAMIENTAS).some((h) => h.seMueve?.()),
    tapada: () => untracked(frame.notice) !== null,
    pinta(c) {
      if (porQue && tiempos.ahora() < porQue.hasta && cerca(porQue.q)) {
        rotular(porQue.dicho, porQue.q);
        return;
      }
      porQue = null;
      const donde = habla(),
        h = trazo?.h ?? HERRAMIENTAS[enMano()],
        d = puntero.arrastra() ? null : h.muestra(c, donde && punta(donde), trazo !== null);
      if (trazo) trazo.dicho = d;
      if (d && donde) rotular(d, donde);
      else frame.hide(!puntero.esDedo());
    },
  });

  // --- Around the hand --------------------------------------------------------------------------------
  const parar = onChange(() => {
    const navega = enUso() === 'navegar';
    untracked(() => {
      cancelar();
      asentar();
      decir(pista());
      if (!navega && antesEraNavegar) {
        mirada.haciaTierra(mundo.islas());
        barco.meta = null;
      }
      antesEraNavegar = navega;
    });
  });
  // Choosing the tool that is in the hand takes away what was said, and nothing else changes.
  const pararPista = onChange(() => {
    frame.hint();
    untracked(() => frame.say(dicha));
  });
  return {
    canUndo: computed(() => pila().length > 0),
    undo() {
      const f = pila().at(-1);
      if (!f || trazo) return;
      asentar();
      pila.update((p) => p.slice(0, -1));
      volver(f);
      frame.hide(true);
    },
    /** With nothing to let go of, it goes back to the ship. */
    cancel() {
      cancelar();
      frame.choose('navegar');
    },
    pan(dx, dy) {
      seMovio();
      if (construye()) {
        camara.ver(mirada.obra, 0);
        const k = cam.dpr / camara.P.k;
        mirada.mover(dx * k, -dy * k);
        return;
      }
      const ahora = tiempos.ahora(),
        dura = Math.hypot(dx, dy) * PULSO;
      pulso = { dx: Math.sign(dx), dy: Math.sign(dy), hasta: ahora + dura };
    },
    hold(dx, dy) {
      if (dx || dy) seMovio();
      flechas = { dx, dy };
    },
    destroy() {
      puntero.destruir();
      parar();
      pararPista();
      vista.destruir();
    },
  };
}
